import { describe, expect, it } from 'vitest';
import { FIXED_ANNUAL_EVENTS } from '@/data/events';
import { initCourt, courtTurn } from '@/engine/courtPlan';
import { calcGreenTabletRate, isNewbieGracePeriod, rollGreenTablet } from '@/engine/imperialAudience';
import {
  attemptPublicEmperorEncounter,
  attendPatronBanquet,
  calcPublicEncounterRate,
  dowagerRecommendBlock,
  inquireEmperorWhereabouts,
  moveGreenTabletToFront,
  requestDowagerRecommendation
} from '@/engine/newbieIcebreaker';
import { createInitialGameState, createSnapshot, restoreSnapshot } from '@/engine/stateFactory';

describe('新人破冰见驾路', () => {
  function freshNewbie() {
    const state = createInitialGameState();
    state.year = 1;
    state.month = 3;
    state.xun = 0;
    state.pc.age = 19;
    state.pc.rankIdx = 0;
    state.pc.favor = 100;
    state.pc.silver = 200;
    state.pc.suspicion = 0;
    state.emp.orientation = 'both';
    state.emp.persId = 'emp_kind';
    initCourt(state, false, 'newbie-icebreaker-seed');
    return state;
  }

  it('路数1：首次承宠前花 50 两或赠香囊/胭脂挪头排；首次承宠后转入高位/暗桩专属 80 两', () => {
    const state = freshNewbie();
    const before = calcGreenTabletRate(state);
    const res = moveGreenTabletToFront(state, 'silver');
    expect(res.ok).toBe(true);
    expect(state.pc.silver).toBe(150);
    expect(state.consort.frontRowTablet).toBe(true);
    const after = calcGreenTabletRate(state);
    expect(after).toBeGreaterThan(before * 1.8);

    // 翻牌结算后自动清除 frontRowTablet
    rollGreenTablet(state, () => 0.99);
    expect(state.consort.frontRowTablet).toBe(false);

    // 首次承宠前仍支持使用亲绣香囊道具抵银
    const sachet = state.items.find((it) => it.id === 'gift_sachet')!;
    sachet.qty = 1;
    expect(moveGreenTabletToFront(state, 'gift_sachet').ok).toBe(true);
    expect(sachet.qty).toBe(0);
    expect(state.consort.frontRowTablet).toBe(true);

    // 首次承宠后转入高位/暗桩专属阶段：低位无暗桩被拦，晋至贵人后需 80 两且不再收香囊
    rollGreenTablet(state, () => 0.99);
    state.consort.lastEmpMonth = state.year * 12 + state.month;
    expect(moveGreenTabletToFront(state, 'silver').ok).toBe(false);

    state.pc.rankIdx = 2;
    sachet.qty = 1;
    expect(moveGreenTabletToFront(state, 'gift_sachet').ok).toBe(false);
    const silverBeforeHigh = state.pc.silver;
    const highRes = moveGreenTabletToFront(state, 'silver');
    expect(highRes.ok).toBe(true);
    expect(state.pc.silver).toBe(silverBeforeHigh - 80);
    expect(state.consort.bribed).toBe(true);
  });

  it('路数2：花 20 两打听陛下公域去向，换假面蹲点偶遇破冰并支持低位抢镜交锋', () => {
    const state = freshNewbie();
    state.pc.beauty = 420;
    state.pc.talent = 450;
    const tip = inquireEmperorWhereabouts(state);
    expect(tip.ok).toBe(true);
    expect(tip.spot).toBeTruthy();
    expect(state.pc.silver).toBe(180);

    const locId = tip.spot!.locId;
    expect(calcPublicEncounterRate(state, locId)).toBeGreaterThanOrEqual(18);

    // 安排另一位低位妃嫔同旬同地点蹲点，触发新人抢镜交锋
    const rival = state.npcs.find((n) => state.court.actors[n.id])!;
    state.court.actors[rival.id].profile.rankIdx = 1;
    state.court.schedule.push({
      id: 'rival-clash',
      actor: rival.id,
      target: '',
      action: 'gift',
      location: locId,
      sub: 0,
      turn: courtTurn(state),
      ap: 1,
      status: 'done',
      known: false,
      witnessed: false
    });
    const oldFavor = state.pc.favor;
    const oldHostility = rival.hostility;
    const enc = attemptPublicEmperorEncounter(state, locId, () => 0.05);
    expect(enc.ok).toBe(true);
    expect(enc.success).toBe(true);
    expect(enc.rivalName).toBe(rival.name);
    expect(state.pc.favor).toBeGreaterThan(oldFavor);
    expect(rival.hostility).toBeGreaterThan(oldHostility);
  });

  it('路数3A：太后好感达到 550 可触发太后赐宠，直接无视养心殿门禁', () => {
    const state = freshNewbie();
    const dowager = state.npcs.find((n) => n.id === 'dowager')!;
    dowager.bond = 400;
    expect(dowagerRecommendBlock(state)).not.toBe('');

    dowager.bond = 560;
    expect(dowagerRecommendBlock(state)).toBe('');
    const res = requestDowagerRecommendation(state);
    expect(res.ok).toBe(true);
    expect(state.consort.summoned).toBe(true);
    expect(state.consort.source).toBe('太后赐宠');
    expect(dowagerRecommendBlock(state)).not.toBe('');
  });

  it('路数3B：高位宠妃蹭局可稳妥露脸，高心计截胡成功直夺圣宠并拉满原靠山敌意', () => {
    const state = freshNewbie();
    const hua = state.npcs.find((n) => n.id === 'hua')!;
    hua.unlocked = true;
    hua.bond = 500;
    hua.hostility = 100;
    state.court.actors[hua.id].profile.rankIdx = 5;

    const safe = attendPatronBanquet(state, hua.id, false);
    expect(safe.ok).toBe(true);
    expect(state.consort.frontRowTablet).toBe(true);
    expect(hua.bond).toBeGreaterThan(500);

    // 清除冷却后测试高心计当场截胡
    delete state.actionReadyTurns['patron-banquet'];
    state.pc.cunning = 600;
    const steal = attendPatronBanquet(state, hua.id, true, () => 0.05);
    expect(steal.ok).toBe(true);
    expect(steal.summoned).toBe(true);
    expect(state.consort.source).toBe('高位蹭局截胡');
    expect(hua.hostility).toBeGreaterThanOrEqual(480);
  });

  it('路数4：新秀前3个月红利期生效，端午与万寿末席献艺可破冰并兼容存档迁移', () => {
    const state = freshNewbie();
    expect(isNewbieGracePeriod(state)).toBe(true);
    const graceRate = calcGreenTabletRate(state);
    state.month = 6;
    expect(isNewbieGracePeriod(state)).toBe(false);
    const postGraceRate = calcGreenTabletRate(state);
    expect(graceRate).toBeGreaterThan(postGraceRate);

    // 端午宫宴末席献艺破冰
    const duanwu = FIXED_ANNUAL_EVENTS.find((e) => e.id === 'fy_y1_m5')!;
    state.pc.talent = 460;
    state.consort.frontRowTablet = false;
    duanwu.choices[0].fn(state, () => {});
    expect(state.consort.frontRowTablet).toBe(true);

    // 万寿宫宴末席自制贺礼破冰
    const wanshou = FIXED_ANNUAL_EVENTS.find((e) => e.id === 'fy_y1_m10')!;
    state.pc.talent = 250;
    state.consort.frontRowTablet = false;
    state.items.find((it) => it.id === 'gift_sachet')!.qty = 1;
    wanshou.choices[1].fn(state, () => {});
    expect(state.consort.frontRowTablet).toBe(true);

    // 存档读写保留新字段
    const snap = createSnapshot(state, 'newbie-save');
    const loaded = createInitialGameState();
    expect(restoreSnapshot(loaded, snap)).toBe(true);
    expect(loaded.consort.frontRowTablet).toBe(true);
  });
});
