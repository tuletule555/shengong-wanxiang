import type { GameState, NpcState } from '@/types/game';
import { actionOnCooldown, currentTurn, isActiveConsort, lockAction } from './actionLimits';
import { imperialContact } from './emperorBond';
import { applyFx } from './formulas';
import { matchesEmperor, recordTablet } from './imperialAudience';
import { imperialBribeBlock } from './socialRules';
import { addChronicle } from './stateFactory';
import { dowagerAlive } from './worldIdentity';

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

export type TabletFrontPayment = 'silver' | 'gift_sachet' | 'beauty_rouge_box';

export interface EmperorPublicSpot {
  locId: 'loc_garden' | 'loc_dowager' | 'loc_observatory';
  name: string;
  scene: string;
  bestMasks: string[];
  bestOutfits: string[];
  hint: string;
}

export const EMPEROR_PUBLIC_SPOTS: EmperorPublicSpot[] = [
  {
    locId: 'loc_garden',
    name: '御花园 · 梅林',
    scene: '梅林吹笛 · 御花园秋千惊鸿',
    bestMasks: ['mask_flirty', 'mask_cold_scholar', 'mask_innocent'],
    bestOutfits: ['outfit_lotus', 'outfit_crimson', 'outfit_bamboo', 'outfit_exotic'],
    hint: '宜着烟雨荷纱、朱砂锦缎或竹青襦裙，配妖娆/才女/小白花假面'
  },
  {
    locId: 'loc_dowager',
    name: '慈宁宫 · 佛堂',
    scene: '慈宁佛堂抄经偶遇',
    bestMasks: ['mask_pious', 'mask_virtuous', 'mask_innocent'],
    bestOutfits: ['outfit_mourning', 'outfit_plain_white', 'outfit_bamboo'],
    hint: '宜着素雅衣裙，配礼佛/贤良/小白花假面'
  },
  {
    locId: 'loc_observatory',
    name: '观星台 · 祈福殿',
    scene: '观星高台祈福清谈',
    bestMasks: ['mask_cold_scholar', 'mask_pious', 'mask_virtuous'],
    bestOutfits: ['outfit_plain_white', 'outfit_bamboo', 'outfit_classic_old'],
    hint: '宜着清雅衣裳，配孤高才女或礼佛假面'
  }
];

const EMP_PREFERRED_MASKS: Record<string, string[]> = {
  emp_literary: ['mask_cold_scholar', 'mask_pious'],
  emp_ascetic: ['mask_pious', 'mask_virtuous'],
  emp_playboy: ['mask_flirty', 'mask_spoiled'],
  emp_capricious: ['mask_flirty', 'mask_spoiled'],
  emp_suspicious: ['mask_innocent', 'mask_obedient', 'mask_virtuous'],
  emp_fierce: ['mask_innocent', 'mask_virtuous'],
  emp_filial: ['mask_virtuous', 'mask_pious', 'mask_innocent'],
  emp_kind: ['mask_virtuous', 'mask_innocent', 'mask_pious'],
  emp_obsessive: ['mask_innocent', 'mask_cold_scholar'],
  emp_weak: ['mask_innocent', 'mask_virtuous'],
  emp_miser: ['mask_virtuous', 'mask_obedient'],
  emp_disguised: ['mask_cold_scholar', 'mask_innocent']
};

function canReceiveEmperorSummon(state: GameState): boolean {
  return !state.terminal && !state.crisis.active && !state.emp.deceased &&
    state.pc.health > 0 && state.emp.health > 0 && state.pc.rankIdx < 8 &&
    state.pc.age >= 18 && state.emp.age >= 18 && matchesEmperor(state);
}

// ============================================================================
// 路数 1：敬事房统一入口「新人首次承宠破冰（50两/赠物） · 高位/暗桩专属（80两）」
// ============================================================================

/** 是否仍处于「首次承宠前」的新人破冰阶段 */
export function isFirstConsortPending(state: GameState): boolean {
  return state.consort.lastEmpMonth < 0;
}

