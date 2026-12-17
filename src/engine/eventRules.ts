import type { SceneTemplate } from '@/data/events';
import { RANKS } from '@/data/items';
import type { GameState, SpecialEventConfig, TheaterChoice } from '@/types/game';
import { isLiving } from './vitals';
import { dowagerAlive } from './worldIdentity';

const WINTER_MONTHS = new Set([11, 12, 1, 2]);
const SPRING_EXAM_MONTHS = new Set([2, 3, 4]);
const AUTUMN_HUNT_MONTHS = new Set([8, 9, 10]);

/** 判断随机奇遇在当前时间、角色生死、位分与资产状态下是否合理触发 */
export function isSpecialEventEligible(state: GameState, ev: SpecialEventConfig): boolean {
  const m = state.month;
  const hasShop = state.estate.shops.some((sh) => sh.owned && sh.status === 'open');
  const hasLivingChild = state.children.some((c) => !c.deceased);
  const empActive = !state.emp.deceased && state.emp.health > 150;
  const queenActive =
    state.queenState.status === 'active' &&
    state.queenState.holderNpcId !== 'pc' &&
    state.pc.rankIdx < 7 &&
    isLiving(state, 'queen');

  switch (ev.id) {
    // 季节 / 节令约束
    case 'ev_charcoal':
    case 'ev_snow_zither':
      return WINTER_MONTHS.has(m);
    case 'ev_snow_hotpot':
      return WINTER_MONTHS.has(m) && isLiving(state, 'rom_concubine');
    case 'ev_emp_cold':
      return WINTER_MONTHS.has(m) && empActive && isLiving(state, 'wen');
    case 'ev_dragon_boat':
      return m === 5;
    case 'ev_qixi_needle':
      return m === 7;
    case 'ev_imperial_exam':
      return SPRING_EXAM_MONTHS.has(m) && isLiving(state, 'rom_minister');

    // 角色生死与在位约束
    case 'ev_dowager_test':
    case 'ev_herbal_formula':
      return dowagerAlive(state);
    case 'ev_queen_scold':
      return queenActive;
    case 'ev_cat_cup':
    case 'ev_crab_pastry':
      return isLiving(state, 'hua');
    case 'ev_pond_fall':
      return isLiving(state, 'concubine_liu');
    case 'ev_sister_borrow':
    case 'ev_grape_wine':
    case 'ev_palace_fire':
      return isLiving(state, 'rom_concubine');
    case 'ev_lost_rx':
      return isLiving(state, 'wen');
    case 'ev_night_patrol':
    case 'ev_storyteller':
    case 'ev_secret_tunnel_map':
      return isLiving(state, 'lu');
    case 'ev_opera':
      return isLiving(state, 'rom_actor');
    case 'ev_star_omen':
      return isLiving(state, 'rom_master');
    case 'ev_old_song_moonlight':
      return empActive && isLiving(state, 'concubine_shen');

    // 资产 / 子嗣 / 宠幸 / 资历约束
    case 'ev_nurse_pastry':
      return hasLivingChild;
    case 'ev_pet_sachet':
      return state.pets.some((p) => p.owned);
    case 'ev_estate_crisis':
    case 'ev_silk_imitation':
      return hasShop;
    case 'ev_casino_whale':
      return state.year >= 2 && (hasShop || state.pc.silver >= 200);
    case 'ev_brothel_poet_night':
      return state.year >= 2;
    case 'ev_rookie_provoke':
      return state.pc.rankIdx >= 2 || state.year >= 2;
    case 'ev_royal_kids_quarrel':
      return state.otherHeirs.filter((h) => !h.deceased && h.age >= 6).length >= 2;
    case 'ev_emperor_incognito':
      return !state.emp.deceased && state.emp.health > 200 && state.pc.favor >= 150;
    case 'ev_poetry':
    case 'ev_cat_emperor':
    case 'ev_portrait_painter':
      return empActive;

    // 12 种帝王性格专属条件奇遇（每种性格各 2 个，共 24 个）
    case 'ev_emp_suspicious_ledger':
    case 'ev_emp_suspicious_tea':
      return empActive && state.emp.persId === 'emp_suspicious';
    case 'ev_emp_playboy_lantern':
    case 'ev_emp_playboy_mask':
      return empActive && state.emp.persId === 'emp_playboy';
    case 'ev_emp_obsessive_jade':
    case 'ev_emp_obsessive_letter':
      return empActive && state.emp.persId === 'emp_obsessive' && state.pc.favor >= 140;
    case 'ev_emp_kind_relief':
    case 'ev_emp_kind_pardon':
      return empActive && state.emp.persId === 'emp_kind';
    case 'ev_emp_fierce_hunt':
    case 'ev_emp_fierce_border':
      return empActive && state.emp.persId === 'emp_fierce';
    case 'ev_emp_weak_medicine':
    case 'ev_emp_weak_sun':
      return !state.emp.deceased && state.emp.persId === 'emp_weak';
    case 'ev_emp_ascetic_sutra':
    case 'ev_emp_ascetic_snow':
      return empActive && state.emp.persId === 'emp_ascetic';
    case 'ev_emp_miser_audit':
    case 'ev_emp_miser_fabric':
      return empActive && state.emp.persId === 'emp_miser';
    case 'ev_emp_literary_poem':
    case 'ev_emp_literary_paint':
      return empActive && state.emp.persId === 'emp_literary';
    case 'ev_emp_capricious_feast':
    case 'ev_emp_capricious_dice':
      return empActive && state.emp.persId === 'emp_capricious';
    case 'ev_emp_filial_longevity':
    case 'ev_emp_filial_birthday':
      return empActive && state.emp.persId === 'emp_filial' && dowagerAlive(state);
    case 'ev_emp_disguised_chess':
    case 'ev_emp_disguised_bird':
      return empActive && state.emp.persId === 'emp_disguised';

    // 太后 / 嫔妃 / 前朝 / 攻略对象 / 宫人侍卫 / 舆论条件事件
    case 'ev_dowager_iron_test':
      return (
        dowagerAlive(state) &&
        ['dowager_iron', 'dowager_schemer', 'dowager_stepmother'].includes(state.dowager.persId)
      );
    case 'ev_queen_chess_invite':
      return queenActive && (state.pc.rankIdx >= 1 || state.pc.prestige >= 260);
    case 'ev_hua_silk_clash':
      return (
        isLiving(state, 'hua') &&
        (state.pc.favor >= 180 || (state.npcs.find((n) => n.id === 'hua')?.hostility ?? 0) >= 350)
      );
    case 'ev_su_wanqing_secret':
      return (
        isLiving(state, 'rom_concubine') &&
        (state.npcs.find((n) => n.id === 'rom_concubine')?.bond ?? 0) >= 350
      );
    case 'ev_shen_liu_poetry':
      return isLiving(state, 'concubine_shen') && isLiving(state, 'concubine_liu');
    case 'ev_official_court_letter':
      return (
        state.pc.rankIdx >= 2 ||
        state.pc.family >= 280 ||
        (state.courtOfficials || []).some((o) => o.bond >= 420)
      );
    case 'ev_wen_herb_night':
      return (
        isLiving(state, 'wen') &&
        (state.pc.health < 780 || (state.npcs.find((n) => n.id === 'wen')?.bond ?? 0) >= 350)
      );
    case 'ev_lu_night_patrol':
      return (
        isLiving(state, 'lu') &&
        (state.pc.suspicion >= 200 ||
          (state.npcs.find((n) => n.id === 'lu')?.bond ?? 0) >= 320 ||
          state.year >= 2)
      );
    case 'ev_prince_tea_whisper':
      return (
        isLiving(state, 'rom_prince') &&
        (hasShop ||
          state.pc.silver >= 260 ||
          Boolean(state.npcs.find((n) => n.id === 'rom_prince')?.unlocked))
      );
    case 'ev_minister_hostage_echo':
      return (
        isLiving(state, 'rom_minister') &&
        isLiving(state, 'rom_hostage') &&
        (state.year >= 2 || state.pc.popularity >= 250)
      );
    case 'ev_master_actor_omen':
      return (
        isLiving(state, 'rom_master') &&
        isLiving(state, 'rom_actor') &&
        (state.year >= 2 || state.pc.cunning >= 360)
      );
    case 'ev_servant_qingdai_tip':
      return isLiving(state, 'maid_qingdai');
    case 'ev_eunuch_guard_favor':
      return state.pc.silver >= 60 || state.pc.rankIdx >= 1;
    case 'ev_rumor_storm_counter':
      return state.pc.suspicion >= 180 || state.pc.prestige >= 320 || state.year >= 2;
    case 'ev_dowager_buddhist_lamp':
      return dowagerAlive(state) && ['dowager_buddhist', 'dowager_heir'].includes(state.dowager.persId);
    case 'ev_dowager_hedonist_opera':
      return (
        dowagerAlive(state) &&
        ['dowager_hedonist', 'dowager_clan', 'dowager_resentful'].includes(state.dowager.persId)
      );
    case 'ev_queen_winter_coal':
      return queenActive && (WINTER_MONTHS.has(m) || state.pc.rankIdx >= 1);
    case 'ev_hua_archery_dare':
      return isLiving(state, 'hua');
    case 'ev_su_wanqing_tea_poison':
      return isLiving(state, 'rom_concubine');
    case 'ev_shen_rare_scroll':
      return isLiving(state, 'concubine_shen');
    case 'ev_liu_kitchen_raid':
      return isLiving(state, 'concubine_liu');
    case 'ev_official_censor_audit':
      return state.year >= 2 || state.pc.family >= 260;
    case 'ev_official_general_banquet':
      return state.pc.rankIdx >= 1 || state.pc.military >= 150;
    case 'ev_official_treasury_market':
      return hasShop || state.pc.silver >= 180;
    case 'ev_wen_rain_umbrella':
      return isLiving(state, 'wen');
    case 'ev_lu_west_gate_pass':
      return isLiving(state, 'lu');
    case 'ev_prince_auction_bid':
      return isLiving(state, 'rom_prince') && state.pc.silver >= 80;
    case 'ev_shenxing_file_leak':
      return state.year >= 2 || state.pc.cunning >= 320;

    default:
      return true;
  }
}

