import type { CrisisActionKind, CrisisState, GameState } from '@/types/game';
import { canBackCourt } from './officialStatus';
import { canSocializeWithNpc, currentTurn, isActiveConsort } from './actionLimits';
import { applyFx } from './formulas';
import { isLiving } from './vitals';
import { hasActiveRetainer } from './wealthSinks';

const cap = (v: number) => Math.max(0, Math.min(100, Math.round(v)));
const actions: CrisisActionKind[] = [
  'review_records',
  'debate',
  'counter_dirt',
  'bribe_note',
  'call_backer',
  'concede',
  'buy_dossier',
  'buy_witness'
];

export function createCrisisState(): CrisisState {
  return { active: false, title: '', day: 1, maxDays: 3, lastStartedTurn: -999, rivalYear: 0, used: [], actedDay: 0, warning: null };
}

export function canStartRivalCrisis(s: GameState): boolean {
  return !s.crisis.active && s.crisis.rivalYear !== s.year && currentTurn(s) - s.crisis.lastStartedTurn >= 18 && s.pc.rankIdx < 8;
}

export function ensureCrisisDossier(s: GameState) {
  const c = s.crisis;
  if (!c.dossier) {
    const source = c.source ?? 'rival';
    const info = {
      rival: [40, '告发人的口供已递至御前，尚须与原件、行止相互核对。'],
      suspicion: [20, '御前质疑近期往来。猜忌本身不能替代成案证据。'],
      affair: [36, '私下往来的风声与口供已流传，尚不足仅凭传言断定私通。'],
      pregnancy: [78, '脉案日期与御前承恩记录出现冲突，原始记载须当庭核验。'],
      coup: [88, '禁中兵符与往来记录已封存，谋逆重案须逐项核对。']
    } as const;
    const [evidence, allegation] = info[source];
    c.dossier = {
      id: `${s.court.id}:${c.lastStartedTurn}:${source}`,
      evidence,
      allegation,
      reviewed: false,
      argued: false,
      admitted: c.used.includes('concede'),
      savedAp: Math.max(0, Math.min(s.maxAp, s.ap)),
      entries: []
    };
  }
  return c.dossier;
}

export function startCrisis(s: GameState, source: NonNullable<CrisisState['source']>, title: string, pressure: number, accuserId?: string) {
  const c = s.crisis;
  if (c.active || s.terminal || s.pc.health <= 0) return false;
  if (source === 'rival' && !canStartRivalCrisis(s)) return false;
  if ((source === 'suspicion' || source === 'affair') && currentTurn(s) - c.lastStartedTurn < 18) return false;
  if (source === 'pregnancy' && c.source === 'affair' && currentTurn(s) - c.lastStartedTurn < 9) return false;
  const guardBuffer = hasActiveRetainer(s, 'shadow_guard') ? 8 : 0;
  Object.assign(c, {
    active: true,
    source,
    title,
    pressure: cap(pressure - guardBuffer),
    day: 1,
    maxDays: 3,
    accuserId,
    lastStartedTurn: currentTurn(s),
    rivalYear: source === 'rival' ? s.year : c.rivalYear,
    used: [],
    actedDay: 0,
    warning: null,
    dossier: undefined
  });
  ensureCrisisDossier(s);
  // One hearing action per day; the ordinary xun budget is returned unchanged.
  s.ap = 1;
  return true;
}

export function crisisEvidence(s: GameState) {
  const accuser = s.crisis.accuserId;
  if (!accuser) return undefined;
  const fact = s.court.facts.find(
    (f) =>
      f.actor === accuser &&
      f.target === 'pc' &&
      (f.kind === 'attack' || f.hostile) &&
      f.turn >= s.crisis.lastStartedTurn - 18 &&
      s.court.playerEvidence.includes(f.id) &&
      !s.court.usedEvidence.includes(f.id)
  );
  if (fact) return { fact };
  const npc = s.npcs.find((n) => n.id === accuser && isActiveConsort(s, n) && n.dirtHeld && !s.consort.reportedDirt.includes(n.id));
  return npc ? { npc } : undefined;
}

export function crisisBacker(s: GameState) {
  const serious = s.crisis.source === 'coup' || s.crisis.source === 'pregnancy';
  const npc = s.npcs.find(
    (n) => ['dowager', 'queen', 'lu'].includes(n.id) && n.id !== s.crisis.accuserId && canSocializeWithNpc(s, n) && n.hostility < 300 && n.bond >= (serious ? 850 : 720)
  );
  return npc ?? s.courtOfficials.find((o) => o.id !== s.crisis.accuserId && canBackCourt(o) && isLiving(s, o.id) && o.bond >= (serious ? 880 : 780));
}