/** 当前阶段打点敬事房的银两价码：首次承宠前 50 两，之后高位/暗桩 80 两 */
export function tabletBribeCost(state: GameState): number {
  return isFirstConsortPending(state) ? 50 : 80;
}

export function frontRowTabletBlock(state: GameState): string {
  if (state.terminal || state.crisis.active || state.pc.rankIdx >= 8) return '眼下不宜打点敬事房。';
  if (state.emp.deceased || state.emp.health <= 0) return '御前暂停翻牌，此时打点无益。';
  if (state.pc.age < 18 || state.emp.age < 18) return '尚未成年，敬事房暂不挂绿头牌。';
  if (!matchesEmperor(state)) return '今上无意召你伴寝，打点敬事房无益。';
  if (state.consort.frontRowTablet || state.consort.bribed) return '本旬绿头牌已打点妥当，静候下旬翻牌。';
  if (isFirstConsortPending(state)) {
    if (state.pc.suspicion >= 700) return '近日御前忌惮甚重，敬事房小太监不敢接差。';
    return '';
  }
  return imperialBribeBlock(state, 'tablet');
}

export function moveGreenTabletToFront(
  state: GameState,
  payment: TabletFrontPayment
): { ok: boolean; message: string } {
  const block = frontRowTabletBlock(state);
  if (block) return { ok: false, message: block };

  const newbie = isFirstConsortPending(state);
  const cost = tabletBribeCost(state);

  if (payment !== 'silver' && !newbie) {
    return { ok: false, message: '首次承宠后敬事房不再收香囊胭脂，须备银 80 两打点。' };
  }

  if (payment === 'silver') {
    if (state.pc.silver < cost) {
      return {
        ok: false,
        message: newbie
          ? '现银不足 50 两，也可改赠亲绣香囊或江南胭脂匣。'
          : '打点敬事房须备银 80 两。'
      };
    }
    state.pc.silver -= cost;
  } else {
    const item = state.items.find((it) => it.id === payment && it.qty > 0);
    if (!item) {
      const label = payment === 'gift_sachet' ? '亲绣香囊' : '江南胭脂匣';
      return { ok: false, message: `行囊中暂无「${label}」。` };
    }
    item.qty--;
  }

  const paidText = payment === 'silver'
    ? `${cost} 两银子`
    : payment === 'gift_sachet'
      ? '「亲绣香囊」×1'
      : '「江南胭脂匣」×1';

  if (newbie) {
    state.consort.frontRowTablet = true;
    recordTablet(state, `新人破冰：托敬事房小太监将绿头牌挪至头排（打点 ${paidText}）`);
    return {
      ok: true,
      message: `已用${paidText}打点敬事房小太监，你的绿头牌被挪到了头一排，下旬翻牌机会大涨！`
    };
  }

  state.consort.bribed = true;
  recordTablet(state, `打点敬事房递牌至前排（耗银 ${cost} 两）`);
  return {
    ok: true,
    message: `已耗银 ${cost} 两打点敬事房，总管应下下旬替你递牌在前！`
  };
}

// ============================================================================
// 路数 2：公域蹲点偶遇「御花园 / 梅林 / 佛堂制造机缘」
// ============================================================================

export function getEmperorPublicLoc(state: GameState): EmperorPublicSpot {
  const turn = currentTurn(state);
  if (state.consort.emperorPublicTurn === turn && state.consort.emperorPublicLoc) {
    const existing = EMPEROR_PUBLIC_SPOTS.find((s) => s.locId === state.consort.emperorPublicLoc);
    if (existing) return existing;
  }
  const pool = dowagerAlive(state)
    ? EMPEROR_PUBLIC_SPOTS
    : EMPEROR_PUBLIC_SPOTS.filter((s) => s.locId !== 'loc_dowager');
  const seed = Math.abs(state.year * 37 + state.month * 11 + state.xun * 5 + state.emp.persId.length);
  const picked = pool[seed % pool.length] || EMPEROR_PUBLIC_SPOTS[0];
  if (state.consort.emperorPublicTurn !== turn) state.consort.emperorPublicHinted = false;
  state.consort.emperorPublicLoc = picked.locId;
  state.consort.emperorPublicTurn = turn;
  return picked;
}

