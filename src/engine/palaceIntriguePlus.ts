import { isActiveConsort } from './actionLimits';
import { applyFx } from './formulas';
import { addChronicle } from './stateFactory';
import type { GameState, NpcState, TheaterState } from '@/types/game';

export type CapitalTrendId = 'frugal' | 'pious' | 'literary' | 'luxury' | 'omen' | 'martial';

export interface CapitalTrendConfig {
  id: CapitalTrendId;
  name: string;
  shortDesc: string;
  matchMasks: string[];
  matchMaskLabels: string;
  bonusLabel: string;
  smearTag: string;
  smearBoost: boolean;
  headlines: string[];
}

export interface CapitalTrendState {
  id: CapitalTrendId;
  monthKey: string;
  rivalHeat: Record<string, number>;
  pcHeat: number;
  heirHeat: number;
  usedMonthKey?: string;
  lastGossip?: { headline: string; sub: string };
}

export interface ImperialTourState {
  active: boolean;
  kind: 'summer' | 'hunt';
  year: number;
  startMonth: number;
  endMonth: number;
  role: 'pending' | 'accompany' | 'stay';
  companions: string[];
  miniGameDone: boolean;
  plotDone: boolean;
  plantedTargetId?: string;
  palaceGuarded?: boolean;
  /** 记录最近一次启动的年-月，防止同月重复触发 */
  lastTriggeredKey?: string;
}

export interface ClanBacklashState {
  lastCrisisMonth?: number;
  armed: boolean;
}

export const CAPITAL_TRENDS: CapitalTrendConfig[] = [
  {
    id: 'frugal',
    name: '崇尚节俭',
    shortDesc: '内廷削减用度，奢靡铺张最易招御史弹劾',
    matchMasks: ['mask_obedient', 'mask_pious'],
    matchMaskLabels: '怯懦小透明 / 淡泊礼佛人',
    bonusLabel: '翻牌+4% · 做局+6% · 泼脏水威力×1.4',
    smearTag: '一餐千金、奢靡无度',
    smearBoost: true,
    headlines: [
      '听雨茶楼热议：某宫一顿晚膳竟抵寻常人家三年嚼用！',
      '御史台暗记账本：谁在节俭风口顶风置办南海东珠？'
    ]
  },
  {
    id: 'pious',
    name: '礼佛祈福',
    shortDesc: '慈宁宫倡议茹素抄经，慈悲贤名最得帝心',
    matchMasks: ['mask_pious', 'mask_innocent'],
    matchMaskLabels: '淡泊礼佛人 / 病弱小白花',
    bonusLabel: '翻牌+4% · 破绽减缓 · 假面定罪+5%',
    smearTag: '佛前不敬、暗行厌胜',
    smearBoost: false,
    headlines: [
      '城西护国寺香火鼎盛，京城贵妇争相效仿宫中素斋。',
      '茶楼闲谈：听说深宫里有位娘娘心诚抄经，连御前都赞不绝口。'
    ]
  },
  {
    id: 'literary',
    name: '诗文雅集',
    shortDesc: '京城文风大盛，才情清雅者风头无两',
    matchMasks: ['mask_cold_scholar', 'mask_virtuous'],
    matchMaskLabels: '孤高才女 / 贤良端庄',
    bonusLabel: '翻牌+4% · 做局+6% · 才名造势更易传开',
    smearTag: '附庸风雅、代笔买诗',
    smearBoost: false,
    headlines: [
      '醉月画舫新出《京华诗选》，文人墨客都在打听宫中才女近作。',
      '太学书生茶余热议：某宫流出的绝句竟疑似请枪手代笔？'
    ]
  },
  {
    id: 'luxury',
    name: '盛世奢华',
    shortDesc: '岁稔年丰、京华歌舞升平，明艳张扬反成潮流',
    matchMasks: ['mask_flirty', 'mask_spoiled'],
    matchMaskLabels: '妖娆宠妃 / 娇纵草包',
    bonusLabel: '翻牌+4% · 暗庄收益更旺 · 画舫造势更稳',
    smearTag: '争风吃醋、仗宠凌人',
    smearBoost: false,
    headlines: [
      '江南新贡云锦进京，满城勋贵女眷都在打听宫里最新妆容。',
      '画舫夜宴灯火通明，说书人正编排六宫争奇斗艳的趣闻。'
    ]
  },
  {
    id: 'omen',
    name: '天象示警',
    shortDesc: '钦天监称星象微变，朝野紧盯后宫「妖妃惑主」',
    matchMasks: ['mask_virtuous', 'mask_pious'],
    matchMaskLabels: '贤良端庄 / 淡泊礼佛人',
    bonusLabel: '翻牌+4% · 定罪+5% · 泼脏水威力×1.4',
    smearTag: '妖妃惑主、干政乱纲',
    smearBoost: true,
    headlines: [
      '茶楼窃窃私语：昨夜星坠西北，莫非深宫真有妖妃扰乱天象？',
      '言官磨墨以待：天象示警之际，最忌后宫恃宠干政。'
    ]
  },
  {
    id: 'martial',
    name: '军情吃紧',
    shortDesc: '边关羽书频传，朝野敬重将门与务实贤妃',
    matchMasks: ['mask_cold_scholar', 'mask_clumsy'],
    matchMaskLabels: '孤高才女 / 憨直吃货',
    bonusLabel: '翻牌+4% · 做局+6% · 兵权与边关话语权上升',
    smearTag: '国难当头犹自享乐、通敌嫌疑',
    smearBoost: false,
    headlines: [
      '京营连日操练，街市议论纷纷，皆盼前线早传捷报。',
      '茶楼侠客拍案：前方将士浴血，宫里若有人铺张享乐最招人恨！'
    ]
  }
];

