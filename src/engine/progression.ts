import { DOWAGER_PERSONALITIES, EMP_PERSONALITIES, LOOKS } from '@/data/creation';
import { FIXED_ANNUAL_EVENTS, type FixedAnnualEventRuntime } from '@/data/events';
import { PROMO_RULES, RANKS, XUN_NAMES } from '@/data/items';
import { NPC_ACTIVITIES, NPC_SCHEDULES, NPCS_INIT, XUN_RUMORS_POOL } from '@/data/rosters';
import type { GameState, HeirState, PregnancyPoison } from '@/types/game';
import {
  applyFx,
  calcDeposeQueenChance,
  calcEmpressRace,
  calcGreenTabletRate,
  getMaskMods,
  getOrientationLabel,
  rollChildOrientation
} from './formulas';
import { generateRandomEmpName, generateRandomEra, generateRandomPcName } from './names';
import { deposeQueenBlock, empressSelectionBlock, isCourtDraftMonth, resetCourtCandidates } from './palaceAccess';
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
  fixedEvent?: FixedAnnualEventRuntime;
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
    if (state.court.actors[n.id]) return;
    const pool = NPC_SCHEDULES[n.id];
    if (!pool || !pool.length) return;
    const alt = pool.filter((l) => l !== n.loc);
    const chosenPool = alt.length && rng() < 0.78 ? alt : pool;
    n.loc = chosenPool[Math.floor(rng() * chosenPool.length)];
    n.activity = NPC_ACTIVITIES[Math.floor(rng() * NPC_ACTIVITIES.length)];
  });
  state.xunRumor = XUN_RUMORS_POOL[Math.floor(rng() * XUN_RUMORS_POOL.length)];
}

