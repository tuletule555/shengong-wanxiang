import { tickEmperorBond } from '@/engine/emperorBond';
import { createPinia, setActivePinia } from 'pinia';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { actionOnCooldown, lockAction } from '@/engine/actionLimits';
import { initCourt } from '@/engine/courtPlan';
import { playCasinoRoll } from '@/engine/economy';
import {
  accuseConsort, calcGreenTabletRate, offerAudienceStay, resolveConsortStay, rollGreenTablet
} from '@/engine/imperialAudience';
import { createInitialGameState, createSnapshot, restoreSnapshot } from '@/engine/stateFactory';
import { useGameStore } from '@/stores/gameStore';

afterEach(() => vi.restoreAllMocks());

describe('御前与可重复收益', () => {
  it('翻牌先经过帝王意愿，清冷帝王有连续数旬的静养期，打点不能跳过性向', () => {
    const state = createInitialGameState();
    state.pc.age = 21;
    state.emp.persId = 'emp_ascetic';
    state.emp.orientation = 'female';
    state.pc.gender = 'female';
    state.consort.bribed = true;
    expect(rollGreenTablet(state, () => 0.15).summoned).toBe(false);
    expect(rollGreenTablet(state, () => 0).summoned).toBe(true);
    for (const [month, xun] of [[1, 1], [1, 2], [2, 0], [2, 1]] as const) {
      state.month = month;
      state.xun = xun;
      state.consort.bribed = true;
      expect(rollGreenTablet(state, () => 0).summoned).toBe(false);
      expect(state.consort.bribed).toBe(false);
    }
    state.month = 3;
    state.emp.orientation = 'male';
    state.consort.bribed = true;
    state.consort.incenseBoost = true;
    expect(calcGreenTabletRate(state)).toBe(0);
    expect(rollGreenTablet(state, () => 0).summoned).toBe(false);
    expect(state.consort.source).toBe('');
    expect(state.consort.incenseBoost).toBe(false);
  });

  it('妃嫔参与翻牌竞争，退出六宫后释放份额', () => {
    const state = createInitialGameState();
    state.pc.age = 21;
    initCourt(state);
    state.emp.persId = 'emp_kind';
    state.emp.orientation = 'female';
    state.pc.gender = 'female';
    const withRivals = calcGreenTabletRate(state);
    for (const actor of Object.values(state.court.actors)) actor.status = 'exiled';
    expect(calcGreenTabletRate(state)).toBeGreaterThan(withRivals);
    state.emp.tyranny = 90;
    expect(calcGreenTabletRate(state)).toBeLessThan(45);
  });

  it('御前政治奏对与性向分离，同旬仅通传一次，留宿不能重复结算', () => {
    setActivePinia(createPinia());
    const store = useGameStore();
    store.state.pc.age = 21;
    store.state.pc.gender = 'female';
    store.state.emp.orientation = 'male';
    vi.spyOn(Math, 'random').mockReturnValue(0);
    store.openSheet('yangxin_gate');
    store.tryImperialAudience();
    expect(store.activeSheet?.name).toBe('imperial_audience');
    expect(store.state.ap).toBe(2);
    store.replyToEmperor('tea');
    expect(store.state.consort.summoned).toBe(false);
    store.tryImperialAudience();
    expect(store.state.ap).toBe(2);
    expect(store.activeSheet).toBeNull();

    store.state.month += 2;
    store.state.xun = 1;
    store.state.emp.orientation = 'both';
    store.tryImperialAudience();
    store.replyToEmperor('tea');
    expect(store.activeSheet?.name).toBe('consort');
    expect(store.state.consort.source).toBe('御前留宿');
    const favor = store.state.pc.favor;
    store.attendEmperor();
    expect(store.state.pc.favor).toBe(favor);
    expect(store.state.vn?.event).toBe('intimacy');
    store.state.vn!.beatIdx=store.state.vn!.beats.length-1;
    store.chooseTheaterOption(0);
    expect(store.state.pc.favor).toBeGreaterThan(favor);
    expect(store.state.ap).toBe(1);
    expect(store.state.consort.summoned).toBe(false);
    store.chooseTheaterOption(0);
    const after = store.state.pc.favor;
    store.attendEmperor();
    expect(store.state.pc.favor).toBe(after);
    expect(offerAudienceStay(store.state, 'tea', () => 0)).toBe(false);
  });

  it('两个召幸来源共享结算，避子汤覆盖同月多次承恩', () => {
    const state = createInitialGameState();
    state.pc.age = 21;
    state.pc.gender = 'female';
    state.emp.orientation = 'both';
    state.consort.avoidConceive = true;
    state.consort.summoned = true;
    expect(resolveConsortStay(state, () => 0)?.source).toBe('奉召侍寝');
    state.consort.summoned = true;
    state.consort.source = '御前留宿';
    expect(resolveConsortStay(state, () => 0)).toBeNull();
    state.xun = 1;
    expect(resolveConsortStay(state, () => 0)?.source).toBe('御前留宿');
    expect(state.pregnancy.active).toBe(false);
    expect(state.consort.avoidConceive).toBe(true);
  });

  it('御前举证改变目标实有圣宠，已呈把柄不能当新证据反复使用', () => {
    const state = createInitialGameState();
    state.pc.age = 21;
    initCourt(state);
    const rival = state.npcs.find((npc) => npc.id === 'hua')!;
    const actor = state.court.actors[rival.id];
    state.emp.persId = 'emp_suspicious';
    state.pc.cunning = 450;
    state.pc.suspicion = 100;
    actor.profile.favor = 650;
    rival.dirtHeld = true;
    expect(accuseConsort(state, rival, false, () => 0.5)?.pending).toBe(true);
    expect(actor.profile.favor).toBe(650);
    expect(accuseConsort(state, rival, false, () => 0.5)).toBeNull();
    state.month++;
    tickEmperorBond(state);
    expect(actor.profile.favor).toBe(550);
    expect(accuseConsort(state, rival, false, () => 0.5)?.pending).toBe(true);
    state.month++;
    tickEmperorBond(state);
    expect(actor.profile.favor).toBe(550);
    actor.status = 'exiled';
    expect(accuseConsort(state, rival, false, () => 0)).toBeNull();
  });

  it('保留跨月的行动间隔，从旧档读取时使用默认值', () => {
    const state = createInitialGameState();
    state.pc.age = 21;
    state.month = 12;
    state.xun = 2;
    state.consort.audienceTurn = 35;
    lockAction(state, 'poetry', 3);
    const loaded = createInitialGameState();
    const save = createSnapshot(state, '跑完飞花令');
    expect(restoreSnapshot(loaded, save)).toBe(true);
    expect(loaded.consort.audienceTurn).toBe(35);
    loaded.year = 2;
    loaded.month = 1;
    loaded.xun = 0;
    expect(actionOnCooldown(loaded, 'poetry')).toBe(true);
    loaded.xun = 2;
    expect(actionOnCooldown(loaded, 'poetry')).toBe(false);
    delete save.payload.actionReadyTurns;
    save.payload.consort = { summoned: false, lastEmpMonth: -99 };
    expect(restoreSnapshot(loaded, save)).toBe(true);
    expect(loaded.consort.audienceTurn).toBe(-1);
    expect(loaded.actionReadyTurns).toEqual({});
  });

  it('天子不能通过普通调停或名册绕过通传，也不能只靠高圣宠领走专属结局', () => {
    setActivePinia(createPinia());
    const store = useGameStore();
    store.state.pc.age = 21;
    store.state.pc.favor = 1000;
    store.state.pc.age = 22;
    store.openSheet('appease', { npcId: 'emperor' });
    expect(store.activeSheet).toBeNull();
    store.romanceDate('emperor');
    expect(store.activeSheet?.name).toBe('yangxin_gate');
    expect(store.state.ap).toBe(3);
    store.triggerRomanceEnding('emperor');
    expect(store.state.lastEndingId).toBe('');
  });

  it('骰面与结果一致，押大排除围骰，错误筹码不会改变银两', () => {
    const state = createInitialGameState();
    state.pc.age = 21;
    state.pc.silver = 500;
    expect(playCasinoRoll(state, 'big', -50, () => 0.9).ok).toBe(false);
    expect(state.pc.silver).toBe(500);
    expect(playCasinoRoll(state, 'big', 50, () => 0.9).win).toBe(false);
    const dice = [0.9, 0.75, 0.4];
    expect(playCasinoRoll(state, 'big', 50, () => dice.shift() ?? 0).win).toBe(true);
    expect(playCasinoRoll(state, 'triple', 50, () => 0.9).win).toBe(true);
    expect(state.pc.silver).toBe(800);
  });
});