export function getTrendConfig(id?: CapitalTrendId): CapitalTrendConfig {
  return CAPITAL_TRENDS.find((t) => t.id === id) || CAPITAL_TRENDS[0];
}

export function createDefaultTrendState(monthKey = '1_3'): CapitalTrendState {
  return {
    id: 'literary',
    monthKey,
    rivalHeat: {},
    pcHeat: 0,
    heirHeat: 0,
    lastGossip: {
      headline: '初春京华诗风正盛，茶楼画舫皆在议论新入宫的秀女。',
      sub: '顺应本月风向佩戴契合假面，可自动获得额外加成。'
    }
  };
}

export function createDefaultTourState(): ImperialTourState {
  return {
    active: false,
    kind: 'hunt',
    year: 0,
    startMonth: 0,
    endMonth: 0,
    role: 'pending',
    companions: [],
    miniGameDone: false,
    plotDone: false
  };
}

export function createDefaultClanBacklash(): ClanBacklashState {
  return { armed: false };
}

/** 增量无损初始化：保证新档和旧存档都拥有完整结构 */
export function ensureIntriguePlus(state: GameState): void {
  const mKey = `${state.year}_${state.month}`;
  if (!state.capitalTrend || !state.capitalTrend.id) {
    state.capitalTrend = createDefaultTrendState(mKey);
  } else {
    state.capitalTrend.rivalHeat ??= {};
    state.capitalTrend.pcHeat ??= 0;
    state.capitalTrend.heirHeat ??= 0;
  }
  if (!state.imperialTour) {
    state.imperialTour = createDefaultTourState();
  } else {
    state.imperialTour.companions ??= [];
  }
  if (!state.clanBacklash) {
    state.clanBacklash = createDefaultClanBacklash();
  }
}

export function isMaskMatchingTrend(state: GameState): boolean {
  if (!state.capitalTrend || (state.pc.maskCrack || 0) >= 85) return false;
  const cfg = getTrendConfig(state.capitalTrend.id);
  return cfg.matchMasks.includes(state.pc.maskId);
}

/** 换月时刷新京城风向并自然衰减热度 */
export function rollMonthlyTrend(state: GameState, rng: () => number = Math.random): string {
  ensureIntriguePlus(state);
  const ct = state.capitalTrend!;
  const pool = CAPITAL_TRENDS.filter((t) => t.id !== ct.id);
  const next = pool[Math.floor(rng() * pool.length)] || CAPITAL_TRENDS[0];
  ct.id = next.id;
  ct.monthKey = `${state.year}_${state.month}`;
  ct.pcHeat = Math.max(0, ct.pcHeat - 10);
  ct.heirHeat = Math.max(0, ct.heirHeat - 8);
  Object.keys(ct.rivalHeat).forEach((k) => {
    const v = Math.max(0, (ct.rivalHeat[k] || 0) - 10);
    if (v <= 0) delete ct.rivalHeat[k];
    else ct.rivalHeat[k] = v;
  });
  ct.lastGossip = {
    headline: next.headlines[Math.floor(rng() * next.headlines.length)],
    sub: `本月京城风向「${next.name}」：${next.shortDesc}`
  };
  return `京城新风向「${next.name}」：${next.shortDesc}`;
}

// =========================
// 舆情操盘（买热搜 / 造瑞兆）
// =========================

export function getSmearCost(state: GameState): number {
  const ownsTea = state.estate.shops.some((s) => s.id === 'teahouse' && s.owned && s.status !== 'closed');
  return ownsTea ? 55 : 90;
}

export function getPraiseCost(state: GameState): number {
  const ownsBrothel = state.estate.shops.some((s) => s.id === 'brothel' && s.owned && s.status !== 'closed');
  return ownsBrothel ? 65 : 100;
}

