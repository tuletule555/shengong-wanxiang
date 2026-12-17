import { ensureEmperorBond, tickEmperorBond } from './emperorBond';
import {
  buildClanCrisisTheater,
  checkTourReturn,
  createDefaultClanBacklash,
  createDefaultTourState,
  createDefaultTrendState,
  rollMonthlyTrend,
  shouldStartTour,
  shouldTriggerClanCrisis,
  startTourAndBuildDepartTheater
} from './palaceIntriguePlus';
import { progressLife, considerSeparation, lifeCycle } from './mortality';
import { ageWorldOneYear, setVitalHealth, vitalId, isLiving } from './vitals';
import { startingAbilities } from './startingBalance';
import { reviewCourtPersonnel } from './courtPersonnel';
import { rollHomeVisit } from './imperialHome';
import { recallExpiredOuting } from './outerAccess';
import { imperialVisit } from './imperialVisits';
import { successionOptions } from './succession';
import { dowagerAlive } from './worldIdentity';
import { adaptFixedEvent } from './worldEvents';
import { emptyPalaceLife } from './palaceLife';
import { actionOnCooldown, canSocializeWithNpc, currentTurn, isActiveConsort, lockAction } from './actionLimits';
import { canStartRivalCrisis, createCrisisState, startCrisis, ensureCrisisDossier, crisisJudgment } from './crisis';
export { resolveCrisisAction } from './crisis';
export type { CrisisActionKind } from '@/types/game';
import { rollPalaceOrientation } from './palaceBirths';
import { admitDraft, rngFor } from './courtPlan';
import { monthlyAllowance, accrueLoanInterest } from './economy';
import { settleRetainersQuarter } from './wealthSinks';
import { progressPlayerPoison } from './playerPoison';
import { createConsortState, rollGreenTablet } from './imperialAudience';
import { DOWAGER_PERSONALITIES, EMP_PERSONALITIES, EMPEROR_LOOKS, LOOKS } from '@/data/creation';
import { FIXED_ANNUAL_EVENTS, type FixedAnnualEventRuntime } from '@/data/events';
import { RANKS } from '@/data/items';
import { NPC_ACTIVITIES, NPC_SCHEDULES, NPCS_INIT } from '@/data/rosters';
import { pickContextualXunRumor } from '@/data/rumorBank';
import type { GameState, HeirState, PregnancyPoison, TheaterState } from '@/types/game';
import {
  applyFx,
  calcDeposeQueenChance,
  calcEmpressRace,
  getMaskMods,
  getOrientationLabel,
  rollChildOrientation
} from './formulas';
import { generateRandomEmpName, generateRandomEra, generateRandomPcName } from './names';
import { hasEndingItem, successionReady, trustedOfficials } from './endings';
import { relationshipEndings } from './relationships';
import { promotionRequirements, seniorRankSupport, vacateThrone, deposeQueenBlock, empressSelectionBlock, isCourtDraftMonth, resetCourtCandidates } from './palaceAccess';
import {
  addChronicle,
  deepClone,
  ensureImperialPolitics,
  ensureWorldRosters,
  getDefaultTyranny
} from './stateFactory';

export interface EdictNotification {
  title: string;
  lines: string[];
  seal: string;
  afterToast: string;
}

export interface AdvanceXunResult {
  toasts: string[];
  floats: string[];
  edict?: EdictNotification;
  triggerTyrantEvent?: boolean;
  triggerMiscarriageFrame?: { poison: PregnancyPoison | null; wasConcealed: boolean };
  autoSaveLabel?: string;
  tabletToast?: string;
  fixedEvent?: FixedAnnualEventRuntime;
  tourTheater?: TheaterState;
  clanCrisisTheater?: TheaterState;
  shouldTrySpecialEvent?: boolean;
  fatalEndingId?: string;
  fatalEndingNote?: string;
  sfx: 'advance' | 'reward' | 'warn';
}

export function moveNpcsBySchedule(
  state: GameState,
  rng: () => number = Math.random
): void {
  state.npcs.forEach((n) => {
    if(n.id === 'dowager' && !dowagerAlive(state))return;
    if (n.deceased || n.id === 'emperor' || state.court.actors[n.id]) return;
    const pool = NPC_SCHEDULES[n.id];
    if (!pool || !pool.length) return;
    const alt = pool.filter((l) => l !== n.loc);
    const chosenPool = alt.length && rng() < 0.78 ? alt : pool;
    n.loc = chosenPool[Math.floor(rng() * chosenPool.length)];
    n.activity = NPC_ACTIVITIES[Math.floor(rng() * NPC_ACTIVITIES.length)];
  });
  imperialVisit(state, rng);
  state.xunRumor = pickContextualXunRumor(state, rng);
}

export function driftNpcsSlightly(
  state: GameState,
  rng: () => number = Math.random
): void {
  const movers = state.npcs.filter((n) => !n.deceased && n.id !== 'emperor' && n.id !== 'maid_qingdai' && !state.court.actors[n.id]);
  if (!movers.length) return;
  const count = 4 + Math.floor(rng() * 2);
  for (let i = 0; i < count; i++) {
    const n = movers[Math.floor(rng() * movers.length)];
    const pool = NPC_SCHEDULES[n.id];
    if (!pool || !pool.length) continue;
    const alt = pool.filter((l) => l !== n.loc);
    if (alt.length) {
      n.loc = alt[Math.floor(rng() * alt.length)];
      n.activity = NPC_ACTIVITIES[Math.floor(rng() * NPC_ACTIVITIES.length)];
    }
  }
}

export function consumeAp(
  state: GameState,
  n = 1,
  rng: () => number = Math.random
): boolean {
  if(state.crisis.active)return false;
  if (state.ap < n) return false;
  state.ap -= n;
  driftNpcsSlightly(state, rng);
  return true;
}

export function growChildrenOneYear(
  state: GameState,
  rng: () => number = Math.random
): void {
  ensureWorldRosters(state);
  state.otherHeirs.filter(h=>!h.deceased && vitalId(state,h.id)===h.id).forEach((h) => {
    h.age = (h.age ?? 4) + 1;
    if (h.age >= 18 && (!h.orientation || h.orientation === 'unset')) h.orientation = rollPalaceOrientation(h.gender, rng);
    if (h.age >= 15 && h.sprite === 'child_boy') h.sprite = 'hero_m6';
    if (h.age >= 15 && h.sprite === 'child_girl') h.sprite = 'hero_f14';
  });
  state.children.filter(c=>!c.deceased).forEach((c) => {
    c.age = (c.age || 0) + 1;
    if (c.age >= 15 && (!c.orientation || c.orientation === 'unset')) {
      c.orientation = rollChildOrientation(c.gender, rng);
      state.chronicles.unshift({
        date: `${state.era}${state.year}年·${state.month}月`,
        title: `${c.title}${c.name}初长成`,
        detail: `年满十五，性情与情愫渐明（${getOrientationLabel(c)}）。`
      });
    }
    if(c.id.startsWith('adopt_')){
      const original=state.otherHeirs.find(h=>h.id===c.id.slice(6));if(original)original.age=c.age;
    }
  });
}

