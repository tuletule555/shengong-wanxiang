import type { ConsortState, FxRecord, GameState, NpcState, PregnancyState } from '@/types/game';
import { ensureEmperorBond, readEmperorBond, imperialContact, imperialBreach } from './emperorBond';
import { currentTurn, isActiveConsort } from './actionLimits';
import { masks } from './appearances';
import { addMaskCrack, applyFx, getMaskMods } from './formulas';
import { conceptionChance } from './startingBalance';
import { setVitalHealth } from './vitals';

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

export function createConsortState(): ConsortState {
  return {
    summoned: false, source: '', bribed: false, frontRowTablet: false,
    emperorPublicLoc: '', emperorPublicTurn: -1, emperorPublicHinted: false, publicEncounterTurn: -1,
    incenseBoost: false, avoidConceive: false,
    lastEmpMonth: -99, yangxinBribed: false, audienceTurn: -1, audienceResolvedTurn: -1, attendedTurn: -1,
    quietUntilTurn: 0, romanceChapters: [], reportedDirt: []
  };
}

/** 新秀入宫前 3 个月保护期（第 1 年 3–5 月，且位分在贵人及以下） */
export function isNewbieGracePeriod(state: GameState): boolean {
  return state.year === 1 && state.month >= 3 && state.month <= 5 && state.pc.rankIdx <= 2;
}

export function matchesEmperor(state: GameState, gender = state.pc.gender): boolean {
  if(state.emp.deceased)return false;
  const orientation = state.emp.orientation;
  return orientation === 'both' || orientation === 'unset' || orientation === gender;
}

export function audienceBlock(state: GameState): string {
  if(state.terminal || state.pc.health<=0)return '本世已无法再赴御前。';
  if(state.emp.health<=0)return '龙体危重，此时暂停通传。';
  if(state.emp.deceased)return '国丧期间不再通传召寝。';
  if (state.pc.rankIdx >= 8) return '尊为太后或女帝，已无须按妃嫔礼制通传。';
  if (state.crisis.active) return '危机期间须经当前御前大案求见。';
  if (state.consort.audienceTurn === currentTurn(state)) return '本旬已递过牌，下旬再求见。';
  return '';
}

function canAttend(state: GameState, turn: number): boolean {
  return !state.terminal && !state.crisis.active && state.pc.rankIdx < 8 && !state.emp.deceased && state.pc.health > 0 && state.emp.health > 0 && state.pc.age >= 18 && state.emp.age >= 18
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
  if (state.emp.deceased || turn < state.consort.quietUntilTurn || state.crisis.active) return 0;
  const base = courtshipByTemperament[state.emp.persId] ?? 52;
  const ageFactor = clamp(1 - (state.emp.age - 40) * 0.018, 0.34, 1.12);
  const tyrannyFactor = 1 - state.emp.tyranny * 0.005;
  const month = Math.floor(turn / 3) % 12 + 1;
  const festivalFactor = [1, 2, 8].includes(month) ? 1.14 : 1;
  const weakenedFactor = (state.coup.empWeakened ? 0.7 : 1) * clamp(state.emp.health / 750, 0.2, 1)
    * (1.1 - state.emp.reserve / 500);
  return clamp(base * ageFactor * tyrannyFactor * festivalFactor * weakenedFactor, 0, 93);
}

function tabletWeight(s: GameState, p: GameState['pc']) {
  const taste = s.emp.taste / 100;
  const appeal = p.beauty * taste + p.talent * (1 - taste);
  return clamp(18 + p.favor * 0.068 + appeal * 0.019 + p.rankIdx * 2 - p.suspicion * 0.043, 5, 125);
}

function competitors(s: GameState) {
  if (readEmperorBond(s).exclusive === 'active') return [];
  return s.npcs.flatMap(n => {
    const p = s.court.actors[n.id]?.profile;
    if (!isActiveConsort(s, n, true) || n.age < 18 || !matchesEmperor(s, p?.gender ?? n.gender ?? 'female')) return [];
    return [{ npc: n, weight: p ? tabletWeight(s, p) * (p.health < 300 ? 0.5 : 1) : 46 }];
  });
}