export function runSmearCampaign(
  state: GameState,
  targetId: string,
  rng: () => number = Math.random
): { ok: boolean; message: string; triggerImpeachNpcId?: string; sfx: 'reward' | 'warn' | 'drama' } {
  ensureIntriguePlus(state);
  const ct = state.capitalTrend!;
  const mKey = `${state.year}_${state.month}`;
  if (ct.usedMonthKey === mKey) {
    return { ok: false, message: '本月已在京城买过一次风向舆论，频繁放风易惹顺天府起疑。', sfx: 'warn' };
  }
  const target = state.npcs.find((n) => n.id === targetId);
  if (!target || !isActiveConsort(state, target)) {
    return { ok: false, message: '请选择仍在宫中当值的政敌。', sfx: 'warn' };
  }
  const cost = getSmearCost(state);
  if (state.pc.silver < cost) {
    return { ok: false, message: `茶楼买热搜须备银 ${cost} 两。`, sfx: 'warn' };
  }
  if (state.ap < 1) {
    return { ok: false, message: '本旬行动点不足（需 1 点）。', sfx: 'warn' };
  }

  state.ap--;
  state.pc.silver -= cost;
  ct.usedMonthKey = mKey;

  const trend = getTrendConfig(ct.id);
  const stayingBonus = state.imperialTour?.active && state.imperialTour.role === 'stay' ? 15 : 0;
  const succRate = Math.max(
    35,
    Math.min(94, 62 + Math.round(state.pc.cunning * 0.03) + stayingBonus + (target.dirtHeld ? 12 : 0))
  );

  if (rng() * 100 >= succRate) {
    applyFx(state, { suspicion: 4 });
    target.hostility = Math.min(1000, (target.hostility ?? 300) + 100);
    ct.pcHeat = Math.min(100, ct.pcHeat + 20);
    return {
      ok: true,
      message: `买通的说书人露了口风！反惹「${target.name}」警觉（敌意+100 · 忌惮+40）。`,
      sfx: 'warn'
    };
  }

  const baseGain = 32 + Math.floor(rng() * 15);
  const mult = trend.smearBoost || target.dirtHeld ? 1.4 : 1;
  const gain = Math.round(baseGain * mult);
  const nextHeat = Math.min(100, (ct.rivalHeat[target.id] || 0) + gain);
  ct.rivalHeat[target.id] = nextHeat;

  const headline = `【热搜爆】京城茶楼疯传「${target.name}」${trend.smearTag}！`;
  ct.lastGossip = {
    headline,
    sub: `${target.dirtHeld ? '因手里攥着实锤细节，' : ''}全城议论热度飙升至 ${nextHeat}%！`
  };
  state.rumors.unshift({
    id: `pr_${Date.now()}`,
    target: target.name,
    content: `京城茶楼热议其「${trend.smearTag}」`,
    spread: Math.min(100, 45 + Math.round(nextHeat * 0.55)),
    cred: Math.min(95, 55 + (target.dirtHeld ? 25 : 0))
  });
  addChronicle(state, `在京城茶楼放风痛击「${target.name}」（${trend.smearTag}），其负面热度达 ${nextHeat}%。`, '舆情操盘');

  if (nextHeat >= 75) {
    return {
      ok: true,
      message: `舆情彻底炸锅！「${target.name}」负面热度冲破 ${nextHeat}%，御史台已联名递折弹劾！`,
      triggerImpeachNpcId: target.id,
      sfx: 'drama'
    };
  }
  return {
    ok: true,
    message: `茶楼放风大成！「${target.name}」负面热度 +${gain}（当前 ${nextHeat}%，满 75% 触发御史弹劾）。`,
    sfx: 'reward'
  };
}

export function runPraiseCampaign(
  state: GameState,
  mode: 'heir' | 'wash',
  rng: () => number = Math.random
): { ok: boolean; message: string; sfx: 'reward' | 'warn' } {
  ensureIntriguePlus(state);
  const ct = state.capitalTrend!;
  const mKey = `${state.year}_${state.month}`;
  if (ct.usedMonthKey === mKey) {
    return { ok: false, message: '本月已在京城买过一次风向舆论，下月再行运作。', sfx: 'warn' };
  }
  const cost = getPraiseCost(state);
  if (state.pc.silver < cost) {
    return { ok: false, message: `画舫造势须备银 ${cost} 两。`, sfx: 'warn' };
  }
  if (state.ap < 1) {
    return { ok: false, message: '本旬行动点不足（需 1 点）。', sfx: 'warn' };
  }

  if (mode === 'heir') {
    const livingHeir = state.children.find((c) => !c.deceased);
    if (!livingHeir) {
      return { ok: false, message: '膝下尚无在世皇嗣，可改用「反串黑洗白」平息自身流言。', sfx: 'warn' };
    }
    state.ap--;
    state.pc.silver -= cost;
    ct.usedMonthKey = mKey;
    const gain = 30 + Math.floor(rng() * 14);
    ct.heirHeat = Math.min(100, ct.heirHeat + gain);
    livingHeir.support = Math.min(1000, (livingHeir.support ?? 300) + 38);
    applyFx(state, { popularity: 3, prestige: 2 });
    const headline = `【京城童谣】「白鹤栖朱檐」——坊间盛赞${livingHeir.title}${livingHeir.name}仁厚天成！`;
    ct.lastGossip = { headline, sub: `皇嗣民意祥瑞度升至 ${ct.heirHeat}%` };
    if (ct.heirHeat >= 75) {
      ct.heirHeat = 30;
      applyFx(state, { favor: 4, prestige: 4 });
      addChronicle(state, `京城童谣盛传${livingHeir.name}天生瑞兆，前朝清流纷纷上表称颂！`, '童谣造瑞');
      return {
        ok: true,
        message: `祥瑞童谣传遍朝野！${livingHeir.name}储望大涨，圣心亦感欣慰（圣宠+40 · 威望+40）！`,
        sfx: 'reward'
      };
    }
    return {
      ok: true,
      message: `画舫说书造势见效！${livingHeir.name}储望 +38，民望提升（祥瑞度 ${ct.heirHeat}%）。`,
      sfx: 'reward'
    };
  }

  // 反串黑 · 离谱洗白
  state.ap--;
  state.pc.silver -= cost;
  ct.usedMonthKey = mKey;
  ct.pcHeat = 0;
  state.affair.risk = Math.max(0, (state.affair.risk || 0) - 12);
  applyFx(state, { suspicion: -5, maskCrack: -8, mood: 2 });
  ct.lastGossip = {
    headline: `【离谱反串】坊间竟传「${state.pc.name}夜乘白鹤飞出紫禁城」——荒诞不经反证流言系构陷！`,
    sub: '荒谬谣言令御前嗤之以鼻，你的忌惮与私情风声大幅回落。'
  };
  addChronicle(state, '巧用「反串黑」将流言夸大至荒诞不经，令御前认定纯属构陷，成功脱身。', '反串洗白');
  return {
    ok: true,
    message: '「反串黑」洗白大成！荒诞传闻反让圣上断定有人构陷你（忌惮-50 · 破绽-8 · 私情风险-12%）。',
    sfx: 'reward'
  };
}

