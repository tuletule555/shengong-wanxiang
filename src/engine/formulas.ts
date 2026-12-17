import { MASK_EFFECTS, RANKS } from '@/data/items';
import { MAP_LOCATIONS } from '@/data/map';
import type {
  FxRecord,
  GameState,
  Gender,
  HeirState,
  MaskEffectMods,
  NpcState,
  Orientation,
  ShopState
} from '@/types/game';
import { ensureImperialPolitics, ensureWorldRosters } from './stateFactory';

const FX_LABELS: Record<string, string> = {
  beauty: '容貌',
  cunning: '心计',
  talent: '才艺',
  health: '体质',
  luck: '福缘',
  prestige: '威望',
  ruthless: '狠辣',
  mood: '心境',
  silver: '银两',
  family: '势力',
  popularity: '民望',
  military: '兵权',
  favor: '圣宠',
  suspicion: '忌惮',
  maskCrack: '破绽'
};

/** 归一化应用属性变化并返回飘字文案数组（纯逻辑，零 DOM 依赖，自动联动性格/词条/帝王性格被动修正） */
export function applyFx(state: GameState, fx: FxRecord | null | undefined): string[] {
  if (!fx) return [];
  const msgs: string[] = [];
  const alias: Record<string, string> = { vigilance: 'suspicion', power: 'family' };
  const pc = state.pc as unknown as Record<string, number>;
  const traits = state.pc.traitIds || [];

  Object.entries(fx).forEach(([rawK, rawV]) => {
    if (typeof rawV !== 'number' || Number.isNaN(rawV) || rawV === 0) return;
    const k = alias[rawK] || rawK;
    let v = rawV;

    // 主角性格与天赋词条被动联动
    if (state.pc.persId === 'pc_ambitious' && (k === 'cunning' || k === 'prestige') && v > 0) {
      v = Math.max(v + 1, Math.round(v * 1.15));
    }
    if (state.pc.persId === 'pc_hedonist' && k === 'mood' && v > 0) {
      v = Math.round(v * 1.4);
    }
    if (state.pc.persId === 'pc_vengeful' && k === 'ruthless' && v > 0) {
      v = Math.round(v * 1.25);
    }
    if (traits.includes('trait_cold') && k === 'mood' && v < 0) {
      v = Math.ceil(v * 0.5);
    }
    if (k === 'suspicion' && v > 0) {
      if (state.emp.persId === 'emp_suspicious') v = Math.max(v + 1, Math.round(v * 1.25));
      else if (state.emp.persId === 'emp_kind') v = Math.max(1, Math.round(v * 0.75));
    }

    if (typeof pc[k] === 'number') {
      pc[k] = k === 'silver' ? Math.max(0, pc[k] + v) : Math.max(0, Math.min(100, pc[k] + v));
      msgs.push(`${FX_LABELS[k] || k}${v >= 0 ? '+' : ''}${v}`);
    }
  });
  return msgs;
}

export function getMaskMods(state: GameState): MaskEffectMods {
  if ((state.pc.maskCrack || 0) >= 85) {
    return {
      label: '【假面已裂】加成尽失，请速去「假面 → 修复人设」',
      tablet: 0,
      lure: 0,
      yangxin: -8,
      scSucc: 0,
      scExp: 10,
      frame: -10,
      affairRiskMod: 6,
      poisonShield: false
    };
  }
  const base = MASK_EFFECTS[state.pc.maskId] || MASK_EFFECTS.mask_innocent;
  if (state.pc.maskId === 'mask_innocent' && (state.pc.traitIds || []).includes('trait_weak')) {
    return {
      ...base,
      label: '【体弱词条翻倍】做局暴露-24% · 滑胎定罪+24% · 翻牌+8% · 防暗毒',
      tablet: base.tablet * 2,
      lure: base.lure * 2,
      scExp: base.scExp * 2,
      frame: base.frame * 2
    };
  }
  return base;
}

export interface MaskCrackResult {
  cracked: boolean;
  inc: number;
  message?: string;
}

