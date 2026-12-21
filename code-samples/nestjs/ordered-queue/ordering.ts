/**
 * Keeps messages of one conversation in order on a queue with many consumers.
 *
 * A pure function, so the rule can be tested without Redis or a clock.
 */
export type Decision =
  | { action: 'run'; gap: boolean }
  | { action: 'skip' }
  | { action: 'defer' };

export interface Position {
  /** 1-based position assigned when the message arrived. */
  sequence: number;
  /** Highest position already finished in this conversation. */
  completed: number;
  waitedMs: number;
  /** After this long, stop waiting for a message that may never finish. */
  maxWaitMs: number;
}

export function decide({ sequence, completed, waitedMs, maxWaitMs }: Position): Decision {
  if (sequence <= completed) return { action: 'skip' };
  if (sequence === completed + 1) return { action: 'run', gap: false };
  return waitedMs >= maxWaitMs ? { action: 'run', gap: true } : { action: 'defer' };
}