const severeJudge = (s: GameState) => ['emp_suspicious', 'emp_disguised', 'emp_fierce', 'emp_obsessive'].includes(s.emp.persId);
const fairJudge = (s: GameState) => ['emp_kind', 'emp_literary', 'emp_ascetic'].includes(s.emp.persId);

export function crisisActionBlock(s: GameState, kind: CrisisActionKind): string {
  const c = s.crisis;
  if (!c.active || s.terminal || s.pc.health <= 0) return '当前没有可继续审理的案件。';
  if (!actions.includes(kind)) return '此策不在本案可用的应对之中。';
  if (c.used.includes(kind)) return '此策在本案中已经用过。';
  if (c.actedDay === c.day) return '今日已递过一次辩词，须等次日审理。';
  if (s.ap < 1) return '今日应对机会已用尽，须等次日开审。';
  if (kind === 'counter_dirt' && !crisisEvidence(s)) return '须有指向告发者的未用材料；无关人物的把柄不能拿来抵案。';
  if (kind === 'call_backer' && !crisisBacker(s)) return '没有未涉本案、肯出面作保的在位靠山。';
  if (kind === 'bribe_note' && s.pc.silver < 160 && !s.items.some((i) => i.id === 'scheme_confess_note' && i.qty > 0)) return '须有串供暗条或160两。';
  if (kind === 'concede' && s.pc.silver < 100) return '须备100两罚银。';
  if (kind === 'buy_dossier' && s.pc.silver < 1200) return '重金买通慎刑司调换卷宗须备 1,200 两。';
  if (kind === 'buy_witness' && s.pc.silver < 2000) return '重金悬赏买通证人倒戈指证须备 2,000 两。';
  return '';
}

// Same saved case, day and action give the same roll after reload.
function caseRoll(key: string) {
  let n = 2166136261;
  for (const x of key) n = Math.imul(n ^ x.charCodeAt(0), 16777619);
  return (n >>> 0) / 4294967296;
}