export function isEmperorPublicHintActive(state: GameState): boolean {
  return Boolean(state.consort.emperorPublicHinted) &&
    state.consort.emperorPublicTurn === currentTurn(state) &&
    Boolean(state.consort.emperorPublicLoc);
}

export function inquireEmperorWhereabouts(state: GameState): { ok: boolean; spot?: EmperorPublicSpot; message: string } {
  if (state.terminal || state.crisis.active || state.pc.rankIdx >= 8) {
    return { ok: false, message: '眼下无须打听御驾行踪。' };
  }
  if (state.emp.deceased || state.emp.health <= 0) {
    return { ok: false, message: '圣体欠安，本旬未往公域散心。' };
  }
  const turn = currentTurn(state);
  const spot = getEmperorPublicLoc(state);
  if (state.consort.emperorPublicHinted && state.consort.emperorPublicTurn === turn) {
    return {
      ok: true,
      spot,
      message: `本旬洒扫小太监已递过话：陛下午后多半会去「${spot.name}」（${spot.hint}）。`
    };
  }
  if (state.pc.silver < 20) {
    return { ok: false, message: '打点洒扫小太监需备银 20 两。' };
  }
  state.pc.silver -= 20;
  state.consort.emperorPublicLoc = spot.locId;
  state.consort.emperorPublicTurn = turn;
  state.consort.emperorPublicHinted = true;
  return {
    ok: true,
    spot,
    message: `花 20 两向洒扫小太监打听得实信：陛下本旬午后会往「${spot.name}」散心！${spot.hint}。`
  };
}

export function findPublicEncounterRival(state: GameState, locId: string): NpcState | undefined {
  const turn = currentTurn(state);
  const scheduled = state.court.schedule.find((intent) =>
    intent.location === locId && intent.turn === turn && intent.status !== 'stopped' &&
    (state.court.actors[intent.actor]?.profile.rankIdx ?? 9) <= 3
  );
  if (scheduled) {
    const npc = state.npcs.find((n) => n.id === scheduled.actor && isActiveConsort(state, n, true));
    if (npc) return npc;
  }
  return state.npcs.find((n) =>
    isActiveConsort(state, n, true) && n.loc === locId &&
    (state.court.actors[n.id]?.profile.rankIdx ?? 2) <= 3
  );
}

export function calcPublicEncounterRate(state: GameState, locId: string): number {
  const spot = EMPEROR_PUBLIC_SPOTS.find((s) => s.locId === locId);
  if (!spot) return 0;
  const pc = state.pc;
  const empPref = EMP_PREFERRED_MASKS[state.emp.persId] ?? [];
  const maskMatchEmp = empPref.includes(pc.maskId) ? 15 : 0;
  const maskMatchSpot = spot.bestMasks.includes(pc.maskId) ? 9 : 0;
  const outfitMatchSpot = spot.bestOutfits.includes(pc.outfitId) ? 7 : 0;
  const charm = Math.max(pc.beauty, pc.talent) * 0.055 + Math.min(pc.beauty, pc.talent) * 0.015;
  const petBonus = state.pets.some((p) => p.id === 'pet_cat' && p.owned) ? 5 : 0;
  const raw = 24 + charm + maskMatchEmp + maskMatchSpot + outfitMatchSpot + petBonus +
    pc.luck * 0.012 - pc.suspicion * 0.025 - pc.maskCrack * 0.15;
  return Math.round(clamp(raw, 18, 90));
}