export function buildImpeachTheater(state: GameState, npcId: string): TheaterState {
  const target = state.npcs.find((n) => n.id === npcId);
  const name = target?.name || '政敌';
  const sprite = target?.sprite || 'hua';
  return {
    bgKey: 'palace_hall',
    location: `御史台联名弹劾 · ${name}`,
    event: 'impeach_rival',
    eventId: npcId,
    npcId,
    beats: [
      {
        speaker: '都察院御史',
        sprite: 'emperor',
        text: `“启禀陛下！近日京城茶楼巷尾皆议「${name}」失德招怨，臣等核查风闻，恳请圣上严加申饬，以正六宫纲纪！”`
      },
      {
        speaker: name,
        sprite,
        text: `御阶之下，${name}脸色煞白、指节发颤，冷眼朝你方向瞥来——她虽猜到背后有人推波助澜，却苦无实据。`
      }
    ],
    beatIdx: 0,
    done: false,
    choices: [
      { label: '顺水推舟 · 补递一刀彻底踩死（重创对手 · 狠辣提升）', msg: '' },
      { label: '假作求情 · 暗里坐实其过（赚足贤名与圣宠 · 忌惮大降）', msg: '' }
    ]
  };
}

export function resolveImpeachTheater(state: GameState, npcId: string, idx: number): string {
  ensureIntriguePlus(state);
  const ct = state.capitalTrend!;
  ct.rivalHeat[npcId] = 0;
  const target = state.npcs.find((n) => n.id === npcId);
  const name = target?.name || '政敌';
  const actor = state.court.actors[npcId];

  if (idx === 0) {
    if (target) target.hostility = Math.min(1000, (target.hostility ?? 400) + 220);
    if (actor) {
      actor.profile.favor = Math.max(0, actor.profile.favor - 140);
      actor.profile.prestige = Math.max(0, actor.profile.prestige - 100);
      if (actor.profile.rankIdx > 0 && npcId !== 'queen') actor.profile.rankIdx--;
    }
    applyFx(state, { prestige: 6, ruthless: 6, cunning: 4 });
    addChronicle(state, `京城舆情引爆御史联名弹劾，你顺水推舟重创「${name}」，令其圣宠威望俱遭重罚！`, '御史弹劾大成');
    return `圣上震怒申饬「${name}」，削其份例并禁足思过！你威望与心计双双大涨！`;
  }

  if (target) target.hostility = Math.min(1000, (target.hostility ?? 400) + 80);
  if (actor) {
    actor.profile.favor = Math.max(0, actor.profile.favor - 80);
    actor.profile.prestige = Math.max(0, actor.profile.prestige - 60);
  }
  applyFx(state, { prestige: 8, favor: 6, suspicion: -6 });
  addChronicle(state, `御史弹劾「${name}」之际你假意温言求情，既坐实其过又赢得六宫贤名。`, '以退为进');
  return `圣上赞你宽厚大度，仍罚了「${name}」半年月例（你圣宠+60 · 威望+80 · 忌惮-60）！`;
}

// =========================
// 随驾行宫 / 木兰秋狝短副本
// =========================

export function shouldStartTour(state: GameState): 'summer' | 'hunt' | null {
  ensureIntriguePlus(state);
  const tour = state.imperialTour!;
  if (tour.active || state.crisis.active || state.pc.rankIdx >= 8) return null;
  const key = `${state.year}_${state.month}`;
  if (tour.lastTriggeredKey === key) return null;
  // 第1年9月即首开木兰秋狝，之后奇数年9月秋狝、偶数年6月圆明园避暑
  if (state.month === 9 && state.year % 2 === 1) return 'hunt';
  if (state.month === 6 && state.year % 2 === 0) return 'summer';
  return null;
}

export function startTourAndBuildDepartTheater(
  state: GameState,
  kind: 'summer' | 'hunt',
  rng: () => number = Math.random
): TheaterState {
  ensureIntriguePlus(state);
  const activeConsorts = state.npcs.filter((n) => isActiveConsort(state, n));
  const shuffled = [...activeConsorts].sort(() => rng() - 0.5);
  const companions = shuffled.slice(0, Math.min(3, shuffled.length)).map((n) => n.id);
  const endMonth = kind === 'summer' ? state.month + 1 : state.month;

  state.imperialTour = {
    active: true,
    kind,
    year: state.year,
    startMonth: state.month,
    endMonth,
    role: 'pending',
    companions,
    miniGameDone: false,
    plotDone: false,
    plantedTargetId: undefined,
    palaceGuarded: false,
    lastTriggeredKey: `${state.year}_${state.month}`
  };

  const title = kind === 'hunt' ? '木兰秋狝 · 随驾点名' : '圆明园避暑 · 随驾名单';
  const compNames = companions
    .map((id) => state.npcs.find((n) => n.id === id)?.name)
    .filter(Boolean)
    .join('、');
  const prob = calcTourSelectionProb(state, 0);

  return {
    bgKey: kind === 'hunt' ? 'garden' : 'palace_hall',
    location: title,
    event: 'tour_depart',
    beats: [
      {
        speaker: '内务府总管',
        sprite: 'emperor',
        text:
          kind === 'hunt'
            ? `秋高马肥，圣上拟于本月亲赴木兰围场秋狝！内廷暂定随驾妃嫔含「${compNames || '各宫高位'}」等数位，余者留守紫禁城。`
            : `盛夏将至，圣上拟移驾圆明园避暑两月！随驾名单初定「${compNames || '各宫高位'}」等人，紫禁城将留守空虚。`
      },
      {
        speaker: '青黛',
        sprite: 'maid_qingdai',
        text: `“主子，若随驾出行，可参与「${kind === 'hunt' ? '木兰射猎' : '行宫投壶'}」争御前彩头与近身伴驾；若装病留守，则可趁夜潜入政敌空宫搜把柄、埋暗雷！当前自然入选约 ${prob}%。”`
      }
    ],
    beatIdx: 0,
    done: false,
    choices: [
      { label: `花 120 两打点内务府，力保随驾名额（入选率 +28%）`, msg: '' },
      { label: `顺其自然，听候御前朱笔点名（自然入选 ${prob}%）`, msg: '' },
      { label: '假托偶感风寒，主动留守紫禁城偷家（100%留守 · 解锁夜探躲灯笼）', msg: '' }
    ]
  };
}