const EMPEROR_PERSONALITY_EVENT_IDS = new Set([
  'ev_emp_suspicious_ledger',
  'ev_emp_suspicious_tea',
  'ev_emp_playboy_lantern',
  'ev_emp_playboy_mask',
  'ev_emp_obsessive_jade',
  'ev_emp_obsessive_letter',
  'ev_emp_kind_relief',
  'ev_emp_kind_pardon',
  'ev_emp_fierce_hunt',
  'ev_emp_fierce_border',
  'ev_emp_weak_medicine',
  'ev_emp_weak_sun',
  'ev_emp_ascetic_sutra',
  'ev_emp_ascetic_snow',
  'ev_emp_miser_audit',
  'ev_emp_miser_fabric',
  'ev_emp_literary_poem',
  'ev_emp_literary_paint',
  'ev_emp_capricious_feast',
  'ev_emp_capricious_dice',
  'ev_emp_filial_longevity',
  'ev_emp_filial_birthday',
  'ev_emp_disguised_chess',
  'ev_emp_disguised_bird'
]);

const CONTEXTUAL_BOOST_EVENT_IDS = new Set([
  'ev_dowager_iron_test',
  'ev_dowager_buddhist_lamp',
  'ev_dowager_hedonist_opera',
  'ev_queen_chess_invite',
  'ev_queen_winter_coal',
  'ev_hua_silk_clash',
  'ev_hua_archery_dare',
  'ev_su_wanqing_secret',
  'ev_su_wanqing_tea_poison',
  'ev_shen_liu_poetry',
  'ev_shen_rare_scroll',
  'ev_liu_kitchen_raid',
  'ev_official_court_letter',
  'ev_official_censor_audit',
  'ev_official_general_banquet',
  'ev_official_treasury_market',
  'ev_wen_herb_night',
  'ev_wen_rain_umbrella',
  'ev_lu_night_patrol',
  'ev_lu_west_gate_pass',
  'ev_prince_tea_whisper',
  'ev_prince_auction_bid',
  'ev_minister_hostage_echo',
  'ev_master_actor_omen',
  'ev_servant_qingdai_tip',
  'ev_eunuch_guard_favor',
  'ev_rumor_storm_counter',
  'ev_shenxing_file_leak',
  'ev_charcoal',
  'ev_snow_zither',
  'ev_snow_hotpot',
  'ev_emp_cold',
  'ev_dragon_boat',
  'ev_qixi_needle',
  'ev_imperial_exam'
]);

