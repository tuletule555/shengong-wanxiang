import { describe, expect, it } from 'vitest';
import { createInitialGameState, createSnapshot, restoreSnapshot } from '@/engine/stateFactory';
import { courtTurn, initCourt } from '@/engine/courtPlan';
import {
  assignShopManager,
  buyOrReopenShop,
  hasBankLv3,
  settleEstateMonth,
  shopTrendMultiplier,
  shopUpgradeCost,
  upgradeShop
} from '@/engine/economy';
import {
  canShortMarket,
  injectMarketRumor,
  settleMarket,
  tradeCourtMarket
} from '@/engine/court';
import {
  buildMeritHall,
  buyAmnestyPass,
  donateDisasterRelief,
  goldNurtureHeir,
  hasActiveRetainer,
  hireFolkDoctor,
  investOfficial,
  settleRetainersQuarter,
  toggleRetainer
} from '@/engine/wealthSinks';
import { resolveCrisisAction, startCrisis } from '@/engine/crisis';

function makeState() {
  const s = createInitialGameState();
  initCourt(s, false);
  s.pc.silver = 20000;
  s.ap = 9;
  return s;
}

describe('Commercial Empire & Wealth Sinks', () => {
  it('upgrades shops from Lv.1 to Lv.3 and unlocks Lv.3 bank passive', () => {
    const s = makeState();
    const buy = buyOrReopenShop(s, 'casino');
    expect(buy.ok).toBe(true);
    expect(hasBankLv3(s)).toBe(false);

    const shop = s.estate.shops.find((x) => x.id === 'casino')!;
    const c2 = shopUpgradeCost(shop);
    expect(c2).toBeGreaterThan(0);
    expect(upgradeShop(s, 'casino').ok).toBe(true);
    expect(shop.level).toBe(2);

    expect(upgradeShop(s, 'casino').ok).toBe(true);
    expect(shop.level).toBe(3);
    expect(hasBankLv3(s)).toBe(true);
    expect(upgradeShop(s, 'casino').ok).toBe(false);
  });

  it('assigns shop manager and triggers mole embezzlement when servant is bribed', () => {
    const s = makeState();
    buyOrReopenShop(s, 'silk');
    const sv = s.servants[0];
    sv.bribedBy = '华贵妃';
    expect(assignShopManager(s, 'silk', sv.id).ok).toBe(true);

    const res = settleEstateMonth(s, () => 0.4);
    expect(res.ok).toBe(true);
    expect(res.message).toContain('私吞');
  });

  it('applies capitalTrend multipliers to shops', () => {
    expect(shopTrendMultiplier('silk', 'luxury')).toBeGreaterThan(1.2);
    expect(shopTrendMultiplier('brothel', 'frugal')).toBeLessThan(0.8);
    expect(shopTrendMultiplier('herb', 'frugal')).toBeGreaterThan(1.1);
  });

  it('supports market avgCost tracking, batch buy/sell, proxy trading, rumors, and shorting', () => {
    const s = makeState();
    s.pc.rankIdx = 3; // unlocks shorting
    expect(canShortMarket(s).ok).toBe(true);

    // Proxy buy 5 hands without outerPass -> 6% tax
    const before = s.pc.silver;
    const price = s.court.market.prices.silk;
    const buyMsg = tradeCourtMarket(s, 'silk', 'buy', { qty: 5, proxy: true });
    expect(buyMsg).toContain('暗桩代持');
    expect(s.court.market.playerHoldings.silk).toBe(5);
    expect(s.court.market.playerAvgCost?.silk).toBe(price);
    expect(before - s.pc.silver).toBe(Math.ceil(price * 5 * 1.06));

    // Inject bullish rumor
    const rum = injectMarketRumor(s, 'silk', 'bull', () => 0.5);
    expect(rum.ok).toBe(true);
    expect(s.court.market.rumorBias?.silk?.delta).toBeGreaterThan(0);

    // Open short contract and settle after 3 xuns
    const baseTurn = courtTurn(s);
    const shortMsg = tradeCourtMarket(s, 'grain', 'short', { qty: 2, proxy: true });
    expect(shortMsg).toContain('压价对赌契');
    expect(s.court.market.playerShorts?.length).toBe(1);
    settleMarket(s, baseTurn + 1, () => 0.5);
    settleMarket(s, baseTurn + 2, () => 0.5);
    settleMarket(s, baseTurn + 3, () => 0.5);
    expect(s.court.market.playerShorts?.length).toBe(0);
  });

  it('manages quarterly retainers billing and defection on arrears', () => {
    const s = makeState();
    expect(toggleRetainer(s, 'shadow_guard').ok).toBe(true);
    expect(hasActiveRetainer(s, 'shadow_guard')).toBe(true);

    // Force arrears across two quarters
    s.pc.silver = 0;
    s.month = 4;
    const q1 = settleRetainersQuarter(s);
    expect(q1.some((m) => m.includes('欠饷'))).toBe(true);
    expect(hasActiveRetainer(s, 'shadow_guard')).toBe(true);

    s.month = 7;
    const q2 = settleRetainersQuarter(s);
    expect(q2.some((m) => m.includes('倒戈'))).toBe(true);
    expect(hasActiveRetainer(s, 'shadow_guard')).toBe(false);
  });

  it('executes official investment, heir gold nurture, folk doctor, amnesty pass, relief, merit hall, and crisis bribery', () => {
    const s = makeState();
    const off = s.courtOfficials[0];
    expect(investOfficial(s, off.id, 'merit').ok).toBe(true);

    const child = s.children[0];
    if (child) {
      const tBefore = child.talent;
      expect(goldNurtureHeir(s, child.id, 'scholar').ok).toBe(true);
      expect(child.talent).toBeGreaterThan(tBefore);
    }

    s.pc.health = 500;
    expect(hireFolkDoctor(s).ok).toBe(true);
    expect(s.pc.health).toBeGreaterThan(500);

    expect(buyAmnestyPass(s).ok).toBe(true);
    expect(s.items.find((i) => i.id === 'rare_amnesty_plate')!.qty).toBeGreaterThanOrEqual(1);

    s.estate.auditRisk = 80;
    expect(donateDisasterRelief(s, 2000).ok).toBe(true);
    expect(s.estate.auditRisk).toBeLessThan(80);

    expect(buildMeritHall(s, 'sutra').ok).toBe(true);

    // Crisis bribery + shadow_guard buffer
    toggleRetainer(s, 'shadow_guard');
    startCrisis(s, 'suspicion', '御前查账', 80);
    expect(s.crisis.pressure).toBeLessThan(80);
    const bribeRes = resolveCrisisAction(s, 'buy_dossier');
    expect(bribeRes.ok).toBe(true);
  });

  it('migrates v9 snapshots cleanly to v10 with shop levels and retainers', () => {
    const s = makeState();
    const snap = createSnapshot(s, 'v9-compat');
    snap.schemaVersion = 9;
    const estatePayload = (snap.payload as Record<string, any>).estate;
    delete estatePayload.retainers;
    estatePayload.shops.forEach((sh: any) => delete sh.level);

    const target = createInitialGameState();
    restoreSnapshot(target, snap);
    expect(target.estate.retainers).toEqual({});
    expect(target.estate.shops.every((sh) => sh.level === 1)).toBe(true);
  });
});
