import { PROMO_RULES } from '@/data/items';
import { canBackCourt } from './officialStatus';
import type { DraftCandidate, GameState } from '@/types/game';
import { applyFx } from './formulas';

const RANK = { noble: 2, palaceHead: 3, consort: 4, imperialConsort: 6, empress: 7 };

export function vacateThrone(state: GameState) {
  if (state.queenState.holderNpcId === 'pc' && state.pc.rankIdx === RANK.empress) {
    state.pc.rankIdx = RANK.imperialConsort;
    state.pc.monthsInRank = 0;
    state.pc.merit = false;
  }
  state.queenState = { status: 'vacant', holderNpcId: '', holderName: '中宫空悬', vacantMonths: 0 };
}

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
  return state.courtOfficials.some((official) => canBackCourt(official) && official.bond >= 650);
}

export function deposeQueenBlock(state: GameState) {
  if (state.queenState.status !== 'active') return '中宫当前已经空悬。';
  if (state.queenState.holderNpcId === 'pc') return '你已是中宫皇后，凤印在握。';
  if (state.pc.rankIdx < RANK.imperialConsort) return '晋升至皇贵妃后，才可发起废后议案。';
  if (!hasCourtAlly(state)) return '须有至少一位交情达到 650 的朝臣支持，才可联名参劾。';
  return '';
}

export function seniorRankSupport(state: GameState) {
  const friends = state.npcs.filter(n => n.unlocked && n.bond >= 700 && n.hostility < 300 &&
    n.id !== 'emperor' && (!state.court.actors[n.id] || state.court.actors[n.id].status === 'active')).length;
  const officials = state.courtOfficials.filter(o => canBackCourt(o) && o.bond >= 650).length;
  const backing = friends + officials + Number(state.pc.popularity >= 700);
  if (state.pc.rankIdx === 4 && backing < 1) return '晋贵妃须有一份助力';
  if (state.pc.rankIdx === 5 && backing < 3) return '晋皇贵妃须有三份助力（已有' + backing + '份）';
  return '';
}

export function promotionRequirements(state: GameState) {
  const rule = PROMO_RULES[state.pc.rankIdx + 1];
  if (!rule) return null;
  const heirs = Math.min(2, state.children.length);
  const support = state.courtOfficials.some(o => o.perkKey === 'prestige' && canBackCourt(o) && o.bond >= 650);
  return {
    months: rule.months,
    favor: rule.favor - heirs * 30,
    prestige: rule.prestige - heirs * 20 - Number(support) * 40 - Number(!!state.pc.merit) * 40
  };
}

export function empressSelectionBlock(state: GameState) {
  if (state.crisis.active) return '御前大案未结，暂缓立后。';
  if (state.queenState.status !== 'vacant') return '中宫空悬时才可参加立后大议。';
  if (state.pc.rankIdx !== 6 || state.pc.monthsInRank < 12) return '须任皇贵妃满十二个月，才可参加立后大议。';
  if (state.pc.prestige < 900) return '威望达到 900 后，才可参加立后大议。';
  return '';
}

export function coupBlock(state: GameState) {
  const missing = [];
  if (state.pc.military < 600) missing.push(`兵权 ${state.pc.military}/600`);
  if (state.pc.popularity < 500) missing.push(`民望 ${state.pc.popularity}/500`);
  return missing.length ? '发动宫变条件不足 · ' + missing.join(' · ') : '';
}
