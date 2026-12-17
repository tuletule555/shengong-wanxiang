import type { GameState } from '@/types/game';
import { RANKS } from '@/data/items';
import { applyFx } from './formulas';

export function monthlyAllowance(rank: number, courtesyTitle?:string) {
  const gross = courtesyTitle==='先帝太妃'?160:courtesyTitle==='太后'?600:RANKS[rank]?.salary || 20;
  const upkeep = Math.round(gross * ([0, 0, 0, 0.2, 0.35, 0.5, 0.6, 0.65, 0.65][rank] ?? 0));
  return { upkeep, sal: gross - upkeep };
}

export interface EstateSettleResult {
  ok: boolean;
  netGain: number;
  marketName?: string;
  fined?: number;
  events: string[];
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
  let netGain = 0;
  const events: string[] = [];

  openShops.forEach((sh) => {
    est.auditRisk = Math.min(100, est.auditRisk + (sh.auditAdd || 1));
    const riskRoll = rng() * 100;
    const effRisk = (sh.riskRate || 5) + (est.mode === 'smuggle' ? 8 : 0);
    if (riskRoll < effRisk) {
      const loss = Math.round(((sh.minY || 40) + rng() * ((sh.maxY || 80) - (sh.minY || 40))) * 0.85);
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
      const earn = Math.round(raw * market.mult * modeMult * wealthyMult);
      netGain += earn;
      if (sh.id === 'teahouse') applyFx(state, { cunning: 2 });
      if (sh.id === 'brothel') applyFx(state, { cunning: 3, family: 2 });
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
    return { ok: true, netGain: 0, marketName: market.name, events, message, sfx: 'reward' };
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
      message: `御史突查！净结 ${sign} 两后又遭罚银 ${fine} 两（忌惮+100）${events.length ? ' · ' + events.join('；') : ''}`,
      sfx: 'drama'
    };
  }

  return {
    ok: true,
    netGain,
    marketName: market.name,
    events,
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

export function borrowLoan(state: GameState): { ok: boolean; message: string } {
  if ((state.estate.debt || 0) >= 800) {
    return { ok: false, message: '暗庄欠款过高，钱庄掌柜已拒借' };
  }
  state.pc.silver += 300;
  state.estate.debt = (state.estate.debt || 0) + 380;
  state.estate.auditRisk = Math.min(100, (state.estate.auditRisk || 0) + 16);
  applyFx(state, { suspicion: 4 });
  return { ok: true, message: '已向地下钱庄急借 +300 两（记账欠款 380 两，查账风险+16%）' };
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
