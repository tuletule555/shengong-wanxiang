import type { CrisisActionKind, CrisisState, GameState } from '@/types/game';
import { canBackCourt } from './officialStatus';
import { canSocializeWithNpc, currentTurn, isActiveConsort } from './actionLimits';
import { applyFx } from './formulas';
import { isLiving } from './vitals';

export function createCrisisState(): CrisisState {
  return { active: false, title: '', day: 1, maxDays: 3, lastStartedTurn: -999, rivalYear: 0,
    used: [], actedDay: 0, warning: null };
}

export function canStartRivalCrisis(state: GameState): boolean {
  return !state.crisis.active && state.crisis.rivalYear !== state.year &&
    currentTurn(state) - state.crisis.lastStartedTurn >= 18 && state.pc.rankIdx < 8;
}

export function startCrisis(state: GameState, source: NonNullable<CrisisState['source']>, title: string, pressure: number, accuserId?: string) {
  const crisis = state.crisis;
  if (crisis.active || state.terminal || state.pc.health <= 0) return false;
  if (source === 'rival' && !canStartRivalCrisis(state)) return false;
  if ((source === 'suspicion' || source === 'affair') && currentTurn(state) - crisis.lastStartedTurn < 18) return false;
  if (source === 'pregnancy' && crisis.source === 'affair' && currentTurn(state) - crisis.lastStartedTurn < 9) return false;
  Object.assign(crisis, {
    active: true, source, title, pressure, day: 1, maxDays: 3, accuserId, lastStartedTurn: currentTurn(state),
    rivalYear: source === 'rival' ? state.year : crisis.rivalYear, used: [], actedDay: 0, warning: null
  });
  return true;
}

export function crisisEvidence(state: GameState) {
  const accuser = state.crisis.accuserId;
  if (!accuser) return undefined;
  const fact = state.court.facts.find((entry) => entry.actor === accuser && entry.target === 'pc' &&
    (entry.kind === 'attack' || entry.hostile) && state.court.playerEvidence.includes(entry.id) && !state.court.usedEvidence.includes(entry.id));
  if (fact) return { fact };
  const npc = state.npcs.find((entry) => entry.id === accuser && isActiveConsort(state, entry) &&
    entry.dirtHeld && !state.consort.reportedDirt.includes(entry.id));
  return npc ? { npc } : undefined;
}

export function crisisBacker(state: GameState) {
  const serious = state.crisis.source === 'coup' || state.crisis.source === 'pregnancy';
  const backer = state.npcs.find((npc) => ['dowager', 'queen', 'lu'].includes(npc.id) && canSocializeWithNpc(state, npc) &&
    npc.hostility < 300 && npc.bond >= (serious ? 850 : 720));
  return backer ?? state.courtOfficials.find((official) => canBackCourt(official) && isLiving(state,official.id) && official.bond >= (serious ? 880 : 780));
}

export function crisisActionBlock(state: GameState, kind: CrisisActionKind): string {
  const crisis = state.crisis;
  if (!crisis.active) return '当前没有待审案件。';
  if (crisis.used.includes(kind)) return '此策在本案中已经用过。';
  if (crisis.actedDay === crisis.day) return '今日已递过一次辩词，须等次日审理。';
  if (kind === 'counter_dirt' && !crisisEvidence(state)) return '须有指向本案告发者的未用证据。';
  if (kind === 'call_backer' && !crisisBacker(state)) return '交情尚浅，无人肯出面作保。';
  if (kind === 'bribe_note' && state.pc.silver < 160 &&
    !state.items.some((item) => item.id === 'scheme_confess_note' && item.qty > 0)) return '须有串供暗条或 160 两。';
  if (kind === 'concede' && state.pc.silver < 100) return '须备 100 两罚银。';
  return '';
}

export function resolveCrisisAction(state: GameState, kind: CrisisActionKind, rng: () => number = Math.random):
  { ok: boolean; resolved: boolean; message: string; sfx: 'reward' | 'warn' | 'drama' } {
  const block = crisisActionBlock(state, kind);
  if (block || state.ap < 1) return { ok: false, resolved: false, message: block || '今日行动点不足。', sfx: 'warn' };
  const crisis = state.crisis;
  crisis.actedDay = crisis.day;
  crisis.used.push(kind);
  state.ap--;
  let change = 0;
  let message = '';
  let hit = true;
  const pressure = crisis.pressure ?? 76;
  if (kind === 'debate') {
    const rate = Math.min(76, 25 + state.pc.cunning * 0.035 + state.pc.talent * 0.017 +
      (state.pc.traitIds.includes('trait_silver_tongue') ? 9 : 0) - Math.max(0, pressure - 65) * 0.35);
    hit = rng() * 100 < rate;
    change = hit ? -19 : 10;
    message = hit ? '辩词切中案情。' : '辩词被御前驳回。';
  } else if (kind === 'counter_dirt') {
    const evidence = crisisEvidence(state)!;
    if (evidence.fact) state.court.usedEvidence.push(evidence.fact.id);
    if (evidence.npc) state.consort.reportedDirt.push(evidence.npc.id);
    change = -32;
    message = '你呈上与本案告发者有关的实证。';
  } else if (kind === 'bribe_note') {
    const note = state.items.find((item) => item.id === 'scheme_confess_note' && item.qty > 0);
    if (note) note.qty--;
    else state.pc.silver -= 160;
    hit = rng() * 100 < (note ? 78 : 42) + state.pc.cunning * 0.01;
    change = hit ? (note ? -23 : -16) : 11;
    message = hit ? '慎刑司复核了口供。' : '疏通走漏风声，反留下把柄。';
    if (!hit) applyFx(state, { suspicion: 5 });
  } else if (kind === 'call_backer') {
    const backer = crisisBacker(state)!;
    backer.bond -= 60;
    change = -25;
    message = backer.name + '在庭上替你作保。';
  } else {
    state.pc.silver -= 100;
    applyFx(state, { prestige: -6, favor: -4 });
    change = -19;
    message = '你认下一部分过失，缴银领罚。';
  }
  crisis.pressure = Math.max(0, Math.min(100, pressure + change));
  return { ok: true, resolved: false, message: message + '当前压迫 ' + crisis.pressure + '%。', sfx: hit ? 'reward' : 'warn' };
}