export function birthNewChild(
  state: GameState,
  realFatherName = '',
  rng: () => number = Math.random
): HeirState {
  const isBoy = rng() < 0.5;
  const idx = state.children.length + 1;
  const empFull = state.emp.name || '萧景琰';
  const twoCharSurnames = ['慕容', '宇文', '司马', '拓跋', '南宫', '上官', '欧阳', '独孤'];
  const royalSurname = twoCharSurnames.find((s) => empFull.startsWith(s)) || empFull[0] || '萧';
  const boyGiven = ['承泽', '承煦', '景明', '承曜', '承宇', '景澄', '承徽', '景淮', '承祚', '元启', '景瑞', '承乾', '昭明', '景宣'];
  const girlGiven = ['昭宁', '婉仪', '清嘉', '玉瑶', '明婳', '令仪', '柔嘉', '书瑶', '琼华', '安澜', '清晏', '瑶光', '徽音', '景宁'];
  const gPool = isBoy ? boyGiven : girlGiven;
  const name = royalSurname + gPool[(idx - 1 + Math.floor(rng() * gPool.length)) % gPool.length];
  const newChild: HeirState = {
    id: `c_${Date.now()}_${Math.floor(rng() * 1000)}`,
    name,
    title: isBoy ? `第${idx}皇子` : `第${idx}公主`,
    gender: isBoy ? 'male' : 'female',
    age: 0,
    birthYear: state.year,
    orientation: 'unset',
    health: 860,
    talent: 400,
    virtue: 600,
    recklessness: 12,
    ambition: 15,
    support: 280,
    nurseSafe: 90,
    titled: false,
    spouse: '', realFatherName: realFatherName || undefined
  };
  const cycle=lifeCycle(state);
  if(state.pc.health<350){
    cycle.records.pc={illness:2,frailty:cycle.records.pc?.frailty??0,lastTurn:currentTurn(state),warned:false};
    state.chronicles.unshift({date:state.era+state.year+'年·'+state.month+'月',title:'产后调养',detail:'产后体虚，太医院请尽快复诊。孩子已安置好，你自己的身体也须有人照料。'});
  }
  state.children.unshift(newChild);
  state.hasChildren = true;
  state.selectedChildId = newChild.id;
  return newChild;
}

export function processPregnancyMonth(
  state: GameState,
  isResting = false,
  rng: () => number = Math.random
): {
  toasts: string[];
  miscarriageFrame?: { poison: PregnancyPoison | null; wasConcealed: boolean };
} {
  const toasts: string[] = [];
  const p = state.pregnancy;
  if (!p.active) return { toasts };
  p.month++;

  // 怀胎期间政敌暗中下毒（寒麝香/红花汁）
  const rivals = state.npcs.filter((n) => isActiveConsort(state, n) && n.hostility >= 600);
  const poisProb = (isResting ? 0.06 : 0.12) * (getMaskMods(state).poisonShield ? 0.5 : 1);
  if (rivals.length && !p.poisoned && rng() < poisProb) {
    const culprit = rivals[Math.floor(rng() * rivals.length)];
    p.poisoned = {
      type: rng() < 0.5 ? '寒麝香' : '红花汁',
      culpritId: culprit.id,
      culpritName: culprit.name
    };
  }

  if (p.isAffair && !p.empCoverOk && p.month === 2) {
    toasts.push('暗孕已满两月，须尽快料理脉案，免得御前生疑。');
  }
  if (p.isAffair && !p.empCoverOk && p.month >= 3 && !p.hearingOpened &&
    startCrisis(state, 'pregnancy', '私通暗孕显怀 · 御前脉案对质', 86)) {
    p.discovered = true;
    p.hearingOpened = true;
    state.affair.risk = Math.min(100, state.affair.risk + 20);
    addChronicle(state, '脉案日期已有可查之据，御前召你当庭自辩。', '暗孕显怀');
    toasts.push('脉案日期穿帮，御前已正式传讯。');
  }

  if (!p.discovered) {
    // 隐瞒/暗孕阶段（前 2 月）
    const hiddenRisk = (p.poisoned ? 35 : 0) + (state.pc.health < 500 ? 15 : 0);
    if (hiddenRisk > 0 && rng() * 100 < hiddenRisk) {
      const pois = p.poisoned;
      state.pregnancy = {
        active: false,
        discovered: false,
        month: 0,
        protected: false,
        risk: 0,
        symptomHinted: false,
        isAffair: false,
        fatherName: '',
        empCoverOk: false,
        poisoned: null
      };
      state.pc.health = Math.max(100, state.pc.health - 120);
      state.pc.mood = Math.max(100, state.pc.mood - 120);
      state.chronicles.unshift({
        date: `${state.era}${state.year}年·${state.month}月`,
        title: pois ? `暗孕骤失 · 查出${pois.type}` : '暗孕未察 · 意外小产',
        detail: pois
          ? `未曾公开喜讯之际突发腹痛滑胎，事后查验余烬方知暗中遭投「${pois.type}」！`
          : '初孕未察且劳顿体虚，不慎滑胎小产。'
      });
      return { toasts, miscarriageFrame: { poison: pois, wasConcealed: true } };
    }

    if (p.month === 1 && !p.symptomHinted) {
      p.symptomHinted = true;
      toasts.push('你近来晨起微觉倦怠干呕、月信推迟，似有喜兆（可赴太医院诊脉确认）');
    }

    if (p.month >= 2 && (!p.isAffair || p.empCoverOk)) {
      p.discovered = true;
      state.chronicles.unshift({
        date: `${state.era}${state.year}年·${state.month}月`,
        title: '满两月诊出喜脉',
        detail: '太医请脉报喜，脉象滑利如珠，已开启十月护胎。'
      });
      toasts.push('太医报喜，正式开启十月护胎。');
    }
  } else {
    // 明面护胎期（2-10 月）
    const visRisk = (p.poisoned ? (p.protected ? 12 : 38) : 0) + (!p.protected && state.pc.health < 450 ? 18 : 0);
    if (visRisk > 0 && rng() * 100 < visRisk) {
      const pois = p.poisoned;
      state.pregnancy = {
        active: false,
        discovered: false,
        month: 0,
        protected: false,
        risk: 0,
        symptomHinted: false,
        isAffair: false,
        fatherName: '',
        empCoverOk: false,
        poisoned: null
      };
      state.pc.health = Math.max(100, state.pc.health - 100);
      state.pc.mood = Math.max(100, state.pc.mood - 150);
      state.chronicles.unshift({
        date: `${state.era}${state.year}年·${state.month}月`,
        title: pois ? `痛失龙裔 · 查出${pois.type}` : '胎象不稳 · 痛失龙裔',
        detail: pois
          ? `护胎期间突发滑胎，太医查验残香药渣发觉竟含「${pois.type}」，然真凶匿迹难辨！`
          : '未设安胎防护且玉体欠安，不幸滑胎小产。'
      });
      return { toasts, miscarriageFrame: { poison: pois, wasConcealed: false } };
    }
    if (p.month >= 10) {
      const wasAffair = p.isAffair;
      const fName = p.fatherName || '';
      const covered = p.empCoverOk;
      state.pregnancy = {
        active: false,
        discovered: false,
        month: 0,
        protected: false,
        risk: 0,
        symptomHinted: false,
        isAffair: false,
        fatherName: '',
        empCoverOk: false,
        poisoned: null
      };
      const nb = birthNewChild(state, wasAffair ? fName : '', rng);
      state.chronicles.unshift({
        date: `${state.era}${state.year}年·${state.month}月`,
        title: `喜诞${nb.title}${nb.name}`,
        detail: wasAffair
          ? `十月分娩母子平安（对外记为龙裔，真实生父隐秘：${fName}）。`
          : '十月怀胎一朝分娩，母子平安，新生皇嗣（0岁）已入「皇嗣」页。'
      });
      if (wasAffair && !covered) {
        state.affair.risk = Math.min(100, state.affair.risk + 35);
        toasts.push(`喜诞${nb.title} · ${nb.name}，但因受孕时日存疑，宫中流言骤起（私情败露风险+35%）！`);
      } else {
        toasts.push(`喜讯！喜诞${nb.title} · ${nb.name}（0岁），已开启「皇嗣」教养`);
      }
    }
  }
  return { toasts };
}

/**
 * 月度位分考核、暴君机制、宫人双向收买、人脉红利与仇恨反噬（纯 TS 零 DOM）
 * 修复原原型 rankIdx < 7 越界 Bug：常规晋升最高封顶 rankIdx = 6（皇贵妃），7（皇后）须经立后大议！
 */
