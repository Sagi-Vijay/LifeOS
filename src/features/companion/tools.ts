import { dayNumber } from '../../data/domain.ts';
import type { CompanionContext } from './context';

export type ToolCall = { name: string; arguments: unknown };
export type ToolResult =
  | { ok: true; data: unknown }
  | { ok: false; error: 'unsupported-tool' | 'invalid-arguments' };

export function runCompanionTool(call: ToolCall, context: CompanionContext): ToolResult {
  if (call.name !== 'daily_counts' && call.name !== 'approved_memory') {
    return { ok: false, error: 'unsupported-tool' };
  }
  if (!call.arguments || typeof call.arguments !== 'object' || Array.isArray(call.arguments)) {
    return { ok: false, error: 'invalid-arguments' };
  }
  const args = call.arguments as Record<string, unknown>;
  if (call.name === 'daily_counts') {
    if (Object.keys(args).length !== 1 || typeof args.day !== 'string' || args.day !== context.day) {
      return { ok: false, error: 'invalid-arguments' };
    }
    try { dayNumber(args.day); } catch { return { ok: false, error: 'invalid-arguments' }; }
    return { ok: true, data: { day: context.day, activities: context.activities, goals: context.goals } };
  }
  if (Object.keys(args).length !== 1 || typeof args.limit !== 'number' ||
      !Number.isSafeInteger(args.limit) || args.limit < 1 || args.limit > 5) {
    return { ok: false, error: 'invalid-arguments' };
  }
  return { ok: true, data: context.memory.slice(0, args.limit) };
}

export interface LocalToolProvider {
  request(prompt: string, result?: ToolResult): Promise<unknown>;
}

export async function runLocalProvider(prompt: string, context: CompanionContext, provider: LocalToolProvider) {
  let result: ToolResult | undefined;
  for (let index = 0; index < 4; index++) {
    let raw: unknown;
    try { raw = await provider.request(prompt, result); } catch { return null; }
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
    const response = raw as Record<string, unknown>;
    if (response.type === 'answer' && typeof response.text === 'string') return response.text.trim().slice(0, 2000) || null;
    if (response.type !== 'tool' || !response.call || typeof response.call !== 'object' || Array.isArray(response.call)) return null;
    const call = response.call as Record<string, unknown>;
    if (typeof call.name !== 'string') return null;
    result = runCompanionTool({ name: call.name, arguments: call.arguments }, context);
    if (!result.ok) return null;
  }
  return null;
}
