import type { GameState, NpcState } from '@/types/game';
import { characterAccess } from './worldIdentity';
import { isLiving } from './vitals';
import { courtTurn as currentTurn } from './courtPlan';

export { currentTurn };

export function actionOnCooldown(state: GameState, key: string): boolean {
  return (state.actionReadyTurns[key] ?? -1) > currentTurn(state);
}

export function lockAction(state: GameState, key: string, turns: number) {
  const now = currentTurn(state);
  for (const [action, ready] of Object.entries(state.actionReadyTurns)) {
    if (ready <= now) delete state.actionReadyTurns[action];
  }
  state.actionReadyTurns[key] = now + turns;
}

function isPresent(state: GameState, npc: NpcState): boolean {
  if (!isLiving(state,npc.id) || !characterAccess(state,npc.id)) return false;
  const actor = state.court.actors[npc.id];
  return (!actor || ((actor.status === 'active'||actor.status==='retired') && actor.profile.health > 0))
    && (npc.id !== 'queen' || state.queenState.holderNpcId === 'queen' || !!actor && actor.profile.rankIdx < 7);
}

export function canSocializeWithNpc(state: GameState, npc: NpcState): boolean {
  return npc.id !== 'emperor' && npc.group !== 'servant' && npc.unlocked && isPresent(state, npc);
}

export function isActiveConsort(state: GameState, npc: NpcState, includeUnknown = false): boolean {
  return (includeUnknown || npc.unlocked) && isPresent(state, npc) &&
    state.court.actors[npc.id]?.status!=='retired' &&
    (npc.group === 'harem' || npc.id === 'rom_concubine' || npc.id === state.queenState.holderNpcId);
}