/** 按帝王性格与当前局势加权抽取随机事件，优先避开近期已触发事件 */
export function pickWeightedSpecialEvent(
  _state: GameState,
  eligible: SpecialEventConfig[],
  recentIds: string[] = [],
  rng: () => number = Math.random
): SpecialEventConfig | null {
  if (!eligible.length) return null;
  const recentSet = new Set(recentIds);
  const fresh = eligible.filter((ev) => !recentSet.has(ev.id));
  const pool = fresh.length ? fresh : eligible;
  const weights = pool.map((ev) => {
    if (EMPEROR_PERSONALITY_EVENT_IDS.has(ev.id)) return 2.6;
    if (CONTEXTUAL_BOOST_EVENT_IDS.has(ev.id)) return 1.8;
    return 1.0;
  });
  const total = weights.reduce((acc, w) => acc + w, 0);
  let cursor = rng() * total;
  for (let i = 0; i < pool.length; i++) {
    cursor -= weights[i];
    if (cursor <= 0) return pool[i];
  }
  return pool[pool.length - 1];
}

/** 判断地点剧场在当前时节、角色状态与中宫格局下是否合理触发 */
export function isSceneEligible(state: GameState, sceneKey: string): boolean {
  const m = state.month;
  switch (sceneKey) {
    case 'cining_tea':
      return dowagerAlive(state);
    case 'queen_audience':
      return (
        state.queenState.status === 'active' &&
        state.queenState.holderNpcId !== 'pc' &&
        state.pc.rankIdx < 7 &&
        isLiving(state, 'queen')
      );
    case 'garden_hua':
      return isLiving(state, 'hua') && isLiving(state, 'rom_concubine');
    case 'hospital_rain':
      return isLiving(state, 'wen');
    case 'master_stars':
      return isLiving(state, 'rom_master');
    case 'actor_opera':
      return isLiving(state, 'rom_actor');
    case 'minister_meet':
      return isLiving(state, 'rom_minister');
    case 'prince_villa':
      return isLiving(state, 'rom_prince');
    case 'cold_palace':
      return isLiving(state, 'lu');
    case 'moon_feast':
      return (
        m === 8 &&
        state.queenState.status === 'active' &&
        isLiving(state, 'queen') &&
        isLiving(state, 'concubine_shen')
      );
    case 'snow_plum':
      return WINTER_MONTHS.has(m) && isLiving(state, 'rom_concubine');
    case 'lantern_night':
      return m === 1 && isLiving(state, 'rom_actor');
    case 'autumn_hunt':
      return AUTUMN_HUNT_MONTHS.has(m) && !state.emp.deceased && isLiving(state, 'hua');
    case 'emperor_tea':
    case 'court_storm':
      return !state.emp.deceased;
    case 'eunuch_auction':
      return true;
    default:
      return true;
  }
}