export function addMaskCrack(state: GameState, delta: number, reason = ''): MaskCrackResult {
  if (delta <= 0) return { cracked: false, inc: 0 };
  const mult = state.pc.maskId === 'mask_pious' ? 0.5 : 1;
  const inc = Math.max(1, Math.round(delta * mult));
  const prev = state.pc.maskCrack || 0;
  state.pc.maskCrack = Math.min(100, prev + inc);
  if (prev < 85 && state.pc.maskCrack >= 85) {
    state.pc.suspicion = Math.min(100, (state.pc.suspicion || 0) + 12);
    state.pc.prestige = Math.max(0, (state.pc.prestige || 0) - 8);
    state.chronicles.unshift({
      date: `${state.era}${state.year}年·${state.month}月`,
      title: '人设崩塌 · 假面彻底碎裂',
      detail: `${reason || '言行前后失据'}导致破绽达${state.pc.maskCrack}%，六宫看穿伪装，帝王忌惮+12、威望-8！`
    });
    return {
      cracked: true,
      inc,
      message: '警报！你的假面破绽突破 85%，人设彻底崩塌（忌惮+12，威望-8，假面加成失效）！'
    };
  }
  return { cracked: false, inc };
}

export function calcYangxinPassRate(state: GameState, extraBonus = 0): number {
  if (state.consort.summoned) return 100;
  const rankBase = [16, 26, 40, 56, 70, 82, 90, 96, 100][state.pc.rankIdx] ?? 25;
  let rate = rankBase + Math.round((state.pc.favor || 0) * 0.28) + extraBonus;
  if (state.consort.yangxinBribed) rate += 30;
  if ((state.pc.suspicion || 0) >= 60) rate -= 20;
  if (state.emp.persId === 'emp_ascetic') rate -= 10;
  if (state.emp.persId === 'emp_suspicious') rate -= 8;
  rate += getMaskMods(state).yangxin;
  return Math.max(8, Math.min(98, rate));
}

export function calcGreenTabletRate(state: GameState): number {
  let rate = 12 + Math.round((state.pc.favor || 0) * 0.35);
  if (state.emp.persId === 'emp_ascetic') rate -= 14;
  if (state.emp.persId === 'emp_playboy') rate += 8;
  if (state.emp.persId === 'emp_obsessive' && state.pc.favor >= 75) rate += 22;
  if (state.consort.bribed) rate += 28;
  if (state.consort.incenseBoost) rate += 15;
  if ((state.servants || []).some((s) => s.id === 'sv_fuan')) rate += 15;
  if ((state.pc.suspicion || 0) >= 60) rate -= 15;
  const mm = getMaskMods(state);
  rate += mm.tablet;
  if (state.pc.maskId === 'mask_pious' && state.emp.persId === 'emp_ascetic') rate += 14;
  return Math.max(5, Math.min(95, rate));
}

export interface EmpressRaceCandidate {
  id: string;
  name: string;
  score: number;
  detail: string;
}

