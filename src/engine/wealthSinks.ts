import type { GameState, RetainerId } from '@/types/game';
import { applyFx } from './formulas';
import { peekRivalMarketHolding } from './economy';
import { isLiving } from './vitals';

export interface RetainerConfig {
  id: RetainerId;
  name: string;
  cost: number;
  tag: string;
  desc: string;
}

export const RETAINER_DEFS: RetainerConfig[] = [
  {
    id: 'neiwufu_ear',
    name: '内务府耳目',
    cost: 150,
    tag: '避险减税',
    desc: '每季自动降低暗庄查账风险 -10%，暗中提前打点账房。'
  },
  {
    id: 'hospital_spy',
    name: '太医院内线',
    cost: 250,
    tag: '毒药预警',
    desc: '每季自动排查宫中暗毒与胎象隐患，并小幅调理康健。'
  },
  {
    id: 'court_scribe',
    name: '前朝抄报人',
    cost: 300,
    tag: '政敌情报',
    desc: '每季自动截获 1 条政敌行市持仓或前朝动向，心计+2。'
  },
  {
    id: 'shadow_guard',
    name: '江湖暗卫',
    cost: 600,
    tag: '护身暗线',
    desc: '每季稳步压低圣上忌惮、增势防身，危机时额外缓冲压强。'
  }
];

export interface HiredBladeConfig {
  id: string;
  name: string;
  cost: number;
  succBonus: number;
  expDelta: number;
  desc: string;
}

export const HIRED_BLADES: HiredBladeConfig[] = [
  {
    id: 'blade_thief',
    name: '鬼市神偷',
    cost: 500,
    succBonus: 18,
    expDelta: -18,
    desc: '宫外高手代劳，不牵连自己宫人，成功率 +18%、暴露风险 -18%。'
  },
  {
    id: 'blade_musician',
    name: '绝世琴师',
    cost: 950,
    succBonus: 26,
    expDelta: -25,
    desc: '借声乐雅集做局，不留宫内蛛丝马迹，成功率 +26%、暴露风险 -25%。'
  },
  {
    id: 'blade_assassin',
    name: '鬼市死士',
    cost: 1800,
    succBonus: 36,
    expDelta: -32,
    desc: '重金聘请亡命死士行事，成功率 +36%、暴露风险 -32%，绝不牵扯心腹。'
  }
];

export function hasActiveRetainer(state: GameState, id: RetainerId): boolean {
  return Boolean(state.estate?.retainers?.[id]?.active);
}

export function toggleRetainer(state: GameState, id: RetainerId): { ok: boolean; message: string } {
  const def = RETAINER_DEFS.find((r) => r.id === id);
  if (!def) return { ok: false, message: '未找到该暗桩门路。' };
  state.estate.retainers ??= {};
  const cur = state.estate.retainers[id];
  if (cur?.active) {
    cur.active = false;
    cur.arrears = 0;
    return { ok: true, message: `已遣散「${def.name}」，下季不再扣费。` };
  }
  if (state.pc.silver < def.cost) {
    return { ok: false, message: `私库银两不足（首季供养需 ${def.cost} 两）。` };
  }
  state.pc.silver -= def.cost;
  state.estate.retainers[id] = {
    active: true,
    arrears: 0,
    hiredMonth: state.year * 12 + state.month
  };
  state.estate.ledger.unshift({
    date: `${state.era}${state.year}年·${state.month}月`,
    text: `耗银 ${def.cost} 两开始供养「${def.name}」（每季 ${def.cost} 两）`
  });
  return { ok: true, message: `已付首季 ${def.cost} 两供养「${def.name}」！` };
}

