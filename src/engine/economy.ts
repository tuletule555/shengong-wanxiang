import type { GameState, ShopState } from '@/types/game';
import { RANKS } from '@/data/items';
import { MARKET_ASSETS } from '@/data/court';
import { applyFx } from './formulas';

export const SHOP_TIER_NAMES = ['', '小铺', '京城字号', '皇商总号'] as const;
export const SHOP_LEVEL_MULT = [0, 1.0, 1.65, 2.5] as const;

export const SHOP_LV3_PASSIVES: Record<string, string> = {
  silk: '奢靡风潮收益大幅加成，月结额外容貌+2、威望+1',
  teahouse: '每月免费透视 1 名政敌的「京城行市」重仓标的',
  herb: '月结查账风险 -5%，额外康健+3',
  casino: '行市「暗桩代持」免附加税（6%→3%），钱庄借贷上限提至 2,000 两',
  brothel: '奢靡/文雅风潮收益大增，月结额外容貌+2、心计+2、家族+2'
};

export function shopUpgradeCost(sh: ShopState): number {
  const lvl = sh.level || 1;
  if (lvl === 1) return Math.round(sh.cost * 0.85);
  if (lvl === 2) return Math.round(sh.cost * 1.55);
  return 0;
}

export function hasBankLv3(state: GameState): boolean {
  return (state.estate.shops || []).some(
    (s) => s.id === 'casino' && s.owned && s.status === 'open' && (s.level || 1) >= 3
  );
}

export function shopTrendMultiplier(shopId: string, trendId?: string): number {
  if (!trendId) return 1.0;
  const table: Record<string, Record<string, number>> = {
    luxury: { silk: 1.4, brothel: 1.4, casino: 1.15 },
    frugal: { brothel: 0.7, casino: 0.75, herb: 1.25, silk: 0.9 },
    martial: { herb: 1.3, teahouse: 1.15 },
    pious: { teahouse: 1.25, brothel: 0.75, casino: 0.7 },
    literary: { teahouse: 1.3, silk: 1.2, brothel: 1.15 },
    omen: { herb: 1.2, teahouse: 1.1, casino: 0.85 }
  };
  return table[trendId]?.[shopId] ?? 1.0;
}

export function peekRivalMarketHolding(state: GameState): string | null {
  const actors = Object.values(state.court?.actors || {}).filter((a) => a.status === 'active');
  const prices = state.court?.market?.prices || {};
  let best: { actorName: string; assetName: string; qty: number; value: number } | null = null;
  for (const actor of actors) {
    for (const [assetId, qty] of Object.entries(actor.holdings || {})) {
      if (!qty || qty <= 0) continue;
      const asset = MARKET_ASSETS.find((a) => a.id === assetId);
      const value = qty * (prices[assetId] || asset?.price || 150);
      if (!best || value > best.value) {
        best = { actorName: actor.profile.name, assetName: asset?.name || assetId, qty, value };
      }
    }
  }
  if (!best) return null;
  return `茶楼密报：${best.actorName}在京城行市重仓「${best.assetName}」${best.qty}手（约值 ${best.value} 两）`;
}

export function monthlyAllowance(rank: number, courtesyTitle?: string) {
  const gross = courtesyTitle === '先帝太妃' ? 160 : courtesyTitle === '太后' ? 600 : RANKS[rank]?.salary || 20;
  const upkeep = Math.round(gross * ([0, 0, 0, 0.2, 0.35, 0.5, 0.6, 0.65, 0.65][rank] ?? 0));
  return { upkeep, sal: gross - upkeep };
}

export interface EstateSettleResult {
  ok: boolean;
  netGain: number;
  marketName?: string;
  fined?: number;
  events: string[];
  rivalIntel?: string;
  message: string;
  sfx: 'reward' | 'drama' | 'click';
}