export function driftNpcsSlightly(
  state: GameState,
  rng: () => number = Math.random
): void {
  const movers = state.npcs.filter((n) => n.id !== 'maid_qingdai' && !state.court.actors[n.id]);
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
  state.otherHeirs.forEach((h) => {
    h.age = (h.age || 4) + 1;
    if (h.age >= 15 && h.sprite === 'child_boy') h.sprite = 'hero_m6';
    if (h.age >= 15 && h.sprite === 'child_girl') h.sprite = 'hero_f14';
  });
  state.children.forEach((c) => {
    c.age = (c.age || 0) + 1;
    if (c.age >= 15 && (!c.orientation || c.orientation === 'unset')) {
      c.orientation = rollChildOrientation(c.gender, rng);
      state.chronicles.unshift({
        date: `${state.era}${state.year}年·${state.month}月`,
        title: `${c.title}${c.name}初长成`,
        detail: `年满十五，性情与情愫渐明（${getOrientationLabel(c)}）。`
      });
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
    health: 86,
    talent: 40,
    virtue: 60,
    recklessness: 12,
    ambition: 15,
    support: 28,
    nurseSafe: 90,
    titled: false,
    spouse: realFatherName ? `（生父隐秘：${realFatherName}）` : ''
  };
  state.children.unshift(newChild);
  state.hasChildren = true;
  state.selectedChildId = newChild.id;
  return newChild;
}

export function rollGreenTablet(
  state: GameState,
  rng: () => number = Math.random
): { summoned: boolean; toast?: string } {
  if (state.pc.gender === 'male' && state.emp.orientation === 'female') {
    state.consort.summoned = false;
    state.consort.yangxinBribed = false;
    return { summoned: false };
  }
  if (state.pc.gender === 'female' && state.emp.orientation === 'male') {
    state.consort.summoned = false;
    state.consort.yangxinBribed = false;
    return { summoned: false };
  }
  const rate = calcGreenTabletRate(state);
  const hit = rng() * 100 < rate;
  state.consort.summoned = hit;
  state.consort.source = hit ? (state.consort.bribed ? '敬事房暗推绿头牌' : '圣心自选翻牌') : '';
  state.consort.bribed = false;
  state.consort.incenseBoost = false;
  state.consort.yangxinBribed = false;
  if (hit) {
    return { summoned: true, toast: '敬事房传旨：圣上今旬翻了你的绿头牌！可前往「寝殿 → 承恩」侍寝' };
  }
  return { summoned: false };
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
  const rivals = state.npcs.filter((n) => n.group === 'harem' && n.unlocked && n.hostility >= 50);
  const poisProb = (isResting ? 0.12 : 0.24) * (getMaskMods(state).poisonShield ? 0.5 : 1);
  if (rivals.length && !p.poisoned && rng() < poisProb) {
    const culprit = rivals[Math.floor(rng() * rivals.length)];
    p.poisoned = {
      type: rng() < 0.5 ? '寒麝香' : '红花汁',
      culpritId: culprit.id,
      culpritName: culprit.name
    };
  }

  if (!p.discovered) {
    // 隐瞒/暗孕阶段（前 2 月）
    const hiddenRisk = (p.poisoned ? 35 : 0) + (state.pc.health < 50 ? 15 : 0);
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
      state.pc.health = Math.max(10, state.pc.health - 12);
      state.pc.mood = Math.max(10, state.pc.mood - 12);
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

    if (p.month >= 2) {
      if (p.isAffair && !p.empCoverOk) {
        if (p.month >= 3) {
          p.discovered = true;
          state.affair.risk = Math.min(100, (state.affair.risk || 0) + 45);
          state.crisis = { active: true, title: '私通暗孕显怀 · 御前脉案对质', day: 1, maxDays: 3 };
          state.chronicles.unshift({
            date: `${state.era}${state.year}年·${state.month}月`,
            title: '暗孕显怀 · 脉案穿帮危机',
            detail: '怀胎满三月显怀未能及时遮掩，御前生疑，切入三日危机博弈！'
          });
          toasts.push('警报！暗孕满三月显怀且无承恩记录掩护，触发「三日危机模式」！');
        } else {
          toasts.push('暗孕已满两月！速赴太医院找林太医伪造脉案日期或设法承恩掩护！');
        }
      } else {
        p.discovered = true;
        state.chronicles.unshift({
          date: `${state.era}${state.year}年·${state.month}月`,
          title: '满两月诊出喜脉',
          detail: '太医请脉报喜，脉象滑利如珠，已有两月身孕！正式开启十月护胎。'
        });
        toasts.push('太医报喜！脉象滑利如珠，已怀胎两月，正式开启「十月护胎」');
      }
    }
  } else {
    // 明面护胎期（2-10 月）
    const visRisk = (p.poisoned ? (p.protected ? 12 : 38) : 0) + (!p.protected && state.pc.health < 45 ? 18 : 0);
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
      state.pc.health = Math.max(10, state.pc.health - 10);
      state.pc.mood = Math.max(10, state.pc.mood - 15);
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
    const rule = PROMO_RULES[state.pc.rankIdx + 1];
    if (rule) {
      const childBonus = (state.children || []).length;
      const offSu = state.courtOfficials.find((o) => o.id === 'off_su');
      const suHelp = offSu && offSu.bond >= 65 ? 8 : 0;
      const effFavor = Math.max(18, rule.favor - childBonus * 8);
      const effPrestige = Math.max(10, rule.prestige - childBonus * 6 - suHelp);
      const suspOk = (state.pc.suspicion || 0) < 55;
      const regularPass =
        suspOk &&
        state.pc.monthsInRank >= rule.months &&
        state.pc.favor >= effFavor &&
        state.pc.prestige >= effPrestige &&
        (rng() < 0.78 || state.pc.monthsInRank >= rule.months + 2);
      const luckyBreakthrough =
        !regularPass &&
        suspOk &&
        (state.pc.monthsInRank || 0) >= 1 &&
        (state.pc.suspicion || 0) < 35 &&
        state.pc.favor >= Math.max(65, effFavor - 6) &&
        rng() < (state.emp.tyranny >= 60 && state.pc.favor >= 85 ? 0.045 : 0.025);

      if (regularPass || luckyBreakthrough) {
        state.pc.rankIdx++;
        state.pc.monthsInRank = 0;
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
  if (state.emp.tyranny >= 55 && !state.crisis.active && rng() < 0.24) {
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
  const rivalPool = state.npcs.filter((n) => n.group === 'harem' && n.unlocked && (n.hostility || 0) >= 45);
  (state.servants || []).forEach((sv) => {
    if (sv.bribedBy) {
      state.pc.suspicion = Math.min(100, (state.pc.suspicion || 0) + 7);
      state.chronicles.unshift({
        date: `${state.era}${state.year}年·${state.month}月`,
        title: '殿内异动 · 疑有内鬼泄密',
        detail: '你隐约察觉殿内日常起居与私下谋划频频走漏风声（疑心+7），恐有宫人已被他宫重金收买！快前往「宫人」查探甄别！'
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
    if (!n.unlocked) return;
    if ((n.bond || 0) >= 70 || n.allied) {
      if (n.id === 'queen') { state.pc.silver += 50; bonusMsgs.push('谢皇后照拂(+50两)'); }
      else if (n.id === 'wen') { state.pc.health = Math.min(100, state.pc.health + 4); bonusMsgs.push('温叙白赠补药(体质+4)'); }
      else if (n.id === 'rom_concubine') { state.pc.cunning = Math.min(100, state.pc.cunning + 2); bonusMsgs.push('苏婉清递密报(心计+2)'); }
      else if (n.id === 'rom_minister') { state.pc.popularity = Math.min(100, state.pc.popularity + 3); bonusMsgs.push('裴清晏清流美言(民望+3)'); }
      else if (n.id === 'rom_prince') {
        state.estate.auditRisk = Math.max(0, (state.estate.auditRisk || 0) - 5);
        state.pc.military = Math.min(100, state.pc.military + 2);
        bonusMsgs.push('靖安王暗助(兵权+2/风险-5%)');
      }
      else if (n.id === 'rom_actor') { state.pc.suspicion = Math.max(0, state.pc.suspicion - 2); bonusMsgs.push('柳惊鸿平息流言(忌惮-2)'); }
      else if (n.id === 'lu') { state.pc.military = Math.min(100, state.pc.military + 2); bonusMsgs.push('陆沉舟暗控禁军(兵权+2)'); }
    }
  });
  if ((state.servants || []).some((s) => s.id === 'sv_wanqing')) {
    state.pc.beauty = Math.min(100, state.pc.beauty + 2);
    bonusMsgs.push('绣娘晚晴制新装(容貌+2)');
  }
  if (bonusMsgs.length) floats.push('人脉红利：' + bonusMsgs.slice(0, 3).join(' · '));

  // 帝王性格月度真实动态：风流薄情衰减、偏执深情锁宠、宽厚守成降暴戾
  if (state.emp.persId === 'emp_playboy' && state.pc.favor > 20) {
    state.pc.favor = Math.max(15, state.pc.favor - 3);
    floats.push('风流帝心易移（圣宠-3）');
  } else if (state.emp.persId === 'emp_obsessive' && state.pc.favor >= 80) {
    state.pc.favor = Math.min(100, state.pc.favor + 1);
  } else if (state.emp.persId === 'emp_kind' && state.emp.tyranny > 0) {
    state.emp.tyranny = Math.max(0, state.emp.tyranny - 1);
  }

  // 仇恨反噬
  const haters80 = state.npcs.filter((n) => n.unlocked && n.id !== 'emperor' && (n.hostility || 0) >= 80);
  const haters50 = state.npcs.filter((n) => n.unlocked && n.id !== 'emperor' && (n.hostility || 0) >= 50 && (n.hostility || 0) < 80);
  if (haters80.length && !state.crisis.active && rng() < 0.35) {
    const foe = haters80[Math.floor(rng() * haters80.length)];
    state.pc.favor = Math.max(0, state.pc.favor - 6);
    state.pc.suspicion = Math.min(100, state.pc.suspicion + 8);
    state.crisis = { active: true, title: `${foe.name}联合政敌御前发难`, day: 1, maxDays: 3, pressure: 70 };
    state.chronicles.unshift({
      date: `${state.era}${state.year}年·${state.month}月`,
      title: `死仇发难 · ${foe.name}御前构陷`,
      detail: `${foe.name}因仇恨深重联合旁人向御前发难，圣宠-6、忌惮+8，已切入三日危机！`
    });
    toasts.push(`仇恨反噬！「${foe.name}」与你仇深似海，联合政敌御前构陷，切入三日危机模式！`);
  } else if (haters50.length && rng() < 0.28) {
    const foe = haters50[Math.floor(rng() * haters50.length)];
    const hasBitao = (state.servants || []).some((s) => s.id === 'sv_bitao');
    if (hasBitao && rng() < 0.45) {
      toasts.push(`膳房宫女碧桃及时识破了「${foe.name}」暗中克扣炭火与动手脚的伎俩，化险为夷！`);
    } else {
      state.pc.silver = Math.max(0, state.pc.silver - 30);
      state.pc.suspicion = Math.min(100, state.pc.suspicion + 4);
      toasts.push(`暗遭使绊：「${foe.name}」（敌意${foe.hostility}）暗中克扣份例并散播闲话（银两-30，忌惮+4）`);
    }
  }

  // 低忠诚高野心宫人反噬预警
  const disloyal = (state.servants || []).find((s) => s.loyalty < 45 && s.ambition >= 60);
  if (disloyal && rng() < 0.35) {
    state.pc.suspicion = Math.min(100, state.pc.suspicion + 5);
    toasts.push(`心腹生隙：宫人「${disloyal.name}」忠诚过低且野心勃勃，似向他宫漏了口风（忌惮+5，速去赏赐或敲打！）`);
  }

  // 帝王忌惮爆表（>=95）触发御前自辩危机
  if (state.pc.suspicion >= 95 && !state.crisis.active) {
    state.pc.suspicion = 80;
    state.crisis = { active: true, title: '帝王猜忌爆表 · 御前自证清白', day: 1, maxDays: 3, pressure: 72 };
    toasts.push('警报！帝王忌惮已达顶峰，圣上召你御前对质，切入三日危机模式！');
  }

  return { toasts, floats, edict, triggerTyrantEvent };
}

export type CrisisActionKind = 'debate' | 'counter_dirt' | 'bribe_note' | 'call_backer' | 'concede';

/** 三日危机专属御前破局行动（消耗 1 AP，真实降低压迫度甚至反杀政敌） */
export function resolveCrisisAction(
  state: GameState,
  kind: CrisisActionKind,
  rng: () => number = Math.random
): { ok: boolean; resolved: boolean; message: string; sfx: 'reward' | 'warn' | 'drama' } {
  if (!state.crisis.active) {
    return { ok: false, resolved: false, message: '当前并未处于三日危机之中', sfx: 'warn' };
  }
  const curP = typeof state.crisis.pressure === 'number' ? state.crisis.pressure : 65;

  if (kind === 'debate') {
    if (!consumeAp(state, 1, rng)) return { ok: false, resolved: false, message: '本日行动点已耗尽，请推进至危机下一日', sfx: 'warn' };
    const rate = Math.min(92, 34 + Math.round(state.pc.cunning * 0.42 + state.pc.talent * 0.2) + ((state.pc.traitIds || []).includes('trait_silver_tongue') ? 14 : 0));
    if (rng() * 100 < rate) {
      state.crisis.pressure = Math.max(0, curP - 34);
      applyFx(state, { cunning: 3, prestige: 3 });
      if (state.crisis.pressure <= 0) {
        state.crisis.active = false;
        applyFx(state, { prestige: 8, favor: 6, suspicion: -10 });
        addChronicle(state, `三日危机「${state.crisis.title}」中舌战群雄自证清白，反获御前嘉奖！`, '绝境逆转');
        return { ok: true, resolved: true, message: '字字珠玑彻底击碎构陷！危机提前化解（威望+8 · 圣宠+6 · 忌惮-10）！', sfx: 'reward' };
      }
      return { ok: true, resolved: false, message: `御前舌辩条理分明，危机压迫骤降 -34（当前 ${state.crisis.pressure}%）`, sfx: 'reward' };
    }
    state.crisis.pressure = Math.min(100, curP + 8);
    applyFx(state, { suspicion: 4 });
    return { ok: true, resolved: false, message: `辩词略有疏漏遭政敌抢白，危机压迫反升至 ${state.crisis.pressure}%`, sfx: 'warn' };
  }

  if (kind === 'counter_dirt') {
    const heldNpc = state.npcs.find((n) => n.group === 'harem' && n.dirtHeld);
    if (!heldNpc) return { ok: false, resolved: false, message: '手中尚未握有后宫政敌的实锤把柄', sfx: 'warn' };
    if (!consumeAp(state, 1, rng)) return { ok: false, resolved: false, message: '本日行动点已耗尽', sfx: 'warn' };
    heldNpc.dirtHeld = false;
    heldNpc.hostility = 100;
    state.crisis.pressure = Math.max(0, curP - 58);
    applyFx(state, { prestige: 10, cunning: 6, ruthless: 5, suspicion: -12 });
    if (state.crisis.pressure <= 0) {
      state.crisis.active = false;
      addChronicle(state, `御前绝境当众抛出「${heldNpc.name}」实锤把柄反杀翻盘，满座震动！`, '亮剑反杀');
      return { ok: true, resolved: true, message: `当庭亮出「${heldNpc.name}」实锤罪证绝地反杀！危机彻底粉碎！`, sfx: 'reward' };
    }
    return { ok: true, resolved: false, message: `反咬「${heldNpc.name}」令局势大逆转，压迫度暴降 -58（当前 ${state.crisis.pressure}%）！`, sfx: 'reward' };
  }

  if (kind === 'bribe_note') {
    const note = state.items.find((x) => x.id === 'scheme_confess_note' && x.qty > 0);
    if (!note && state.pc.silver < 120) {
      return { ok: false, resolved: false, message: '既无「串供暗条」又缺 120 两银打点慎刑司', sfx: 'warn' };
    }
    if (!consumeAp(state, 1, rng)) return { ok: false, resolved: false, message: '本日行动点已耗尽', sfx: 'warn' };
    if (note) note.qty--;
    else state.pc.silver -= 120;
    state.crisis.pressure = Math.max(0, curP - 42);
    applyFx(state, { suspicion: -6 });
    if (state.crisis.pressure <= 0) {
      state.crisis.active = false;
      addChronicle(state, `暗中疏通慎刑司并递出串供口风，成功平息「${state.crisis.title}」。`, '慎刑平息');
      return { ok: true, resolved: true, message: '慎刑司翻供结案！三日危机彻底平息！', sfx: 'reward' };
    }
    return { ok: true, resolved: false, message: `${note ? '动用串供暗条' : '重银120两打点'}奏效，危机压迫 -42（当前 ${state.crisis.pressure}%）`, sfx: 'reward' };
  }

  if (kind === 'call_backer') {
    const dw = state.npcs.find((n) => n.id === 'dowager' && n.bond >= 60);
    const q = state.npcs.find((n) => n.id === 'queen' && n.bond >= 60);
    const lu = state.npcs.find((n) => n.id === 'lu' && n.bond >= 65);
    const offAlly = state.courtOfficials.find((o) => o.bond >= 65);
    const backer = dw?.name || q?.name || lu?.name || offAlly?.name;
    if (!backer) {
      return { ok: false, resolved: false, message: '须有太后/皇后好感≥60、陆沉舟≥65 或前朝暗盟交情≥65 方可请动靠山保驾', sfx: 'warn' };
    }
    if (!consumeAp(state, 1, rng)) return { ok: false, resolved: false, message: '本日行动点已耗尽', sfx: 'warn' };
    state.crisis.pressure = Math.max(0, curP - 48);
    applyFx(state, { suspicion: -8, prestige: 4 });
    if (state.crisis.pressure <= 0) {
      state.crisis.active = false;
      addChronicle(state, `危难之际得「${backer}」亲自出面保举作保，风波烟消云散！`, '贵人保驾');
      return { ok: true, resolved: true, message: `「${backer}」力排众议为你担保！危机圆满化解！`, sfx: 'reward' };
    }
    return { ok: true, resolved: false, message: `「${backer}」出面周旋保驾，压迫度骤降 -48（当前 ${state.crisis.pressure}%）`, sfx: 'reward' };
  }

  // concede: 弃车保帅
  if (!consumeAp(state, 1, rng)) return { ok: false, resolved: false, message: '本日行动点已耗尽', sfx: 'warn' };
  const pay = Math.min(state.pc.silver, 80);
  state.pc.silver -= pay;
  applyFx(state, { prestige: -6, suspicion: -10 });
  state.crisis.pressure = Math.max(0, curP - 38);
  if (state.crisis.pressure <= 0) {
    state.crisis.active = false;
    return { ok: true, resolved: true, message: `忍痛自罚并散银 ${pay} 两消灾，总算度过此次风波`, sfx: 'drama' };
  }
  return { ok: true, resolved: false, message: `主动请罪散银 ${pay} 两稳住御前，压迫降至 ${state.crisis.pressure}%`, sfx: 'drama' };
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
  const holderId = state.queenState.holderNpcId;
  const qNpc = state.npcs.find((n) => n.id === holderId);
  const chance = calcDeposeQueenChance(state);
  if (rng() * 100 < chance) {
    state.queenState = { status: 'vacant', holderName: '中宫空悬', holderNpcId: '', vacantMonths: 0 };
    if (qNpc) {
      qNpc.title = '废后（幽禁冷宫）';
      qNpc.hostility = 100;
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
  if (qNpc) qNpc.hostility = Math.min(100, (qNpc.hostility || 40) + 25);
  return {
    ok: true,
    success: false,
    toast: '弹劾证据尚不足以扳倒中宫，反惹怒皇后与圣上（疑心+14）'
  };
}

export function getNextFixedEvent(state: GameState): FixedAnnualEventRuntime | null {
  const curScore = state.year * 12 + state.month;
  const pending = FIXED_ANNUAL_EVENTS.filter(
    (ev) => !(state.triggeredFixedEvents || []).includes(ev.id) && ev.year * 12 + ev.month >= curScore
  );
  return pending.length ? pending[0] : null;
}

export function findPendingFixedEvent(state: GameState): FixedAnnualEventRuntime | null {
  if (!state.triggeredFixedEvents) state.triggeredFixedEvents = [];
  let ev = FIXED_ANNUAL_EVENTS.find(
    (e) => e.year === state.year && e.month === state.month && !state.triggeredFixedEvents.includes(e.id)
  );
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
  return ev || null;
}

export function advanceXun(
  state: GameState,
  rng: () => number = Math.random
): AdvanceXunResult {
  const result: AdvanceXunResult = { toasts: [], floats: [], sfx: 'advance' };

  if (state.crisis.active) {
    state.crisis.day++;
    state.ap = state.maxAp;
    if (state.crisis.day > state.crisis.maxDays) {
      const pressure = typeof state.crisis.pressure === 'number' ? state.crisis.pressure : 40;
      const crisisTitle = state.crisis.title;
      state.crisis.active = false;
      state.crisis.pressure = 0;

      if (pressure >= 75) {
        const amnesty = state.items.find((x) => x.id === 'rare_amnesty_plate' && x.qty > 0);
        if (amnesty) {
          amnesty.qty--;
          applyFx(state, { suspicion: -15 });
          addChronicle(state, `三日危机「${crisisTitle}」陷入绝境，危急关头献出「御赐免死金牌」保命过关！`, '金牌挡灾');
          result.toasts.push('危急关头献出「御赐免死金牌」挡下一劫，保住位分与性命！');
          result.sfx = 'warn';
        } else if (state.pc.rankIdx === 0 && pressure >= 85) {
          result.fatalEndingId = 'end_cold_palace';
          result.fatalEndingNote = `在「${crisisTitle}」三日对质中未能扭转劣势，最终罪名坐实被打入冷宫。`;
          result.sfx = 'warn';
        } else {
          if (state.pc.rankIdx > 0) state.pc.rankIdx--;
          applyFx(state, { prestige: -12, favor: -10 });
          addChronicle(state, `三日危机「${crisisTitle}」应对不力，遭御前降位为「${RANKS[state.pc.rankIdx].name}」以儆效尤！`, '危机受罚');
          result.toasts.push(`危机压迫过高！遭御前重罚降为「${RANKS[state.pc.rankIdx].name}」（威望-12 · 圣宠-10）`);
          result.sfx = 'warn';
        }
      } else {
        applyFx(state, { prestige: 6, cunning: 4 });
        state.chronicles.unshift({
          date: `${state.era}${state.year}年·${state.month}月`,
          title: `化险为夷：${crisisTitle}`,
          detail: '历时三日贴身博弈，成功破局并恢复常规年轮。'
        });
        result.toasts.push(`危机「${crisisTitle}」已平稳化解，切回常规月度推进`);
      }
    } else {
      result.toasts.push(
        `危机模式：进入第 ${state.crisis.day}/${state.crisis.maxDays} 日（当前压迫 ${state.crisis.pressure ?? 65}%，点击顶部红标可御前破局！）`
      );
    }
    return result;
  }

  state.xun = (state.xun + 1) as 0 | 1 | 2;
  if ((state.xun as number) > 2) {
    state.xun = 0;
    state.month++;
    const sal = RANKS[state.pc.rankIdx]?.salary || 20;
    state.pc.silver += sal;

    const pregRes = processPregnancyMonth(state, false, rng);
    result.toasts.push(...pregRes.toasts);
    if (pregRes.miscarriageFrame) result.triggerMiscarriageFrame = pregRes.miscarriageFrame;

    const monthlyRes = checkMonthlyRankAndDanger(state, rng);
    result.toasts.push(...monthlyRes.toasts);
    result.floats.push(...monthlyRes.floats);
    if (monthlyRes.edict) result.edict = monthlyRes.edict;
    if (monthlyRes.triggerTyrantEvent) result.triggerTyrantEvent = true;

    if (state.pc.health <= 0) {
      result.fatalEndingId = 'end_poison';
      result.fatalEndingNote = '长年深宫劳顿加之暗疾侵蚀，体质耗尽油尽灯枯，香消玉殒于翠微宫。';
      result.sfx = 'warn';
      return result;
    }

    if (state.affair.risk >= 35 && !state.crisis.active && rng() * 100 < state.affair.risk - 15) {
      state.affair.risk = Math.max(0, state.affair.risk - 45);
      state.crisis = { active: true, title: '私通御前大案 · 对质自辩', day: 1, maxDays: 3, pressure: 75 };
      state.chronicles.unshift({
        date: `${state.era}${state.year}年·${state.month}月`,
        title: '私情走漏 · 御前告发',
        detail: `与${state.affair.lastPartnerName || '宫外之人'}暗通款曲的风声遭死仇告发，已切入三日贴身危机博弈！`
      });
      result.toasts.push('大事不好！私情风声走漏遭死仇御前告发，自动切入「三日危机模式」！');
    }

    if (state.month > 12) {
      state.month = 1;
      state.year++;
      state.pc.age++;
      state.emp.age++;
      state.dowager.age++;
      growChildrenOneYear(state, rng);
      if (state.settings.autoSave) {
        result.autoSaveLabel = `第${state.year}年自动存档`;
      }
      result.floats.push(`岁序更新 · ${state.era}${state.year}年（已自动存档）`);
    } else {
      result.floats.push(`月例俸银 +${sal} 两`);
    }
  }

  moveNpcsBySchedule(state, rng);
  const tablet = rollGreenTablet(state, rng);
  if (tablet.toast) result.toasts.push(tablet.toast);
  state.ap = state.maxAp;

  const fixedEv = findPendingFixedEvent(state);
  if (fixedEv) {
    result.fixedEvent = fixedEv;
  } else {
    result.shouldTrySpecialEvent = true;
  }

  return result;
}

export function evaluateQualifiedEndings(state: GameState): { id: string; note: string }[] {
  const list: { id: string; note: string }[] = [];
  const ownedShops = (state.estate.shops || []).filter((s) => s.owned && s.status !== 'closed').length;
  const dirtCount = state.npcs.filter((n) => n.dirtHeld).length;
  const dowager = state.npcs.find((n) => n.id === 'dowager');
  const hostage = state.npcs.find((n) => n.id === 'rom_hostage');
  const hasZither = (state.items.find((x) => x.id === 'rare_zither_score')?.qty || 0) > 0;
  const hasFakeDeath = (state.items.find((x) => x.id === 'anti_fakedeath')?.qty || 0) > 0;
  const hasForeignSeal = (state.items.find((x) => x.id === 'rare_foreign_seal')?.qty || 0) > 0;

  if (state.pc.rankIdx >= 7 && state.pc.prestige >= 95) {
    list.push({ id: 'end_empress', note: '母仪天下六宫倾服，留下千古贤后美名。' });
  }
  if (state.pc.favor >= 95 && state.pc.suspicion <= 25) {
    list.push({ id: 'end_beloved', note: '与帝王相知相守，弱水三千独宠一身，白首不离。' });
  }
  if (ownedShops >= 4 && state.pc.silver >= 15000 && (state.estate.debt || 0) === 0) {
    list.push({ id: 'end_tycoon', note: '手握京城四大商号与巨万私银，名副其实的京城暗庄首富！' });
  }
  if (dirtCount >= 4 && state.pc.cunning >= 95 && state.pc.prestige >= 80) {
    list.push({ id: 'end_shadow_broker', note: '满朝后宫皆有把柄落于你手，你不争后位却已成紫禁无冕之王。' });
  }
  if (state.pc.talent >= 98 && hasZither && state.pc.popularity >= 70) {
    list.push({ id: 'end_master_poet', note: '一曲广陵与传世诗画名动天下，青史留名远胜一时恩宠。' });
  }
  if (hostage && hostage.bond >= 85 && hasForeignSeal) {
    list.push({ id: 'end_steppe_queen', note: '随赫连烬踏破边关，化作大漠草原受万民敬仰的塞外王妃！' });
  }
  if (state.pc.mood >= 90 && dowager && dowager.bond >= 80) {
    list.push({ id: 'end_buddha', note: '看破紫禁城红尘纷争，于慈宁佛堂青灯古佛安然终老。' });
  }
  if (hasFakeDeath && state.pc.silver >= 2000) {
    list.push({ id: 'end_fakedeath', note: '巧服龟息假死丸金蝉脱壳，携宫外巨资独美江湖！' });
  }
  if ((state.children || []).length > 0 && state.pc.prestige >= 80) {
    list.push({ id: 'end_dowager_peace', note: '所出皇嗣稳承大统，你尊荣晋封圣母皇太后，颐养天年。' });
  }
  if ((state.estate.debt || 0) >= 800 && (state.estate.auditRisk || 0) >= 75) {
    list.push({ id: 'end_prison_debt', note: '暗庄印子钱爆雷遭御史连根拔起，终落得抄没入狱的唏嘘下场。' });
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
    'end_tunnel',
    'end_prison_debt'
  ];
  const pcFallen = fallenEndings.includes(state.lastEndingId) || state.pc.health <= 10;
  const mySons = (state.children || []).filter((c) => c.gender === 'male');
  const canPcBeDowager = !pcFallen && (mySons.length > 0 || state.pc.rankIdx >= 7);

  const princePool = [
    ...mySons.map((c) => ({
      id: c.id,
      name: c.name,
      age: c.age || 8,
      source: 'pc' as const,
      score: (c.support || 40) + (c.favor || 50) * 0.5 + (c.talent || 50) * 0.4 + state.pc.rankIdx * 4,
      motherName: state.pc.name,
      motherSprite: state.pc.lookId,
      motherNpcId: 'pc',
      sonObj: c
    })),
    ...state.otherHeirs
      .filter((h) => h.gender === 'male')
      .map((h) => ({
        id: h.id,
        name: h.name,
        age: h.age || 6,
        source: 'other' as const,
        score:
          (h.support || 35) +
          (h.favor || 50) * 0.5 +
          (h.talent || 50) * 0.4 +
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
  if ((son.ambition || 0) >= 65 && (son.talent || 0) >= 70) {
    return (son.virtue || 0) < 55 ? 'emp_disguised' : 'emp_suspicious';
  }
  if ((son.virtue || 0) >= 75) return 'emp_kind';
  if ((son.talent || 0) >= 82 && (son.recklessness || 0) < 30) return 'emp_ascetic';
  if ((son.talent || 0) >= 72) return 'emp_literary';
  return 'emp_weak';
}

export function mapPcToDowagerPers(state: GameState): string {
  if ((state.pc.ruthless || 0) >= 55 || (state.pc.prestige || 0) >= 82) return 'dowager_iron';
  if ((state.pc.cunning || 0) >= 85) return 'dowager_schemer';
  if ((state.pc.mood || 0) >= 85 && (state.pc.ruthless || 0) < 35) return 'dowager_buddhist';
  if ((state.children || []).length >= 2) return 'dowager_heir';
  return 'dowager_stepmother';
}

export function computeRunAchievements(state: GameState, endId = ''): string[] {
  const achs: string[] = [];
  if (endId === 'end_emperor_female') achs.push('👑 登基女帝');
  if (endId === 'end_empress' || state.pc.rankIdx >= 7) achs.push('🦚 母仪天下');
  if (endId === 'end_tycoon' || state.pc.silver >= 10000) achs.push('💰 富甲京华');
  if (endId === 'end_shadow_broker' || state.npcs.filter((n) => n.dirtHeld).length >= 4) achs.push('🕸️ 紫禁无冕之王');
  if (endId === 'end_master_poet' || state.pc.talent >= 95) achs.push('🎼 传世才女');
  if (endId === 'end_steppe_queen') achs.push('🐎 塞外王妃');
  if (endId === 'end_buddha') achs.push('🪷 青灯古佛');
  if ((state.children || []).length >= 3) achs.push('👶 儿孙满堂');
  if ((state.year || 1) >= 8) achs.push('⏳ 深宫常青树');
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
  state.crisis = { active: false, title: '', day: 1, maxDays: 3 };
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
  state.consort = {
    summoned: false,
    source: '',
    bribed: false,
    incenseBoost: false,
    avoidConceive: false,
    lastEmpMonth: -99,
    yangxinBribed: false
  };
  state.affair = { risk: 0, lastPartnerName: '' };
  state.children = [];
  state.hasChildren = false;

  state.emp = {
    name: empName,
    age: newEmpAge,
    orientation: newEmpOri,
    persId: newEmpPersId,
    tyranny: getDefaultTyranny(newEmpPersId)
  };
  state.dowager = {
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
  }
  const dowNpc = state.npcs.find((n) => n.id === 'dowager');
  if (dowNpc) {
    dowNpc.name = `${oldPcName[0]}太后（${oldPcName}）`;
    dowNpc.age = newDowAge;
    dowNpc.sprite = oldPcLook;
    dowNpc.personality = dowPersObj.name;
    dowNpc.bond = 50;
  }

  const femaleLooks = LOOKS.filter((l) => l.gender === 'female' && l.initial !== false);
  const newLook = femaleLooks[Math.floor(rng() * femaleLooks.length)]?.id || 'hero_f19';
  const newPcName = generateRandomPcName('female', '', rng);
  state.pc = {
    ...state.pc,
    name: newPcName,
    gender: 'female',
    age: 17,
    lookId: newLook,
    rankIdx: 1,
    monthsInRank: 0,
    maskId: 'mask_innocent',
    maskCrack: 10,
    beauty: 76,
    cunning: 72,
    talent: 76,
    health: 86,
    luck: 70,
    prestige: 28,
    ruthless: 18,
    mood: 85,
    silver: inheritSilver,
    family: 35,
    popularity: 20,
    military: 10,
    favor: 52,
    suspicion: 18
  };
  state.estate.debt = 0;
  state.estate.auditRisk = 10;
  state.estate.collectedMonth = 0;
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
  return state.xun < 2 ? `入${XUN_NAMES[state.xun + 1]}` : '入下月';
}
