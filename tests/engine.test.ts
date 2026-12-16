import { describe, expect, it } from 'vitest';
import { API_PROVIDERS } from '@/data/apiProviders';
import { BG_KEYS, SPRITE_KEYS } from '@/data/assets';
import {
  DOWAGER_PERSONALITIES,
  EMP_PERSONALITIES,
  LOOKS,
  ORIGINS,
  PC_PERSONALITIES,
  TRAITS
} from '@/data/creation';
import { ENDINGS, FIXED_ANNUAL_EVENTS, SPECIAL_EVENTS } from '@/data/events';
import { ITEMS_60, MASKS, OUTFITS, PETS, PROMO_RULES, RANKS } from '@/data/items';
import { MAP_LOCATIONS } from '@/data/map';
import {
  DEFAULT_COURT_OFFICIALS,
  DEFAULT_OTHER_HEIRS,
  DEFAULT_PALACE_SERVANTS,
  NPCS_INIT,
  RECRUITABLE_SERVANTS,
  ROMANCE_ROUTES
} from '@/data/rosters';
import { buildAiSystemPrompt, clampAiFx, parseAiJsonResponse } from '@/engine/ai';
import { borrowLoan, buyOrReopenShop, repayDebt, settleEstateMonth } from '@/engine/economy';
import {
  applyFx,
  calcCoupOdds,
  calcEmpressRace,
  calcYangxinPassRate,
  estimateMonthlyShopIncome
} from '@/engine/formulas';
import {
  advanceXun,
  checkMonthlyRankAndDanger,
  deduceNextDynasty,
  launchSecondGen,
  settleEmpressSelection
} from '@/engine/progression';
import {
  addChronicle,
  createInitialGameState,
  createSnapshot,
  CURRENT_SCHEMA_VERSION,
  restoreSnapshot
} from '@/engine/stateFactory';

describe('全量静态配置基线验收（对齐 PRD V3.0 与原原型）', () => {
  it('全部 139 项美术资产键名与全量配置表数量无损对齐', () => {
    expect(BG_KEYS.length).toBe(11);
    expect(SPRITE_KEYS.length).toBe(64); // 64 全身立绘 + 64 特写头像 + 11 背景 = 139
    expect(LOOKS.length).toBe(49);
    expect(ORIGINS.length).toBe(6);
    expect(PC_PERSONALITIES.length).toBe(8);
    expect(TRAITS.length).toBe(12);
    expect(EMP_PERSONALITIES.length).toBe(12);
    expect(DOWAGER_PERSONALITIES.length).toBe(8);
    expect(RANKS.length).toBe(9);
    expect(PROMO_RULES.length).toBe(7); // 0=答应..6=皇贵妃
    expect(MASKS.length).toBe(8);
    expect(OUTFITS.length).toBe(15);
    expect(PETS.length).toBe(4);
    expect(ITEMS_60.length).toBe(60);
    expect(ITEMS_60.filter((i) => i.qty > 0).length).toBe(4);
    expect(MAP_LOCATIONS.length).toBe(14);
    expect(MAP_LOCATIONS.reduce((a, b) => a + b.subs.length, 0)).toBe(56);
    expect(NPCS_INIT.length).toBe(15);
    expect(Object.keys(ROMANCE_ROUTES).length).toBe(9);
    expect(DEFAULT_COURT_OFFICIALS.length).toBe(16);
    expect(DEFAULT_PALACE_SERVANTS.length).toBe(8);
    expect(RECRUITABLE_SERVANTS.length).toBe(4);
    expect(DEFAULT_OTHER_HEIRS.length).toBe(5);
    expect(FIXED_ANNUAL_EVENTS.length).toBe(18);
    expect(SPECIAL_EVENTS.length).toBeGreaterThanOrEqual(42);
    expect(ENDINGS.length).toBe(20);
    expect(API_PROVIDERS.length).toBe(14);
  });

  it('修复验证：9 条攻略线的 endId 全部映射至 20 结局表中的有效 ID', () => {
    const validIds = new Set(ENDINGS.map((e) => e.id));
    Object.values(ROMANCE_ROUTES).forEach((rt) => {
      expect(validIds.has(rt.endId)).toBe(true);
    });
  });
});