export function calcEmpressRace(state: GameState): {
  pcScore: number;
  courtSupport: number;
  candidates: EmpressRaceCandidate[];
} {
  ensureWorldRosters(state);
  ensureImperialPolitics(state);
  const dw = state.npcs.find((n) => n.id === 'dowager');
  const offSu = state.courtOfficials.find((o) => o.id === 'off_su');
  const offXie = state.courtOfficials.find((o) => o.id === 'off_xie');
  const offPei = state.courtOfficials.find((o) => o.id === 'off_pei');
  const mySons = (state.children || []).filter((c) => c.gender === 'male').length;
  const courtSupport = Math.round(((offSu?.bond || 20) + (offXie?.bond || 20) + (offPei?.bond || 20)) / 3);
  const pcScore = Math.round(
    state.pc.rankIdx * 11 +
      (state.pc.favor || 40) * 0.45 +
      (state.pc.prestige || 30) * 0.45 +
      mySons * 16 +
      (dw?.bond || 30) * 0.25 +
      courtSupport * 0.35 -
      (state.pc.suspicion || 20) * 0.4
  );
  const hua = state.npcs.find((n) => n.id === 'hua');
  const huaScore = hua ? Math.round(68 + (hua.hostility > 60 ? 12 : 6) + 18) : 78;
  const xianScore = 82;
  const candidates: EmpressRaceCandidate[] = [
    {
      id: 'pc',
      name: `${state.pc.name}（${RANKS[state.pc.rankIdx]?.name || '妃'}）`,
      score: pcScore,
      detail: `位分×11 + 圣宠威望 + 皇子${mySons}位 + 慈宁/前朝筹码`
    },
    {
      id: 'hua',
      name: `${hua ? hua.name : '林疏影'}（华贵妃）`,
      score: huaScore,
      detail: '外戚军功世家力保 · 膝下育有二皇子'
    },
    {
      id: 'xian',
      name: '沈静姝（景仁宫贤妃）',
      score: xianScore,
      detail: '清流文臣推崇 · 端庄贤德少树政敌'
    }
  ].filter((candidate) => !state.court.actors[candidate.id] || state.court.actors[candidate.id].status === 'active')
    .sort((a, b) => b.score - a.score);

  return { pcScore, courtSupport, candidates };
}

export function calcDeposeQueenChance(state: GameState): number {
  ensureImperialPolitics(state);
  ensureWorldRosters(state);
  const qNpc = state.npcs.find((n) => n.id === state.queenState.holderNpcId);
  const hasDirt = !!(qNpc && qNpc.dirtHeld);
  const alliedCourt = state.courtOfficials.filter((o) => o.bond >= 65).length;
  return (
    22 +
    (hasDirt ? 32 : 0) +
    alliedCourt * 10 +
    (state.emp.tyranny >= 65 ? 16 : 0) +
    Math.round((state.pc.cunning || 50) * 0.2)
  );
}

export function calcAppeaseGiftRate(state: GameState, n: NpcState): number {
  let base = 82 - Math.round((n.hostility || 0) * 0.55) + Math.round((state.pc.cunning || 50) * 0.2);
  if (state.pc.maskId === 'mask_obedient' || state.pc.maskId === 'mask_innocent') base += 8;
  return Math.max(18, Math.min(92, base));
}

export function calcFrameRate(state: GameState, propItemId?: string): number {
  let r = 32 + Math.round((state.pc.cunning || 50) * 0.35) + Math.round((state.pc.prestige || 30) * 0.18);
  if (propItemId) r += 18;
  r += getMaskMods(state).frame;
  return Math.max(15, Math.min(94, r));
}

