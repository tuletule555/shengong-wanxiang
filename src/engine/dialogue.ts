import type { GameState } from '@/types/game';
import { worldText } from './worldIdentity';

export function drawDialogue(state: GameState, key: string, lines: readonly string[], rng = Math.random): string | undefined {
  if (!lines.length) return;
  const used = state.dialogueHistory[key] ?? [];
  const unseen = lines.filter((line) => !used.includes(line));
  const pool = unseen.length > 0 ? unseen : lines.filter((line) => line !== used.at(-1));
  const line = pool[Math.floor(rng() * pool.length)] ?? lines[0];
  state.dialogueHistory[key] = unseen.length ? [...used, line] : [line];
  return worldText(state,line);
}