export function checkMonthlyRankAndDanger(
  state: GameState,
  rng: () => number = Math.random
): {
  toasts: string[];
  floats: string[];
  edict?: EdictNotification;
  triggerTyrantEvent: boolean;
} {
  ensureImperialPolitics(state);
  ensureWorldRosters(state);
  const toasts: string[] = [];
  const floats: string[] = [];
  let edict: EdictNotification | undefined;
  let triggerTyrantEvent = false;

  state.pc.monthsInRank = (state.pc.monthsInRank || 0) + 1;
  if (state.queenState.status === 'vacant') {
    state.queenState.vacantMonths = (state.queenState.vacantMonths || 0) + 1;
  }

  // 修复 Off-by-one：rankIdx 0=答应..6=皇贵妃，常规考核仅在 rankIdx < 6 时触发，严禁自动升为 7=皇后
  if (state.pc.rankIdx < 6) {
    const rule = promotionRequirements(state);
    if (rule && !state.crisis.active && !seniorRankSupport(state)) {
      const childBonus = Math.min(2, state.children.filter(c=>!c.deceased&&c.health>0).length);
      const { favor, prestige, suspicion, monthsInRank } = state.pc;
      const qualified = suspicion < 550 && favor >= rule.favor && prestige >= rule.prestige;
      const regularPass = qualified && monthsInRank >= rule.months &&
        (rng() < 0.78 || monthsInRank >= rule.months + 2);
      const luckyBreakthrough = qualified && state.pc.rankIdx < 3 && monthsInRank >= rule.months - 2 &&
        monthsInRank < rule.months && suspicion < 300 && favor >= rule.favor + 100 &&
        prestige >= rule.prestige + 60 && rng() < 0.12;

      if (regularPass || luckyBreakthrough) {
        state.pc.rankIdx++;
        state.pc.monthsInRank = 0;
        state.pc.merit = false;
        const newTitle = RANKS[state.pc.rankIdx].name;
        const reasonTag = luckyBreakthrough ? '龙颜大悦·破格恩旨' : '礼部考核·名正言顺';
        state.chronicles.unshift({
          date: `${state.era}${state.year}年·${state.month}月`,
          title: `圣旨晋封（${reasonTag}）· 晋为${newTitle}`,
          detail: luckyBreakthrough
            ? `圣上龙颜大悦，不拘资历破格亲笔拟旨，晋封你为「${newTitle}」！`
            : `在位资历、圣宠与威望俱合礼制${childBonus ? '（母以子贵加权）' : ''}，礼部核准晋封「${newTitle}」。`
        });
        edict = {
          title: `圣旨晋封 · 册为${newTitle}`,
          lines: [
            '奉天承运皇帝，诏曰：',
            luckyBreakthrough
              ? `朕心甚悦，特不拘常格破例恩封！咨尔${state.pc.name}深得朕心，兹特晋封为【${newTitle}】，钦此——`
              : `咨尔${state.pc.name}，柔嘉维则，德容兼备，礼部核议俱贤。兹特晋封为【${newTitle}】，月例仪仗俱依新制，钦此——`
          ],
          seal: '皇帝之宝',
          afterToast: `恭贺晋封「${newTitle}」（${reasonTag}）！`
        };
      }
    }
  }

  // 暴君月度机制
  if (state.emp.tyranny >= 55 && !state.crisis.active && !actionOnCooldown(state, 'tyrant-event') && rng() < 0.16) {
    lockAction(state, 'tyrant-event', 6);
    if (
      state.emp.tyranny >= 72 &&
      state.queenState.status === 'active' &&
      state.queenState.holderNpcId === 'queen' &&
      state.year >= 2 &&
      rng() < 0.14
    ) {
      state.queenState = { status: 'vacant', holderName: '中宫空悬', holderNpcId: '', vacantMonths: 0 };
      const qNpc = state.npcs.find((n) => n.id === 'queen');
      if (qNpc) qNpc.title = '废后（帝后失和）';
      if (state.court.actors.queen) state.court.actors.queen.status = 'exiled';
      state.chronicles.unshift({
        date: `${state.era}${state.year}年·${state.month}月`,
        title: '【暴君废后】中宫凤位空悬！',
        detail: `${state.emp.name}暴戾性起，因前朝外戚之争震怒废黜中宫皇后！六宫震动，可前往「凤印 → 中宫与立后」角逐新后之位！`
      });
      toasts.push('惊变！暴君震怒废后，中宫空悬！快去「凤印」角逐立后！');
    } else {
      triggerTyrantEvent = true;
    }
  }

  // 双向收买机制
  const rivalPool = state.npcs.filter((n) => isActiveConsort(state, n) && !n.allied && (n.hostility ?? 0) >= 450);
  (state.servants || []).forEach((sv) => {
    if (!isLiving(state,sv.id)) return;
    if (sv.bribedBy) {
      state.pc.suspicion = Math.min(1000, (state.pc.suspicion ?? 0) + 70);
      state.chronicles.unshift({
        date: `${state.era}${state.year}年·${state.month}月`,
        title: '殿内异动 · 疑有内鬼泄密',
        detail: '你隐约察觉殿内日常起居与私下谋划频频走漏风声（疑心+70），恐有宫人已被他宫重金收买！快前往「宫人」查探甄别！'
      });
    } else if (rivalPool.length && (sv.loyalty < 65 || (sv.ambition || 0) >= 45)) {
      const bribeChance = (sv.loyalty < 45 ? 0.35 : 0.16) + ((sv.ambition || 0) >= 45 ? 0.12 : 0);
      if (rng() < bribeChance) {
        const buyer = rivalPool[Math.floor(rng() * rivalPool.length)];
        sv.bribedBy = buyer.name;
        sv.exposed = false;
      }
    }
  });

  // 好感度 >= 70 真实红利月度生效
  const bonusMsgs: string[] = [];
  state.npcs.forEach((n) => {
    if (!canSocializeWithNpc(state, n)) return;
    if ((n.bond ?? 0) >= 750 || n.allied) {
      if (n.id === 'queen') { state.pc.silver += 50; bonusMsgs.push('谢皇后照拂(+50两)'); }
      else if (n.id === 'wen') { const before=state.pc.health;setVitalHealth(state,'pc',before+12);if(state.pc.health>before)bonusMsgs.push('温太医照料(体质+'+(state.pc.health-before)+')'); }
      else if (n.id === 'rom_concubine') { state.pc.cunning = Math.min(1000, state.pc.cunning + 2); bonusMsgs.push('苏婉清递密报(心计提升)'); }
      else if (n.id === 'rom_minister') { state.pc.popularity = Math.min(1000, state.pc.popularity + 3); bonusMsgs.push('裴清晏清流美言(民望提升)'); }
      else if (n.id === 'rom_prince') {
        state.estate.auditRisk = Math.max(0, (state.estate.auditRisk || 0) - 5);
        state.pc.military = Math.min(1000, state.pc.military + 2);
        bonusMsgs.push('靖安王暗助(兵权提升/风险-5%)');
      }
      else if (n.id === 'rom_actor') { state.pc.suspicion = Math.max(0, state.pc.suspicion - 20); bonusMsgs.push('柳惊鸿平息流言(忌惮-20)'); }
      else if (n.id === 'lu') { state.pc.military = Math.min(1000, state.pc.military + 2); bonusMsgs.push('陆沉舟暗控禁军(兵权提升)'); }
    }
  });
  if ((state.servants || []).some((s) => s.id === 'sv_wanqing' && isLiving(state,s.id))) {
    state.pc.beauty = Math.min(1000, state.pc.beauty + 2);
    bonusMsgs.push('绣娘晚晴制新装(容貌提升)');
  }
  if (bonusMsgs.length) floats.push('人脉红利：' + bonusMsgs.slice(0, 3).join(' · '));

  if (state.emp.persId === 'emp_kind' && state.emp.tyranny > 0) state.emp.tyranny--;
  const haters = state.npcs.filter((npc) => isActiveConsort(state, npc) && npc.hostility >= 600);
  if (haters.length && !state.crisis.active && rng() < 0.15) {
    const foe = haters[Math.floor(rng() * haters.length)];
    const hasBitao = (state.servants || []).some((s) => s.id === 'sv_bitao' && isLiving(state,s.id));
    if (hasBitao && rng() < 0.45) {
      toasts.push(`膳房宫女碧桃及时识破了「${foe.name}」暗中克扣炭火与动手脚的伎俩，化险为夷！`);
    } else {
      state.pc.silver = Math.max(0, state.pc.silver - 30);
      state.pc.suspicion = Math.min(1000, state.pc.suspicion + 40);
      toasts.push(`暗遭使绊：「${foe.name}」（敌意${foe.hostility}）暗中克扣份例并散播闲话（银两-30，忌惮+40）`);
    }
  }

  // 低忠诚高野心宫人反噬预警
  const disloyal = (state.servants || []).find((s) => s.loyalty < 45 && s.ambition >= 60);
  if (disloyal && rng() < 0.35) {
    state.pc.suspicion = Math.min(1000, state.pc.suspicion + 50);
    toasts.push(`心腹生隙：宫人「${disloyal.name}」忠诚过低且野心勃勃，似向他宫漏了口风（忌惮+50，速去赏赐或敲打！）`);
  }

  if (!state.crisis.active) checkCrisisRisk(state, rng, toasts);

  return { toasts, floats, edict, triggerTyrantEvent };
}