export function publicEncounterBlock(state: GameState, locId: string): string {
  if (state.terminal || state.crisis.active || state.pc.rankIdx >= 8) return '当前不宜在公域候驾。';
  if (state.emp.deceased || state.emp.health <= 0) return '圣体欠安，今日未见御驾出巡。';
  const turn = currentTurn(state);
  if (state.consort.publicEncounterTurn === turn) return '本旬已在公域候过驾，下旬再来。';
  if (!isEmperorPublicHintActive(state) || state.consort.emperorPublicLoc !== locId) {
    return '尚未打听得陛下本旬到此处的确切时辰。';
  }
  return '';
}

export function attemptPublicEmperorEncounter(
  state: GameState,
  locId: string,
  rng: () => number = Math.random
): { ok: boolean; success: boolean; summoned: boolean; rivalName?: string; message: string } {
  const block = publicEncounterBlock(state, locId);
  if (block) return { ok: false, success: false, summoned: false, message: block };

  const spot = EMPEROR_PUBLIC_SPOTS.find((s) => s.locId === locId)!;
  const turn = currentTurn(state);
  state.consort.publicEncounterTurn = turn;

  const rival = findPublicEncounterRival(state, locId);
  const rivalActor = rival ? state.court.actors[rival.id] : undefined;
  let rate = calcPublicEncounterRate(state, locId);

  if (rival) {
    const rivalPower = rivalActor
      ? Math.max(rivalActor.profile.beauty, rivalActor.profile.talent) * 0.5 + rivalActor.profile.cunning * 0.3
      : 260;
    const pcPower = Math.max(state.pc.beauty, state.pc.talent) * 0.5 + state.pc.cunning * 0.3;
    rate = clamp(rate + (pcPower - rivalPower) * 0.05, 16, 90);
  }

  const success = rng() * 100 < rate;
  if (success) {
    applyFx(state, { favor: 8, prestige: 3, mood: 4 });
    imperialContact(state);
    let summoned = false;
    if (canReceiveEmperorSummon(state) && !state.consort.summoned && state.consort.attendedTurn !== turn && rng() < 0.45) {
      state.consort.summoned = true;
      state.consort.source = '公域偶遇破冰';
      state.consort.tabletId = 'pc';
      summoned = true;
      recordTablet(state, `于${spot.name}偶遇圣驾破冰，获旨当晚伴驾`);
    } else if (canReceiveEmperorSummon(state)) {
      state.consort.frontRowTablet = true;
      recordTablet(state, `于${spot.name}偶遇圣驾，敬事房将你的绿头牌挪至头排`);
    }

    if (rival) {
      rival.unlocked = true;
      rival.hostility = Math.min(1000, rival.hostility + 65);
      addChronicle(
        state,
        `你在${spot.name}（${spot.scene}）与同来蹲点的「${rival.name}」抢镜交锋胜出，成功破冰得圣上垂目！`,
        '公域偶遇 · 抢镜胜出'
      );
      return {
        ok: true,
        success: true,
        summoned,
        rivalName: rival.name,
        message: `【新人抢镜交锋胜出！】你在${spot.name}力压同来蹲点的${rival.name}，凭容貌才情与假面契合引得圣上驻足！${summoned ? '圣上当即传旨今晚召你伴驾！' : '圣宠起跳，绿头牌已挪至头排！'}`
      };
    }

    addChronicle(state, `于${spot.name}巧遇${state.emp.name}，借「${spot.scene}」成功破冰获宠。`, '公域偶遇破冰');
    return {
      ok: true,
      success: true,
      summoned,
      message: `【偶遇破冰成功！】你在${spot.name}恰逢圣驾，${spot.scene}深合帝心！${summoned ? '圣上即刻宣旨今晚伴驾！' : '圣宠起跳，下旬绿头牌已挪至头排！'}`
    };
  }

  // 失败分支
  if (rival) {
    rival.unlocked = true;
    rival.hostility = Math.min(1000, rival.hostility + 30);
    if (rivalActor) rivalActor.profile.favor = Math.min(1000, rivalActor.profile.favor + 18);
    applyFx(state, { mood: -2, cunning: 2 });
    return {
      ok: true,
      success: false,
      summoned: false,
      rivalName: rival.name,
      message: `【新人抢镜惜败】${rival.name}也在${spot.name}蹲点，抢先一步引走了圣上目光。你记下她的路数（心计微升），下次可先调整假面与妆造！`
    };
  }

  applyFx(state, { mood: -1, cunning: 1 });
  return {
    ok: true,
    success: false,
    summoned: false,
    message: `御驾匆匆经过${spot.name}，未能留住圣上目光。不妨换上更贴合帝王性格的假面与华服，或精进容貌才艺再来！`
  };
}

