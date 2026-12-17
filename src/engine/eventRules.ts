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

    default:
      return true;
  }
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