function tabletShare(state: GameState, others = competitors(state)) {
  const pc = state.pc;
  let weight = tabletWeight(state, pc);
  if (isNewbieGracePeriod(state)) weight += 22;
  if (state.consort.frontRowTablet) weight += 110;
  if (state.consort.bribed) weight += 65;
  if (state.consort.incenseBoost) weight += 8;
  if (state.servants.some(s => !s.deceased && s.id === 'sv_fuan' && s.loyalty >= 60)) weight += 6;
  if (state.emp.persId === 'emp_obsessive' && pc.favor >= 750) weight *= 1.55;
  const bond=readEmperorBond(state),trust=state.relationships.emperor?.trust??0;
  if(trust>=6&&bond.breaches===0)weight+=state.emp.persId==='emp_obsessive'?16:6;
  if(state.emp.persId==='emp_playboy'&&currentTurn(state)-bond.lastMeaningful>12)weight*=0.8;
  weight = Math.max(1, weight + getMaskMods(state).tablet);
  return weight / (weight + others.reduce((sum, row) => sum + row.weight, 0));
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
  const previous = state.court.actors[consort.tabletId ?? ''];
  if (previous?.status === 'active') previous.profile.favor = Math.min(1000, previous.profile.favor + 4);
  const interest = imperialInterest(state, turn);
  const eligible = canAttend(state, turn);
  const others = competitors(state);
  const share = eligible ? tabletShare(state, others) : 0;
  const callsSomeone = state.emp.age >= 18 && (eligible || others.length > 0) && interest > 0 && rng() * 100 < interest;
  const summoned = callsSomeone && share > 0 && rng() < share;
  consort.tabletReply = '';
  consort.tabletId = summoned ? 'pc' : '';
  let line = summoned ? '翻了你的牌子' : '御前静养，未翻牌';
  if (callsSomeone) {
    quietAfterSummoning(state, turn, rng);
    if (!summoned && others.length) {
      let roll = rng() * others.reduce((sum, entry) => sum + entry.weight, 0);
      const chosen = (others.find(row => (roll -= row.weight) < 0) ?? others[0]).npc;
      consort.tabletId = chosen.id;
      line = '翻了' + chosen.title + '·' + chosen.name + '的牌子';
    }
  }
  const strain = callsSomeone ? -14 : 6;
  setVitalHealth(state,'emperor',state.emp.health <= 0 ? 0 : clamp(state.emp.health + strain - Number(state.emp.age > 55), 0, state.emp.persId === 'emp_weak' ? 630 : 955));
  consort.summoned = summoned;
  consort.source = summoned ? '敬事房翻牌' : '';
  consort.bribed = false;
  consort.frontRowTablet = false;
  consort.incenseBoost = false;
  consort.yangxinBribed = false;
  recordTablet(state, line);
  return { summoned, toast: callsSomeone ? '敬事房传旨 · ' + line : undefined };
}

export function recordTablet(s: GameState, line: string) {
  const stamp = s.year + '年' + s.month + '月' + ['上','中','下'][s.xun] + '旬';
  const history = s.consort.tabletHistory ?? [];
  if (history[0]?.startsWith(stamp + ' · ')) history[0] += '。' + line;
  else history.unshift(stamp + ' · ' + line);
  s.consort.tabletHistory = history.slice(0, 12);
}

export function tabletRival(s: GameState) {
  const c = s.consort;
  if (s.pc.health <= 0 || c.tabletReply || c.summoned || s.terminal || s.crisis.active || s.pc.rankIdx >= 8) return;
  return competitors(s).find(row => row.npc.id === c.tabletId)?.npc;
}