export function settleRetainersQuarter(state: GameState): string[] {
  const retainers = state.estate?.retainers;
  if (!retainers) return [];
  const quarterKey = state.year * 4 + Math.floor((state.month - 1) / 3);
  if (state.estate.lastRetainerQuarter === quarterKey) return [];
  state.estate.lastRetainerQuarter = quarterKey;

  const logs: string[] = [];
  for (const def of RETAINER_DEFS) {
    const rec = retainers[def.id];
    if (!rec?.active) continue;
    // Newly hired in the exact same month already paid upfront.
    if (rec.hiredMonth === state.year * 12 + state.month) continue;

    if (state.pc.silver >= def.cost) {
      state.pc.silver -= def.cost;
      rec.arrears = 0;
      if (def.id === 'neiwufu_ear') {
        state.estate.auditRisk = Math.max(0, (state.estate.auditRisk || 0) - 10);
        logs.push(`供养${def.name} -${def.cost}两（查账风险-10%）`);
      } else if (def.id === 'hospital_spy') {
        applyFx(state, { health: 2 });
        if (state.playerPoison && !state.playerPoison.diagnosed) {
          state.playerPoison.diagnosed = true;
          logs.push(`${def.name}急报：已诊出你身中暗毒，请速延医解毒！`);
        } else {
          logs.push(`供养${def.name} -${def.cost}两（平安无虞）`);
        }
      } else if (def.id === 'court_scribe') {
        applyFx(state, { cunning: 2 });
        const intel = peekRivalMarketHolding(state);
        if (intel && state.court?.notes) {
          state.court.notes.unshift(intel);
          if (state.court.notes.length > 8) state.court.notes.length = 8;
        }
        logs.push(`供养${def.name} -${def.cost}两${intel ? ' · ' + intel : ''}`);
      } else if (def.id === 'shadow_guard') {
        applyFx(state, { military: 2, suspicion: -2 });
        logs.push(`供养${def.name} -${def.cost}两（护身稳局）`);
      }
    } else {
      rec.arrears = (rec.arrears || 0) + 1;
      if (rec.arrears >= 2) {
        rec.active = false;
        rec.arrears = 0;
        state.estate.auditRisk = Math.min(100, (state.estate.auditRisk || 0) + 12);
        applyFx(state, { suspicion: 8 });
        const msg = `「${def.name}」断供逾一季，已倒戈出卖你的旧账与行踪（忌惮+80 · 查账风险+12%）！`;
        logs.push(msg);
        state.chronicles.unshift({
          date: `${state.era}${state.year}年·${state.month}月`,
          title: `暗桩反噬 · ${def.name}倒戈`,
          detail: msg
        });
      } else {
        logs.push(`「${def.name}」本季欠饷 ${def.cost} 两（再断供一季将倒戈！）`);
      }
    }
  }
  if (logs.length) {
    state.estate.ledger.unshift({
      date: `${state.era}${state.year}年·${state.month}月`,
      text: `季度客卿供养：${logs[0]}`
    });
  }
  return logs;
}

export function investOfficial(
  state: GameState,
  officialId: string,
  kind: 'merit' | 'scandal' | 'reinstate'
): { ok: boolean; message: string } {
  const off = (state.courtOfficials || []).find((o) => o.id === officialId);
  if (!off || !isLiving(state, off.id)) return { ok: false, message: '未找到该前朝官员。' };
  if (state.ap < 1) return { ok: false, message: '行动点不足，本旬无法运作。' };
  const costs = { merit: 320, scandal: 450, reinstate: 900 };
  const cost = costs[kind];
  if (state.pc.silver < cost) return { ok: false, message: `私库银两不足（需 ${cost} 两）。` };

  off.career ??= {
    status: 'serving',
    grade: 4,
    ability: 60,
    reputation: 60,
    merit: 20,
    trust: 50,
    scandal: 0,
    patronage: 20,
    lastReview: 0,
    lastChange: 0,
    history: []
  };

  if (kind === 'reinstate' && off.career.status !== 'dismissed') {
    return { ok: false, message: '该官员目前并非罢黜状态，无须买官复起。' };
  }
  if (kind !== 'reinstate' && off.career.status !== 'serving') {
    return { ok: false, message: '该官员当前不在任上。' };
  }

  state.ap--;
  state.pc.silver -= cost;
  if (kind === 'merit') {
    off.career.merit = Math.min(100, (off.career.merit || 0) + 14);
    off.bond = Math.min(1000, (off.bond || 0) + 35);
    off.power = Math.min(100, (off.power || 50) + 2);
    off.career.history.unshift({ turn: state.year * 36 + state.month * 3, text: '获后宫重金资助修堤治水，政绩大增。' });
    return { ok: true, message: `耗银 ${cost} 两资助 ${off.name} 刷政绩（政绩+14 · 好感+35 · 权势+2）。` };
  }
  if (kind === 'scandal') {
    off.career.scandal = Math.max(0, (off.career.scandal || 0) - 28);
    off.career.trust = Math.min(100, (off.career.trust || 50) + 8);
    off.bond = Math.min(1000, (off.bond || 0) + 45);
    off.career.history.unshift({ turn: state.year * 36 + state.month * 3, text: '得银疏通言官，弹劾风波平息。' });
    return { ok: true, message: `耗银 ${cost} 两替 ${off.name} 摆平丑闻（丑闻-28 · 圣眷+8 · 好感+45）。` };
  }
  off.career.status = 'serving';
  off.career.reinstated = true;
  off.career.scandal = Math.max(0, (off.career.scandal || 0) - 20);
  off.power = Math.max(45, off.power || 45);
  off.bond = Math.min(1000, (off.bond || 0) + 80);
  off.career.history.unshift({ turn: state.year * 36 + state.month * 3, text: '获重金疏通吏部，起复回朝。' });
  state.chronicles.unshift({
    date: `${state.era}${state.year}年·${state.month}月`,
    title: `朝堂起复 · ${off.name}重返仕途`,
    detail: `你暗中耗银 ${cost} 两疏通吏部，助 ${off.name} 起复回朝，此人对你感恩戴德。`
  });
  return { ok: true, message: `耗银 ${cost} 两助 ${off.name} 买官复起（重返在任 · 好感+80）！` };
}