/** 获取剧场选项的银两消耗（用于校验银两是否充足） */
export function getTheaterChoiceCost(choice: TheaterChoice | undefined): number {
  const delta = choice?.fx?.silver;
  return typeof delta === 'number' && delta < 0 ? Math.abs(delta) : 0;
}

const DEFAULT_NPC_NAMES: Array<[string, string]> = [
  ['hua', '林疏影'],
  ['rom_concubine', '苏婉清'],
  ['wen', '温叙白'],
  ['lu', '陆沉舟'],
  ['rom_master', '谢云鹤'],
  ['rom_actor', '柳惊鸿'],
  ['rom_minister', '裴清晏'],
  ['rom_prince', '萧承曜'],
  ['rom_hostage', '赫连烬'],
  ['concubine_shen', '沈知微'],
  ['concubine_liu', '柳盈盈']
];

/** 将文案中写死的默认帝王/NPC姓名与新人称谓适配为当前周目与位分 */
export function adaptNarrativeText(state: GameState, text: string): string {
  if (!text) return text;
  let out = text;
  if (state.emp.name && state.emp.name !== '萧景琰') {
    out = out.replaceAll('萧景琰', state.emp.name);
  }
  const queenNpc = state.npcs.find((n) => n.id === 'queen');
  if (queenNpc?.name && queenNpc.name !== '谢皇后') {
    out = out.replaceAll('谢皇后', queenNpc.name);
  }
  const dowagerNpc = state.npcs.find((n) => n.id === 'dowager');
  if (dowagerNpc?.name && dowagerNpc.name !== '周太后') {
    out = out.replaceAll('周太后', dowagerNpc.name);
  }
  for (const [id, fallbackName] of DEFAULT_NPC_NAMES) {
    const npc = state.npcs.find((n) => n.id === id);
    if (npc?.name && npc.name !== fallbackName) {
      out = out.replaceAll(fallbackName, npc.name);
    }
  }
  if (out.includes('新晋的小主') && state.pc.rankIdx >= 3) {
    const rankName = RANKS[state.pc.rankIdx]?.name || '娘娘';
    const address = state.pc.rankIdx >= 5 ? `${rankName}娘娘` : rankName;
    out = out.replaceAll('新晋的小主', address);
  }
  return out;
}

