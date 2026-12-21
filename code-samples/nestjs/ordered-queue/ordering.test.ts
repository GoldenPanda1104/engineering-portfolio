import 'reflect-metadata';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DelayedError, type Job } from 'bullmq';
import { ConversationProcessor, type Message } from './conversation.processor.ts';
import { decide } from './ordering.ts';

const at = (sequence: number, completed: number, waitedMs = 0) =>
  decide({ sequence, completed, waitedMs, maxWaitMs: 1_000 });

test('runs the next message in line', () => {
  assert.deepEqual(at(3, 2), { action: 'run', gap: false });
});

test('skips a message that already finished', () => {
  assert.deepEqual(at(2, 2), { action: 'skip' });
});

test('defers a message whose predecessor is still pending', () => {
  assert.deepEqual(at(4, 2), { action: 'defer' });
});

test('stops waiting once the limit is reached and reports the gap', () => {
  assert.deepEqual(at(4, 2, 1_000), { action: 'run', gap: true });
});

function setup(completed: number, fail = false) {
  const state = { completed, handled: [] as string[], delayed: 0 };
  const processor = new ConversationProcessor(
    {
      next: async () => 0,
      completed: async () => state.completed,
      complete: async (_id, sequence) => {
        state.completed = Math.max(state.completed, sequence);
      },
    },
    {
      handle: async (message: Message) => {
        if (fail) throw new Error('boom');
        state.handled.push(message.id);
      },
    },
  );
  const job = (sequence: number) =>
    ({
      id: `m${sequence}`,
      timestamp: Date.now(),
      data: { id: `m${sequence}`, conversationId: 'c1', text: '', sequence },
      moveToDelayed: async () => { state.delayed += 1; },
    }) as unknown as Job;
  return { processor, job, state };
}

test('the processor defers out-of-order work, then completes it in order', async () => {
  const { processor, job, state } = setup(0);
  await assert.rejects(processor.process(job(2)), DelayedError);
  await processor.process(job(1));
  await processor.process(job(2));
  assert.deepEqual(state.handled, ['m1', 'm2']);
  assert.equal(state.delayed, 1);
});

test('a failed handler does not advance the conversation', async () => {
  const { processor, job, state } = setup(0, true);
  await assert.rejects(processor.process(job(1)), /boom/);
  assert.equal(state.completed, 0);
});