export function calcTourSelectionProb(state: GameState, bribeBonus = 0): number {
  const base =
    18 +
    Math.round((state.pc.favor || 0) / 15) +
    state.pc.rankIdx * 5 -
    Math.round((state.pc.suspicion || 0) / 25) +
    bribeBonus;
  return Math.max(8, Math.min(96, base));
}

export function resolveTourDepartChoice(
  state: GameState,
  idx: number,
  rng: () => number = Math.random
): { message: string; role: 'accompany' | 'stay' } {
  ensureIntriguePlus(state);
  const tour = state.imperialTour!;
  const label = tour.kind === 'hunt' ? '木兰秋狝' : '圆明园避暑';

  if (idx === 2) {
    tour.role = 'stay';
    addChronicle(state, `${label}启程在即，你托病主动留守紫禁城，静候「山中无老虎」的良机。`, `${label} · 留守`);
    return {
      role: 'stay',
      message: `你成功留守紫禁城！点击顶部「${label}·留守」入口，即可开启「夜探空宫躲灯笼」偷家行动！`
    };
  }

  let bribeBonus = 0;
  if (idx === 0) {
    if (state.pc.silver >= 120) {
      state.pc.silver -= 120;
      bribeBonus = 28;
    } else {
      bribeBonus = 0;
    }
  }
  const prob = calcTourSelectionProb(state, bribeBonus);
  const selected = rng() * 100 < prob;
  tour.role = selected ? 'accompany' : 'stay';

  if (selected) {
    addChronicle(state, `名列${label}随驾名册，随圣驾出宫！`, `${label} · 随驾`);
    return {
      role: 'accompany',
      message: `朱笔点中你的名字！点击顶部「${label}·随驾」可参与「${tour.kind === 'hunt' ? '木兰射猎' : '行宫投壶'}」与行宫暗局！`
    };
  }
  addChronicle(state, `${label}未能入选随驾，留在紫禁城看守宫闱，反迎来暗中筹谋的窗口期。`, `${label} · 留守`);
  return {
    role: 'stay',
    message: `本次未能入选随驾，你留守紫禁城——点击顶部「${label}·留守」可趁机夜探政敌空宫！`
  };
}

export function buildTourDramaTheater(state: GameState): TheaterState | null {
  ensureIntriguePlus(state);
  const tour = state.imperialTour!;
  if (!tour.active || tour.plotDone) return null;
  const label = tour.kind === 'hunt' ? '木兰围场 · 夜营暗局' : '圆明园 · 行宫密局';

  if (tour.role === 'accompany') {
    return {
      bgKey: tour.kind === 'hunt' ? 'garden' : 'palace_hall',
      location: label,
      event: 'tour_drama',
      beats: [
        {
          speaker: '青黛',
          sprite: 'maid_qingdai',
          text: `“主子，行宫戒备虽严，却正是脱离中宫日常眼线的绝佳时机！方才鬼市旧人递话，若肯花 200 两，可安排一场「假刺客苦肉计」让你御前挡箭；或是趁夜炖参汤稳妥伴驾；亦或派人回紫禁城守好翠微宫以防被仇家偷家。”`
        }
      ],
      beatIdx: 0,
      done: false,
      choices: [
        { label: '豪赌「假刺客苦肉计」（200两 · 成功圣宠暴涨+免资历立功，翻车重罚）', msg: '' },
        { label: '携安神参茶夜赴御帐伴驾（稳妥涨圣宠 · 可顺手贬低留守政敌）', msg: '' },
        { label: '急花 60 两传信回宫加派暗哨（100%防留守仇家偷家）', msg: '' }
      ]
    };
  }

  return {
    bgKey: 'blackmarket',
    location: '留守紫禁城 · 山中无老虎',
    event: 'tour_drama',
    beats: [
      {
        speaker: '小顺子',
        sprite: 'hero_m11',
        text: '“主子，圣驾与高位主子们都出宫了，内务府和慎刑司这几日松懈得很！咱们趁机把暗庄账目洗一洗，还是重金收买政敌留守的看门宫人？”'
      }
    ],
    beatIdx: 0,
    done: false,
    choices: [
      { label: '趁内务府松懈洗账收割（查账风险-12% · 暗庄额外净入 +120 两）', msg: '' },
      { label: '花 80 两收买政敌留守宫人（直接套出 1 份政敌实锤把柄）', msg: '' },
      { label: '闭门静修养神（体质+50 · 假面破绽-12）', msg: '' }
    ]
  };
}