/** 适配剧场模板中的动态姓名与称谓 */
export function adaptTheaterTemplate(state: GameState, template: SceneTemplate): SceneTemplate {
  return {
    ...template,
    location: adaptNarrativeText(state, template.location),
    beats: template.beats.map((b) => ({
      ...b,
      speaker: adaptNarrativeText(state, b.speaker),
      text: adaptNarrativeText(state, b.text)
    })),
    choices: template.choices.map((c) => ({
      ...c,
      label: adaptNarrativeText(state, c.label),
      msg: adaptNarrativeText(state, c.msg)
    }))
  };
}

/** 适配随机奇遇文案，并过滤指向已故角色且非必需的选项 */
export function adaptSpecialEvent(state: GameState, ev: SpecialEventConfig): SpecialEventConfig {
  const adaptedChoices = ev.choices.map((c) => ({
    ...c,
    label: adaptNarrativeText(state, c.label),
    log: c.log ? adaptNarrativeText(state, c.log) : c.log,
    toast: c.toast ? adaptNarrativeText(state, c.toast) : c.toast
  }));
  const filtered = adaptedChoices.filter((c) => {
    if (c.npcBond?.id === 'dowager' && !dowagerAlive(state)) return false;
    if (c.npcBond && !isLiving(state, c.npcBond.id)) return false;
    if (c.npcHostility && !isLiving(state, c.npcHostility.id)) return false;
    return true;
  });
  return {
    ...ev,
    title: adaptNarrativeText(state, ev.title),
    desc: adaptNarrativeText(state, ev.desc),
    choices: filtered.length ? filtered : adaptedChoices
  };
}