// Collect once per calendar month, even when the owner skips the ledger.
export function accrueLoanInterest(state: GameState) {
  const month = state.year * 12 + state.month;
  if (!state.estate.debt || state.estate.interestMonth === month) return;
  state.estate.debt = Math.min(Number.MAX_SAFE_INTEGER, Math.round(state.estate.debt * 1.1));
  state.estate.interestMonth = month;
}

export function settleEstateMonth(
  state: GameState,
  rng: () => number = Math.random
): EstateSettleResult {
  const curM = state.year * 12 + state.month;
  const est = state.estate;
  if (est.collectedMonth === curM) {
    return { ok: false, netGain: 0, events: [], message: '本月暗庄账目已结清', sfx: 'click' };
  }
  const openShops = (est.shops || []).filter((s) => s.owned && s.status !== 'closed');
  if (!openShops.length) {
    return {
      ok: false,
      netGain: 0,
      events: [],
      message: '旗下暂无正常营业的商号，请先盘下或盘活已查封产业',
      sfx: 'click'
    };
  }
  est.collectedMonth = curM;
  const mRoll = rng();
  const market =
    mRoll < 0.22
      ? { name: '商市大旺', mult: 1.32 }
      : mRoll < 0.78
        ? { name: '行情平稳', mult: 1.0 }
        : { name: '市井萧条', mult: 0.62 };
  const modeMult = est.mode === 'smuggle' ? 1.55 : 1.0;
  const wealthyMult = (state.pc.traitIds || []).includes('trait_wealthy') ? 1.3 : 1.0;
  const trendId = state.capitalTrend?.id;
  let netGain = 0;
  const events: string[] = [];
  let rivalIntel: string | undefined;

  openShops.forEach((sh) => {
    const lvl = sh.level || 1;
    const lvlMult = SHOP_LEVEL_MULT[lvl] || 1.0;
    let trendMult = shopTrendMultiplier(sh.id, trendId);
    if (lvl >= 3 && (sh.id === 'silk' || sh.id === 'brothel') && trendId === 'luxury') {
      trendMult = 1.85;
    }

    const mgr = sh.managerId
      ? (state.servants || []).find((s) => s.id === sh.managerId && !s.deceased)
      : undefined;

    est.auditRisk = Math.min(100, est.auditRisk + (sh.auditAdd || 1));
    const cleverMitigation = mgr && !mgr.bribedBy ? Math.round((mgr.clever || 0) * 0.08) : 0;
    const effRisk = Math.max(2, (sh.riskRate || 5) + (est.mode === 'smuggle' ? 8 : 0) - cleverMitigation);
    const riskRoll = rng() * 100;

    if (riskRoll < effRisk) {
      const loss = Math.round(((sh.minY || 40) + rng() * ((sh.maxY || 80) - (sh.minY || 40))) * 0.85 * Math.min(1.4, lvlMult));
      netGain -= loss;
      events.push(`${sh.name}遇亏 -${loss}两`);
      if (est.auditRisk >= 65 && rng() < 0.55) {
        sh.status = 'closed';
        events.push(`【${sh.name}遭官府查封倒闭！】`);
        state.chronicles.unshift({
          date: `${state.era}${state.year}年·${state.month}月`,
          title: `暗庄折戟 · ${sh.name}被查封`,
          detail: `查账风险过高且经营出事，「${sh.name}」已被京兆尹贴封条停业，需重金盘活！`
        });
      }
    } else {
      const raw = (sh.minY || 40) + rng() * ((sh.maxY || 80) - (sh.minY || 40));
      const loyaltyBonus = mgr && !mgr.bribedBy && mgr.loyalty >= 65 ? 1 + (mgr.loyalty - 60) * 0.004 : 1.0;
      let earn = Math.round(raw * market.mult * modeMult * wealthyMult * lvlMult * trendMult * loyaltyBonus);

      // 内鬼掌柜私吞账款/泄露账本事件
      if (mgr?.bribedBy && rng() < 0.55) {
        const stolen = Math.max(15, Math.round(earn * 0.4));
        earn = Math.max(0, earn - stolen);
        est.auditRisk = Math.min(100, est.auditRisk + 8);
        mgr.exposed = true;
        events.push(`掌柜${mgr.name}暗中私吞 ${stolen} 两并泄露账册（查账风险+8%）`);
        state.chronicles.unshift({
          date: `${state.era}${state.year}年·${state.month}月`,
          title: `暗庄抓内鬼 · ${mgr.name}私吞账款`,
          detail: `结账核对时发现「${sh.name}」掌柜${mgr.name}早已被政敌收买，暗吞 ${stolen} 两银并险些泄出账本。`
        });
      }

      netGain += earn;
      if (sh.id === 'teahouse') {
        applyFx(state, { cunning: 2 });
        if (lvl >= 3) {
          const intel = peekRivalMarketHolding(state);
          if (intel) {
            rivalIntel = intel;
            events.push(intel);
            if (state.court?.notes) {
              state.court.notes.unshift(intel);
              if (state.court.notes.length > 8) state.court.notes.length = 8;
            }
          }
        }
      }
      if (sh.id === 'brothel') {
        applyFx(state, lvl >= 3 ? { beauty: 2, cunning: 5, family: 4 } : { cunning: 3, family: 2 });
      }
      if (sh.id === 'silk' && lvl >= 3) {
        applyFx(state, { beauty: 2, prestige: 1 });
      }
      if (sh.id === 'herb' && lvl >= 3) {
        applyFx(state, { health: 3 });
        est.auditRisk = Math.max(0, est.auditRisk - 5);
      }
    }
  });

  est.auditRisk = Math.max(0, Math.min(100, est.auditRisk + (est.mode === 'smuggle' ? 12 : -8)));
  if (est.mode === 'treasury' && netGain > 0) {
    const notable = netGain >= 75;
    const recognized = !est.lastRecognition || curM - est.lastRecognition >= 3;
    const miser = state.emp.persId === 'emp_miser';
    const effects = applyFx(state, {
      suspicion: notable ? -5 : -3,
      favor: recognized ? (notable ? 2 : 1) + Number(miser) : 0,
      prestige: recognized ? (notable ? 4 : 2) : 0
    });
    if (recognized) est.lastRecognition = curM;
    est.auditRisk = Math.max(0, est.auditRisk - 8);
    const message = '捐入国库 ' + netGain + ' 两，' + (recognized ? '御前记功' : '距上次记功未满三月') +
      '。' + effects.join(' · ') + (events.length ? '。' + events.join('，') : '');
    est.ledger.unshift({ date: state.era + state.year + '年·' + state.month + '月', text: message });
    return { ok: true, netGain: 0, marketName: market.name, events, rivalIntel, message, sfx: 'reward' };
  }
  if (est.mode === 'treasury') events.push('本月无盈余可捐');
  state.pc.silver = Math.max(0, state.pc.silver + netGain);
  const sign = netGain >= 0 ? `+${netGain}` : `${netGain}`;
  est.ledger.unshift({
    date: `${state.era}${state.year}年·${state.month}月`,
    text: `${market.name} · 净结算 ${sign} 两${events.length ? '（' + events[0] + '）' : ''}`
  });

  if (est.auditRisk >= 65 && rng() * 100 < est.auditRisk - 30) {
    const fine = Math.min(state.pc.silver, 180);
    state.pc.silver -= fine;
    est.auditRisk = Math.max(15, est.auditRisk - 32);
    applyFx(state, { suspicion: 10 });
    return {
      ok: true,
      netGain,
      marketName: market.name,
      fined: fine,
      events,
      rivalIntel,
      message: `御史突查！净结 ${sign} 两后又遭罚银 ${fine} 两（忌惮+100）${events.length ? ' · ' + events.join('；') : ''}`,
      sfx: 'drama'
    };
  }

  return {
    ok: true,
    netGain,
    marketName: market.name,
    events,
    rivalIntel,
    message: `本月【${market.name}】，暗庄净结算 ${sign} 两${events.length ? '（' + events.join('；') + '）' : ''}`,
    sfx: netGain >= 0 ? 'reward' : 'drama'
  };
}