export function resolveCrisisAction(
  s: GameState,
  kind: CrisisActionKind,
  rng?: () => number
): { ok: boolean; resolved: boolean; message: string; sfx: 'reward' | 'warn' | 'drama' } {
  const block = crisisActionBlock(s, kind);
  if (block) return { ok: false, resolved: false, message: block, sfx: 'warn' };
  const c = s.crisis,
    d = ensureCrisisDossier(s),
    p = c.pressure ?? 76;
  const roll = rng ? rng() : caseRoll(d.id + ':' + c.day + ':' + kind);
  c.actedDay = c.day;
  c.used.push(kind);
  s.ap--;
  let change = 0,
    text = '',
    hit = true;
  if (kind === 'review_records') {
    d.reviewed = true;
    if (d.evidence >= 70) {
      change = -8;
      text = '原始记载已公开核验，日期与往来确有冲突。此举厘清案情，尚不能推翻记录；可争取从轻。';
    } else {
      d.evidence = cap(d.evidence - 18);
      change = -12;
      text = '原件与口供已逐项核对，传述中的矛盾被记入案卷。后续答辩可据此回应。';
    }
  } else if (kind === 'debate') {
    const rate = Math.max(
      12,
      Math.min(
        82,
        25 +
          s.pc.cunning * 0.035 +
          s.pc.talent * 0.017 +
          (s.pc.traitIds.includes('trait_silver_tongue') ? 9 : 0) +
          (d.reviewed ? 10 : 0) +
          (fairJudge(s) ? 6 : severeJudge(s) ? -8 : 0) -
          Math.max(0, p - 65) * 0.35
      )
    );
    hit = roll * 100 < rate;
    change = hit ? -19 : 10;
    if (hit) {
      d.argued = true;
      if (d.reviewed && d.evidence < 65) d.evidence = cap(d.evidence - 4);
    }
    text = hit ? '辩词回应了案中疑点，御前命记入案卷。' : '答辩未能解释关键疑点，御前驳回了辩词。';
  } else if (kind === 'counter_dirt') {
    const evidence = crisisEvidence(s)!;
    if (evidence.fact) {
      s.court.usedEvidence.push(evidence.fact.id);
      if (d.evidence >= 70) {
        change = -14;
        text = '暗害目证证明有人借机作局，御前命另查告发者。已核实的日期与记录仍须由你解释，不能据此抹去。';
      } else {
        change = -30;
        d.evidence = cap(d.evidence - 30);
        text = '你提交了告发者近期暗害本宫的原始目证，指控的可信度受到实质动摇。';
      }
    } else {
      s.consort.reportedDirt.push(evidence.npc!.id);
      change = -9;
      text = '告发者的旧私德被记下，御前仍令就本案答话。此类把柄只能损其清名，不能当作你的无罪证明。';
    }
  } else if (kind === 'bribe_note') {
    const note = s.items.find((i) => i.id === 'scheme_confess_note' && i.qty > 0);
    if (note) note.qty--;
    else s.pc.silver -= 160;
    const rate = Math.min(88, (note ? 72 : 38) + s.pc.cunning * 0.01 - (fairJudge(s) ? 18 : severeJudge(s) ? 9 : 0));
    hit = roll * 100 < rate;
    change = hit ? (note ? -20 : -14) : 13;
    if (!hit) {
      applyFx(s, { suspicion: 5 });
      d.evidence = cap(d.evidence + 8);
    }
    text = hit ? '口供暂缓上呈，获得一些周旋余地。已封存的原始记录仍在，不能靠打点抹去。' : '打点被察觉，新的往来记录反被收入案卷。';
  } else if (kind === 'buy_dossier') {
    s.pc.silver -= 1200;
    const rate = severeJudge(s) ? 74 : 84;
    hit = roll * 100 < rate;
    if (hit) {
      d.evidence = cap(d.evidence - 24);
      change = -24;
      text = '你暗掷 1,200 两重金买通慎刑司主簿，连夜调换了关键笔录与日期卷宗，案情大为缓和。';
    } else {
      change = 10;
      applyFx(s, { suspicion: 6 });
      text = '重金调换卷宗时险些被御史撞破，银两白费，圣上忌惮反增。';
    }
  } else if (kind === 'buy_witness') {
    s.pc.silver -= 2000;
    const rate = severeJudge(s) ? 84 : 92;
    hit = roll * 100 < rate;
    if (hit) {
      d.evidence = cap(d.evidence - 34);
      d.argued = true;
      change = -32;
      text = '你掷下 2,000 两悬赏，买通京城名医与关键证人当庭翻供指证幕后另有其人，满殿哗然！';
    } else {
      change = 8;
      applyFx(s, { suspicion: 8 });
      text = '所买证人临阵怯场漏了破绽，虽未牵出你，仍惹得御前不悦。';
    }
  } else if (kind === 'call_backer') {
    const backer = crisisBacker(s)!;
    backer.bond -= 60;
    change = severeJudge(s) ? -16 : -22;
    text = backer.name + '愿担名誉为你具保，请求审慎或从轻处理。作保不会更改已核实的证据。';
  } else {
    s.pc.silver -= 100;
    applyFx(s, { prestige: -6, favor: -4 });
    d.admitted = true;
    change = -19;
    text = '你承认一部分过失，缴纳罚银，请求从轻。已认下的责任会留在裁决中，不再按完全无罪收束。';
  }
  c.pressure = cap(p + change);
  d.entries.push({ day: c.day, text });
  return { ok: true, resolved: false, message: text + ' 当前压迫' + c.pressure + '%。', sfx: hit ? 'reward' : 'warn' };
}

export function crisisJudgment(s: GameState) {
  const d = ensureCrisisDossier(s),
    c = s.crisis;
  let pressure = cap(c.pressure ?? 77);
  if (d.evidence < 35) pressure = Math.min(pressure, 84);
  // A coherent rebuttal may clear a weak accusation. Rhetoric, money and
  // social standing cannot erase corroborated records or an admission.
  if (d.reviewed && d.argued && d.evidence <= 20 && !d.admitted && pressure < 50) pressure = Math.min(pressure, 28);
  if (d.evidence >= 70) pressure = Math.max(pressure, ['coup', 'pregnancy'].includes(c.source ?? '') ? 65 : 40);
  if (d.admitted) pressure = Math.max(pressure, 30);
  if (d.amnestyUsed) pressure = Math.min(pressure, 84);
  return { pressure, evidence: d.evidence, canCapital: d.evidence >= 70 && ['coup', 'pregnancy'].includes(c.source ?? '') };
}

export function crisisCaseSummary(s: GameState) {
  const d = ensureCrisisDossier(s);
  return {
    allegation: d.allegation,
    proof: d.evidence >= 70 ? '已有相互印证的记录' : d.evidence >= 35 ? '口供与线索待核' : '当前材料较弱，仍须据案回应',
    day: ['', '首日 · 核对案由', '次日 · 质证答辩', '末日 · 陈情候判'][s.crisis.day] ?? '候判',
    record: d.entries.at(-1)?.text ?? '尚未递呈本案应对。'
  };
}