export function calcCoupOdds(state: GameState): {
  odds: number;
  notes: string[];
  hasEdict: boolean;
  hasPowder: boolean;
  hasTalisman: boolean;
  lu: NpcState | undefined;
  prince: NpcState | undefined;
  dowager: NpcState | undefined;
} {
  ensureWorldRosters(state);
  ensureImperialPolitics(state);
  const hasEdict = (state.items.find((x) => x.id === 'rare_edict_blank')?.qty || 0) > 0;
  const hasPowder = (state.items.find((x) => x.id === 'rare_black_powder')?.qty || 0) > 0;
  const hasTalisman = (state.items.find((x) => x.id === 'rare_talisman')?.qty || 0) > 0;
  const lu = state.npcs.find((n) => n.id === 'lu');
  const prince = state.npcs.find((n) => n.id === 'rom_prince');
  const dowager = state.npcs.find((n) => n.id === 'dowager');
  const notes: string[] = [];

  let odds =
    Math.round((state.pc.military || 0) * 0.45) +
    Math.round((state.pc.popularity || 0) * 0.25) +
    Math.round((state.pc.prestige || 0) * 0.15);

  if (hasEdict) { odds += 14; notes.push('空白圣旨(+14%)'); }
  if (hasPowder) { odds += 16; notes.push('暗卫死士令(+16%)'); }
  if (hasTalisman) { odds += 15; notes.push('禁军虎符(+15%)'); }
  if (lu && lu.bond >= 75) { odds += 14; notes.push('陆沉舟倒戈开宫门(+14%)'); }
  if (prince && prince.bond >= 75) { odds += 12; notes.push('靖安王宗室呼应(+12%)'); }
  if (dowager && dowager.bond >= 75) { odds += 10; notes.push('太后慈宁密诏(+10%)'); }
  if (state.coup?.empWeakened) { odds += 18; notes.push('龙涎暗药削弱龙体(+18%)'); }

  const offXiao = state.courtOfficials.find((o) => o.id === 'off_xiao');
  const offHuo = state.courtOfficials.find((o) => o.id === 'off_huo');
  const offPei = state.courtOfficials.find((o) => o.id === 'off_pei');
  if (offXiao && (offXiao.bond >= 65 || offXiao.dirtFound)) { odds += 12; notes.push('镇国公兵部呼应(+12%)'); }
  if (offHuo && (offHuo.bond >= 65 || offHuo.dirtFound)) { odds += 10; notes.push('九门提督开城(+10%)'); }
  if (offPei && (offPei.bond >= 65 || offPei.dirtFound)) { odds += 10; notes.push('宗室靖王起兵(+10%)'); }

  const inlawCnt = state.courtOfficials.filter((o) => o.clanRel === 'inlaw').length;
  if (inlawCnt > 0) {
    const b = Math.min(18, inlawCnt * 6);
    odds += b;
    notes.push(`皇嗣联姻${inlawCnt}府亲家(+${b}%)`);
  }
  if (state.emp.persId === 'emp_disguised') { odds -= 18; notes.push('腹黑隐忍帝王暗设反杀(-18%)'); }
  if (state.emp.persId === 'emp_weak') { odds += 14; notes.push('病弱傀儡帝王易于压制(+14%)'); }
  if ((state.emp.tyranny || 0) >= 70) { odds += 15; notes.push('暴君失德·朝野离心(+15%)'); }

  return {
    odds: Math.max(8, Math.min(96, odds)),
    notes,
    hasEdict,
    hasPowder,
    hasTalisman,
    lu,
    prince,
    dowager
  };
}

export function getCurXunKey(state: GameState): string {
  return `${state.year}_${state.month}_${state.xun}`;
}

export function hasSafeOuterPass(state: GameState): { ok: boolean; reason: string } {
  const hasPass = (state.items.find((x) => x.id === 'intel_disguise_pass')?.qty || 0) > 0;
  const hasMakeup = (state.items.find((x) => x.id === 'intel_makeup_kit')?.qty || 0) > 0;
  const hasMap = (state.items.find((x) => x.id === 'rare_map_escape')?.qty || 0) > 0;
  const lu = state.npcs.find((n) => n.id === 'lu');
  const offHuo = (state.courtOfficials || []).find((o) => o.id === 'off_huo');
  if (hasPass) return { ok: true, reason: '持「出宫腰牌与男装凭证」安然出宫' };
  if (hasMakeup) return { ok: true, reason: '借「梨园易容匣」巧装混出宫门' };
  if (lu && lu.bond >= 60) return { ok: true, reason: '禁军统领陆沉舟暗中放行' };
  if (offHuo && (offHuo.bond >= 65 || offHuo.dirtFound)) return { ok: true, reason: '九门提督霍无忌密令九门免盘查放行' };
  if (hasMap) return { ok: true, reason: '循「皇城密道图」悄然出城' };
  if (state.pc.rankIdx >= 6) return { ok: true, reason: '高位妃嫔仪仗合规出宫省亲' };
  if (state.outerPass?.grantedXunKey === getCurXunKey(state)) {
    return { ok: true, reason: state.outerPass.method || '本旬临时放行出宫' };
  }
  return { ok: false, reason: '宫禁森严，尚无出宫资格' };
}

