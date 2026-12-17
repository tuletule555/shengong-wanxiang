import type { ConsortState, FxRecord, GameState, NpcState, PregnancyState } from '@/types/game';
import { currentTurn, isActiveConsort } from './actionLimits';
import { getMaskMods } from './formulas';

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

export function createConsortState(): ConsortState {
  return {
    summoned: false, source: '', bribed: false, incenseBoost: false, avoidConceive: false,
    lastEmpMonth: -99, yangxinBribed: false, audienceTurn: -1, audienceResolvedTurn: -1, attendedTurn: -1,
    quietUntilTurn: 0, romanceChapters: [], reportedDirt: []
  };
}

export function matchesEmperor(state: GameState, gender = state.pc.gender): boolean {
  const orientation = state.emp.orientation;
  return orientation === 'both' || orientation === 'unset' || orientation === gender;
}

export function audienceBlock(state: GameState): string {
  if (state.pc.rankIdx >= 8) return '尊为太后或女帝，已无须按妃嫔礼制通传。';
  if (state.crisis.active) return '危机期间须经当前御前大案求见。';
  if (state.consort.audienceTurn === currentTurn(state)) return '本旬已递过牌，下旬再求见。';
  return '';
}

function canAttend(state: GameState, turn: number): boolean {
  return !state.terminal && !state.crisis.active && state.pc.rankIdx < 8 && state.pc.health > 0 && state.pc.age >= 18 && state.emp.age >= 18
    && state.consort.attendedTurn !== turn && matchesEmperor(state);
}

export function consortBlock(state: GameState): string {
  if (state.pc.age < 18 || state.emp.age < 18) return '尚未成年，暂不召寝。';
  if (!matchesEmperor(state)) return '今上无意召你伴寝，仍可循礼求见。';
  if (state.consort.attendedTurn === currentTurn(state)) return '本旬已伴驾承恩。';
  if (!canAttend(state, currentTurn(state))) return '当前情形无法伴驾。';
  if (!state.consort.summoned) return '今旬未得召幸，可前往养心殿求见。';
  return '';
}

const courtshipByTemperament: Record<string, number> = {
  emp_ascetic: 9, emp_weak: 30, emp_suspicious: 43, emp_playboy: 91, emp_obsessive: 57,
  emp_kind: 62, emp_fierce: 46, emp_miser: 48, emp_literary: 61, emp_capricious: 63,
  emp_filial: 51, emp_disguised: 51
};

function imperialInterest(state: GameState, turn: number): number {
  if (turn < state.consort.quietUntilTurn || state.crisis.active) return 0;
  const base = courtshipByTemperament[state.emp.persId] ?? 52;
  const ageFactor = clamp(1 - (state.emp.age - 40) * 0.018, 0.34, 1.12);
  const tyrannyFactor = 1 - state.emp.tyranny * 0.005;
  const month = Math.floor(turn / 3) % 12 + 1;
  const festivalFactor = [1, 2, 8].includes(month) ? 1.14 : 1;
  const weakenedFactor = state.coup.empWeakened ? 0.7 : 1;
  return clamp(base * ageFactor * tyrannyFactor * festivalFactor * weakenedFactor, 0, 93);
}

function tabletWeight(favor: number, beauty: number, rank: number, suspicion: number) {
  return clamp(18 + favor * 0.68 + beauty * 0.19 + rank * 2 - suspicion * 0.43, 5, 125);
}

function tabletShare(state: GameState): number {
  const pc = state.pc;
  let weight = tabletWeight(pc.favor, pc.beauty, pc.rankIdx, pc.suspicion);
  if (state.consort.bribed) weight += 15;
  if (state.consort.incenseBoost) weight += 8;
  if (state.servants.some((servant) => servant.id === 'sv_fuan' && servant.loyalty >= 60)) weight += 6;
  if (state.emp.persId === 'emp_obsessive' && pc.favor >= 75) weight *= 1.55;
  weight = Math.max(1, weight + getMaskMods(state).tablet);

  let competition = 0;
  for (const npc of state.npcs.filter((person) => isActiveConsort(state, person, true))) {
    const profile = state.court.actors[npc.id]?.profile;
    if (!matchesEmperor(state, profile?.gender ?? 'female')) continue;
    competition += profile
      ? tabletWeight(profile.favor, profile.beauty, profile.rankIdx, profile.suspicion)
      : tabletWeight(npc.bond, 45, 3, 20);
  }
  return weight / (weight + competition);
}

export function calcGreenTabletRate(state: GameState, ahead = 0): number {
  const turn = currentTurn(state) + ahead;
  return canAttend(state, turn) ? imperialInterest(state, turn) * tabletShare(state) : 0;
}

function quietAfterSummoning(state: GameState, turn: number, rng: () => number) {
  const temper = state.emp.persId;
  const quiet = temper === 'emp_ascetic' ? 4 + Math.floor(rng() * 5) : temper === 'emp_weak' ? 2 :
    temper === 'emp_playboy' ? 0 : 1;
  state.consort.quietUntilTurn = turn + quiet + 1;
}