export function buyOrReopenShop(state: GameState, shopId: string): { ok: boolean; message: string } {
  const sh = (state.estate.shops || []).find((x) => x.id === shopId);
  if (!sh) return { ok: false, message: '未找到该商号' };
  if (sh.owned && sh.status === 'open') return { ok: false, message: '该商号已在营业，无须重复盘下。' };
  const cost = sh.owned && sh.status === 'closed' ? Math.round(sh.cost * 0.4) : sh.cost;
  if (state.pc.silver < cost) {
    return { ok: false, message: `私库银两不足（需 ${cost} 两）` };
  }
  state.pc.silver -= cost;
  if (!sh.owned) {
    sh.owned = true;
    sh.status = 'open';
    sh.level = sh.level || 1;
    state.estate.ledger.unshift({
      date: `${state.era}${state.year}年·${state.month}月`,
      text: `耗银 ${cost} 两盘下「${sh.name}」正式营业`
    });
    return { ok: true, message: `已耗银 ${cost} 两盘下「${sh.name}」！` };
  }
  sh.status = 'open';
  state.estate.ledger.unshift({
    date: `${state.era}${state.year}年·${state.month}月`,
    text: `疏通官府耗银 ${cost} 两重新盘活「${sh.name}」`
  });
  return { ok: true, message: `已打点重开「${sh.name}」！` };
}