/** 新开局精准结算六大出身与十二天赋词条的真实初始加成 */
export function applyCreationBonuses(
  state: GameState,
  originFx: FxRecord | undefined
): string[] {
  const notes: string[] = [];
  if (originFx) applyFx(state, originFx);
  const ogId = state.pc.originId;
  if (ogId === 'origin_scholar') {
    const dw = state.npcs.find((n) => n.id === 'dowager');
    if (dw) dw.bond = Math.min(100, dw.bond + 10);
    notes.push('书香清流：太后初始好感+10');
  } else if (ogId === 'origin_prime') {
    ['queen', 'hua'].forEach((id) => {
      const n = state.npcs.find((x) => x.id === id);
      if (n) n.hostility = Math.min(100, (n.hostility || 20) + 15);
    });
    notes.push('名门嫡出：高位妃嫔警觉敌意+15');
  }

  const traits = state.pc.traitIds || [];
  if (traits.includes('trait_beauty')) applyFx(state, { beauty: 20 });
  if (traits.includes('trait_sharp')) applyFx(state, { cunning: 15 });
  if (traits.includes('trait_lucky')) applyFx(state, { luck: 20 });
  if (traits.includes('trait_weak')) applyFx(state, { health: -12 });
  if (traits.includes('trait_occult')) {
    const m = state.npcs.find((n) => n.id === 'rom_master');
    const dw = state.npcs.find((n) => n.id === 'dowager');
    if (m) m.bond = Math.min(100, m.bond + 10);
    if (dw) dw.bond = Math.min(100, dw.bond + 10);
    notes.push('通晓星象：太后与国师初始好感+10');
  }
  if (traits.includes('trait_rebirth')) {
    applyFx(state, { cunning: 20 });
    const hua = state.npcs.find((n) => n.id === 'hua');
    if (hua) {
      hua.dirtHeld = true;
      notes.push(`前世残梦：开局已揭晓「${hua.name}」的隐秘把柄！`);
    }
  }
  return notes;
}

export function getPrincessMarriageFx(faction: string): { fx: FxRecord; text: string } {
  if (faction === '军功武勋') return { fx: { military: 14, prestige: 10, family: 8 }, text: '兵权+14 · 威望+10 · 母族+8' };
  if (faction === '清流文臣') return { fx: { prestige: 14, family: 10, suspicion: -12 }, text: '威望+14 · 母族+10 · 疑心-12' };
  if (faction === '钱粮御史') return { fx: { silver: 300, family: 10, prestige: 8 }, text: '嫁妆回礼现银+300两 · 母族+10 · 威望+8' };
  if (faction === '宗室礼部') return { fx: { prestige: 14, family: 12, favor: 6 }, text: '威望+14 · 母族+12 · 圣宠+6' };
  return { fx: { suspicion: -16, cunning: 8, family: 10 }, text: '疑心-16 · 心计+8 · 母族+10' };
}

export function getRomanceStage(bond: number): { idx: number; label: string; pct: number } {
  if (bond >= 85) return { idx: 4, label: '生死相许（可触发专属终局）', pct: 100 };
  if (bond >= 60) return { idx: 3, label: '倾心托付（已解锁私会与核心助力）', pct: Math.min(99, bond) };
  if (bond >= 30) return { idx: 2, label: '渐生情愫（可频密约会互动）', pct: bond };
  return { idx: 1, label: '初识试探（先赠礼或偶遇破冰）', pct: Math.max(8, bond) };
}

export function rollChildOrientation(gender: Gender, rng: () => number = Math.random): Orientation {
  const r = rng();
  if (r < 0.72) return gender === 'male' ? 'female' : 'male';
  if (r < 0.88) return 'both';
  return gender === 'male' ? 'male' : 'female';
}

export function getOrientationLabel(ch: HeirState): string {
  if ((ch.age || 0) < 15 || !ch.orientation || ch.orientation === 'unset') return '年幼未定（15岁成年显现）';
  if (ch.orientation === 'both') return '男女皆宜';
  if (ch.gender === 'male') return ch.orientation === 'female' ? '倾心女子' : '偏爱男子（断袖之好）';
  return ch.orientation === 'male' ? '倾心男子' : '偏爱女子（磨镜之好）';
}

