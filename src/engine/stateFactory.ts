import { ensureEmperorBond } from './emperorBond';
import { ensureIntriguePlus } from './palaceIntriguePlus';
import { recallExpiredOuting } from './outerAccess';
import { syncDowager, worldText } from './worldIdentity';
import { ensureOfficialCareer } from './courtPersonnel';
import { migrateScores } from './scores';
import { emptyPalaceLife, ensurePalaceLife } from './palaceLife';
import { createCrisisState } from './crisis';
import { createConsortState } from './imperialAudience';
import { DEFAULT_PALACE_DECORS, ITEMS_60, OUTFITS, PETS, RANKS } from '@/data/items';
import {
  DEFAULT_COURT_OFFICIALS,
  DEFAULT_OTHER_HEIRS,
  DEFAULT_PALACE_SERVANTS,
  NPCS_INIT
} from '@/data/rosters';
import type { GameSettings, GameState, SaveSnapshot } from '@/types/game';

import { courtTurn, emptyCourt } from './courtPlan';

export const CURRENT_SCHEMA_VERSION = 10;

export function deepClone<T>(obj: T): T {
  return JSON.parse(JSON.stringify(obj));
}

export function createDefaultSettings(): GameSettings {
  return {
    theme: 'light',
    layoutMode: 'auto',
    glassLevel: 'standard',
    fontSize: 'md',
    bgmOn: true,
    bgmVol: 65,
    bgmTrack: 'courtyard',
    soundOn: true,
    typeSpeed: 20,
    autoSave: true,
    activeApiId: 'api_ds',
    apiProfiles: [
      {
        id: 'api_ds',
        name: 'DeepSeek 官方',
        provider: 'deepseek',
        protocol: 'openai',
        baseUrl: 'https://api.deepseek.com/v1',
        apiKey: '',
        model: 'deepseek-chat'
      },
      {
        id: 'api_3p',
        name: '第三方中转示例',
        provider: 'custom',
        protocol: 'auto',
        baseUrl: 'https://api.your-relay.com/v1',
        apiKey: '',
        model: 'claude-3-7-sonnet'
      }
    ]
  };
}

