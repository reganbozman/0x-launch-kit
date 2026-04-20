import * as crypto from 'crypto';
import { PendingDeal } from '../pipeline/ingest';

const TTL_MS = 15 * 60 * 1000;

interface Entry {
  pending: PendingDeal;
  expiresAt: number;
}

const store = new Map<string, Entry>();

function sweep(): void {
  const now = Date.now();
  for (const [token, entry] of store) {
    if (entry.expiresAt <= now) store.delete(token);
  }
}

export function putPending(pending: PendingDeal): string {
  sweep();
  const token = crypto.randomBytes(6).toString('hex');
  store.set(token, { pending, expiresAt: Date.now() + TTL_MS });
  return token;
}

export function takePending(token: string): PendingDeal | null {
  sweep();
  const entry = store.get(token);
  if (!entry) return null;
  store.delete(token);
  return entry.pending;
}
