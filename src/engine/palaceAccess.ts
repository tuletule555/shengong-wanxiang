import type { DraftCandidate, GameState } from '@/types/game';
import { applyFx } from './formulas';

const RANK = { noble: 2, palaceHead: 3, consort: 4, imperialConsort: 6, empress: 7 };

export function canUseHerbGarden(state: GameState) {
  return state.pc.rankIdx >= RANK.noble;
}

export function canManagePalace(state: GameState) {
  return state.pc.rankIdx >= RANK.palaceHead;
}

export function canPetitionCourt(state: GameState) {
  return state.pc.rankIdx >= RANK.consort;
}

export function isCourtDraftMonth(state: GameState) {
  return state.year >= 3 && state.year % 3 === 0 && state.month === 3;
}

export function isCourtDraftActive(state: GameState) {
  return isCourtDraftMonth(state) && state.triggeredFixedEvents.includes(`fy_y${state.year}_m3`);
}

export function courtDraftBlock(state: GameState) {
  if (!canPetitionCourt(state)) return '晋升至妃位后才可在大选秀期间参与掌眼。';
  if (!isCourtDraftActive(state)) return '三年一度的大选秀在第三、六、九年等年份的三月举行，殿选开始后才能掌眼。';
  return '';
}

export function courtDraftVerdictBlock(state: GameState) {
  return courtDraftBlock(state) ||
    (state.pc.rankIdx !== RANK.empress || state.queenState.status !== 'active' || state.queenState.holderNpcId !== 'pc'
      ? '妃位及以上可掌眼，留牌子或撂牌子由执掌凤印的中宫皇后裁定。'
      : '');
}

export function judgeCourtCandidate(state: GameState, id: string, verdict: '留牌子' | '撂牌子') {
  const block = courtDraftVerdictBlock(state);
  if (block) return { ok: false, message: block };
  const candidate = state.courtCandidates.find((entry) => entry.id === id);
  if (!candidate || candidate.status !== '待定') return { ok: false, message: '这位秀女的牌子已裁定，不能重复裁决。' };
  candidate.status = verdict;
  applyFx(state, { prestige: 4, family: verdict === '留牌子' ? 4 : 0 });
  return { ok: true, message: `已裁定秀女「${candidate.name}」——【${verdict}】` };
}

export function resetCourtCandidates(candidates: DraftCandidate[]) {
  for (const candidate of candidates) candidate.status = '待定';
}

export function hasCourtAlly(state: GameState) {
  return state.courtOfficials.some((official) => official.bond >= 65);
}

export function deposeQueenBlock(state: GameState) {
  if (state.queenState.status !== 'active') return '中宫当前已经空悬。';
  if (state.queenState.holderNpcId === 'pc') return '你已是中宫皇后，凤印在握。';
  if (state.pc.rankIdx < RANK.imperialConsort) return '晋升至皇贵妃后，才可发起废后议案。';
  if (!hasCourtAlly(state)) return '须有至少一位交情达到 65 的朝臣支持，才可联名参劾。';
  return '';
}

export function empressSelectionBlock(state: GameState) {
  if (state.queenState.status !== 'vacant') return '中宫空悬时才可参加立后大议。';
  if (state.pc.prestige < 90) return '威望达到 90 后，才可参加立后大议。';
  return '';
}

export function coupBlock(state: GameState) {
  const missing = [];
  if (state.pc.military < 60) missing.push(`兵权 ${state.pc.military}/60`);
  if (state.pc.popularity < 50) missing.push(`民望 ${state.pc.popularity}/50`);
  return missing.length ? '发动宫变条件不足 · ' + missing.join(' · ') : '';
}