export function rollGreenTablet(state: GameState, rng: () => number = Math.random) {
  const consort = state.consort;
  const turn = currentTurn(state);
  const interest = imperialInterest(state, turn);
  const eligible = canAttend(state, turn);
  const share = eligible ? tabletShare(state) : 0;
  const hasOtherConsorts = state.npcs.some((npc) => isActiveConsort(state, npc, true) &&
    matchesEmperor(state, state.court.actors[npc.id]?.profile.gender ?? 'female'));
  const callsSomeone = (eligible || hasOtherConsorts) && interest > 0 && rng() * 100 < interest;
  const summoned = callsSomeone && share > 0 && rng() < share;
  if (callsSomeone) quietAfterSummoning(state, turn, rng);

  consort.summoned = summoned;
  consort.source = summoned ? '敬事房翻牌' : '';
  consort.bribed = false;
  consort.incenseBoost = false;
  consort.yangxinBribed = false;
  return { summoned, toast: summoned ? '敬事房传旨：圣上今旬翻了你的绿头牌，可前往寝殿承恩。' : undefined };
}

export type AudienceReply = 'tea' | 'counsel' | 'family';

export function offerAudienceStay(state: GameState, reply: AudienceReply, rng: () => number = Math.random): boolean {
  const turn = currentTurn(state);
  if (state.consort.audienceTurn !== turn || state.consort.audienceResolvedTurn === turn) return false;
  state.consort.audienceResolvedTurn = turn;
  if (state.consort.summoned || !canAttend(state, turn)) return false;
  const interest = imperialInterest(state, turn);
  const pc = state.pc;
  const affinity = clamp(0.13 + pc.favor * 0.006 + pc.beauty * 0.002
    + (reply === 'tea' ? 0.1 : 0) + (reply === 'counsel' && state.emp.persId === 'emp_literary' ? 0.1 : 0)
    - pc.suspicion * 0.006 - (reply === 'family' ? 0.16 : 0) - (pc.health < 35 ? 0.17 : 0), 0, 0.82);
  if (interest <= 0 || rng() * 100 >= interest * affinity) return false;
  state.consort.summoned = true;
  state.consort.source = '御前留宿';
  quietAfterSummoning(state, turn, rng);
  return true;
}

export function resolveConsortStay(state: GameState, rng: () => number = Math.random) {
  if (consortBlock(state)) return null;
  const source = state.consort.source === '御前留宿' ? '御前留宿' : '奉召侍寝';
  const month = state.year * 12 + state.month;
  const repeatedThisMonth = month === state.consort.lastEmpMonth;
  state.consort.attendedTurn = currentTurn(state);
  state.consort.lastEmpMonth = month;
  state.consort.summoned = false;
  state.consort.source = '';

  const fx: FxRecord = {
    favor: Math.max(1, 5 - (state.pc.favor >= 75 ? 2 : 0) - (repeatedThisMonth ? 2 : 0)),
    prestige: repeatedThisMonth ? 0 : 2,
    mood: 4
  };
  if (state.pc.gender === 'female' && !state.pregnancy.active && !state.consort.avoidConceive) {
    const tea = state.items.find((item) => item.id === 'med_fertility_tea' && item.qty > 0);
    if (tea) tea.qty--;
    const chance = clamp(0.08 + state.pc.health * 0.002 + (tea ? 0.16 : 0) - Math.max(0, state.emp.age - 42) * 0.004, 0.04, 0.45);
    if (rng() < chance) {
      const pregnancy: PregnancyState = {
        active: true, discovered: false, month: 0, protected: false, risk: 0, symptomHinted: false,
        isAffair: false, fatherName: state.emp.name, empCoverOk: true, poisoned: null
      };
      state.pregnancy = pregnancy;
    }
  }
  return { source, fx };
}

export function accuseConsort(state: GameState, npc: NpcState, throughEunuch: boolean, rng: () => number = Math.random) {
  if (!isActiveConsort(state, npc)) return null;
  const actor = state.court.actors[npc.id];
  const fact = state.court.facts.find((entry) => entry.actor === npc.id && (entry.kind === 'attack' || entry.hostile) &&
    state.court.playerEvidence.includes(entry.id) && !state.court.usedEvidence.includes(entry.id));
  const unusedDirt = npc.dirtHeld && !state.consort.reportedDirt.includes(npc.id);
  const evidence = !!fact || !!unusedDirt;
  const emperorPenalty = state.emp.persId === 'emp_suspicious' ? (evidence ? 0 : 18) :
    state.emp.persId === 'emp_kind' && !evidence ? 9 : 0;
  const rate = clamp(36 + state.pc.cunning * 0.43 - state.pc.suspicion * 0.27
    - (actor?.profile.favor ?? npc.bond) * 0.24 + (evidence ? 29 : 0)
    - emperorPenalty - (throughEunuch ? 10 : 0), 5, evidence ? 88 : 62);
  if (fact) state.court.usedEvidence.push(fact.id);
  else if (unusedDirt) state.consort.reportedDirt.push(npc.id);
  const hit = rng() * 100 < rate;
  if (hit) {
    const loss = evidence ? 10 : 5;
    if (actor) {
      actor.profile.favor = Math.max(0, actor.profile.favor - loss);
      actor.profile.suspicion = Math.min(100, actor.profile.suspicion + (evidence ? 7 : 3));
    }
    npc.bond = Math.max(0, npc.bond - loss);
    npc.hostility = Math.min(100, npc.hostility + (evidence ? 9 : 14));
  }
  const fx: FxRecord = hit
    ? { suspicion: evidence ? 1 : 3 }
    : { suspicion: evidence ? 4 : 9, favor: evidence ? -1 : -3 };
  return { hit, fx };
}
