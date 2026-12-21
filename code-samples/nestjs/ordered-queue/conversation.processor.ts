import { InjectQueue, OnWorkerEvent, Processor, WorkerHost } from '@nestjs/bullmq';
import { Inject, Injectable, Logger } from '@nestjs/common';
import { DelayedError, type Job, type Queue } from 'bullmq';
import { decide } from './ordering.ts';

export const POSITIONS = Symbol('POSITIONS');
export const HANDLER = Symbol('HANDLER');

export interface Message {
  id: string;
  conversationId: string;
  text: string;
}

export interface PositionStore {
  next(conversationId: string): Promise<number>;
  completed(conversationId: string): Promise<number>;
  /** Must only move forward. */
  complete(conversationId: string, sequence: number): Promise<void>;
}

export interface MessageHandler {
  handle(message: Message): Promise<void>;
}

type OrderedMessage = Message & { sequence: number };

const RETRY_MS = 500;
const MAX_WAIT_MS = 60_000;

@Injectable()
export class ConversationProducer {
  constructor(
    @InjectQueue('conversation') private readonly queue: Queue<OrderedMessage>,
    @Inject(POSITIONS) private readonly positions: PositionStore,
  ) {}

  /**
   * The provider's message id is the job id, so a redelivered webhook does not
   * create a second job while the first one is retained. A redelivery still
   * uses up a position, which the wait limit below absorbs.
   */
  async enqueue(message: Message): Promise<void> {
    const sequence = await this.positions.next(message.conversationId);
    await this.queue.add('message', { ...message, sequence }, {
      jobId: message.id,
      attempts: 3,
      backoff: { type: 'exponential', delay: 1_000 },
    });
  }
}

@Processor('conversation', { concurrency: 8 })
export class ConversationProcessor extends WorkerHost {
  private readonly logger = new Logger(ConversationProcessor.name);

  constructor(
    @Inject(POSITIONS) private readonly positions: PositionStore,
    @Inject(HANDLER) private readonly handler: MessageHandler,
  ) {
    super();
  }

  async process(job: Job<OrderedMessage>, token?: string): Promise<void> {
    const { conversationId, sequence } = job.data;
    const decision = decide({
      sequence,
      completed: await this.positions.completed(conversationId),
      waitedMs: Date.now() - job.timestamp,
      maxWaitMs: MAX_WAIT_MS,
    });

    if (decision.action === 'skip') return;
    if (decision.action === 'defer') {
      // DelayedError releases the job without using up one of its attempts.
      await job.moveToDelayed(Date.now() + RETRY_MS, token);
      throw new DelayedError();
    }
    if (decision.gap) {
      this.logger.warn(`Message ${job.id} ran without its predecessor`);
    }

    await this.handler.handle(job.data);
    await this.positions.complete(conversationId, sequence);
  }

  @OnWorkerEvent('failed')
  onFailed(job: Job | undefined, error: Error): void {
    this.logger.error(`Message ${job?.id ?? 'unknown'} failed: ${error.message}`);
  }
}