export function resolveTourDramaChoice(
  state: GameState,
  idx: number,
  rng: () => number = Math.random
): string {
  ensureIntriguePlus(state);
  const tour = state.imperialTour!;
  tour.plotDone = true;

  if (tour.role === 'accompany') {
    if (idx === 0) {
      if (state.pc.silver < 200) {
        tour.plotDone = false;
        return '银两不足 200 两，无法雇佣死士演戏。';
      }
      state.pc.silver -= 200;
      const hasHuntOutfit = state.pc.outfitId === 'outfit_hunt';
      const succ = Math.max(
        25,
        Math.min(88, 52 + Math.round(state.pc.cunning * 0.035) + (hasHuntOutfit ? 15 : 0) - Math.round(state.pc.suspicion * 0.03))
      );
      if (rng() * 100 < succ) {
        applyFx(state, { favor: 9, prestige: 6, suspicion: -5, health: -4 });
        state.pc.merit = true;
        addChronicle(state, '行宫夜营「刺客突袭」，你舍身挡箭负轻伤，圣上动容愧疚并赐御前大功！', '围场挡箭 · 苦肉计成');
        return '苦肉计天衣无缝！圣上亲手为你包扎，圣宠+90、威望+60、忌惮-50，更记御前大功！';
      }
      applyFx(state, { suspicion: 14, favor: -8, maskCrack: 18 });
      addChronicle(state, '行宫「刺客」破绽太重，圣上冷眼看穿箭簇未淬毒，龙颜大怒！', '苦肉计翻车');
      return '翻车了！圣上冷笑点破箭簇未淬毒且刀口太浅（忌惮+140 · 圣宠-80 · 假面破绽+18）！';
    }
    if (idx === 1) {
      applyFx(state, { favor: 5, mood: 3, suspicion: -3 });
      const stayingRival = state.npcs.find((n) => isActiveConsort(state, n) && !tour.companions.includes(n.id));
      if (stayingRival && state.court.actors[stayingRival.id]) {
        state.court.actors[stayingRival.id].profile.favor = Math.max(
          0,
          state.court.actors[stayingRival.id].profile.favor - 50
        );
      }
      addChronicle(state, '行宫夜半奉参茶伴驾，温言软语深得圣心。', '行宫夜召');
      return '御帐伴驾极得圣心（圣宠+50 · 忌惮-30），顺手令留守政敌失色！';
    }
    if (state.pc.silver >= 60) {
      state.pc.silver -= 60;
      tour.palaceGuarded = true;
      return '已急令翠微宫加派暗哨，可高枕无忧防住留守政敌偷家！';
    }
    return '银两不足 60 两，只得嘱咐宫人多加小心。';
  }

  // 留守组剧情结算
  if (idx === 0) {
    state.estate.auditRisk = Math.max(0, (state.estate.auditRisk || 0) - 12);
    state.pc.silver += 120;
    addChronicle(state, '趁圣驾离宫内务府松懈，突击清理暗庄账目并净收 120 两。', '留守洗账');
    return '山中无老虎！暗庄查账风险 -12%，顺手收割现银 +120 两！';
  }
  if (idx === 1) {
    if (state.pc.silver < 80) {
      tour.plotDone = false;
      return '银两不足 80 两。';
    }
    state.pc.silver -= 80;
    const target = state.npcs.find((n) => isActiveConsort(state, n) && !n.dirtHeld);
    if (target) {
      target.dirtHeld = true;
      addChronicle(state, `趁留守收买「${target.name}」殿内留守宫人，套出一份实锤把柄！`, '留守套密');
      return `重金见效！已套出「${target.name}」的隐秘实锤把柄！`;
    }
    applyFx(state, { cunning: 4 });
    return '各宫把柄你大多已掌握，此番收买又涨了几分心计。';
  }
  applyFx(state, { health: 5, maskCrack: -12, mood: 4 });
  return '闭门静修几日，精神焕发且假面破绽大减（体质+50 · 破绽-12）！';
}

/** 结算「木兰射猎 / 行宫投壶」小游戏 */
export function settleArcheryMiniGame(
  state: GameState,
  score: number,
  bullseyes: number
): string {
  ensureIntriguePlus(state);
  const tour = state.imperialTour!;
  tour.miniGameDone = true;
  const isHunt = tour.kind === 'hunt';
  const actName = isHunt ? '木兰射猎' : '行宫投壶';

  if (bullseyes >= 3 || score >= 280) {
    applyFx(state, { favor: 8, prestige: 6, silver: 150, mood: 4 });
    state.pc.merit = true;
    addChronicle(state, `${actName}三箭连中红心（得分 ${score}），圣上大悦赐头彩 150 两并记御前嘉奖！`, `${actName}夺魁`);
    return `满堂喝彩！${actName}三发全中红心，获御赐头彩 150 两（圣宠+80 · 威望+60）！`;
  }
  if (score >= 140) {
    applyFx(state, { favor: 4, prestige: 3, silver: 60, mood: 2 });
    addChronicle(state, `${actName}表现亮眼（得分 ${score}），获圣上赐银 60 两。`, `${actName}获赏`);
    return `好身手！${actName}斩获佳绩，御赐彩头 60 两（圣宠+40 · 威望+30）！`;
  }
  applyFx(state, { mood: 1, favor: 1 });
  return `${actName}虽未拔得头筹，也算在御前露了脸（圣宠+10 · 心境+10）。`;
}