function checkCrisisRisk(state: GameState, rng: () => number, toasts: string[]) {
  const turn = currentTurn(state);
  const suspects = state.npcs.filter((npc) => isActiveConsort(state, npc) && npc.hostility >= 850 &&
    state.court.actors[npc.id]?.evidence.includes('pc')).sort((a, b) => b.hostility - a.hostility);
  const accuser = canStartRivalCrisis(state) && state.pc.suspicion >= 550 &&
    (state.pc.favor <= 500 || state.pc.maskCrack >= 45) ? suspects[0] : undefined;
  const source = state.affair.risk >= 70 ? 'affair' : state.pc.suspicion >= 950 ? 'suspicion' : accuser ? 'rival' : null;
  const activeAccuser = source === 'rival' ? accuser : undefined;
  if (!source || turn - state.crisis.lastStartedTurn < 18 || state.pc.rankIdx >= 8) {
    state.crisis.warning = null;
    return;
  }
  const warning = state.crisis.warning;
  if (!warning || warning.source !== source || warning.accuserId !== activeAccuser?.id) {
    state.crisis.warning = { source, turn, accuserId: activeAccuser?.id };
    const tip = activeAccuser ? activeAccuser.name + '正收集对你不利的口供。可趁此收拢人心或降低御前疑心。' :
      source === 'affair' ? '私下往来的风声已经走漏。再让风险攀升，恐有人递状。' :
      '御前已命人核查你的近事。若忌惮持续过高，下月或将传讯。';
    addChronicle(state, tip, '御前风声');
    toasts.push(tip);
    return;
  }
  if (turn - warning.turn < 3) return;
  if (source === 'rival' && rng() >= 0.25) return;
  const title = activeAccuser ? activeAccuser.name + ' · 御前构陷' :
    source === 'affair' ? '私情走漏 · 御前对质' : '帝王猜忌 · 御前传讯';
  if (startCrisis(state, source, title, source === 'affair' ? 84 : 77, activeAccuser?.id)) {
    if (source === 'affair') state.affair.risk = Math.max(25, state.affair.risk - 35);
    addChronicle(state, '此前的口供与风声已汇成正式案件。', title);
    toasts.push(title + '，三日内须回应。');
  }
}

/** 结算立后大议（修复原原型 rankIdx = 8 越界 Bug：正确设为 rankIdx = 7 中宫皇后） */
export function settleEmpressSelection(
  state: GameState,
  extraPts = 0
): { winnerId: string; winnerName: string; edict?: EdictNotification; toast: string } {
  const block = empressSelectionBlock(state);
  if (block) return { winnerId: '', winnerName: '', toast: block };
  const race = calcEmpressRace(state);
  const pcEntry = race.candidates.find((c) => c.id === 'pc');
  if (pcEntry && extraPts) pcEntry.score += extraPts;
  race.candidates.sort((a, b) => b.score - a.score);
  const winner = race.candidates[0];

  if (winner.id === 'pc') {
    state.pc.rankIdx = 7; // 7 = 皇后
    state.pc.monthsInRank = 0;
    state.pc.merit = false;
    state.queenState = {
      status: 'active',
      holderName: `${state.pc.name}（中宫皇后）`,
      holderNpcId: 'pc',
      vacantMonths: 0
    };
    applyFx(state, { prestige: 18, favor: 10 });
    addChronicle(state, `中宫大议尘埃落定！圣上御笔亲诏，册立你为大周新任【中宫皇后】，执掌六宫凤印！`, '册立中宫皇后');
    return {
      winnerId: 'pc',
      winnerName: state.pc.name,
      edict: {
        title: '奉天承运 · 册立中宫皇后诏',
        lines: [
          '奉天承运皇帝，诏曰：',
          `中宫不可久虚。咨尔${state.pc.name}，淑慎性成，柔嘉维则，母仪堪表六宫，前朝慈宁俱赞其贤。兹特册立为【中宫皇后】，授金册金宝、执掌凤印，钦此——`
        ],
        seal: '受命于天',
        afterToast: '恭贺娘娘荣登中宫皇后！执掌六宫凤印！'
      },
      toast: '恭贺娘娘荣登中宫皇后！执掌六宫凤印！'
    };
  }

  const wName = winner.name.split('（')[0];
  state.queenState = {
    status: 'active',
    holderName: `${wName}（新任中宫皇后）`,
    holderNpcId: winner.id,
    vacantMonths: 0
  };
  const queen = state.court.actors[winner.id];
  if (queen) queen.profile.rankIdx = 7;
  const winnerNpc = state.npcs.find((n) => n.id === winner.id);
  if (winnerNpc) winnerNpc.title = '凤仪宫中宫';
  addChronicle(state, `立后廷议落定，由「${wName}」力压群芳荣登新任中宫皇后，六宫格局重塑。`, '立后廷议');
  return {
    winnerId: winner.id,
    winnerName: wName,
    toast: `立后大议结束，「${wName}」荣登新任中宫皇后！`
  };
}

export function attemptDeposeQueen(
  state: GameState,
  rng: () => number = Math.random
): { ok: boolean; success: boolean; toast: string } {
  ensureImperialPolitics(state);
  ensureWorldRosters(state);
  const block = deposeQueenBlock(state);
  if (block) return { ok: false, success: false, toast: block };
  if (!consumeAp(state, 1, rng)) {
    return { ok: false, success: false, toast: '本旬行动点已耗尽，请点击右上角推进至下一旬' };
  }
  lockAction(state,'depose-queen',12);
  const holderId = state.queenState.holderNpcId;
  const qNpc = state.npcs.find((n) => n.id === holderId);
  const chance = calcDeposeQueenChance(state);
  if (rng() * 100 < chance) {
    state.queenState = { status: 'vacant', holderName: '中宫空悬', holderNpcId: '', vacantMonths: 0 };
    if (qNpc) {
      qNpc.title = '废后（幽禁冷宫）';
      qNpc.hostility = 1000;
    }
    if (state.court.actors[holderId]) state.court.actors[holderId].status = 'exiled';
    applyFx(state, { prestige: 10, cunning: 6, ruthless: 8 });
    addChronicle(state, '联手前朝弹劾中宫实锤罪证，圣上震怒下旨废黜皇后、打入冷宫！中宫凤位正式空悬！', '弹劾废后');
    return {
      ok: true,
      success: true,
      toast: '大震动！中宫皇后被废打入冷宫，中宫空悬，可开启「立后大议」！'
    };
  }
  applyFx(state, { suspicion: 14, prestige: -6 });
  if (qNpc) qNpc.hostility = Math.min(1000, (qNpc.hostility ?? 400) + 250);
  return {
    ok: true,
    success: false,
    toast: '弹劾证据尚不足以扳倒中宫，反惹怒皇后与圣上（疑心+140）'
  };
}