export function goldNurtureHeir(
  state: GameState,
  childId: string,
  kind: 'scholar' | 'martial' | 'academy' | 'dowry'
): { ok: boolean; message: string } {
  const child = (state.children || []).find((c) => c.id === childId && !c.deceased);
  if (!child) return { ok: false, message: '未找到该皇嗣。' };
  if (state.ap < 1) return { ok: false, message: '行动点不足，本旬无法安排。' };
  const costs = { scholar: 240, martial: 320, academy: 450, dowry: 1200 };
  const cost = costs[kind];
  if (kind === 'dowry' && child.age < 14) {
    return { ok: false, message: '皇嗣尚未及冠/及笄（需满 14 岁）方可筹办豪奢大婚嫁妆/彩礼。' };
  }
  if (state.pc.silver < cost) return { ok: false, message: `私库银两不足（需 ${cost} 两）。` };

  state.ap--;
  state.pc.silver -= cost;
  if (kind === 'scholar') {
    child.talent = Math.min(1000, (child.talent || 0) + 28);
    child.virtue = Math.min(1000, (child.virtue || 0) + 15);
    return { ok: true, message: `耗银 ${cost} 两请大儒私塾教导 ${child.name}（才智+28 · 品德+15）。` };
  }
  if (kind === 'martial') {
    child.health = Math.min(1000, (child.health || 0) + 18);
    child.talent = Math.min(1000, (child.talent || 0) + 14);
    child.support = Math.min(1000, (child.support || 0) + 12);
    return { ok: true, message: `耗银 ${cost} 两为 ${child.name} 请武学名师并购西域良马（康健+18 · 才智+14 · 拥戴+12）。` };
  }
  if (kind === 'academy') {
    child.support = Math.min(1000, (child.support || 0) + 32);
    child.virtue = Math.min(1000, (child.virtue || 0) + 12);
    return { ok: true, message: `耗银 ${cost} 两打点太学与国子监同窗，${child.name} 朝野声望大涨（拥戴+32 · 品德+12）。` };
  }
  child.support = Math.min(1000, (child.support || 0) + 55);
  applyFx(state, { prestige: 12, popularity: 10 });
  return { ok: true, message: `耗银 ${cost} 两为 ${child.name} 置办豪奢大婚嫁妆/彩礼（拥戴+55 · 威望民望大涨）！` };
}

export function hireFolkDoctor(state: GameState): { ok: boolean; message: string } {
  const cost = 680;
  if (state.ap < 1) return { ok: false, message: '行动点不足，本旬无法延医。' };
  if (state.pc.silver < cost) return { ok: false, message: `私库银两不足（民间神医诊金需 ${cost} 两）。` };
  state.ap--;
  state.pc.silver -= cost;
  applyFx(state, { health: 22, mood: 10 });
  const cured: string[] = [];
  if (state.playerPoison) {
    state.playerPoison = null;
    cured.push('奇毒已清');
  }
  if (state.pregnancy?.active && state.pregnancy.poisoned) {
    state.pregnancy.poisoned = null;
    state.pregnancy.risk = Math.max(0, state.pregnancy.risk - 25);
    cured.push('胎毒已解');
  }
  const extra = cured.length ? `（${cured.join(' · ')}）` : '';
  return { ok: true, message: `重金延请民间神医秘诊，耗银 ${cost} 两，康健与心境大幅回升${extra}！` };
}