/** 结算「夜探空宫 · 躲灯笼」潜行小游戏 */
export function settleStealthMiniGame(
  state: GameState,
  mode: 'dirt' | 'plant',
  targetId: string,
  success: boolean
): string {
  ensureIntriguePlus(state);
  const tour = state.imperialTour!;
  tour.miniGameDone = true;
  const target = state.npcs.find((n) => n.id === targetId);
  const name = target?.name || '政敌';

  if (!success) {
    const fine = Math.min(state.pc.silver, 50);
    state.pc.silver -= fine;
    applyFx(state, { suspicion: 7, maskCrack: 10 });
    addChronicle(state, `夜探「${name}」空宫时不慎被巡逻灯笼惊动，急塞封口银 ${fine} 两脱身。`, '夜探险露');
    return `巡逻太监灯笼扫过！你急塞封口银 ${fine} 两惊险脱身（忌惮+70 · 破绽+10）。`;
  }

  if (mode === 'plant') {
    tour.plantedTargetId = targetId;
    applyFx(state, { cunning: 5, ruthless: 4 });
    addChronicle(state, `趁「${name}」随驾不在，夜潜空宫在其寝殿枕下埋下违禁巫蛊物，静待回宫引爆！`, '夜探埋雷');
    return `埋雷成功！已将违禁物藏进「${name}」寝殿——待下月圣驾回宫，将自动引爆「回宫大搜查」！`;
  }

  if (target) target.dirtHeld = true;
  applyFx(state, { cunning: 5, silver: 60 });
  addChronicle(state, `夜探「${name}」空宫躲过巡逻灯笼，搜出其私藏密信把柄并顺走散银 60 两！`, '夜探得手');
  return `潜行大成！不仅拿到「${name}」的实锤把柄，还顺走案头散银 60 两（心计+50）！`;
}

/** 换月时检查行宫是否结束并触发回宫清算 */
export function checkTourReturn(
  state: GameState,
  rng: () => number = Math.random
): { theater?: TheaterState; toast?: string } {
  ensureIntriguePlus(state);
  const tour = state.imperialTour!;
  if (!tour.active) return {};
  const currentTotal = state.year * 12 + state.month;
  const endTotal = tour.year * 12 + tour.endMonth;
  if (currentTotal <= endTotal) return {};

  const plantedId = tour.plantedTargetId;
  const wasAccompany = tour.role === 'accompany';
  const wasGuarded = !!tour.palaceGuarded;
  const label = tour.kind === 'hunt' ? '木兰秋狝' : '圆明园避暑';

  tour.active = false;
  tour.plantedTargetId = undefined;

  if (plantedId) {
    const target = state.npcs.find((n) => n.id === plantedId);
    const name = target?.name || '政敌';
    return {
      theater: {
        bgKey: 'palace_hall',
        location: `回宫大搜查 · 引爆暗雷`,
        event: 'tour_return',
        eventId: plantedId,
        npcId: plantedId,
        beats: [
          {
            speaker: '慎刑司掌事',
            sprite: target?.sprite || 'hua',
            text: `圣驾方才自${label}回宫，你留守时埋在「${name}」寝殿枕下的违禁巫蛊物已被暗线“无意”翻出，此刻正呈在御案之上！`
          },
          {
            speaker: name,
            sprite: target?.sprite || 'hua',
            text: `“陛下明鉴！臣妾随驾在外多日，此物定是有人趁臣妾不在栽赃陷害！”`
          }
        ],
        beatIdx: 0,
        done: false,
        choices: [
          { label: '当庭铁证补刀 · 趁她立足未稳彻底扳倒', msg: '' },
          { label: '私下传话勒索 · 逼她交出 260 两封口银并伏低做小', msg: '' }
        ]
      }
    };
  }

  if (wasAccompany && !wasGuarded) {
    const stayingFoe = state.npcs.find(
      (n) => isActiveConsort(state, n) && !tour.companions.includes(n.id) && (n.hostility ?? 0) >= 650
    );
    if (stayingFoe && rng() < 0.28) {
      const loss = Math.min(state.pc.silver, 45);
      state.pc.silver -= loss;
      applyFx(state, { suspicion: 4 });
      return {
        toast: `自${label}回宫后发觉翠微宫曾遭人翻动！留守的「${stayingFoe.name}」趁你不在暗动了手脚（银-${loss} · 忌惮+40）。`
      };
    }
  }

  return { toast: `圣驾已自${label}平安回宫，六宫恢复常轨。` };
}

export function resolveTourReturnChoice(state: GameState, npcId: string, idx: number): string {
  const target = state.npcs.find((n) => n.id === npcId);
  const name = target?.name || '政敌';
  const actor = state.court.actors[npcId];

  if (idx === 0) {
    if (target) target.hostility = Math.min(1000, (target.hostility ?? 400) + 250);
    if (actor) {
      actor.profile.favor = Math.max(0, actor.profile.favor - 180);
      actor.profile.prestige = Math.max(0, actor.profile.prestige - 120);
      if (actor.profile.rankIdx > 0 && npcId !== 'queen') actor.profile.rankIdx--;
    }
    applyFx(state, { prestige: 8, cunning: 6, ruthless: 6 });
    addChronicle(state, `回宫大搜查人赃并获，「${name}」百口莫辩遭御前重罚降位！`, '回宫搜宫大捷');
    return `一击绝杀！「${name}」百口莫辩遭重罚禁足，你威望+80、心计+60！`;
  }

  state.pc.silver += 260;
  if (target) {
    target.dirtHeld = true;
    target.hostility = Math.max(0, (target.hostility ?? 400) - 80);
  }
  applyFx(state, { cunning: 5 });
  addChronicle(state, `暗中压下回宫搜查的巫蛊把柄，迫使「${name}」奉上 260 两封口银。`, '暗雷勒索');
  return `「${name}」花钱消灾，乖乖奉上 260 两私银并被你握死把柄！`;
}