export function createInitialGameState(savedSettings?: Partial<GameSettings> | null): GameState {
  const settings: GameSettings = {
    ...createDefaultSettings(),
    ...(savedSettings || {})
  };

  const state: GameState = {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    life: emptyPalaceLife(),
    court: emptyCourt(),
    terminal: null,
    generation: 1,
    dynastyNote: '',
    era: '乾元',
    year: 1,
    month: 3,
    xun: 0,
    ap: 3,
    maxAp: 3,
    tab: 'title',
    hasChildren: true,
    selectedChildId: 'c1',
    mapZone: 'inner',
    mapLevel: 1,
    selectedLocId: 'loc_garden',
    selectedSubIdx: null,
    activeRoom: null,
    archiveTab: 'npcs',
    npcFilter: 'all',
    itemCatFilter: '全部',
    selectedArchiveId: 'emperor',
    selectedItemId: 'incense_calm',
    unlockedEndings: [],
    lastEndingId: '',
    schemesTab: 'workshop',
    estate: {
      level: 1,
      monthlyIncome: 55,
      collectedMonth: 0,
      mode: 'safe',
      auditRisk: 10,
      debt: 0,
      shops: [
        { id: 'silk', name: '江南绸缎庄', owned: true, status: 'open', level: 1, minY: 18, maxY: 34, cost: 450, riskRate: 4, auditAdd: 1, perk: '稳健商号 · 奢靡/文雅风潮加乘，Lv.3顺风潮加容貌' },
        { id: 'teahouse', name: '听雨茶楼', owned: false, status: 'open', level: 1, minY: 24, maxY: 44, cost: 600, riskRate: 8, auditAdd: 2, perk: '稳健情报 · 月结心计提升，Lv.3偷看政敌行市重仓' },
        { id: 'herb', name: '鬼市药材行', owned: false, status: 'open', level: 1, minY: 45, maxY: 92, cost: 950, riskRate: 16, auditAdd: 6, perk: '高利高危 · 尚俭/尚武风潮加乘，Lv.3降险护体' },
        { id: 'casino', name: '聚宝暗赌坊', owned: false, status: 'open', level: 1, minY: 75, maxY: 165, cost: 1400, riskRate: 22, auditAdd: 10, perk: '暴利抽水 · Lv.3免行市暗桩代持附加税' },
        { id: 'brothel', name: '醉月画舫（风月楼）', owned: false, status: 'open', level: 1, minY: 85, maxY: 185, cost: 1650, riskRate: 18, auditAdd: 9, perk: '销金情报窟 · 心计势力双升，Lv.3顺风潮收益大涨' }
      ],
      retainers: {},
      ledger: [{ date: '乾元1年·2月', text: '江南绸缎庄明账结算，净入私库 +48 两' }]
    },
    pregnancy: {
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
    },
    consort: createConsortState(),
    actionReadyTurns: {},
    storyHistory: {},
    dialogueHistory: {},
    playerPoison: null,
    relationships: {},
    affair: { risk: 0, lastPartnerName: '' },
    crisis: createCrisisState(),
    queenState: {
      status: 'active',
      holderName: '谢皇后（中宫皇后）',
      holderNpcId: 'queen',
      vacantMonths: 0
    },
    servants: [
      { id: 's1', name: '青黛', role: '贴身大宫女', sprite: 'maid_qingdai', loyalty: 88, clever: 82, ambition: 18 },
      { id: 's2', name: '小顺子', role: '内廷小太监', sprite: 'hero_m11', loyalty: 74, clever: 78, ambition: 28 }
    ],
    apprentices: {},
    courtOfficials: deepClone(DEFAULT_COURT_OFFICIALS),
    palaceServants: deepClone(DEFAULT_PALACE_SERVANTS),
    otherHeirs: deepClone(DEFAULT_OTHER_HEIRS),
    npcViewMode: 'list',
    palaceDecorId: 'decor_bamboo',
    palaceDecors: deepClone(DEFAULT_PALACE_DECORS),
    subordinates: [
      { id: 'sub_liu', name: '柳盈盈', title: '柳答应 · 同宫低位', sprite: 'hero_f10', loyalty: 62, fear: 30, vassal: false },
      { id: 'sub_an', name: '安清婉', title: '安常在 · 同宫低位', sprite: 'hero_f11', loyalty: 48, fear: 40, vassal: false }
    ],
    courtCandidates: [
      { id: 'cand1', name: '林如月', origin: '书香清流', look: 'hero_f11', status: '待定' },
      { id: 'cand2', name: '赵明华', origin: '武将勋贵', look: 'hero_f12', status: '待定' },
      { id: 'cand3', name: '周清欢', origin: '江南商贾', look: 'hero_f15', status: '待定' }
    ],
    chronicles: [
      { date: '乾元1年·3月', title: '选秀入宫', detail: '初入翠微宫，深宫风波暗涌，万象始启。' }
    ],
    lettersLog: [
      { from: '苏婉清', date: '乾元1年·3月', body: '妹妹初入宫闱，切记防备翊坤宫炭火份例一事，若有需援处可随时密信相告。' }
    ],
    scheme: {
      itemId: 'poison_insomnia',
      actorId: 'maid_qingdai',
      scapegoatId: 'scheme_hanky',
      targetId: 'hua'
    },
    coup: { empWeakened: false, attempts: 0 },
    outerPass: { grantedXunKey: '', method: '' },
    triggeredFixedEvents: [],
    recentEncounterKeys: [],
    xunRumor: '初春宫闱风平浪静，各宫主位皆在暗自筹谋。',
    rumors: [
      { id: 'r1', target: '华贵妃 · 林疏影', content: '暗中克扣六宫炭火银两', spread: 58, cred: 62 },
      { id: 'r2', target: '内务府总管', content: '深夜出入冷宫私倒宫中旧物', spread: 34, cred: 48 }
    ],
    setupStep: 1,
    setupDraft: {
      pcName: '沈清辞',
      gender: 'female',
      pcLookId: 'hero_f19',
      pcAge: 17,
      originId: 'origin_scholar',
      persId: 'pc_pragmatic',
      traitIds: ['trait_sharp', 'trait_herbal'],
      empName: '萧景琰',
      era: '乾元',
      empLookId: 'emperor',
      empOrientation: 'both',
      empAge: 24,
      empPersId: 'emp_suspicious',
      dowagerAge: 46,
      dowagerFate: 'random',
      dowagerAlive: undefined,
      dowagerPersId: 'dowager_iron'
    },
    pc: {
      name: '沈清辞',
      gender: 'female',
      age: 17,
      lookId: 'hero_f19',
      outfitId: 'outfit_bamboo',
      rankIdx: 1,
      monthsInRank: 0,
      originId: 'origin_scholar',
      persId: 'pc_pragmatic',
      traitIds: ['trait_sharp', 'trait_herbal'],
      maskId: 'mask_innocent',
      maskCrack: 18,
      beauty: 300,
      cunning: 210,
      talent: 230,
      health: 840,
      luck: 330,
      prestige: 65,
      ruthless: 120,
      mood: 820,
      silver: 450,
      family: 210,
      popularity: 60,
      military: 20,
      favor: 130,
      suspicion: 240
    },
    emp: { lookId: 'emperor', health: 780, reserve: 50, taste: 50, name: '萧景琰', age: 24, orientation: 'both', persId: 'emp_suspicious', tyranny: 64 },
    dowager: { alive: true, name: '周太后', age: 46, sprite: 'dowager', persId: 'dowager_iron' },
    npcs: deepClone(NPCS_INIT),
    items: deepClone(ITEMS_60),
    outfits: deepClone(OUTFITS),
    pets: deepClone(PETS),
    children: [
      { id: 'c1', name: '萧承安', title: '大皇子', gender: 'male', age: 6, birthYear: 1, orientation: 'unset', health: 860, talent: 720, virtue: 680, recklessness: 24, ambition: 35, support: 480, nurseSafe: 90, titled: false, spouse: '' },
      { id: 'c2', name: '萧令仪', title: '长乐公主', gender: 'female', age: 4, birthYear: 1, orientation: 'unset', health: 900, talent: 640, virtue: 800, recklessness: 14, ambition: 18, support: 320, nurseSafe: 94, titled: false, spouse: '' }
    ],
    settingsTab: 'saves',
    settingsLevel: 1,
    editingApiId: null,
    apiDraft: null,
    showApiKey: false,
    theaterOpen: false,
    vn: null,
    settings
  };

  ensureWorldRosters(state);
  ensureImperialPolitics(state);
  ensurePalaceLife(state);
  ensureEmperorBond(state);
  ensureIntriguePlus(state);
  return state;
}