// ============================================================================
// 路数 3A：曲线救国「太后举荐 · 太后赐宠」
// ============================================================================

export function dowagerRecommendBlock(state: GameState): string {
  if (!dowagerAlive(state)) return '本朝慈宁宫已无在世太后。';
  if (state.terminal || state.crisis.active || state.pc.rankIdx >= 8) return '眼下不宜请太后举荐。';
  if (state.emp.deceased || state.emp.health <= 0) return '龙体欠安，太后不便此时替人递话。';
  if (state.pc.age < 18 || state.emp.age < 18) return '尚未成年，太后暂不便赐宠侍寝。';
  if (!matchesEmperor(state)) return '今上无意召你伴寝，太后不便勉强。';
  const dowager = state.npcs.find((n) => n.id === 'dowager');
  if (!dowager || dowager.bond < 550) {
    return `须与太后好感达到 550（当前 ${dowager?.bond ?? 0}）方可触发太后举荐赐宠。`;
  }
  if (state.consort.summoned || state.consort.attendedTurn === currentTurn(state)) {
    return '本旬已有召幸安排，无须再请太后美言。';
  }
  if (actionOnCooldown(state, 'dowager-recommend')) {
    return '太后近三个月已为你美言过，切忌操之过急。';
  }
  return '';
}

export function requestDowagerRecommendation(state: GameState): { ok: boolean; message: string } {
  const block = dowagerRecommendBlock(state);
  if (block) return { ok: false, message: block };

  const dowager = state.npcs.find((n) => n.id === 'dowager');
  lockAction(state, 'dowager-recommend', 9);
  state.consort.summoned = true;
  state.consort.source = '太后赐宠';
  state.consort.tabletId = 'pc';
  applyFx(state, { favor: 6, prestige: 3, mood: 4 });
  imperialContact(state);
  const line = `${dowager?.name || '周太后'}在慈宁宫顺口提了一句「这孩子倒懂事，皇帝今晚去翠微宫坐坐吧」，强制触发太后赐宠！`;
  recordTablet(state, '太后御前举荐，钦点今晚前往翠微宫');
  addChronicle(state, line, '太后赐宠破冰');
  return { ok: true, message: `${line}（已直接无视养心殿门禁，可回寝殿「承恩」伴驾！）` };
}

// ============================================================================
// 路数 3B：曲线救国「抱高位宠妃大腿 · 蹭局露脸 / 高心计截胡」
// ============================================================================

export function isEligiblePatronConsort(state: GameState, npc: NpcState): boolean {
  if (!isActiveConsort(state, npc) || !npc.unlocked) return false;
  const actor = state.court.actors[npc.id];
  const rankIdx = actor?.profile.rankIdx ?? (npc.id === 'queen' ? 7 : npc.id === 'hua' ? 5 : 2);
  return rankIdx >= 3 && rankIdx > state.pc.rankIdx;
}

