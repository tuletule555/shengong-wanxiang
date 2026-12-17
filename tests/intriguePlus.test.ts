import { describe, expect, it } from 'vitest';
import { calcCoupOdds, getMaskMods } from '@/engine/formulas';
import {
  buildClanCrisisTheater,
  checkTourReturn,
  ensureIntriguePlus,
  resolveClanCrisisChoice,
  resolveImpeachTheater,
  resolveTourDepartChoice,
  resolveTourReturnChoice,
  rollMonthlyTrend,
  runPraiseCampaign,
  runSmearCampaign,
  settleAlchemyMiniGame,
  settleArcheryMiniGame,
  settleStealthMiniGame,
  shouldStartTour,
  startTourAndBuildDepartTheater
} from '@/engine/palaceIntriguePlus';
import { createInitialGameState, createSnapshot, restoreSnapshot } from '@/engine/stateFactory';

describe('palaceIntriguePlus (tour + mini-games + trend PR + clan crisis)', () => {
  it('rolls monthly trend without immediate repeat and boosts matching mask mods', () => {
    const state = createInitialGameState();
    const prevId = state.capitalTrend!.id;
    rollMonthlyTrend(state, () => 0.1);
    expect(state.capitalTrend!.id).not.toBe(prevId);

    state.capitalTrend!.id = 'frugal';
    state.pc.maskId = 'mask_obedient';
    state.pc.maskCrack = 10;
    const matched = getMaskMods(state);
    expect(matched.label).toContain('顺应京城风向');

    state.pc.maskId = 'mask_flirty';
    const unmatched = getMaskMods(state);
    expect(unmatched.label).not.toContain('顺应京城风向');
  });

  it('smear campaign escalates rival heat and triggers imperial censor impeachment', () => {
    const state = createInitialGameState();
    state.pc.silver = 500;
    state.capitalTrend!.id = 'frugal';
    state.capitalTrend!.rivalHeat.hua = 50;

    const res = runSmearCampaign(state, 'hua', () => 0.1);
    expect(res.ok).toBe(true);
    expect(res.triggerImpeachNpcId).toBe('hua');

    const msg = resolveImpeachTheater(state, 'hua', 1);
    expect(msg).toContain('宽厚');
    expect(state.capitalTrend!.rivalHeat.hua).toBe(0);
  });

  it('praise campaign supports both heir aura and absurd self-wash', () => {
    const state = createInitialGameState();
    state.pc.silver = 500;
    state.affair.risk = 30;
    state.pc.suspicion = 260;

    const washRes = runPraiseCampaign(state, 'wash', () => 0.2);
    expect(washRes.ok).toBe(true);
    expect(state.affair.risk).toBeLessThan(30);
    expect(state.pc.suspicion).toBeLessThan(260);
  });

  it('runs full imperial tour lifecycle including archery & stealth mini-game settlements', () => {
    const state = createInitialGameState();
    state.year = 1;
    state.month = 9;
    expect(shouldStartTour(state)).toBe('hunt');

    const departVn = startTourAndBuildDepartTheater(state, 'hunt', () => 0.3);
    expect(departVn.event).toBe('tour_depart');
    expect(state.imperialTour!.active).toBe(true);

    // Stay behind -> stealth plant -> return raid
    const stayRes = resolveTourDepartChoice(state, 2);
    expect(stayRes.role).toBe('stay');

    const stealthMsg = settleStealthMiniGame(state, 'plant', 'hua', true);
    expect(stealthMsg).toContain('埋雷成功');
    expect(state.imperialTour!.plantedTargetId).toBe('hua');

    state.month = 10;
    const ret = checkTourReturn(state, () => 0.5);
    expect(ret.theater?.event).toBe('tour_return');
    expect(state.imperialTour!.active).toBe(false);

    const raidMsg = resolveTourReturnChoice(state, 'hua', 1);
    expect(raidMsg).toContain('260');
    expect(state.npcs.find((n) => n.id === 'hua')?.dirtHeld).toBe(true);

    // Archery settlement
    state.imperialTour!.active = true;
    state.imperialTour!.kind = 'hunt';
    const archMsg = settleArcheryMiniGame(state, 300, 3);
    expect(archMsg).toContain('150');
    expect(state.pc.merit).toBe(true);
  });

  it('clan backlash crisis arms coup bonus and preserves state across snapshot save/restore', () => {
    const state = createInitialGameState();
    state.pc.family = 720;
    const baseOdds = calcCoupOdds(state).odds;

    const vn = buildClanCrisisTheater(state);
    expect(vn.event).toBe('clan_crisis');
    resolveClanCrisisChoice(state, 2);
    expect(state.clanBacklash!.armed).toBe(true);
    expect(calcCoupOdds(state).odds).toBeGreaterThan(baseOdds);

    const snap = createSnapshot(state, 'test');
    const restored = createInitialGameState();
    expect(restoreSnapshot(restored, snap)).toBe(true);
    expect(restored.clanBacklash?.armed).toBe(true);

    // Legacy snapshot without new fields still initializes cleanly
    delete (snap.payload as Record<string, unknown>).capitalTrend;
    delete (snap.payload as Record<string, unknown>).imperialTour;
    delete (snap.payload as Record<string, unknown>).clanBacklash;
    const legacyState = createInitialGameState();
    expect(restoreSnapshot(legacyState, snap)).toBe(true);
    ensureIntriguePlus(legacyState);
    expect(legacyState.capitalTrend?.id).toBeTruthy();
    expect(legacyState.imperialTour?.active).toBe(false);
  });

  it('settles alchemy mini-game for perfect (x2), normal (x1), and boom (refund + incense)', () => {
    const state = createInitialGameState();
    state.pc.silver = 500;
    const allure = state.items.find((x) => x.id === 'incense_allure')!;
    const calm = state.items.find((x) => x.id === 'incense_calm')!;
    const baseAllure = allure.qty;
    const baseCalm = calm.qty;

    const perfectMsg = settleAlchemyMiniGame(state, 'incense_allure', 50, 'perfect');
    expect(perfectMsg).toContain('×2');
    expect(allure.qty).toBe(baseAllure + 2);
    expect(state.pc.silver).toBe(450);

    const normalMsg = settleAlchemyMiniGame(state, 'incense_allure', 50, 'normal');
    expect(normalMsg).toContain('×1');
    expect(allure.qty).toBe(baseAllure + 3);
    expect(state.pc.silver).toBe(400);

    const boomMsg = settleAlchemyMiniGame(state, 'incense_allure', 50, 'boom');
    expect(boomMsg).toContain('炸炉');
    expect(calm.qty).toBe(baseCalm + 1);
    expect(state.pc.silver).toBe(370);
  });
});