export function getDefaultTyranny(empPersId: string): number {
  const baseMap: Record<string, number> = {
    emp_fierce: 74,
    emp_suspicious: 64,
    emp_capricious: 60,
    emp_obsessive: 48,
    emp_weak: 18,
    emp_kind: 14,
    emp_literary: 20
  };
  return baseMap[empPersId] ?? 26;
}

/** 增量无损合并：确保旧档也拥有完整的 16 位前朝百官、8 位他宫宫人、5 位他宫皇嗣 */
export function ensureWorldRosters(state: GameState): void {
  if (!Array.isArray(state.courtOfficials) || !state.courtOfficials.length) {
    state.courtOfficials = deepClone(DEFAULT_COURT_OFFICIALS);
  } else {
    DEFAULT_COURT_OFFICIALS.forEach((def) => {
      const ex = state.courtOfficials.find((o) => o.id === def.id);
      if (!ex) {
        state.courtOfficials.push(deepClone(def));
      } else {
        if (!ex.clanRel) ex.clanRel = def.clanRel;
        if (!ex.heirMatch) ex.heirMatch = deepClone(def.heirMatch);
      }
    });
  }

  for (const official of state.courtOfficials) ensureOfficialCareer(state, official);
  if (!Array.isArray(state.palaceServants) || !state.palaceServants.length) {
    state.palaceServants = deepClone(DEFAULT_PALACE_SERVANTS);
  } else {
    DEFAULT_PALACE_SERVANTS.forEach((def) => {
      const existing = state.palaceServants.find((servant) => servant.id === def.id);
      if (!existing) state.palaceServants.push(deepClone(def));
      else if (def.perkKey === 'summon_boost' || def.perkKey === 'green_tablet') existing.perkLabel = def.perkLabel;
    });
  }

  if (!Array.isArray(state.otherHeirs)) {
    state.otherHeirs = deepClone(DEFAULT_OTHER_HEIRS);
  }

  if (!state.archiveTab) state.archiveTab = 'npcs';
  syncDowager(state);
}