export function patronBanquetBlock(state: GameState, npcId: string, stealSpotlight = false): string {
  if (state.terminal || state.crisis.active || state.pc.rankIdx >= 8) return '眼下不宜蹭局伴驾。';
  if (state.emp.deceased || state.emp.health <= 0) return '御前暂停宴饮。';
  const npc = state.npcs.find((n) => n.id === npcId);
  if (!npc || !isEligiblePatronConsort(state, npc)) return '对方并非高于你的高位在宫妃嫔。';
  if (npc.bond < 450 || npc.hostility >= 350) {
    return `须与${npc.name}好感 ≥ 450 且敌意 < 350（当前好感 ${npc.bond} / 敌意 ${npc.hostility}）才肯带你蹭局。`;
  }
  if (actionOnCooldown(state, 'patron-banquet')) {
    return '近两月已借高位宠妃宫宴露过脸，暂缓再蹭。';
  }
  if (stealSpotlight && state.pc.cunning < 420 && state.pc.beauty < 500) {
    return '当场截胡须心计 ≥ 420 或容貌 ≥ 500 方有胜算。';
  }
  return '';
}

export function attendPatronBanquet(
  state: GameState,
  npcId: string,
  stealSpotlight: boolean,
  rng: () => number = Math.random
): { ok: boolean; summoned: boolean; message: string } {
  const block = patronBanquetBlock(state, npcId, stealSpotlight);
  if (block) return { ok: false, summoned: false, message: block };

  const npc = state.npcs.find((n) => n.id === npcId)!;
  const actor = state.court.actors[npc.id];
  lockAction(state, 'patron-banquet', 6);

  if (!stealSpotlight) {
    npc.bond = Math.min(1000, npc.bond + 24);
    applyFx(state, { favor: 5, talent: 2, mood: 3 });
    imperialContact(state);
    if (canReceiveEmperorSummon(state)) {
      state.consort.frontRowTablet = true;
    }
    addChronicle(state, `投靠「${npc.name}」借其宫宴陪侍伴驾，在御前体面露脸，彼此情谊更深。`, '高位蹭局露脸');
    return {
      ok: true,
      summoned: false,
      message: `你借${npc.name}宫中设宴当差伴驾，在御前稳稳露了脸！圣宠提升、${npc.name}好感+24，绿头牌已挪至头排。`
    };
  }

  // 高心计当场截胡：瞬间拉满原靠山敌意
  npc.hostility = Math.min(1000, npc.hostility + 380);
  npc.bond = Math.max(0, npc.bond - 160);
  npc.allied = false;

  const patronCunning = actor?.profile.cunning ?? 480;
  const chance = clamp(44 + (state.pc.cunning - patronCunning) * 0.05 + state.pc.beauty * 0.03 - state.pc.suspicion * 0.02, 20, 88);
  const won = rng() * 100 < chance;

  if (won) {
    applyFx(state, { favor: 11, prestige: 4, suspicion: 3 });
    imperialContact(state);
    let summoned = false;
    if (canReceiveEmperorSummon(state) && !state.consort.summoned && state.consort.attendedTurn !== currentTurn(state)) {
      state.consort.summoned = true;
      state.consort.source = '高位蹭局截胡';
      state.consort.tabletId = 'pc';
      summoned = true;
      recordTablet(state, `在${npc.name}宫宴当场截胡，御辇改道翠微宫`);
    }
    addChronicle(
      state,
      `借「${npc.name}」宫宴伴驾时当场截胡夺宠，虽令原靠山彻底反目，却一举杀入御前视野！`,
      '蹭局当场截胡'
    );
    return {
      ok: true,
      summoned,
      message: `【当场截胡成功！】你在${npc.name}宴席间巧夺圣上目光，${summoned ? '御驾当场改道翠微宫！' : '圣宠大涨！'}但${npc.name}当场翻脸，敌意暴涨至 ${npc.hostility}！`
    };
  }

  applyFx(state, { mood: -3, suspicion: 4 });
  addChronicle(state, `在「${npc.name}」宫宴试图截胡未成，反与原靠山彻底撕破脸。`, '蹭局截胡失手');
  return {
    ok: true,
    summoned: false,
    message: `【截胡失手】${npc.name}冷笑一声当场压下你的风头，原靠山敌意暴涨至 ${npc.hostility}，御前也略生疑心。`
  };
}