export function upgradeShop(state: GameState, shopId: string): { ok: boolean; message: string } {
  const sh = (state.estate.shops || []).find((x) => x.id === shopId);
  if (!sh || !sh.owned) return { ok: false, message: '尚未盘下该商号' };
  if (sh.status === 'closed') return { ok: false, message: '商号已被查封，请先盘活再升阶' };
  const curLvl = sh.level || 1;
  if (curLvl >= 3) return { ok: false, message: `「${sh.name}」已是最高阶（皇商总号）` };
  const cost = shopUpgradeCost(sh);
  if (state.pc.silver < cost) return { ok: false, message: `私库银两不足（升阶需 ${cost} 两）` };
  state.pc.silver -= cost;
  const nextLvl = (curLvl + 1) as 2 | 3;
  sh.level = nextLvl;
  const tierName = SHOP_TIER_NAMES[nextLvl];
  const passiveHint = nextLvl === 3 && SHOP_LV3_PASSIVES[sh.id] ? `，解锁被动：${SHOP_LV3_PASSIVES[sh.id]}` : '';
  state.estate.ledger.unshift({
    date: `${state.era}${state.year}年·${state.month}月`,
    text: `耗银 ${cost} 两将「${sh.name}」升阶为 Lv.${nextLvl} ${tierName}`
  });
  return { ok: true, message: `「${sh.name}」已升阶为 Lv.${nextLvl} ${tierName}${passiveHint}！` };
}

export function assignShopManager(state: GameState, shopId: string, servantId: string): { ok: boolean; message: string } {
  const sh = (state.estate.shops || []).find((x) => x.id === shopId);
  if (!sh || !sh.owned) return { ok: false, message: '尚未盘下该商号' };
  if (!servantId) {
    sh.managerId = undefined;
    return { ok: true, message: `已撤回「${sh.name}」的派驻掌柜` };
  }
  const srv = (state.servants || []).find((s) => s.id === servantId && !s.deceased);
  if (!srv) return { ok: false, message: '未找到该心腹宫人' };
  for (const other of state.estate.shops || []) {
    if (other.managerId === servantId) other.managerId = undefined;
  }
  sh.managerId = servantId;
  return { ok: true, message: `已委派 ${srv.name} 出任「${sh.name}」掌柜（机敏 ${srv.clever} · 忠心 ${srv.loyalty}）` };
}