export function getNextFixedEvent(state: GameState): FixedAnnualEventRuntime | null {
  const curScore = state.year * 12 + state.month;
  const pending = FIXED_ANNUAL_EVENTS.filter(
    (ev) => !(state.triggeredFixedEvents || []).includes(ev.id) && ev.year * 12 + ev.month >= curScore
  );
  return pending.length ? adaptFixedEvent(state,pending[0]) : null;
}

export function findPendingFixedEvent(state: GameState): FixedAnnualEventRuntime | null {
  if (!state.triggeredFixedEvents) state.triggeredFixedEvents = [];
  let ev = FIXED_ANNUAL_EVENTS.find(
    (e) => e.year === state.year && e.month === state.month && !state.triggeredFixedEvents.includes(e.id)
  );
  if (!ev && state.month === 10) {
    const id = state.year === 1 ? 'fy_y1_m10' : 'court-birthday-' + state.year;
    const birthday = FIXED_ANNUAL_EVENTS.find((event) => event.id === 'fy_y1_m10');
    if (birthday && !state.triggeredFixedEvents.includes(id)) {
      ev = { ...birthday, id, year: state.year, tag: '十月 · 萬壽', title: '万寿圣节 · 紫宸贺宴' };
    }
  }
  // 每隔 3 年（第 6、9、12 年 3 月）自动循环触发三年大选秀
  if (!ev && state.year >= 6 && isCourtDraftMonth(state)) {
    const dynId = `fy_y${state.year}_m3`;
    if (!state.triggeredFixedEvents.includes(dynId)) {
      const base = FIXED_ANNUAL_EVENTS.find((e) => e.id === 'fy_y3_m3');
      if (base) {
        ev = {
          ...base,
          id: dynId,
          tag: `三年循环大典 · 第${state.year}年三月`,
          title: `第${state.year}年 · 六宫三年大选秀`
        };
      }
    }
  }
  return ev ? adaptFixedEvent(state,ev) : null;
}

export function advanceXun(
  state: GameState,
  rng: () => number = Math.random
): AdvanceXunResult {
  const result: AdvanceXunResult = { toasts: [], floats: [], sfx: 'advance' };
  ensureEmperorBond(state);

  if (state.crisis.active) {
    const dossier=ensureCrisisDossier(state);
    state.crisis.day++;
    state.ap = 1;
    if (state.crisis.day > state.crisis.maxDays) {
      const {pressure,canCapital} = crisisJudgment(state);
      const crisisTitle = state.crisis.title;
      state.crisis.active = false;
      state.crisis.pressure = 0;
      state.ap=dossier.savedAp;

      if (pressure >= 65) {
        const amnesty = state.items.find((x) => x.id === 'rare_amnesty_plate' && x.qty > 0);
        if (amnesty && pressure >= 85) {
          amnesty.qty--;
          if(state.pc.rankIdx===7&&state.queenState.holderNpcId==='pc')vacateThrone(state);
          else if(state.pc.rankIdx>0){state.pc.rankIdx--;state.pc.monthsInRank=0;}
          state.pc.merit=false;
          applyFx(state, { prestige:-12,favor:-10 });
          addChronicle(state, `三日危机「${crisisTitle}」献出免死金牌保全性命，仍按原案降位留察；案卷不因金牌消失。`, '金牌减刑');
          dossier.verdict='金牌减刑 · 降位留察';
          result.toasts.push('免死金牌已用：保全性命，仍降位留察。');
          result.sfx = 'warn';
        } else if (pressure >= 93 && canCapital) {
          result.fatalEndingId = 'end_execution';
          result.fatalEndingNote = '三日审理终未扭转案势。廷议复核过罪名，赐下了最后一道圣旨。';
          dossier.verdict='重罪判决';
          result.sfx = 'warn';
        } else if (pressure >= 85 && (state.pc.rankIdx === 0 || state.crisis.source === 'coup')) {
          result.fatalEndingId = 'end_cold_palace';
          result.fatalEndingNote = `在「${crisisTitle}」三日对质中未能扭转劣势，最终罪名坐实被打入冷宫。`;
          dossier.verdict='削籍入冷宫';
          result.sfx = 'warn';
        } else {
          if (state.pc.rankIdx === 7 && state.queenState.holderNpcId === 'pc') vacateThrone(state);
          else if (state.pc.rankIdx > 0) {
            state.pc.rankIdx--;
            state.pc.monthsInRank = 0;
            state.pc.merit = false;
          }
          applyFx(state, { prestige: -12, favor: -10 });
          addChronicle(state, `三日危机「${crisisTitle}」应对不力，遭御前降位为「${RANKS[state.pc.rankIdx].name}」以儆效尤！`, '危机受罚');
          result.toasts.push(`危机压迫过高！遭御前重罚降为「${RANKS[state.pc.rankIdx].name}」（威望降低 · 圣宠降低）`);
          dossier.verdict='降位问责';
          result.sfx = 'warn';
        }
      } else if (pressure >= 30) {
        applyFx(state, { prestige: -4, favor: -5, suspicion: -8 });
        addChronicle(state, '重罪未立，但御前令暂避锋芒，贤名与恩眷均受损。', '御前留察');
        result.toasts.push('大罪未立，留宫察看（威望与圣宠受损）。');
        dossier.verdict=dossier.admitted?'认过从轻 · 留察':'罪证不足 · 留察';
      } else {
        applyFx(state, { suspicion: -12 });
        state.chronicles.unshift({
          date: `${state.era}${state.year}年·${state.month}月`,
          title: `化险为夷：${crisisTitle}`,
          detail: '历时三日贴身博弈，成功破局并恢复常规年轮。'
        });
        result.toasts.push(`危机「${crisisTitle}」已平稳化解，切回常规月度推进`);
        dossier.verdict='嫌疑洗清';
      }
      addChronicle(state,'裁决：'+dossier.verdict+'。'+dossier.entries.map(e=>'第'+e.day+'日：'+e.text).join(' '),'御前案卷 · '+crisisTitle);
    } else {
      state.crisis.pressure = Math.min(100, (state.crisis.pressure ?? 77) + (state.crisis.actedDay===state.crisis.day-1?5:9));
      result.toasts.push(
        `危机模式：进入第 ${state.crisis.day}/${state.crisis.maxDays} 日（当前压迫 ${state.crisis.pressure ?? 65}%，点击顶部红标可御前破局！）`
      );
    }
    return result;
  }

  state.ap = state.maxAp;
  state.xun = (state.xun + 1) as 0 | 1 | 2;
  if ((state.xun as number) > 2) {
    state.xun = 0;
    if (isCourtDraftMonth(state)) {
      const count = admitDraft(state);
      if (count) {
        const note = '本届有 ' + count + ' 位新人入宫，已分往各处安顿。';
        result.toasts.push(note);
        addChronicle(state, note, '春选落定');
      }
    }
    accrueLoanInterest(state);
    state.month++;
    const newYear = state.month > 12;
    if (newYear) {
      state.month = 1;
      state.year++;
      ageWorldOneYear(state);
      growChildrenOneYear(state, rng);
    }
    state.consort.avoidConceive = false;
    const { upkeep, sal } = monthlyAllowance(state.pc.rankIdx,state.pc.courtesyTitle);
    state.pc.silver += sal;
    if (state.month % 3 === 1) {
      const retainerLogs = settleRetainersQuarter(state);
      if (retainerLogs.length) result.toasts.push(...retainerLogs);
    }

    const pregRes = processPregnancyMonth(state, false, rng);
    result.toasts.push(...pregRes.toasts);
    if (pregRes.miscarriageFrame) result.triggerMiscarriageFrame = pregRes.miscarriageFrame;

    if (state.estate.debt >= 850 && state.estate.auditRisk >= 90) {
      result.fatalEndingId = 'end_prison_debt';
      result.fatalEndingNote = '债券与被查封的暗庄彼此勾连。月末结册，府尹封账，将你移交问审。';
      return result;
    }
    const monthlyRes = checkMonthlyRankAndDanger(state, rng);
    result.toasts.push(...monthlyRes.toasts);
    result.floats.push(...monthlyRes.floats);
    if (monthlyRes.edict) result.edict = monthlyRes.edict;
    if (monthlyRes.triggerTyrantEvent) result.triggerTyrantEvent = true;

    if (state.pc.health <= 0) {
      result.fatalEndingId = state.playerPoison ? 'end_murder' : 'end_natural';
      result.fatalEndingNote = state.playerPoison ? '暗毒转重，太医院终未能赶及。' : '长年深宫劳顿加之暗疾侵蚀，体质耗尽油尽灯枯，香消玉殒于翠微宫。';
      result.sfx = 'warn';
      return result;
    }

    const trendMsg = rollMonthlyTrend(state, rng);
    result.floats.push(trendMsg.split('：')[0]);
    const tourRet = checkTourReturn(state, rng);
    if (tourRet.theater) result.tourTheater = tourRet.theater;
    else if (tourRet.toast) result.toasts.push(tourRet.toast);
    if (!result.tourTheater) {
      const tourKind = shouldStartTour(state);
      if (tourKind) result.tourTheater = startTourAndBuildDepartTheater(state, tourKind, rng);
    }
    if (!result.tourTheater && shouldTriggerClanCrisis(state, rng)) {
      result.clanCrisisTheater = buildClanCrisisTheater(state);
    }
    if (state.settings.autoSave) {
      result.autoSaveLabel = `第${state.year}年${state.month}月自动存档`;
    }
    if (newYear) {
      result.floats.push(`岁序更新 · ${state.era}${state.year}年`);
    } else {
      result.floats.push(`月例入账 +${sal} 两${upkeep ? `（已扣宫务 ${upkeep} 两）` : ''}`);
    }
  }

  progressLife(state);
  considerSeparation(state);
  if(state.pc.health<=0){
    const murdered=state.lifeCycle?.plot?.kind==='separate'&&state.lifeCycle.plot.status==='completed';
    result.fatalEndingId=murdered||!!state.playerPoison?'end_murder':'end_natural';
    result.fatalEndingNote=murdered?'宫中赐药案终于未能翻回，旧脉案封入国史。':'病与年岁终至此刻。宫中旧物仍在，只是再无人应那声晨安。';
    return result;
  }
  const hadPoison = state.playerPoison && state.playerPoison.nextTurn <= currentTurn(state);
  reviewCourtPersonnel(state);
  const fatalPoison = progressPlayerPoison(state);
  if (fatalPoison) {
    result.fatalEndingId = 'end_murder';
    result.fatalEndingNote = fatalPoison;
    return result;
  }
  if (hadPoison) result.toasts.push('病势又重了一些，宜尽快赴太医院。');
  result.toasts.push(...tickEmperorBond(state));
  moveNpcsBySchedule(state, rng);
  const tablet = rollGreenTablet(state, rng);
  result.tabletToast = tablet.toast;
  rollHomeVisit(state, rngFor(state.court.id + ':home-roll:' + currentTurn(state)));
  if (recallExpiredOuting(state)) result.toasts.push('上月通行已到期，已回内廷。本月首次出宫请先在宫门验放。');
  if(!state.crisis.active)state.ap = state.maxAp;

  const fixedEv = findPendingFixedEvent(state);
  if (fixedEv) {
    result.fixedEvent = fixedEv;
  } else {
    result.shouldTrySpecialEvent = true;
  }

  return result;
}