export function ensureImperialPolitics(state: GameState): void {
  if (typeof state.pc.monthsInRank !== 'number') state.pc.monthsInRank = 0;
  if (!state.queenState) {
    const qNpc = (state.npcs || []).find((n) => n.id === 'queen');
    state.queenState = {
      status: 'active',
      holderName: qNpc ? `${qNpc.name}（中宫皇后）` : '谢皇后（中宫皇后）',
      holderNpcId: 'queen',
      vacantMonths: 0
    };
  }
  if (state.queenState.status === 'active' && state.queenState.holderNpcId && state.queenState.holderNpcId !== 'pc') {
    const holderId = state.queenState.holderNpcId;
    const qNpc = (state.npcs || []).find((n) => n.id === holderId);
    const qActor = state.court?.actors?.[holderId];
    if (!qNpc || qNpc.deceased || (qActor && qActor.status !== 'active')) {
      if (qNpc && /中宫|皇后/.test(qNpc.title)) {
        qNpc.title = qNpc.deceased || qActor?.status === 'dead'
          ? '故后（已故）'
          : qActor?.status === 'exiled'
            ? '废后（幽禁冷宫）'
            : '先朝太妃';
      }
      state.queenState = { status: 'vacant', holderNpcId: '', holderName: '中宫空悬', vacantMonths: 0 };
    } else if (!state.queenState.holderName || state.queenState.holderName === '中宫空悬') {
      state.queenState.holderName = `${qNpc.name}（中宫皇后）`;
    }
  }
  if (state.queenState.status === 'vacant' || (state.queenState.holderNpcId === 'pc' && state.pc.rankIdx < 7)) {
    state.queenState.holderNpcId = '';
    state.queenState.holderName = '中宫空悬';
    state.queenState.status = 'vacant';
    for (const n of state.npcs || []) {
      if (!/中宫|皇后/.test(n.title)) continue;
      const actor = state.court?.actors?.[n.id];
      if (n.deceased || actor?.status === 'dead') n.title = '故后（已故）';
      else if (actor?.status === 'exiled') n.title = '废后（幽禁冷宫）';
      else if (actor?.status === 'retired') n.title = '先朝太妃';
    }
  }
  if (state.emp) {
    if (typeof state.emp.tyranny !== 'number') {
      state.emp.tyranny = getDefaultTyranny(state.emp.persId);
    }
    if (!state.emp.lookId) {
      state.emp.lookId = 'emperor';
    }
    const empNpc = (state.npcs || []).find((n) => n.id === 'emperor');
    if (empNpc) empNpc.sprite = state.emp.lookId;
  }
}

/** 补齐原 HTML 原型缺失的 addChronicle 工具函数，防止运行时 ReferenceError */
export function addChronicle(state: GameState, detail: string, title = '宫廷纪事'): void {
  if (!Array.isArray(state.chronicles)) state.chronicles = [];
  state.chronicles.unshift({
    date: `${state.era}${state.year}年·${state.month}月`,
    title:worldText(state,title),
    detail:worldText(state,detail)
  });
}

export function createSnapshot(state: GameState, label: string, now: Date = new Date()): SaveSnapshot {
  const rankName = RANKS[state.pc.rankIdx]?.name || '常在';
  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    label,
    savedAt: `${now.getMonth() + 1}/${now.getDate()} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`,
    summary: `${state.era}${state.year}年${state.month}月 · ${state.pc.name}（${rankName}）· 银${state.pc.silver}两`,
    payload: deepClone({
      schemaVersion: CURRENT_SCHEMA_VERSION,
      era: state.era,
      year: state.year,
      month: state.month,
      xun: state.xun,
      ap: state.ap,
      court: state.court,
      life: state.life,
      terminal: state.terminal,
      generation: state.generation || 1,
      dynastyNote: state.dynastyNote || '',
      lastEndingId: state.lastEndingId || '',
      hasChildren: state.hasChildren,
      pc: state.pc,
      emp: state.emp,
      dowager: state.dowager,
      queenState: state.queenState,
      crisis: state.crisis,
      estate: state.estate,
      pregnancy: state.pregnancy,
      consort: state.consort,
      homeVisit: state.homeVisit,
      lifeCycle: state.lifeCycle,
      actionReadyTurns: state.actionReadyTurns,
      poetryContest: state.poetryContest,
      capitalTrend: state.capitalTrend,
      imperialTour: state.imperialTour,
      clanBacklash: state.clanBacklash,
      storyHistory: state.storyHistory,
      dialogueHistory: state.dialogueHistory,
      playerPoison: state.playerPoison,
      relationships: state.relationships,
      affair: state.affair,
      coup: state.coup,
      outerPass: state.outerPass,
      npcs: state.npcs,
      apprentices: state.apprentices,
      courtOfficials: state.courtOfficials,
      palaceServants: state.palaceServants,
      otherHeirs: state.otherHeirs,
      servants: state.servants,
      items: state.items,
      outfits: state.outfits,
      pets: state.pets,
      children: state.children,
      palaceDecorId: state.palaceDecorId,
      palaceDecors: state.palaceDecors,
      subordinates: state.subordinates,
      courtCandidates: state.courtCandidates,
      chronicles: state.chronicles,
      lettersLog: state.lettersLog,
      rumors: state.rumors,
      triggeredFixedEvents: state.triggeredFixedEvents,
      unlockedEndings: state.unlockedEndings,
      xunRumor: state.xunRumor
    })
  };
}

