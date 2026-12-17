import type { GameState, PcState } from '@/types/game';
import { MASKS } from '@/data/items';
import { courtTurn, rngFor } from './courtPlan';
import { isLiving, vitalHealth } from './vitals';

// 负值示弱，正值掩病。越接近破相，伪装越不可信。
export const masks: Record<string, { offset: number; intercept: number; cost: number }> = {
  mask_innocent: { offset: -430, intercept: -8, cost: 2 },
  mask_spoiled: { offset: 190, intercept: 7, cost: 10 },
  mask_pious: { offset: -280, intercept: -14, cost: 2 },
  mask_virtuous: { offset: 270, intercept: -10, cost: 6 },
  mask_clumsy: { offset: -210, intercept: -5, cost: 1 },
  mask_flirty: { offset: 380, intercept: 12, cost: 14 },
  mask_cold_scholar: { offset: 240, intercept: -6, cost: 4 },
  mask_obedient: { offset: -160, intercept: -9, cost: 1 }
};

export function maskWait(state: GameState, pc: PcState = state.pc) {
  return Math.max(0, (pc.lastMaskTurn ?? -36) + 36 - courtTurn(state));
}

export function changeMask(state: GameState, id: string, pc: PcState = state.pc) {
  if (state.terminal || state.crisis.active || maskWait(state, pc) || pc.maskId === id || !MASKS.some(m => m.id === id)) return false;
  pc.maskId = id;
  pc.lastMaskTurn = courtTurn(state);
  return true;
}

export function maskTrade(id: string) {
  const m = masks[id];
  return (m.offset < 0 ? '示弱' : '掩病') + ' · 截宠胜算' + (m.intercept > 0 ? '+' : '') + m.intercept + ' · 出手添破绽' + m.cost;
}

export function appearance(s: GameState, n: { id: string; age?: number; health?: number }) {
  if(!isLiving(s,n.id))return '已故';
  const a = s.court.actors[n.id];
  if (a?.status === 'dead' || s.npcs.some(person=>person.id===n.id&&person.deceased)||[...s.courtOfficials,...s.palaceServants,...s.servants].some(person=>person.id===n.id&&person.deceased)||[...s.children,...s.otherHeirs].some(person=>person.id===n.id&&person.deceased)) return '已故';
  const emperor = n.id === 'emperor';
  const p = a?.profile;
  const seed = s.court.id + ':' + n.id;
  const estimate = 690 + rngFor(seed)() * 260 - Math.max(0, (n.age ?? 30) - 40) * 5;
  const persisted=[...s.npcs,...s.courtOfficials,...s.children,...s.otherHeirs,...s.palaceServants,...s.servants].find(person=>person.id===n.id)?.health;
  const base = emperor ? s.emp.health : p?.health ?? persisted ?? n.health ?? vitalHealth(s,n.id) ?? estimate;
  const offset = emperor ? (s.emp.reserve - 40) * 4 : p && p.maskCrack < 85 ?
    (masks[p.maskId]?.offset ?? 0) * (1 - p.maskCrack / 85) : 0;
  const noise = Math.round(rngFor(seed + ':' + courtTurn(s))() * 60) - 30;
  const checked = s.storyHistory['pulse-' + n.id]?.turn === courtTurn(s);
  const value = Math.min(1000, Math.max(1, Math.round(base + offset + noise)));
  const orientation = { female: '倾心女子', male: '倾心男子', both: '男女皆宜', unset: '未明' };
  const hint = checked ? (base < 350 ? ' · 脉虚' : base < 650 ? ' · 脉弱' : ' · 脉稳') : '';
  return '表观健康 ' + value + hint + (n.id === 'emperor' || p ? '' : '（估）') + (emperor ? ' · 性向 ' + orientation[s.emp.orientation] : '');
}
