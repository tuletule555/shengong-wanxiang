import type { GameState } from '@/types/game';
import { applyFx, getMaskMods } from './formulas';
import { currentTurn } from './actionLimits';
import { addChronicle } from './stateFactory';
import { isLiving } from './vitals';

export function startPlayerPoison(state: GameState, culprit: string, rng = Math.random) {
  if (state.playerPoison || state.terminal || state.pc.health <= 0) return false;
  const loyalAttendant = state.servants.some((servant) =>
    servant.id === 'sv_bitao' && isLiving(state,servant.id) && servant.loyalty >= 65 && !servant.bribedBy);
  const noticeChance = 0.12 + (getMaskMods(state).poisonShield ? 0.23 : 0) + (loyalAttendant ? 0.3 : 0);
  if (rng() < noticeChance) {
    addChronicle(state, '贴身宫人看出膳食有异，先换下了这一席。', '膳房异动');
    return false;
  }
  state.playerPoison = { culprit, nextTurn: currentTurn(state) + 1, stage: 1, diagnosed: false };
  applyFx(state, { health: -10, mood: -4 });
  addChronicle(state, '膳后突感眩晕，素日的补养方也不见起色。宜尽快请太医验看。', '无端起病');
  return true;
}

export function progressPlayerPoison(state: GameState): string | undefined {
  const poison = state.playerPoison;
  if (!poison || currentTurn(state) < poison.nextTurn) return;
  poison.nextTurn = currentTurn(state) + 1;
  const damage = [0, 14, 22, 34][poison.stage] ?? 38;
  poison.stage++;
  applyFx(state, { health: -damage });
  if (state.pc.health <= 0) return '旧病猝然转重，原是他宫暗害所致。太医院赶到时，翠微宫的灯已经熄了。';
}

export function treatPlayerPoison(state: GameState, strong: boolean) {
  const poison = state.playerPoison;
  if (!poison) return false;
  poison.diagnosed = true;
  if (strong || poison.stage <= 2) {
    state.playerPoison = null;
    addChronicle(state, '太医院复验旧膳，将用过的药盏与脉案一同留档。', '暗疾得解');
  } else {
    poison.stage = 2;
    poison.nextTurn = currentTurn(state) + 2;
  }
  return true;
}
