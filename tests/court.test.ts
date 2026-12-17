import { createPinia, setActivePinia } from 'pinia';
import { describe, expect, it, vi } from 'vitest';
import { COURT_ACTIONS, MACRO_TEMPLATES, MARKET_ASSETS } from '@/data/court';
import { requestCourtPlan } from '@/engine/ai';
import { counterCourtPlot, runCourtTurn, witnessCourtIntent } from '@/engine/court';
import { acceptCourtPlan, initCourt, makeCourtPackage } from '@/engine/courtPlan';
import { advanceXun } from '@/engine/progression';
import { createInitialGameState, createSnapshot, restoreSnapshot } from '@/engine/stateFactory';
import { useGameStore } from '@/stores/gameStore';

describe('六宫推演', () => {
  it('离线开局生成完整人物与年度内容，仍可推进到第七年后', () => {
    const state = createInitialGameState();
    initCourt(state, false, 'long-offline-test');
    expect(Object.keys(COURT_ACTIONS)).toHaveLength(22);
    expect(MARKET_ASSETS).toHaveLength(8);
    expect(Object.keys(MACRO_TEMPLATES)).toHaveLength(16);
    const rivals = state.npcs.filter((npc) => npc.group === 'harem' || npc.id === 'rom_concubine');
    expect(Object.keys(state.court.actors)).toHaveLength(rivals.length);
    for (const actor of Object.values(state.court.actors)) {
      expect(new Set(actor.profile.traitIds).size).toBe(2);
      expect(Object.keys(actor.inventory).length).toBeGreaterThanOrEqual(2);
      expect(Object.keys(actor.inventory).length).toBeLessThanOrEqual(4);
    }
    state.pc.health = 1000;
    for (let turn = 0; turn < 36 * 8; turn++) {
      state.pc.health = 1000;
      state.pc.suspicion = 0;
      state.crisis.active = false;
      const result = advanceXun(state, () => 0.99);
      expect(result.fatalEndingId).toBeUndefined();
      runCourtTurn(state);
      const spend = new Map<string, number>();
      for (const intent of state.court.schedule) spend.set(intent.actor, (spend.get(intent.actor) || 0) + intent.ap);
      expect([...spend.values()].every((ap) => ap <= 3)).toBe(true);
      expect(state.court.current?.events.filter((event) => event.major)).toHaveLength(2);
      expect(state.court.current?.events.filter((event) => !event.major).length).toBeGreaterThanOrEqual(6);
    }
    expect(state.year).toBeGreaterThan(7);
    expect(state.terminal).toBeNull();
    expect(state.court.market.history.grain).toHaveLength(6);
    expect(state.court.current?.source).toBe('local');
  });

  it('同一行动证据只可撞见一次，眼线能拆掉待执行的图谋', () => {
    const state = createInitialGameState();
    initCourt(state, false, 'witness');
    const plot = state.court.current!.plots[0];
    plot.target = 'pc';
    plot.stage = 2;
    plot.intercepted = true;
    const intent = { id: 'evidence-turn', actor: plot.actor, target: 'pc', action: 'frame', location: 'loc_prison',
      sub: 1, turn: 7, ap: 2, status: 'scheduled' as const, known: true, witnessed: false, plotId: plot.id };
    state.court.schedule.push(intent);
    state.court.pending.push(intent);
    expect(witnessCourtIntent(state, 'loc_prison', 1)?.kind).toBe('evidence');
    expect(witnessCourtIntent(state, 'loc_prison', 1)).toBeNull();
    expect(counterCourtPlot(state, plot.id, 'stop')).toBeTruthy();
    expect(state.ap).toBe(2);
    expect(state.court.pending[0].status).toBe('stopped');
  });

  it('婚约先到先得，策反会预告，宫变需要连环计与朝臣支持', () => {
    const state = createInitialGameState();
    initCourt(state, false, 'reserved-actions');
    const [first, second, third] = state.court.current!.plots;
    const official = state.courtOfficials[0];
    for (const plot of [first, second]) {
      plot.steps[0] = 'marriage';
      plot.months[0] = 1;
      const actor = state.court.actors[plot.actor];
      actor.allies = { [official.id]: 85 };
      state.otherHeirs.push({ ...state.otherHeirs[0], id: plot.actor + '-test-child', age: 17, motherNpcId: plot.actor });
    }
    third.steps[0] = 'turn_maid';
    third.months[0] = 1;
    state.servants[0].loyalty = 25;
    runCourtTurn(state);
    expect([first.actor, second.actor]).toContain(state.court.marriageClaims[official.id]);
    expect(state.otherHeirs.filter((heir) => heir.id.endsWith('-test-child') && heir.spouse)).toHaveLength(1);
    expect(state.court.pending.find((intent) => intent.action === 'turn_maid')?.status).toBe('scheduled');
    expect(state.servants[0].bribedBy).toBeFalsy();

    state.emp.tyranny = 95;
    const actor = state.court.actors[first.actor];
    actor.profile.military = 950;
    actor.profile.silver = 500;
    first.stage = 0;
    first.status = 'active';
    first.steps[0] = 'coup';
    first.months[0] = 1;
    state.xun = 1;
    runCourtTurn(state);
    expect(state.servants[0].bribedBy).toBe(third.actor);
    expect(state.court.pending.some((intent) => intent.action === 'coup')).toBe(false);

    state.pc.suspicion = 600;
    actor.profile.rankIdx = 4;
    for (const officer of state.courtOfficials.slice(0, 2)) actor.allies[officer.id] = 70;
    first.stage = 2;
    first.status = 'active';
    first.steps[2] = 'coup';
    first.months[2] = 1;
    state.xun = 2;
    runCourtTurn(state);
    expect(state.court.pending.some((intent) => intent.action === 'coup')).toBe(true);
  });

  it('AI 模式与终局随存档恢复，旧档默认使用本地', () => {
    const state = createInitialGameState();
    initCourt(state, true, 'persist');
    state.year = 12;
    state.pc.health = 0;
    state.terminal = { endId: 'end_poison', epilogue: '已结算', dead: true };
    const snapshot = createSnapshot(state, '终局');
    const restored = createInitialGameState();
    expect(restoreSnapshot(restored, snapshot)).toBe(true);
    expect(restored.court.aiEnabled).toBe(true);
    expect(restored.year).toBe(12);
    expect(restored.terminal?.dead).toBe(true);
    delete snapshot.payload.court;
    delete snapshot.payload.terminal;
    expect(restoreSnapshot(restored, snapshot)).toBe(true);
    expect(restored.court.aiEnabled).toBe(false);
    expect(restored.terminal).toBeNull();
  });

  it('远程停用不发请求，启用按选择的协议读取结构化结果并拒绝错误引用', async () => {
    const state = createInitialGameState();
    initCourt(state, false, 'remote');
    const profile = state.settings.apiProfiles[0];
    profile.apiKey = 'test-key';
    const stub = vi.fn();
    vi.stubGlobal('fetch', stub);
    try {
      expect(await requestCourtPlan(state, 1, true)).toBeNull();
      expect(stub).not.toHaveBeenCalled();
      state.court.aiEnabled = true;
      const base = makeCourtPackage(state, 2);
      const invalid = { actor: base.plots[0].actor, steps: ['invalid', 'frame', 'coup'], target: 'unknown', causedBy: 'fake' };
      const payload = { version: 1, year: 2, plots: [invalid], weights: { [invalid.actor]: { rumor: 500, fake: 5 } } };
      stub.mockResolvedValueOnce({ ok: true, json: async () => ({ choices: [{ message: { content: JSON.stringify(payload) } }] }) });
      const output = await requestCourtPlan(state, 2, false);
      expect(stub).toHaveBeenCalledTimes(1);
      const valid = acceptCourtPlan(state, base, output);
      expect(valid?.source).toBe('remote');
      expect(valid?.plots[0].steps).toEqual(base.plots[0].steps);
      expect(valid?.plots[0].target).toBe(base.plots[0].target);
      expect(valid?.weights[invalid.actor].rumor).toBe(30);
      expect(valid?.weights[invalid.actor].fake).toBeUndefined();
      stub.mockRejectedValueOnce(new Error('offline'));
      expect(await requestCourtPlan(state, 2, false)).toBeNull();
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('开局锁定 AI 开关，死亡强制终止，仍能回首页', () => {
    setActivePinia(createPinia());
    const store = useGameStore();
    store.startSetup();
    store.setupAiEnabled = true;
    store.enterPalaceFromSetup();
    store.setupAiEnabled = false;
    expect(store.state.court.aiEnabled).toBe(true);
    store.prologueOpen = false;
    store.applyPcFx({ health: -999 });
    expect(store.state.terminal?.dead).toBe(true);
    const before = store.state.xun;
    expect(store.state.vn?.event).toBe('ending');
    store.closeSheet();
    expect(store.activeSheet).toBeNull();
    store.state.vn!.beatIdx = store.state.vn!.beats.length - 1;
    store.chooseTheaterOption(0);
    expect(store.activeSheet?.name).toBe('ending_settlement');
    store.advanceXun();
    expect(store.state.xun).toBe(before);
    store.returnFromTerminal();
    expect(store.state.tab).toBe('title');
    expect(store.state.terminal?.dead).toBe(true);
  });
});