// =========================
// 外戚过盛 · 危机剧场
// =========================

export function shouldTriggerClanCrisis(state: GameState, rng: () => number = Math.random): boolean {
  ensureIntriguePlus(state);
  if (state.crisis.active || state.pc.rankIdx >= 8) return false;
  if ((state.pc.family || 0) < 650) return false;
  const nowTotal = state.year * 12 + state.month;
  const last = state.clanBacklash!.lastCrisisMonth ?? -99;
  if (nowTotal - last < 6) return false;
  return rng() < 0.45;
}

export function buildClanCrisisTheater(state: GameState): TheaterState {
  ensureIntriguePlus(state);
  state.clanBacklash!.lastCrisisMonth = state.year * 12 + state.month;
  return {
    bgKey: 'palace_hall',
    location: '外戚过盛 · 御前试探',
    event: 'clan_crisis',
    beats: [
      {
        speaker: state.emp.name || '圣上',
        sprite: 'emperor',
        text: `御书房内烛影摇红，${state.emp.name}将一叠御史弹劾折子轻轻推到你面前：“你母族如今门生故吏遍布朝野（势力 ${state.pc.family}），近日连地方盐政都敢插手了——爱妃觉得，朕该如何处置？”`
      },
      {
        speaker: '心念电转',
        sprite: state.pc.lookId,
        text: '这是帝王对外戚权势过盛的敲打。你是趁机交出贪墨族亲的账本「大义灭亲」换帝王死心塌地的信任，还是砸银子替家里抹平，抑或借势暗蓄兵权？'
      }
    ],
    beatIdx: 0,
    done: false,
    choices: [
      { label: '大义灭亲 · 亲自递上族亲账本（势力-160 · 忌惮-180 · 圣宠+70 · 吞私银+180两）', msg: '' },
      { label: '砸银消灾 · 捐银 350 两充边并令母族收敛（忌惮-80 · 势力-40）', msg: '' },
      { label: '暗蓄兵权 · 借外戚威势拉拢边将（兵权+70 · 忌惮+110 · 宫变胜率永久+10%）', msg: '' }
    ]
  };
}

export function resolveClanCrisisChoice(state: GameState, idx: number): string {
  ensureIntriguePlus(state);
  if (idx === 0) {
    applyFx(state, { family: -16, suspicion: -18, favor: 7, prestige: 5, silver: 180 });
    addChronicle(state, '外戚过盛之际你果断大义灭亲，亲呈贪墨族亲账本，龙颜大悦且顺手收拢私银 180 两！', '大义灭亲');
    return '圣上龙颜大悦，赞你深明大义（忌惮-180 · 圣宠+70 · 威望+50 · 顺手吞下私银+180两）！';
  }
  if (idx === 1) {
    if (state.pc.silver < 350) {
      applyFx(state, { suspicion: 8, family: -6 });
      return '私库不足 350 两未能及时填窟窿，圣上冷哼作罢（忌惮+80 · 势力-60）。';
    }
    state.pc.silver -= 350;
    applyFx(state, { suspicion: -8, family: -4, prestige: 2 });
    addChronicle(state, '出银 350 两替母族捐边消灾，暂时平息帝王猜忌。', '捐银消灾');
    return '重金充边换来圣上颔首，外戚风波暂歇（银-350 · 忌惮-80 · 势力-40）。';
  }
  state.clanBacklash!.armed = true;
  applyFx(state, { military: 7, suspicion: 11, ruthless: 4 });
  addChronicle(state, '面对帝王敲打你暗中授意母族结交边将，外戚兵权暗成气候（宫变胜率永久+10%）！', '外戚暗蓄兵权');
  return '险棋已落！母族暗通边军（兵权+70 · 忌惮+110 · 宫变胜率永久+10%）！';
}

// =========================
// 炉火合香 · 控温炼药小游戏结算
// =========================

export function settleAlchemyMiniGame(
  state: GameState,
  recipeId: string,
  cost: number,
  grade: 'perfect' | 'normal' | 'boom'
): string {
  const item = state.items.find((x) => x.id === recipeId);
  if (!item) return '药方未明，本次开炉作罢。';

  state.pc.silver = Math.max(0, state.pc.silver - cost);

  if (grade === 'perfect') {
    item.qty += 2;
    applyFx(state, { mood: 3, talent: 2 });
    addChronicle(state, `寝宫开炉精准控火，一炉炼出极品「${item.name}」×2，满室生香！`, '炉火合香 · 极品双成');
    return `火候绝妙！一炉双成获得极品「${item.name}」×2（心境+30 · 才艺+20）！`;
  }

  if (grade === 'normal') {
    item.qty += 1;
    applyFx(state, { mood: 1 });
    return `文火稳成！获得「${item.name}」×1（消耗 ${cost} 两）。`;
  }

  const refund = Math.floor(cost * 0.4);
  state.pc.silver += refund;
  const calm = state.items.find((x) => x.id === 'incense_calm');
  if (calm) calm.qty += 1;
  applyFx(state, { mood: 1 });
  return `噗嗤炸炉！一团奇香紫烟熏得满殿宫人连打喷嚏，幸好抢救出残料退银 ${refund} 两，顺手得了「安神熏香」×1！`;
}