export function answerTablet(s: GameState, move: 'music' | 'petition' | 'cover', rng = Math.random) {
  const n = tabletRival(s);
  if (!n || s.ap < 1) return '本旬没有可办的差事，或行动点不足。';
  if (move !== 'cover' && !canAttend(s, currentTurn(s))) return '今上无意召你伴寝，仍可替人解围。';
  const c = s.consort;
  const p = s.court.actors[n.id]?.profile;
  s.ap--;
  if (move === 'cover') {
    n.bond = Math.min(1000, n.bond + 18);
    n.hostility = Math.max(0, n.hostility - 30);
    n.unlocked = true;
    c.tabletReply = '你替' + n.name + '拦下问话的宫人，对方记下了这份人情。';
  } else {
    const music = move === 'music';
    const skill = music ? s.pc.talent : s.pc.cunning;
    const suited = music ? s.emp.persId === 'emp_literary' : s.emp.persId === 'emp_miser';
    const mask = s.pc.maskCrack < 85 ? masks[s.pc.maskId] : undefined;
    const chance = clamp(34 + (skill - (p?.cunning ?? 480)) * 0.035 +
      (s.pc.favor - (p?.favor ?? 400)) * 0.04 + ((p?.health ?? 600) < 350 ? 12 : 0) - s.pc.suspicion * 0.035 -
      s.emp.reserve * 0.13 + (suited ? 15 : 0) + (mask?.intercept ?? 0) +
      (music ? 100 - s.emp.taste : s.emp.taste) * 0.12 - (s.emp.persId === 'emp_suspicious' ? 12 : 0), 4, 82);
    const won = rng() * 100 < chance;
    const seen = rng() * 100 < clamp(22 + (p?.cunning ?? 400) * 0.04 + n.hostility * 0.025 +
      (won ? 22 : 0) + (music ? 8 : -6) - s.pc.cunning * 0.03, 8, 98);
    addMaskCrack(s, mask?.cost ?? 10, '半途截驾');
    if (seen) {
      n.hostility = Math.min(1000, n.hostility + (won ? 130 : 70));
      n.bond = Math.max(0, n.bond - 30);
      if (n.hostility >= 420) n.allied = false;
    }
    applyFx(s, { suspicion: (won ? 1 : 4) + (seen ? 3 : 0), favor: won ? 0 : -3 });
    if (won) {
      c.summoned = true;
      c.source = '半途截驾';
      c.tabletId = 'pc';
    }
    c.tabletReply = (won ? '御辇转向你的寝殿，可奉召伴驾。' : '御辇未停，圣上已生疑。') +
      (seen ? n.name + '察觉是你安排，记下了这笔账。' : '暂未走漏风声。');
  }
  recordTablet(s, c.tabletReply);
  return c.tabletReply;
}

export type AudienceReply = 'tea' | 'counsel' | 'family';

export function offerAudienceStay(state: GameState, reply: AudienceReply, rng: () => number = Math.random): boolean {
  const turn = currentTurn(state);
  if (state.consort.audienceTurn !== turn || state.consort.audienceResolvedTurn === turn) return false;
  state.consort.audienceResolvedTurn = turn;
  if (state.consort.summoned || state.consort.tabletId && state.consort.tabletId !== 'pc' || !canAttend(state, turn)) return false;
  const interest = imperialInterest(state, turn);
  const pc = state.pc;
  const affinity = clamp(0.13 + pc.favor * 0.0006 + pc.beauty * 0.0002
    + (reply === 'tea' ? 0.1 : 0) + (reply === 'counsel' && state.emp.persId === 'emp_literary' ? 0.1 : 0)
    - pc.suspicion * 0.0006 - (reply === 'family' ? 0.16 : 0) - (pc.health < 350 ? 0.17 : 0), 0, 0.82);
  if (interest <= 0 || rng() * 100 >= interest * affinity) return false;
  state.consort.summoned = true;
  state.consort.source = '御前留宿';
  state.consort.tabletId = 'pc';
  recordTablet(state, '御前留你伴驾');
  quietAfterSummoning(state, turn, rng);
  return true;
}

export function offerHomeStay(state: GameState, rng = Math.random) {
  const visit=state.homeVisit;
  if(!visit||visit.turn!==currentTurn(state)||visit.status!=='settled'||visit.stayChecked)return false;
  visit.stayChecked=true;
  if(visit.kind==='care'||visit.kind==='inspection'||state.pc.health<400||
    state.consort.tabletId||!canAttend(state,currentTurn(state)))return false;
  const rate=imperialInterest(state,currentTurn(state))*
    clamp(0.12+state.pc.favor*0.0003-state.pc.suspicion*0.0004,0,0.44);
  if(rng()*100>=rate)return false;
  state.consort.summoned=true;state.consort.source='御驾留宿';state.consort.tabletId='pc';
  recordTablet(state,'御驾临幸翠微宫，留宿之旨已下');
  quietAfterSummoning(state,currentTurn(state),rng);
  return true;
}