export function restoreSnapshot(state: GameState, snap: SaveSnapshot | null | undefined): boolean {
  if (!snap || !snap.payload) return false;
  const p = deepClone(snap.payload) as Partial<GameState> & {
    pc?: Partial<GameState['pc']> & { vigilance?: number; power?: number; traits?: string[] };
  };

  const legacy = (p.schemaVersion ?? snap.schemaVersion ?? 0) < 5;
  if (legacy) {
    for (const list of [p.npcs, p.courtOfficials, p.otherHeirs, p.children]) {
      if (Array.isArray(list)) list.forEach(migrateScores);
    }
    for (const actor of Object.values(p.court?.actors ?? {})) {
      if (actor?.profile) migrateScores(actor.profile);
    }
  }

  if (p.era) state.era = p.era;
  if (typeof p.year === 'number') state.year = p.year;
  if (typeof p.month === 'number') state.month = p.month;
  if (typeof p.xun === 'number') state.xun = p.xun as 0 | 1 | 2;
  if (typeof p.ap === 'number') state.ap = p.ap;
  state.generation = p.generation || 1;
  state.dynastyNote = p.dynastyNote || '';
  state.lastEndingId = p.lastEndingId || '';
  if (typeof p.hasChildren === 'boolean') state.hasChildren = p.hasChildren;

  if (p.pc) {
    // 兼容旧档别名字段归一化
    if (typeof p.pc.vigilance === 'number' && typeof p.pc.suspicion !== 'number') {
      p.pc.suspicion = p.pc.vigilance;
    }
    if (typeof p.pc.power === 'number' && typeof p.pc.family !== 'number') {
      p.pc.family = p.pc.power;
    }
    if (Array.isArray(p.pc.traits) && !Array.isArray(p.pc.traitIds)) {
      p.pc.traitIds = p.pc.traits;
    }
    if (legacy) migrateScores(p.pc);
    state.pc = { ...state.pc, ...p.pc, growthProgress:p.pc.growthProgress };
    // 防御旧档 off-by-one rankIdx 越界
    state.pc.rankIdx = Math.max(0, Math.min(RANKS.length - 1, state.pc.rankIdx));
  }

  if (p.emp) state.emp = { ...state.emp, ...p.emp, bond: p.emp.bond, health: p.emp.health ?? 780, reserve: p.emp.reserve ?? 50, taste: p.emp.taste ?? 50 };
  if (p.dowager) state.dowager = { ...state.dowager, ...p.dowager, alive:p.dowager.alive !== false };
  if (p.queenState) state.queenState = { ...state.queenState, ...p.queenState };
  state.crisis = { ...createCrisisState(), ...p.crisis };
  if (state.crisis.active && typeof p.crisis?.lastStartedTurn !== 'number') {
    state.crisis.lastStartedTurn = courtTurn(state);
  }
  if (p.estate) {
    state.estate = {
      ...state.estate,
      ...p.estate,
      retainers: p.estate.retainers ?? {},
      shops: (p.estate.shops || state.estate.shops).map((sh) => ({ ...sh, level: sh.level ?? 1 })),
      interestMonth: p.estate.interestMonth ?? ((p.schemaVersion ?? snap.schemaVersion ?? 0) < 8 ? p.estate.collectedMonth || undefined : undefined)
    };
  }
  if (p.pregnancy) state.pregnancy = { ...state.pregnancy, ...p.pregnancy };
  state.consort = { ...createConsortState(), ...p.consort };
  state.homeVisit = p.homeVisit;
  state.lifeCycle = p.lifeCycle;
  state.actionReadyTurns = { ...p.actionReadyTurns };
  state.poetryContest = p.poetryContest;
  state.capitalTrend = p.capitalTrend;
  state.imperialTour = p.imperialTour;
  state.clanBacklash = p.clanBacklash;
  state.storyHistory = { ...p.storyHistory };
  state.dialogueHistory = { ...p.dialogueHistory };
  state.playerPoison = p.playerPoison || null;
  state.relationships = { ...p.relationships };
  if (!p.relationships && state.consort.romanceChapters.includes(4)) {
    state.relationships.emperor = { trust: 8, stage: 4, lastChapterTurn: -999, committed: true };
  }
  if (p.affair) state.affair = { ...state.affair, ...p.affair };
  if (p.coup) state.coup = { ...state.coup, ...p.coup };
  if (p.outerPass) state.outerPass = { ...state.outerPass, ...p.outerPass };
  if (Array.isArray(p.npcs)) {
    state.npcs = p.npcs.map((npc: GameState['npcs'][number]) => {
      if (!npc.bio?.startsWith('【8大特殊攻略')) return npc;
      const original = NPCS_INIT.find((entry) => entry.id === npc.id);
      return original ? { ...npc, bio: original.bio } : npc;
    });
  }
  state.apprentices = { ...p.apprentices };
  if (Array.isArray(p.courtOfficials)) state.courtOfficials = p.courtOfficials;
  if (Array.isArray(p.palaceServants)) state.palaceServants = p.palaceServants;
  if (Array.isArray(p.otherHeirs)) state.otherHeirs = p.otherHeirs;
  if (Array.isArray(p.servants)) state.servants = p.servants;
  if (Array.isArray(p.items)) {
    state.items = p.items.map((item: GameState['items'][number]) => {
      if (!['incense_allure','med_fertility_tea','intel_disguise_pass','intel_makeup_kit'].includes(item.id)) return item;
      const original = ITEMS_60.find((entry) => entry.id === item.id);
      return original ? { ...item, name: original.name, desc: original.desc, fx: { ...original.fx } } : item;
    });
  }
  if (Array.isArray(p.outfits)) state.outfits = p.outfits;
  if (Array.isArray(p.pets)) state.pets = p.pets;
  if (Array.isArray(p.children)) state.children = p.children;
  if (p.palaceDecorId) state.palaceDecorId = p.palaceDecorId;
  if (Array.isArray(p.palaceDecors)) state.palaceDecors = p.palaceDecors;
  if (Array.isArray(p.subordinates)) state.subordinates = p.subordinates;
  if (Array.isArray(p.courtCandidates)) state.courtCandidates = p.courtCandidates;
  if (Array.isArray(p.chronicles)) state.chronicles = p.chronicles;
  if (Array.isArray(p.lettersLog)) state.lettersLog = p.lettersLog;
  if (Array.isArray(p.rumors)) state.rumors = p.rumors;
  if (Array.isArray(p.triggeredFixedEvents)) state.triggeredFixedEvents = p.triggeredFixedEvents;
  if (Array.isArray(p.unlockedEndings)) state.unlockedEndings = p.unlockedEndings;
  if (p.xunRumor) state.xunRumor = p.xunRumor;

  state.court = p.court?.id && typeof p.court.actors === 'object' && p.court.market ? p.court : emptyCourt();
  state.court.market.playerAvgCost ??= {};
  state.court.market.rumorBias ??= {};
  state.court.market.playerShorts ??= [];
  state.life = p.life?.people && Array.isArray(p.life.petitions) && p.life.household ? p.life : emptyPalaceLife();
  state.terminal = p.terminal && typeof p.terminal.epilogue === 'string' ? p.terminal : null;
  recallExpiredOuting(state);
  state.schemaVersion = CURRENT_SCHEMA_VERSION;
  ensureEmperorBond(state);
  ensureWorldRosters(state);
  ensureImperialPolitics(state);
  ensurePalaceLife(state);
  ensureIntriguePlus(state);
  return true;
}