export function evaluateQualifiedEndings(state: GameState): { id: string; note: string; npcId?: string }[] {
  const list: { id: string; note: string; npcId?: string }[] = [];
  const ownedShops = (state.estate.shops || []).filter((s) => s.owned && s.status !== 'closed').length;
  const dirtCount = state.npcs.filter((npc) => npc.dirtHeld && isActiveConsort(state, npc)).length;
  const yearsOfPractice = (prefix: string) => Object.keys(state.storyHistory).filter((key) => key.startsWith(prefix)).length;
  const poetryYears=new Set(Object.keys(state.storyHistory).filter(k=>k.startsWith('poetry-champion-')).map(k=>Number(k.slice(16))));
  for(const entry of state.chronicles.filter(e=>e.title==='飞花令夺魁')){
    const year=Number(entry.date.match(/(\d+)年/)?.[1]);if(Number.isFinite(year))poetryYears.add(year);
  }
  const yearsOfPoetry = poetryYears.size;
  const settledMonths = new Set(state.estate.ledger.filter((entry) => entry.text.includes('净结算'))
    .map((entry) => entry.date)).size;
  const dowager = dowagerAlive(state) ? state.npcs.find((n) => n.id === 'dowager') : undefined;
  const hasZither = (state.items.find((x) => x.id === 'rare_zither_score')?.qty || 0) > 0;
  const hasFakeDeath = (state.items.find((x) => x.id === 'anti_fakedeath')?.qty || 0) > 0;

  if (state.pc.rankIdx === 7 && state.queenState.holderNpcId === 'pc' && state.pc.monthsInRank >= 24 &&
    state.pc.prestige >= 950 && state.pc.suspicion <= 300 && trustedOfficials(state) >= 2) {
    list.push({ id: 'end_empress', note: '母仪天下六宫倾服，留下千古贤后美名。' });
  }
  if (ownedShops >= 4 && settledMonths >= 24 && state.estate.ledger.filter(e => /净结算 \+[1-9]/.test(e.text)).length >= 18 && state.pc.silver >= 15000 && state.estate.debt === 0 && state.estate.auditRisk <= 45) {
    list.push({ id: 'end_tycoon', note: '手握京城四大商号与巨万私银，名副其实的京城暗庄首富！' });
  }
  const witnesses = new Set(state.court.facts.filter(f => f.hostile && state.court.playerEvidence.includes(f.id) &&
    !state.court.usedEvidence.includes(f.id) && state.court.actors[f.actor]?.status === 'active').map(f => f.actor));
  if (dirtCount >= 4 && witnesses.size >= 3 && trustedOfficials(state) >= 2 && state.pc.cunning >= 950 && state.pc.prestige >= 800) {
    list.push({ id: 'end_shadow_broker', note: '满朝后宫皆有把柄落于你手，你不争后位却已成紫禁无冕之王。' });
  }
  if (state.pc.talent >= 980 && hasZither && state.pc.popularity >= 700 && yearsOfPoetry >= 3) {
    list.push({ id: 'end_master_poet', note: '一曲广陵与传世诗画名动天下，青史留名远胜一时恩宠。' });
  }
  if (state.pc.mood >= 900 && dowager && dowager.bond >= 850 && dowager.hostility < 200 && state.pc.suspicion <= 300 && yearsOfPractice('cining-vow-') >= 3) {
    list.push({ id: 'end_buddha', note: '看破紫禁城红尘纷争，于慈宁佛堂青灯古佛安然终老。' });
  }
  if (hasFakeDeath && hasEndingItem(state, 'rare_map_escape') && ownedShops >= 1 && state.estate.auditRisk <= 35 && state.pc.suspicion < 450 && state.pc.silver >= 3500) {
    list.push({ id: 'end_fakedeath', note: '巧服龟息假死丸金蝉脱壳，携宫外巨资独美江湖！' });
  }
  if (successionReady(state) && state.pc.prestige >= 900) {
    list.push({ id: 'end_dowager_peace', note: '所出皇嗣稳承大统，你尊荣晋封圣母皇太后，颐养天年。' });
  }
  list.push(...successionOptions(state));
  for (const ending of relationshipEndings(state)) {
    list.push(ending);
  }
  return list;
}

export interface DynastyDeduction {
  pcFallen: boolean;
  canPcBeDowager: boolean;
  mySons: HeirState[];
  deducedPrince: {
    id: string;
    name: string;
    age: number;
    source: 'pc' | 'other' | 'clan';
    score: number;
    motherName: string;
    motherNpcId: string;
    motherSprite: string;
    sonObj?: HeirState;
  };
  deducedDowager: {
    name: string;
    sprite: string;
    persId: string;
    reason: string;
  };
}