export function borrowLoan(state: GameState): { ok: boolean; message: string } {
  const lv3 = hasBankLv3(state);
  const cap = lv3 ? 2000 : 800;
  if ((state.estate.debt || 0) >= cap) {
    return { ok: false, message: '暗庄欠款过高，钱庄掌柜已拒借' };
  }
  const principal = lv3 ? 500 : 300;
  const debtAdd = lv3 ? 600 : 380;
  state.pc.silver += principal;
  state.estate.debt = (state.estate.debt || 0) + debtAdd;
  state.estate.auditRisk = Math.min(100, (state.estate.auditRisk || 0) + 16);
  applyFx(state, { suspicion: 4 });
  return { ok: true, message: `已向地下钱庄急借 +${principal} 两（记账欠款 ${debtAdd} 两，查账风险+16%）` };
}

export function repayDebt(state: GameState): { ok: boolean; message: string } {
  const d = state.estate.debt || 0;
  if (d <= 0) return { ok: false, message: '当前并无欠款' };
  if (state.pc.silver < d) {
    return { ok: false, message: `现银不足（需 ${d} 两才能一次清偿）` };
  }
  state.pc.silver -= d;
  state.estate.debt = 0;
  state.estate.auditRisk = Math.max(0, state.estate.auditRisk - 12);
  return { ok: true, message: `已清偿地下钱庄欠款 ${d} 两（查账风险-12%）` };
}

export function playCasinoRoll(
  state: GameState,
  mode: 'big' | 'triple' | 'cheat',
  bet: number,
  rng: () => number = Math.random
): { ok: boolean; win: boolean; message: string } {
  if (!Number.isSafeInteger(bet) || bet <= 0) return { ok: false, win: false, message: '筹码须为正整数。' };
  if (state.pc.silver < bet) {
    return { ok: false, win: false, message: `银两不足（需 ${bet} 两筹码）` };
  }
  state.pc.silver -= bet;
  state.estate.auditRisk = Math.min(100, (state.estate.auditRisk || 0) + 3);
  const d1 = 1 + Math.floor(rng() * 6);
  const d2 = 1 + Math.floor(rng() * 6);
  const d3 = 1 + Math.floor(rng() * 6);
  const sum = d1 + d2 + d3;
  const triple = d1 === d2 && d2 === d3;

  if (mode === 'big') {
    if (sum >= 11 && !triple) {
      state.pc.silver += bet * 2;
      return { ok: true, win: true, message: `骰盅开出 ${d1}-${d2}-${d3}（${sum}点）大胜！赢得 +${bet} 两！` };
    }
    return { ok: true, win: false, message: `骰盅开出 ${d1}-${d2}-${d3}（${sum}点）惜败，痛失 ${bet} 两筹码` };
  }

  if (mode === 'triple') {
    if (triple) {
      const prize = bet * 7;
      state.pc.silver += prize;
      return { ok: true, win: true, message: `豹子围骰奇迹！押 ${bet} 两狂赢 +${bet * 6} 两！` };
    }
    return { ok: true, win: false, message: `开出 ${d1}-${d2}-${d3} 未中围骰，输掉 ${bet} 两` };
  }

  // cheat
  const cheatRate = Math.min(48, 23 + Math.round(state.pc.cunning * 0.025));
  if (rng() * 100 < cheatRate) {
    const gain = bet * 2;
    state.pc.silver += gain;
    return { ok: true, win: true, message: `听骰出老千神不知鬼不觉！净赢 +${gain - bet} 两` };
  }
  state.estate.auditRisk = Math.min(100, state.estate.auditRisk + 12);
  applyFx(state, { suspicion: 6 });
  return { ok: true, win: false, message: `险些露馅！遭赌坊老千识破没收 ${bet} 两本金，匆忙脱身（忌惮+60）` };
}
