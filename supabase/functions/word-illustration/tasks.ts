import type { IllustrationResult } from '../../../shared/wordIllustration.ts';

export interface ProviderTask { id: string; label: string }
/** Controlled metadata only: never store/log response bodies, prompts or credentials. */
export class ProviderFailure extends Error {
  constructor(public stage: 'classification' | 'submission', public status: number, public code = 'http_error', public model?: string) {
    super('word illustration provider failed');
  }
}
export type ProviderResult = Exclude<IllustrationResult, { status: 'pending' }> |
  { status: 'pending'; retryAfterMs: number; task: ProviderTask };
export function isProviderTask(value: unknown): value is ProviderTask {
  if (!value || typeof value !== 'object') return false;
  const task = value as ProviderTask;
  return typeof task.id === 'string' && /^[a-zA-Z0-9_-]{1,200}$/.test(task.id) && typeof task.label === 'string' && !!task.label.trim() && task.label.length <= 80;
}