/** 二周目真实王朝推演（修复 fallenEndings 结局 ID 错配 & randomEmpName 未定义 Bug） */
export function deduceNextDynasty(
  state: GameState,
  rng: () => number = Math.random
): DynastyDeduction {
  ensureWorldRosters(state);
  ensureImperialPolitics(state);

  const fallenEndings = [
    'end_cold_palace',
    'end_execution',
    'end_poison',
    'end_murder',
    'end_tunnel',
    'end_prison_debt'
  ];
  const pcFallen = fallenEndings.includes(state.lastEndingId) || state.pc.health <= 100;
  const mySons = (state.children || []).filter((c) => c.gender === 'male' && isLiving(state,c.id));
  const canPcBeDowager = !pcFallen && (mySons.length > 0 || state.pc.rankIdx >= 7);

  const princePool = [
    ...mySons.map((c) => ({
      id: c.id,
      name: c.name,
      age: c.age || 8,
      source: 'pc' as const,
      score: (c.support ?? 400) / 10 + (c.favor ?? 500) * 0.05 + (c.talent ?? 500) * 0.04 + state.pc.rankIdx * 4,
      motherName: state.pc.name,
      motherSprite: state.pc.lookId,
      motherNpcId: 'pc',
      sonObj: c
    })),
    ...state.otherHeirs
      .filter((h) => h.gender === 'male' && !h.adopted && isLiving(state,h.id))
      .map((h) => ({
        id: h.id,
        name: h.name,
        age: h.age || 6,
        source: 'other' as const,
        score:
          (h.support ?? 350) / 10 +
          (h.favor ?? 500) * 0.05 +
          (h.talent ?? 500) * 0.04 +
          (h.motherNpcId === state.queenState.holderNpcId ? 14 : 0),
        motherName: h.motherName,
        motherNpcId: h.motherNpcId,
        motherSprite: h.motherNpcId === 'queen' ? 'queen' : h.motherNpcId === 'hua' ? 'hua' : 'hero_f6'
      }))
  ].sort((a, b) => b.score - a.score);

  const nonPcPrinces = princePool.filter((p) => p.source !== 'pc');
  const deducedPrince = nonPcPrinces[0] ||
    princePool[0] || {
      id: 'clan_prince',
      name: generateRandomEmpName('', rng),
      age: 16,
      source: 'clan' as const,
      motherName: '宗室太妃',
      motherNpcId: 'clan',
      motherSprite: 'dowager',
      score: 60
    };

  let deducedDowager = {
    name: '谢太后（先朝中宫）',
    sprite: 'queen',
    persId: 'dowager_iron',
    reason: '原中宫皇后稳坐坤宁，新君登基后尊为母后皇太后。'
  };

  if (deducedPrince.motherNpcId === 'hua') {
    const hua = state.npcs.find((n) => n.id === 'hua');
    deducedDowager = {
      name: `${hua ? hua.name[0] : '林'}太后（先朝华妃）`,
      sprite: 'hua',
      persId: 'dowager_clan',
      reason: `二皇子「${deducedPrince.name}」凭借外戚军功夺嫡成功，生母华妃母凭子贵晋尊圣母皇太后、执掌慈宁宫！`
    };
  } else if (
    deducedPrince.motherNpcId === 'queen' &&
    state.queenState.status === 'active' &&
    state.queenState.holderNpcId === 'queen'
  ) {
    const q = state.npcs.find((n) => n.id === 'queen');
    deducedDowager = {
      name: `${q ? q.name[0] : '谢'}太后（先朝皇后）`,
      sprite: 'queen',
      persId: 'dowager_iron',
      reason: `嫡长子「${deducedPrince.name}」顺位登基，先朝中宫谢皇后顺理成章晋尊皇太后。`
    };
  } else if (deducedPrince.id === 'oh_p4' || state.queenState.status === 'vacant') {
    deducedDowager = {
      name: '沈太后（先朝贤妃）',
      sprite: 'hero_f6',
      persId: 'dowager_buddhist',
      reason: '中宫空悬或新君生母早逝，由先朝位尊德劭的景仁宫贤妃抚育新君，晋尊摄政皇太后。'
    };
  } else if (
    state.queenState.holderNpcId &&
    state.queenState.holderNpcId !== 'pc' &&
    state.queenState.holderNpcId !== 'queen'
  ) {
    deducedDowager = {
      name: `${state.queenState.holderName.split('（')[0][0]}太后（先朝新后）`,
      sprite: state.queenState.holderNpcId === 'hua' ? 'hua' : 'hero_f6',
      persId: 'dowager_schemer',
      reason: `先朝新立中宫稳控局势，拥立「${deducedPrince.name}」登基并晋尊皇太后。`
    };
  }

  return { pcFallen, canPcBeDowager, mySons, deducedPrince, deducedDowager };
}

export function mapSonToEmpPers(son?: HeirState | null): string {
  if (!son) return 'emp_kind';
  if ((son.recklessness || 0) >= 60) return (son.ambition || 0) >= 55 ? 'emp_fierce' : 'emp_playboy';
  if ((son.ambition || 0) >= 65 && (son.talent ?? 0) >= 700) {
    return (son.virtue ?? 0) < 550 ? 'emp_disguised' : 'emp_suspicious';
  }
  if ((son.virtue ?? 0) >= 750) return 'emp_kind';
  if ((son.talent ?? 0) >= 820 && (son.recklessness || 0) < 30) return 'emp_ascetic';
  if ((son.talent ?? 0) >= 720) return 'emp_literary';
  return 'emp_weak';
}

export function mapPcToDowagerPers(state: GameState): string {
  if ((state.pc.ruthless ?? 0) >= 550 || (state.pc.prestige ?? 0) >= 820) return 'dowager_iron';
  if ((state.pc.cunning ?? 0) >= 850) return 'dowager_schemer';
  if ((state.pc.mood ?? 0) >= 850 && (state.pc.ruthless ?? 0) < 350) return 'dowager_buddhist';
  if ((state.children || []).length >= 2) return 'dowager_heir';
  return 'dowager_stepmother';
}

export function computeRunAchievements(state: GameState, endId = ''): string[] {
  const achs: string[] = [];
  if (endId === 'end_emperor_female') achs.push('👑 登基女帝');
  if (endId === 'end_empress' || state.pc.rankIdx >= 7) achs.push('🦚 母仪天下');
  if (endId === 'end_tycoon' || state.pc.silver >= 10000) achs.push('💰 富甲京华');
  if (endId === 'end_shadow_broker' || state.npcs.filter((n) => n.dirtHeld).length >= 4) achs.push('🕸️ 紫禁无冕之王');
  if (endId === 'end_master_poet' || state.pc.talent >= 950) achs.push('🎼 传世才女');
  if (endId === 'end_steppe_queen') achs.push('🐎 塞外王妃');
  if (endId === 'end_buddha') achs.push('🪷 青灯古佛');
  if ((state.children || []).length >= 3) achs.push('👶 儿孙满堂');
  if ((state.year || 1) >= 8) achs.push('⏳ 深宫常青树');
  if (['end_guardian', 'end_dowager_regent', 'end_two_courts'].includes(endId)) achs.push('珠帘听政');
  if (endId === 'end_unveil') achs.push('守诺还政');
  if (endId === 'end_princess') achs.push('金枝入阁');
  if (endId === 'end_relief') achs.push('义仓千家');
  if (state.year >= 30) achs.push('深宫三十春');
  if (Object.values(state.relationships).some(p => p.committed)) achs.push('一诺千金');
  if (trustedOfficials(state) >= 5) achs.push('五府同心');
  if (state.estate.shops.filter(sh => sh.owned && sh.status === 'open').length >= 5 && !state.estate.debt) achs.push('五业俱兴');
  if (state.children.some(c => c.titled && c.talent >= 900 && c.virtue >= 900)) achs.push('兰桂齐芳');
  if (!achs.length) achs.push('🏮 深宫历世人');
  return achs;
}

