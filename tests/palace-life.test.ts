import { createPinia, setActivePinia } from 'pinia';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CHARACTER_LINES } from '@/data/characterDialogue';
import { MAP_LOCATIONS } from '@/data/map';
import { canStartRivalCrisis, startCrisis } from '@/engine/crisis';
import { initCourt } from '@/engine/courtPlan';
import { checkMonthlyRankAndDanger, evaluateQualifiedEndings } from '@/engine/progression';
import { nextRelationshipChapter, NPC_BUSINESSES } from '@/engine/relationships';
import { createInitialGameState, createSnapshot, restoreSnapshot } from '@/engine/stateFactory';
import { useGameStore } from '@/stores/gameStore';

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('情缘、危机与岁时礼仪', () => {
  it('高交情不能跳章，信任和时间控制进度，确定关系后本职仍可使用', () => {
    setActivePinia(createPinia());
    const store = useGameStore();
    const state = store.state;
    state.pc.age = 22;
    const wen = state.npcs.find((npc) => npc.id === 'wen')!;
    wen.bond = 990;
    expect(nextRelationshipChapter(state, wen)).toBeUndefined();
    expect(evaluateQualifiedEndings(state).some((entry) => entry.id === 'end_elope_doc')).toBe(false);
    state.relationships.wen = { stage: 0, trust: 8, lastChapterTurn: -999 };
    expect(nextRelationshipChapter(state, wen)?.stage).toBe(1);
    state.relationships.wen.stage = 3;
    state.relationships.wen.lastChapterTurn = 6;
    expect(nextRelationshipChapter(state, wen)).toBeUndefined();
    state.month = 5;
    state.pc.health = 600;
    store.romanceDate(wen.id);
    expect(state.vn?.relationshipStage).toBe(4);
    store.chooseTheaterOption(0);
    expect(state.relationships.wen.committed).toBeFalsy();
    state.vn!.beatIdx = state.vn!.beats.length - 1;
    store.chooseTheaterOption(0);
    expect(state.relationships.wen.committed).toBe(true);
    expect(state.terminal).toBeNull();
    const health = state.pc.health;
    store.useNpcBusiness('wen');
    expect(state.pc.health).toBeGreaterThan(health);
    const loaded = createInitialGameState();
    expect(restoreSnapshot(loaded, createSnapshot(state, '约定'))).toBe(true);
    expect(loaded.relationships.wen.committed).toBe(true);
  });

  it('认识之前不能打开人物详情，所有主要人物都有十条以上独立对白', () => {
    setActivePinia(createPinia());
    const store = useGameStore();
    const actor = store.state.npcs.find((npc) => npc.id === 'rom_actor')!;
    store.openSheet('npc_detail', { npcId: actor.id });
    expect(store.activeSheet).toBeNull();
    expect(NPC_BUSINESSES[actor.id].label).toContain('易容');
    for (const npc of store.state.npcs) expect(new Set(CHARACTER_LINES[npc.id]).size).toBeGreaterThanOrEqual(10);
    for (const location of MAP_LOCATIONS) {
      expect(new Set(location.subs.map((sub) => sub.name)).size).toBe(location.subs.length);
      if (location.zone === 'outer') {
        expect(location.subs.every((sub) => sub.kind !== 'outer_hub' || !!sub.action)).toBe(true);
      }
    }
  });

  it('只有仇恨无法立案，有证据也须先经过风声，同年不能反复由他人发起', () => {
    const state = createInitialGameState();
    initCourt(state, false, 'crisis-cooldown');
    const rival = state.npcs.find((npc) => npc.id === 'hua')!;
    rival.hostility = 960;
    state.pc.suspicion = 600;
    state.pc.favor = 350;
    checkMonthlyRankAndDanger(state, () => 0);
    expect(state.crisis.warning).toBeNull();
    state.court.actors.hua.evidence.push('pc');
    checkMonthlyRankAndDanger(state, () => 0);
    expect(state.crisis.warning?.accuserId).toBe('hua');
    expect(state.crisis.active).toBe(false);
    state.month++;
    checkMonthlyRankAndDanger(state, () => 0);
    expect(state.crisis.active).toBe(true);
    state.crisis.active = false;
    state.month += 6;
    expect(canStartRivalCrisis(state)).toBe(false);
    expect(startCrisis(state, 'rival', '再递同一桩案', 80, rival.id)).toBe(false);
  });

  it('十月贺宴完整演出，十二月复盘只请求一次并让玩家自行进入新年', async () => {
    setActivePinia(createPinia());
    const store = useGameStore();
    const state = store.state;
    initCourt(state, true, 'year-close');
    state.settings.apiProfiles = [{ id: 'fixture', name: 'fixture', provider: 'openai', protocol: 'openai', apiKey: 'fake', baseUrl: 'https://example.test', model: 'fixture' }];
    state.settings.activeApiId = 'fixture';
    state.settings.autoSave = false;
    const fetch = vi.fn().mockResolvedValue({ ok: true, json: () => Promise.resolve({
      choices: [{ message: { content: JSON.stringify({ version: 1, year: 2, events: [{ template: 'audit' }] }) } }]
    }) });
    vi.stubGlobal('fetch', fetch);
    state.pc.suspicion = 150;
    state.emp.tyranny = 0;
    state.month = 9;
    state.xun = 2;
    store.advanceXun();
    expect(state.vn?.event).toBe('birthday');
    expect(state.vn?.beats.length).toBeGreaterThanOrEqual(4);
    state.vn!.beatIdx = state.vn!.beats.length - 1;
    store.chooseTheaterOption(1);
    expect(fetch).toHaveBeenCalledTimes(0);
    expect(state.court.lastReviewedYear).toBeUndefined();
    state.month = 12;
    state.xun = 2;
    store.advanceXun();
    store.advanceXun();
    expect(state.vn?.event).toBe('annual_review');
    expect(state.year).toBe(1);
    expect(state.court.lastReviewedYear).toBe(1);
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(state.chronicles.some((entry) => entry.title === '岁末六宫复盘')).toBe(true);
    state.vn!.beatIdx = state.vn!.beats.length - 1;
    store.chooseTheaterOption(0);
    expect(state.year).toBe(2);
    await vi.waitFor(() => expect(state.court.current?.source).toBe('remote'));
    expect(fetch).toHaveBeenCalledTimes(1);
  });
});