export function getChildSprite(ch: HeirState): string {
  if (ch.gender === 'male') {
    if ((ch.age || 0) < 15) return 'child_boy';
    return ch.id === 'c1' ? 'hero_m9' : 'hero_m17';
  }
  if ((ch.age || 0) < 15) return 'child_girl';
  return ch.id === 'c2' ? 'hero_f10' : 'hero_f24';
}

export function getChildStageInfo(ch: HeirState): { stage: string; tip: string } {
  const age = ch.age || 0;
  if (age < 5) return { stage: '幼童期（未满5岁）', tip: '重乳母防毒与日常温补，防他宫暗害' };
  if (age < 15) return { stage: '少儿学龄期（5-14岁）', tip: '入上书房习文抑骄，培养才学德行与储望' };
  return { stage: '成年期（满15岁 · 可议亲封王）', tip: '已显现取向，可赐婚、封爵、作为二周目新君继承人！' };
}

export function getEventVisualMeta(
  id = '',
  title = '',
  tag = ''
): { bg: string; sprite: string; speaker: string } {
  const t = `${id} ${title} ${tag}`;
  if (t.includes('慈宁') || t.includes('太后') || t.includes('祈雨') || t.includes('先帝旧案')) {
    return { bg: 'cining', sprite: 'dowager', speaker: '慈宁宫 · 周太后' };
  }
  if (t.includes('万寿') || t.includes('大封') || t.includes('选秀') || t.includes('大典') || t.includes('御前') || t.includes('圣上')) {
    return { bg: 'palace_hall', sprite: 'emperor', speaker: '太和殿 · 御前大典' };
  }
  if (t.includes('北狄') || t.includes('赫连') || t.includes('边疆')) {
    return { bg: 'palace_hall', sprite: 'rom_hostage', speaker: '鸿胪寺 · 赫连烬' };
  }
  if (t.includes('漕运') || t.includes('裴清晏') || t.includes('书院')) {
    return { bg: 'palace_hall', sprite: 'rom_minister', speaker: '清流翰林 · 裴清晏' };
  }
  if (t.includes('秋狝') || t.includes('刺客') || t.includes('陆沉舟')) {
    return { bg: 'garden', sprite: 'lu', speaker: '禁军统领 · 陆沉舟' };
  }
  if (t.includes('藩王') || t.includes('靖安王')) {
    return { bg: 'palace_hall', sprite: 'rom_prince', speaker: '靖安王 · 萧承曜' };
  }
  if (t.includes('太医') || t.includes('温叙白') || t.includes('毒') || t.includes('药')) {
    return { bg: 'hospital', sprite: 'wen', speaker: '太医院判 · 温叙白' };
  }
  if (t.includes('星象') || t.includes('国师') || t.includes('谢云鹤') || t.includes('荧惑')) {
    return { bg: 'observatory', sprite: 'rom_master', speaker: '钦天监国师 · 谢云鹤' };
  }
  if (t.includes('戏') || t.includes('梨园') || t.includes('柳惊鸿')) {
    return { bg: 'blackmarket', sprite: 'rom_actor', speaker: '梨园魁首 · 柳惊鸿' };
  }
  if (t.includes('巫蛊') || t.includes('慎刑司') || t.includes('冷宫') || t.includes('炭火')) {
    return { bg: 'blackmarket', sprite: 'hua', speaker: '六宫风波 · 暗流涌动' };
  }
  return { bg: 'garden', sprite: 'hua', speaker: '紫禁风云 · 宫闱突发' };
}

export function getLocName(locId: string): string {
  const m = MAP_LOCATIONS.find((l) => l.id === locId);
  return m ? m.name.split(' · ')[0] : '宫中';
}

/** 修复原 HTML 原型 renderChronicle 误读 minIncome/maxIncome 的 Bug，精确基于 minY/maxY 估算月收 */
export function estimateMonthlyShopIncome(shops: ShopState[]): number {
  return (shops || [])
    .filter((s) => s.owned && s.status !== 'closed')
    .reduce((sum, s) => sum + Math.round(((s.minY || 20) + (s.maxY || 40)) / 2), 0);
}

export function getRankName(rankIdx: number): string {
  return RANKS[rankIdx]?.name || '常在';
}