describe('核心引擎零 DOM 逻辑与已修复运行时 Bug 回归测试', () => {
  it('修复验证：rankIdx 常规晋升严格封顶 6（皇贵妃），立后大议胜出设为 7（皇后）而非 8（太后/女帝）', () => {
    const state = createInitialGameState();
    state.pc.rankIdx = 6; // 皇贵妃
    state.pc.monthsInRank = 12;
    state.pc.favor = 100;
    state.pc.prestige = 100;
    state.pc.suspicion = 0;

    // 即使满条件，常规跨月考核也绝不允许自动升为皇后
    checkMonthlyRankAndDanger(state, () => 0.1);
    expect(state.pc.rankIdx).toBe(6);
    expect(RANKS[state.pc.rankIdx].name).toBe('皇贵妃');

    // 通过立后大议胜出后，精确设为 rankIdx = 7（皇后）
    state.queenState.status = 'vacant';
    const res = settleEmpressSelection(state, 50);
    expect(res.winnerId).toBe('pc');
    expect(state.pc.rankIdx).toBe(7);
    expect(RANKS[state.pc.rankIdx].name).toBe('皇后');
    expect(state.queenState.holderNpcId).toBe('pc');
  });

  it('修复验证：addChronicle 正常写入编年史且旧档别名字段无损迁移', () => {
    const state = createInitialGameState();
    const before = state.chronicles.length;
    addChronicle(state, '测试记录详情', '测试标题');
    expect(state.chronicles.length).toBe(before + 1);
    expect(state.chronicles[0].title).toBe('测试标题');

    // 验证 applyFx 兼容旧别名 vigilance/power -> suspicion/family
    state.emp.persId = 'emp_neutral_test';
    state.pc.suspicion = 20;
    state.pc.family = 30;
    applyFx(state, { vigilance: 5, power: 10 });
    expect(state.pc.suspicion).toBe(25);
    expect(state.pc.family).toBe(40);

    // 验证 schemaVersion 存档导出与旧档无损恢复
    const snap = createSnapshot(state, '测试档');
    expect(snap.schemaVersion).toBe(CURRENT_SCHEMA_VERSION);
    const fresh = createInitialGameState();
    expect(restoreSnapshot(fresh, snap)).toBe(true);
    expect(fresh.pc.suspicion).toBe(25);
    expect(fresh.courtOfficials.length).toBe(16);
  });

  it('修复验证：二周目早逝判定对齐 20 结局 ID 且 launchSecondGen 无未定义函数崩溃', () => {
    const state = createInitialGameState();
    state.lastEndingId = 'end_execution';
    const ded = deduceNextDynasty(state, () => 0.3);
    expect(ded.pcFallen).toBe(true);
    expect(ded.canPcBeDowager).toBe(false);

    state.lastEndingId = 'end_prison_debt';
    expect(deduceNextDynasty(state).pcFallen).toBe(true);

    // 正常传承开启二周目
    state.lastEndingId = 'end_empress';
    state.pc.rankIdx = 7;
    const ng = launchSecondGen(state, 'c1', 'pc_dowager', () => 0.4);
    expect(ng.nextGen).toBe(2);
    expect(state.generation).toBe(2);
    expect(state.emp.name.length).toBeGreaterThanOrEqual(2);
    expect(state.era.length).toBeGreaterThanOrEqual(2);
    expect(state.pc.name.length).toBeGreaterThanOrEqual(2);
  });

  it('修复验证：estimateMonthlyShopIncome 基于 minY/maxY 精确计算月息', () => {
    const state = createInitialGameState();
    // 初始仅江南绸缎庄 (minY: 18, maxY: 34) -> 平均 26 两（非原原型硬编码回退 30 两）
    expect(estimateMonthlyShopIncome(state.estate.shops)).toBe(26);
    state.pc.silver = 2000;
    buyOrReopenShop(state, 'teahouse'); // minY: 24, maxY: 44 -> 平均 34 两
    expect(estimateMonthlyShopIncome(state.estate.shops)).toBe(60);
  });

  it('经济结算、借贷清偿、养心殿通传、宫变胜率与跨旬推进稳定运行', () => {
    const state = createInitialGameState();
    expect(calcYangxinPassRate(state)).toBeGreaterThanOrEqual(8);
    expect(calcCoupOdds(state).odds).toBeGreaterThanOrEqual(8);

    const b = borrowLoan(state);
    expect(b.ok).toBe(true);
    expect(state.estate.debt).toBe(380);
    const settle = settleEstateMonth(state, () => 0.5);
    expect(settle.ok).toBe(true);
    expect(state.estate.debt).toBe(Math.round(380 * 1.1));
    state.pc.silver = 1000;
    expect(repayDebt(state).ok).toBe(true);
    expect(state.estate.debt).toBe(0);

    // 推进 3 旬验证跨月
    const startMonth = state.month;
    advanceXun(state, () => 0.9);
    advanceXun(state, () => 0.9);
    advanceXun(state, () => 0.9);
    expect(state.month).toBe(startMonth + 1);
  });

  it('AI 演绎护栏：System Prompt 注入状态 JSON 且 fx 强钳制在 [-15, +15]', () => {
    const state = createInitialGameState();
    const prompt = buildAiSystemPrompt(state, '御花园 · 梅林', 'hua');
    expect(prompt).toContain('"rankName":"常在"');
    expect(prompt).toContain('"npcName":"林疏影"');

    const clamped = clampAiFx({ favor: 99, suspicion: -50, cunning: 8, unknownKey: 100 });
    expect(clamped).toEqual({ favor: 15, suspicion: -15, cunning: 8 });

    const parsed = parseAiJsonResponse('```json\n{"narrative":"唇枪舌剑","fx":{"prestige":40},"npcDelta":{"bond":25}}\n```');
    expect(parsed?.narrative).toBe('唇枪舌剑');
    expect(parsed?.fx?.prestige).toBe(15);
    expect(parsed?.npcDelta?.bond).toBe(15);
  });
});