/** 开启第 N+1 世二周目（修复 randomEmpName / randomEra / HERO_LOOKS_FEMALE / randomPcName 未定义 Bug） */
export function launchSecondGen(
  state: GameState,
  childId: string,
  mode: 'pc_dowager' | 'deduced' = 'pc_dowager',
  rng: () => number = Math.random
): {
  nextGen: number;
  empName: string;
  oldPcName: string;
  historySummaryName: string;
  toast: string;
} {
  const ded = deduceNextDynasty(state, rng);
  const useDeduced = mode === 'deduced' || childId === 'deduced' || !ded.canPcBeDowager;
  const son = !useDeduced && childId !== 'adopt' ? (state.children || []).find((c) => c.id === childId) : null;
  const nextGen = (state.generation || 1) + 1;
  const oldPcName = useDeduced ? ded.deducedDowager.name.split('（')[0] : state.pc.name;
  const oldPcLook = useDeduced ? ded.deducedDowager.sprite : state.pc.lookId;
  const oldPcAge = state.pc.age || 25;
  const dowPersId = useDeduced ? ded.deducedDowager.persId : mapPcToDowagerPers(state);
  const dowPersObj = DOWAGER_PERSONALITIES.find((p) => p.id === dowPersId) || DOWAGER_PERSONALITIES[0];
  const inheritSilver = useDeduced ? 220 : Math.max(260, Math.round((state.pc.silver || 0) * 0.3));
  const keptEndings = [...(state.unlockedEndings || [])];

  const empName = useDeduced ? ded.deducedPrince.name : son ? son.name : generateRandomEmpName('', rng);
  const baseAge = useDeduced ? ded.deducedPrince.age || 6 : son ? son.age || 6 : 5;
  const ageGap = Math.max(12, 20 - baseAge);
  const newEmpAge = Math.max(19, baseAge + ageGap);
  const newEmpPersId = useDeduced
    ? EMP_PERSONALITIES[Math.floor(rng() * EMP_PERSONALITIES.length)].id
    : mapSonToEmpPers(son);
  const newEmpPersObj = EMP_PERSONALITIES.find((p) => p.id === newEmpPersId) || EMP_PERSONALITIES[0];
  const newEmpOri =
    son && son.orientation && son.orientation !== 'unset'
      ? son.orientation
      : rollChildOrientation('male', rng);
  const newDowAge = Math.min(68, oldPcAge + ageGap);
  const newEra = generateRandomEra(state.era, rng);

  const historySummaryName = useDeduced
    ? `王朝更迭 · ${ded.deducedPrince.name}登基`
    : `王朝传承 · 晋尊${state.pc.name[0]}太后`;

  state.queenState = { status: 'active', holderName: '新朝中宫皇后', holderNpcId: 'queen', vacantMonths: 0 };
  state.lastEndingId = '';
  state.generation = nextGen;
  state.era = newEra;
  state.year = 1;
  state.month = 3;
  state.xun = 0;
  state.ap = state.maxAp;
  state.unlockedEndings = keptEndings;
  state.triggeredFixedEvents = [];
  resetCourtCandidates(state.courtCandidates);
  state.recentEncounterKeys = [];
  state.outerPass = { grantedXunKey: '', method: '' };
  state.coup = { empWeakened: false, attempts: 0 };
  state.crisis = createCrisisState();
  state.pregnancy = {
    active: false,
    discovered: false,
    month: 0,
    protected: false,
    risk: 0,
    symptomHinted: false,
    isAffair: false,
    fatherName: '',
    empCoverOk: false,
    poisoned: null
  };
  state.consort = createConsortState();
  state.homeVisit = undefined;
  state.lifeCycle = undefined;
  state.poetryContest = undefined;
  state.capitalTrend = createDefaultTrendState('1_3');
  state.imperialTour = createDefaultTourState();
  state.clanBacklash = createDefaultClanBacklash();
  state.actionReadyTurns = {};
  state.storyHistory = {};
  state.apprentices = {};
  state.life = emptyPalaceLife();
  state.courtOfficials = state.courtOfficials.filter(o => !o.id.startsWith('pupil_'));
  for(const official of state.courtOfficials)if(official.career){
    official.career.lastReview=0;official.career.lastChange=currentTurn(state);
  }
  state.dialogueHistory = {};
  state.playerPoison = null;
  state.relationships = {};
  state.affair = { risk: 0, lastPartnerName: '' };
  state.children = [];
  state.hasChildren = false;

  const newEmpLookId = EMPEROR_LOOKS[Math.floor(rng() * EMPEROR_LOOKS.length)]?.id || 'emperor';
  state.emp = {
    name: empName,
    age: newEmpAge,
    orientation: newEmpOri,
    persId: newEmpPersId,
    lookId: newEmpLookId,
    health: 800, reserve: 50, taste: 50,
    tyranny: getDefaultTyranny(newEmpPersId)
  };
  state.dowager = {
    alive: true,
    name: `${oldPcName[0]}太后`,
    age: newDowAge,
    sprite: oldPcLook,
    persId: dowPersId
  };

  state.npcs = deepClone(NPCS_INIT);
  const empNpc = state.npcs.find((n) => n.id === 'emperor');
  if (empNpc) {
    empNpc.name = empName;
    empNpc.age = newEmpAge;
    empNpc.personality = newEmpPersObj.name;
    empNpc.sprite = newEmpLookId;
  }
  const dowNpc = state.npcs.find((n) => n.id === 'dowager');
  if (dowNpc) {
    dowNpc.name = `${oldPcName[0]}太后（${oldPcName}）`;
    dowNpc.age = newDowAge;
    dowNpc.sprite = oldPcLook;
    dowNpc.personality = dowPersObj.name;
    dowNpc.bond = 500;
  }

  const femaleLooks = LOOKS.filter((l) => l.gender === 'female' && l.initial !== false);
  const newLook = femaleLooks[Math.floor(rng() * femaleLooks.length)]?.id || 'hero_f19';
  const newPcName = generateRandomPcName('female', '', rng);
  state.pc = {
    ...state.pc, growthProgress:undefined, lastMaskTurn: undefined, merit: false, courtesyTitle:undefined,
    name: newPcName,
    gender: 'female',
    age: 17,
    lookId: newLook,
    rankIdx: 1,
    monthsInRank: 0,
    maskId: 'mask_innocent',
    maskCrack: 10,
    beauty: 490,
    cunning: 465,
    talent: 490,
    health: 860,
    luck: 700,
    prestige: 280,
    ruthless: 180,
    mood: 850,
    silver: inheritSilver,
    family: 350,
    popularity: 200,
    military: 100,
    favor: 360,
    suspicion: 180
  };
  Object.assign(state.pc,startingAbilities(rng),{favor:130,family:210});
  state.estate.debt = 0;
  state.estate.auditRisk = 10;
  state.estate.collectedMonth = 0;
  state.estate.interestMonth = undefined;
  state.estate.lastRecognition = undefined;
  state.estate.ledger = [];
  state.estate.retainers = {};
  state.estate.lastRetainerQuarter = undefined;
  state.dynastyNote = `第${nextGen}世 · 新帝${empName} · 慈宁${oldPcName[0]}太后`;
  state.chronicles = [
    {
      date: `${newEra}1年·3月`,
      title: `【第${nextGen}世启幕】王朝传承 · 新君登基`,
      detail: `先朝传奇「${oldPcName}」晋尊慈宁太后，皇子「${empName}」御极改元「${newEra}」。新晋秀女「${newPcName}」踏入紫禁城，新朝万象再启！`
    }
  ];
  state.tab = 'chamber';

  return {
    nextGen,
    empName,
    oldPcName,
    historySummaryName,
    toast: `第 ${nextGen} 世启幕！新帝「${empName}」登基，先朝「${oldPcName}」已坐镇慈宁宫！`
  };
}

export function getNextStepLabel(state: GameState): string {
  if (state.crisis.active) {
    return `危机第${state.crisis.day}/${state.crisis.maxDays}日`;
  }
  return '下月';
}