export function buyAmnestyPass(state: GameState): { ok: boolean; message: string } {
  const cost = 2400;
  if (state.ap < 1) return { ok: false, message: '行动点不足。' };
  if (state.pc.silver < cost) return { ok: false, message: `私库银两不足（暗市免罪铁券需 ${cost} 两）。` };
  state.ap--;
  state.pc.silver -= cost;
  const existing = (state.items || []).find((i) => i.id === 'rare_amnesty_plate');
  if (existing) {
    existing.qty = (existing.qty || 0) + 1;
  } else {
    state.items.push({
      id: 'rare_amnesty_plate',
      name: '免罪铁券',
      cat: 'rare',
      price: cost,
      qty: 1,
      desc: '可于御前对质或重罪危局中免死脱身一次。',
      fx: {}
    });
  }
  state.estate.ledger.unshift({
    date: `${state.era}${state.year}年·${state.month}月`,
    text: `耗银 ${cost} 两通过暗线购得「免罪铁券」一枚`
  });
  return { ok: true, message: `耗银 ${cost} 两暗中购得「免罪铁券」×1，关键时刻可保一命！` };
}

export function donateDisasterRelief(
  state: GameState,
  tier: 500 | 2000 | 5000 | 10000
): { ok: boolean; message: string } {
  if (state.ap < 1) return { ok: false, message: '行动点不足。' };
  if (state.pc.silver < tier) return { ok: false, message: `私库银两不足（需 ${tier} 两）。` };
  state.ap--;
  state.pc.silver -= tier;
  const labels: Record<number, string> = {
    500: '开粥棚赈济',
    2000: '兴修河堤水利',
    5000: '自掏腰包助军饷',
    10000: '倾囊济世大赈天下'
  };
  if (tier === 500) {
    state.estate.auditRisk = Math.max(0, (state.estate.auditRisk || 0) - 15);
    applyFx(state, { popularity: 8, prestige: 5, suspicion: -5 });
  } else if (tier === 2000) {
    state.estate.auditRisk = Math.max(0, (state.estate.auditRisk || 0) - 40);
    applyFx(state, { popularity: 18, prestige: 14, suspicion: -12, favor: 6 });
  } else if (tier === 5000) {
    state.estate.auditRisk = 0;
    state.pc.merit = true;
    applyFx(state, { popularity: 35, prestige: 28, military: 15, suspicion: -22, favor: 14 });
  } else {
    state.estate.auditRisk = 0;
    state.pc.merit = true;
    applyFx(state, { popularity: 60, prestige: 50, military: 25, suspicion: -35, favor: 28 });
  }
  state.chronicles.unshift({
    date: `${state.era}${state.year}年·${state.month}月`,
    title: `散财立名 · ${labels[tier]}`,
    detail: `你自掏私库 ${tier} 两用于${labels[tier]}，朝野交口称赞，御史查账风声大减${tier >= 5000 ? '，圣上亲记大功一件' : ''}。`
  });
  return {
    ok: true,
    message: `已捐银 ${tier} 两「${labels[tier]}」，民望威望大涨，查账风险${tier >= 5000 ? '已清零并获御前记功' : '大幅下降'}！`
  };
}

export function buildMeritHall(
  state: GameState,
  tier: 'sutra' | 'temple'
): { ok: boolean; message: string } {
  const cost = tier === 'sutra' ? 300 : 1200;
  if (state.ap < 1) return { ok: false, message: '行动点不足。' };
  if (state.pc.silver < cost) return { ok: false, message: `私库银两不足（需 ${cost} 两）。` };
  state.ap--;
  state.pc.silver -= cost;
  if (tier === 'sutra') {
    applyFx(state, { favor: 5, prestige: 6, suspicion: -6, maskCrack: -10 });
  } else {
    applyFx(state, { favor: 16, prestige: 18, popularity: 14, suspicion: -18, maskCrack: -25 });
  }
  for (const npc of state.npcs || []) {
    if (npc.group === 'royal' && !npc.deceased) {
      npc.bond = Math.min(1000, (npc.bond || 0) + (tier === 'sutra' ? 18 : 45));
    }
  }
  const title = tier === 'sutra' ? '印佛经祈福' : '建功德堂捐长明灯';
  state.chronicles.unshift({
    date: `${state.era}${state.year}年·${state.month}月`,
    title: `礼佛祈福 · ${title}`,
    detail: `你耗银 ${cost} 两${title}，六宫皆赞贤德，皇室好感与圣眷稳步回升。`
  });
  return { ok: true, message: `耗银 ${cost} 两完成「${title}」，皇室好感、圣宠与贤德口碑大增！` };
}