export function resolveConsortStay(state: GameState, rng: () => number = Math.random) {
  if (consortBlock(state)) return null;
  const source = ['御前留宿','御驾留宿'].includes(state.consort.source) ? state.consort.source : '奉召侍寝';
  const month = state.year * 12 + state.month;
  const repeatedThisMonth = month === state.consort.lastEmpMonth;
  state.consort.attendedTurn = currentTurn(state);
  state.consort.lastEmpMonth = month;
  state.consort.summoned = false;
  state.consort.source = '';

  const fx: FxRecord = {
    favor: Math.max(1, 5 - (state.pc.favor >= 750 ? 2 : 0) - (repeatedThisMonth ? 2 : 0)),
    prestige: repeatedThisMonth ? 0 : 2,
    mood: 4
  };
  imperialContact(state);
  if (state.pc.gender === 'female' && !state.pregnancy.active && !state.consort.avoidConceive) {
    const tea = state.items.find((item) => item.id === 'med_fertility_tea' && item.qty > 0);
    if (tea) tea.qty--;
    const chance = conceptionChance(state.pc.age,state.emp.age,state.pc.health,0.08+state.pc.health*.0002+(tea?.16:0));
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
  if (!isActiveConsort(state, npc) || state.emp.deceased || ensureEmperorBond(state).petition) return null;
  const actor = state.court.actors[npc.id];
  const fact = state.court.facts.find((entry) => entry.actor === npc.id && (entry.kind === 'attack' || entry.hostile) &&
    state.court.playerEvidence.includes(entry.id) && !state.court.usedEvidence.includes(entry.id));
  const unusedDirt = npc.dirtHeld && !state.consort.reportedDirt.includes(npc.id);
  const evidence = !!fact || !!unusedDirt;
  const emperorPenalty = state.emp.persId === 'emp_suspicious' ? (evidence ? 0 : 18) :
    state.emp.persId === 'emp_kind' && !evidence ? 9 : 0;
  const rate = clamp(36 + state.pc.cunning * 0.043 - state.pc.suspicion * 0.027
    - (actor?.profile.favor ?? npc.bond) * 0.024 + (evidence ? 29 : 0)
    - emperorPenalty - (throughEunuch ? 10 : 0), 5, evidence ? 88 : 62);
  if (fact) state.court.usedEvidence.push(fact.id);
  else if (unusedDirt) state.consort.reportedDirt.push(npc.id);
  const hit = rng() * 100 < rate;
  const deliberates = ['emp_suspicious','emp_kind','emp_disguised','emp_fierce','emp_miser','emp_filial'].includes(state.emp.persId);
  if (!evidence) imperialBreach(state, '在御前指摘他人却未能提供可核实的实据。');
  imperialContact(state);
  if (deliberates) {
    const tones: Record<string,string> = {
      emp_suspicious:'御前分别传问经手人，核验原件。',
      emp_kind:'御前先听双方陈述，再区分责任与牵连。',
      emp_disguised:'材料密封交查，未在席间提前透露追查对象。',
      emp_fierce:'御前先令看守涉事材料，限三旬核实，不即刻定罪。',
      emp_miser:'御前先追查款物流向与实际损失。',
      emp_filial:'御前将家礼与公议分开，请有司据实回话。'
    };
    const tone=tones[state.emp.persId];
    const procedure=state.emp.persId==='emp_kind'?'mercy':state.emp.persId==='emp_fierce'?'decision':
      state.emp.persId==='emp_miser'?'accounts':state.emp.persId==='emp_filial'?'family':
      state.emp.persId==='emp_disguised'?'discretion':'evidence';
    const duration=procedure==='discretion'?6:procedure==='decision'?1:3;
    const verified=hit&&(!['mercy','evidence','discretion'].includes(procedure)||evidence);
    ensureEmperorBond(state).petition={target:npc.id,due:currentTurn(state)+duration,hit:verified,evidence,
      loss:procedure==='mercy'?70:evidence?100:50,tone,procedure};
    return { hit:false, pending:true, message:tone+duration+'旬后回报。', fx:{} as FxRecord };
  }
  if (hit) {
    const loss = evidence ? 100 : 50;
    if (actor) {
      actor.profile.favor = Math.max(0, actor.profile.favor - loss);
      actor.profile.suspicion = Math.min(1000, actor.profile.suspicion + (evidence ? 70 : 30));
    }
    npc.bond = Math.max(0, npc.bond - loss);
    npc.hostility = Math.min(1000, npc.hostility + (evidence ? 90 : 140));
  }
  const fx: FxRecord = hit
    ? { suspicion: evidence ? 1 : 3 }
    : { suspicion: evidence ? 4 : 9, favor: evidence ? -1 : -3 };
  return { hit, fx };
}

/** 后期「御前举荐」资格门槛：新人不可用，须晋至嫔位及以上且得宠有威望 */
export function recommendAtCourtBlock(state: GameState): string {
  if (state.terminal || state.crisis.active || state.pc.rankIdx >= 8) return '眼下不宜在御前举荐。';
  if (state.emp.deceased || state.emp.health <= 0) return '御前暂停政务与举荐。';
  if (state.pc.rankIdx < 4) return '须晋至「嫔」位及以上方可于御前举荐他人（新人尚无举荐之权）。';
  if (state.pc.favor < 420) return `须圣宠达到 420 方有御前举荐之资（当前 ${state.pc.favor}）。`;
  if (state.pc.prestige < 300) return `须威望达到 300 方能服众举荐（当前 ${state.pc.prestige}）。`;
  if (state.pc.suspicion >= 450) return '近日御前忌惮过重，此时举荐恐惹圣上疑心。';
  return '';
}

export function recommendAtCourt(
  state: GameState,
  kind: 'consort' | 'official',
  targetId: string,
  rng: () => number = Math.random
): { ok: boolean; hit: boolean; message: string; fx: FxRecord } {
  const block = recommendAtCourtBlock(state);
  if (block) return { ok: false, hit: false, message: block, fx: {} };

  imperialContact(state);

  if (kind === 'consort') {
    const npc = state.npcs.find((n) => n.id === targetId && isActiveConsort(state, n) && n.unlocked);
    if (!npc) return { ok: false, hit: false, message: '请选择在宫且已结识的妃嫔。', fx: {} };
    if (npc.bond < 450 || npc.hostility >= 350) {
      return { ok: false, hit: false, message: `须与${npc.name}交好（好感 ≥ 450 且敌意 < 350）才宜举荐。`, fx: {} };
    }
    const rate = clamp(
      52 + state.pc.prestige * 0.03 + state.pc.favor * 0.025 - state.pc.suspicion * 0.04 + (state.pc.rankIdx - 4) * 5,
      25,
      92
    );
    const hit = rng() * 100 < rate;
    if (hit) {
      npc.bond = Math.min(1000, npc.bond + 65);
      npc.hostility = Math.max(0, npc.hostility - 45);
      const actor = state.court.actors[npc.id];
      if (actor) actor.profile.favor = Math.min(1000, actor.profile.favor + 45);
      return {
        ok: true,
        hit: true,
        message: `你在御前美言举荐「${npc.name}」，圣上颔首嘉许你的大度！${npc.name}好感大涨并获圣眷（威望提升 · 圣宠提升）。`,
        fx: { prestige: 4, favor: 2, suspicion: -2 }
      };
    }
    npc.bond = Math.min(1000, npc.bond + 20);
    return {
      ok: true,
      hit: false,
      message: `圣上淡然听过你对「${npc.name}」的举荐，未即刻施恩；${npc.name}仍记下了你这份提携之意。`,
      fx: { prestige: 1, suspicion: 2 }
    };
  }

  const official = state.courtOfficials.find((o) => o.id === targetId && !o.deceased && o.career?.status !== 'dismissed');
  if (!official) return { ok: false, hit: false, message: '请选择在任的前朝朝臣。', fx: {} };
  if (official.bond < 450) {
    return { ok: false, hit: false, message: `须与${official.name}交情达到 450 才宜向御前举荐。`, fx: {} };
  }
  const rate = clamp(
    44 + state.pc.prestige * 0.032 + state.pc.cunning * 0.02 - state.pc.suspicion * 0.05 + (state.pc.rankIdx - 4) * 5
      - (state.emp.persId === 'emp_suspicious' ? 12 : 0),
    18,
    88
  );
  const hit = rng() * 100 < rate;
  if (hit) {
    official.bond = Math.min(1000, official.bond + 60);
    official.power = Math.min(100, official.power + 5);
    return {
      ok: true,
      hit: true,
      message: `你顺势在御前举荐${official.title}「${official.name}」堪当重任，圣上采纳！其朝堂权势提升、交情大涨（家族势力提升 · 威望提升）。`,
      fx: { family: 4, prestige: 3, suspicion: 3 }
    };
  }
  official.bond = Math.min(1000, official.bond + 18);
  return {
    ok: true,
    hit: false,
    message: `圣上提醒后宫不宜过问前朝任免，未采纳对「${official.name}」的举荐（忌惮微升）。`,
    fx: { suspicion: 5 }
  };
}
