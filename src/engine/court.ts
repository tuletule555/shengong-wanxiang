import { changeMask, maskWait } from './appearances';
import { setVitalHealth, vitalHealth, isLiving } from './vitals';
import { hasBankLv3, monthlyAllowance } from './economy';
import { isServingOfficial } from './officialStatus';
import { breakPact, neutralPact } from './palaceLife';
import { recordTablet, matchesEmperor } from './imperialAudience';
import { afterEffect } from './scores';
import { actionOnCooldown, lockAction } from './actionLimits';
import { vacateThrone } from './palaceAccess';
import { officialGiftBlock } from './socialRules';
import { startPlayerPoison } from './playerPoison';
import { canStartRivalCrisis, startCrisis } from './crisis';
import { COURT_ACTIONS, COURT_EVENTS, MACRO_TEMPLATES, MARKET_ASSETS } from '@/data/court';
import { MASKS, RANKS } from '@/data/items';
import { MAP_LOCATIONS } from '@/data/map';
import type { CourtActor, CourtEvent, CourtIntent, CourtPlot } from '@/types/court';
import type { FxRecord, GameState } from '@/types/game';
import { activeActors, bounded, courtFact, courtNames, courtTurn, makeCourtPackage, pick, rngFor } from './courtPlan';
import { applyFx, hasSafeOuterPass } from './formulas';

const seriousAttacks = new Set(['poison', 'frame', 'audit', 'impeach']);
const outer = new Set(MAP_LOCATIONS.filter((location) => location.zone === 'outer').map((location) => location.id));
const participant = (state: GameState, id: string) => id === 'pc' ? undefined : state.court.actors[id];
const isActive = (state: GameState, id: string) => {
  if (id === 'pc') return state.pc.health > 0;
  const actor = participant(state, id);
  return actor ? actor.status === 'active' && isLiving(state,id) : state.npcs.some((npc) => npc.id === id && isLiving(state,id));
};
const apply = (state: GameState, id: string, fx: FxRecord) => {
  if (id === 'pc') {
    applyFx(state, fx);
    return;
  }
  const actor = participant(state, id);
  if (!actor) return;
  for (const [key, delta] of Object.entries(fx)) {
    const field = key as keyof typeof actor.profile;
    const current = actor.profile[field];
    if (typeof current === 'number' && typeof delta === 'number') {
      Object.assign(actor.profile, { [field]: afterEffect(field, current, delta,false,actor.profile.growthProgress??={}) });
    }
  }
  if (actor.profile.health <= 0) {
    actor.status = 'dead';
    setVitalHealth(state,id,0);const npc=state.npcs.find(n=>n.id===id);if(npc)npc.deceased=true;
    if (state.queenState.holderNpcId === id) vacateThrone(state);
  }
};

const hasEyes = (state: GameState, location: string) => {
  const label = MAP_LOCATIONS.find((row) => row.id === location)?.name.split(' · ')[0] || '';
  return state.palaceServants.some((servant) => servant.isSpy &&
    (Boolean(label) && servant.palace.includes(label) ||
      location === 'loc_emperor' && servant.id === 'ps_lidequan' ||
      location === 'loc_queen' && servant.id === 'ps_cuiwei' ||
      location === 'loc_concubines' && servant.id === 'ps_songzhi' ||
      location === 'loc_hospital' && servant.id === 'ps_liuzhangshan' ||
      location === 'loc_eunuch' && servant.id === 'ps_zhanggong'));
};

function tell(state: GameState, title: string, detail: string) {
  state.chronicles.unshift({ title, detail, date: state.era + state.year + '年·' + state.month + '月' });
}

function targetFor(state: GameState, actorId: string, action: string, preferred: string, rng: () => number) {
  const actor = state.court.actors[actorId];
  switch (COURT_ACTIONS[action].target) {
    case 'self': return actorId;
    case 'official': {
      const choices = state.courtOfficials.filter((item) => isServingOfficial(item) && isLiving(state,item.id) && (action === 'courtier' ||
        !state.court.marriageClaims[item.id] &&
        !state.children.some((child) => isLiving(state,child.id) && [item.heirMatch.boy, item.heirMatch.girl].includes(child.spouse))));
      const connected = choices.find((item) => action === 'marriage' && (actor.allies[item.id] || 0) >= 45);
      return connected?.id || pick(choices, rng)?.id || '';
    }
    case 'servant': return pick(state.palaceServants.filter(p=>isLiving(state,p.id)), rng)?.id || '';
    case 'heir': return pick(state.otherHeirs.filter((heir) => isLiving(state,heir.id) && (action === 'flatter' ||
      heir.adoptable && !heir.adopted && !state.court.adoptionClaims[heir.id])), rng)?.id || '';
    case 'rival': {
      const queen = state.queenState.holderNpcId;
      if (action === 'impeach') return state.pc.rankIdx === 7 ? 'pc' : queen;
      if (preferred !== actorId && isActive(state, preferred)) return preferred;
      const choices = ['pc', ...activeActors(state).map(([id]) => id)].filter((id) => id !== actorId);
      return pick(choices, rng) || '';
    }
  }
}

function validAction(state: GameState, actorId: string, actionId: string, target: string, reserved = false) {
  const a = state.court.actors[actorId];
  const action = COURT_ACTIONS[actionId];
  const turn = courtTurn(state);
  if(state.emp.bond?.petition?.procedure==='decision'&&state.emp.bond.petition.target===actorId&&state.emp.bond.petition.due>turn)return false;
  if (!action || !a || a.status !== 'active' || !target || a.profile.silver < (reserved ? 0 : action.silver || 0)) return false;
  if(['official','servant','heir'].includes(action.target)&&!isLiving(state,target))return false;
  if (action.hostile && neutralPact(state, actorId) && (target === 'pc' || actionId === 'turn_maid')) return false;
  if (!reserved && (a.ap < action.ap || action.item && !a.inventory[action.item])) return false;
  if (outer.has(action.location) && a.passUntil < turn) return false;
  if (action.target === 'rival' && (target === actorId || !isActive(state, target))) return false;
  if (action.target === 'official' && !state.courtOfficials.some(o=>o.id===target&&isServingOfficial(o))) return false;
  if (target === 'pc' && action.hostile) {
    const serious = seriousAttacks.has(actionId);
    if (actionOnCooldown(state, 'court-attack') || serious && actionOnCooldown(state, 'court-serious-attack')) return false;
    const npc = state.npcs.find((row) => row.id === actorId);
    const hostility = npc?.hostility ?? 0;
    if (npc?.allied && hostility < 450) return false;
    const rivalry = state.pc.rankIdx >= 3 || state.pc.favor >= 650 || hostility >= 400;
    const plot = state.court.current?.plots.some((entry) => entry.actor === actorId && entry.target === target &&
      entry.status === 'active' && state.month >= entry.months[entry.stage]);
    if (!reserved && !rivalry && !plot && actionId !== 'poison') return false;
  }
  switch (actionId) {
    case 'gift':
    case 'alliance': {
      const recipient = state.npcs.find((npc) => npc.id === target);
      if (recipient?.hostility && recipient.hostility >= (target === 'pc' ? 420 : 720)) return false;
      return actionId === 'gift' || (a.allies[target] || 0) >= 45;
    }
    case 'marriage':
      return !state.court.marriageClaims[target] && (a.allies[target] || 0) >= 45 &&
        state.otherHeirs.some((child) => isLiving(state,child.id) && child.motherNpcId === actorId && child.age >= 15 && !child.spouse);
    case 'adoption': return a.profile.rankIdx >= 3 && !state.court.adoptionClaims[target] &&
      state.otherHeirs.some((heir) => heir.id === target && !heir.deceased && heir.adoptable && !heir.adopted);
    case 'audit': return a.evidence.includes(target) &&
      state.courtOfficials.some((official) => isServingOfficial(official) && official.power>=40 && isLiving(state,official.id) && ['刑律藩镇', '钱粮御史'].includes(official.faction) && (a.allies[official.id] || 0) >= 40) && (target === 'pc'
      ? state.estate.shops.some((shop) => shop.owned && shop.status === 'open')
      : Object.values(state.court.actors[target]?.shops || {}).includes('open'));
    case 'bribe': {
      const servant = state.palaceServants.find((entry) => entry.id === target);
      if (!servant) return false;
      if (servant.id === 'ps_lidequan') return a.profile.rankIdx >= 3 && a.profile.favor >= 450 && servant.greed > 55;
      if (servant.id === 'ps_zhaogong') return servant.greed > 55 && (a.profile.ruthless >= 350 || a.profile.cunning >= 550);
      return servant.greed > 55;
    }
    case 'courtier': {
      const official = state.courtOfficials.find((entry) => entry.id === target);
      return !!official && (!officialGiftBlock(official, state) || (a.allies[target] || 0) >= 45);
    }
    case 'impeach': return a.evidence.includes(target) && state.queenState.status === 'active' &&
      (target === 'pc' ? state.pc.rankIdx === 7 : target === state.queenState.holderNpcId);
    case 'expose': return a.evidence.includes(target) || (target === 'pc' ? state.pc.maskCrack : state.court.actors[target]?.profile.maskCrack || 0) >= 75;
    case 'turn_maid': return state.servants.some((maid) => isLiving(state,maid.id) && maid.loyalty < 50 && !maid.bribedBy);
    case 'poison': return target !== 'pc' ? a.profile.ruthless >= 400 && (a.allies[target] ?? 0) < 55 : (!state.playerPoison && turn >= 15 &&
      a.profile.ruthless >= 520 && (a.evidence.includes('pc') ||
        (state.npcs.find((npc) => npc.id === actorId)?.hostility ?? 0) >= 780));
    case 'pass': return a.passUntil < turn + 3;
    case 'shop': return Object.keys(a.shops).length < 3 || Object.values(a.shops).includes('closed');
    case 'loan': return !a.debt && a.profile.silver < 160;
    case 'intercept': return state.emp.bond?.exclusive !== 'active' && a.profile.age >= 18 && matchesEmperor(state, a.profile.gender) && (a.allies.ps_lidequan || 0) >= 22 && !actionOnCooldown(state, 'intercept') &&
      !state.npcs.find((npc) => npc.id === actorId)?.allied && state.consort.summoned && state.consort.source === '敬事房翻牌';
    case 'mask': return a.profile.maskCrack >= 24 && !maskWait(state, a.profile);
    case 'coup': return canStartRivalCrisis(state) && state.pc.suspicion >= 550 && state.emp.tyranny >= 78 &&
      a.profile.military >= 700 && a.profile.rankIdx >= 4 && turn - a.lastCoup >= 36 &&
      state.court.current?.plots.some((plot) => plot.actor === actorId && plot.stage >= 2 &&
        plot.status !== 'failed' && plot.steps[2] === 'coup') === true &&
      state.courtOfficials.filter((officer) => isServingOfficial(officer) && officer.power>=40 && isLiving(state,officer.id) && (a.allies[officer.id] || 0) >= 60).length >= 2;
    default: return true;
  }
}

function settleAction(state: GameState, intent: CourtIntent, rng: () => number) {
  const { actor: id, target, action } = intent;
  const a = state.court.actors[id];
  const t = participant(state, target);
  if (!validAction(state, id, action, target, true)) {
    intent.status = 'stopped';
    const plot = state.court.current?.plots.find((entry) => entry.id === intent.plotId);
    if (plot && plot.status !== 'failed') plot.status = 'failed';
    return;
  }
  intent.status = 'done';
  if (target === 'pc' && COURT_ACTIONS[action].hostile) {
    lockAction(state, 'court-attack', state.pc.rankIdx >= 4 ? 3 : 5);
    if (seriousAttacks.has(action)) lockAction(state, 'court-serious-attack', 9);
  }
  switch (action) {
    case 'gift':
    case 'alliance':
      a.allies[target] = bounded((a.allies[target] || 25) + (action === 'gift' ? 8 : 15));
      if (t) t.allies[id] = bounded((t.allies[id] || 25) + 10);
      else {
        const npc = state.npcs.find((row) => row.id === id);
        if (npc) npc.bond = afterEffect('bond', npc.bond, 4);
      }
      break;
    case 'courtier':
      a.allies[target] = bounded((a.allies[target] || 0) + 14);
      a.profile.military = afterEffect('military', a.profile.military, 4);
      break;
    case 'marriage': {
      state.court.marriageClaims[target] = id;
      const official = state.courtOfficials.find((entry) => entry.id === target);
      const heir = state.otherHeirs.find((entry) => entry.motherNpcId === id && entry.age >= 15 && !entry.spouse);
      if (heir && official) {
        heir.support = afterEffect('support', heir.support, 10);
        heir.spouse = heir.gender === 'male' ? official.heirMatch.girl : official.heirMatch.boy;
      }
      a.profile.family = afterEffect('family', a.profile.family, 10);
      break;
    }
    case 'rumor':
      apply(state, target, { suspicion: 4, prestige: -2 });
      if (target === 'pc') state.rumors.unshift({ id: intent.id, target: state.pc.name, content: '有人在六宫传说你的不是。', spread: 23, cred: 22 });
      break;
    case 'poison':
      if (target === 'pc') {
        const gotThrough = rng() < 0.68;
        if (gotThrough) startPlayerPoison(state, id, rng);
      } else apply(state, target, { health: -8, mood: -4 });
      break;
    case 'frame': apply(state, target, { prestige: -7, suspicion: 8 }); break;
    case 'flatter': {
      const heir = state.otherHeirs.find((child) => child.id === target);
      if (heir) heir.support = afterEffect('support', heir.support, -5);
      break;
    }
    case 'leverage':
      if (!a.evidence.includes(target)) a.evidence.push(target);
      else apply(state, target, { prestige: -3, silver: -15 });
      break;
    case 'expose': apply(state, target, { maskCrack: 15, prestige: -4 }); break;
    case 'bribe': a.allies[target] = bounded((a.allies[target] || 0) + 22); break;
    case 'turn_maid': {
      const maid = state.servants.find((row) => isLiving(state,row.id) && row.loyalty < 50 && !row.bribedBy);
      if (maid) {
        maid.bribedBy = id;
        maid.loyalty = bounded(maid.loyalty - 10);
        if (!a.evidence.includes('pc')) a.evidence.push('pc');
      }
      break;
    }
    case 'audit': {
      if (target === 'pc') {
        const shop = state.estate.shops.find((row) => row.owned && row.status === 'open');
        if (shop) shop.status = 'closed';
      } else if (t) {
        const shop = Object.keys(t.shops).find((key) => t.shops[key] === 'open');
        if (shop) t.shops[shop] = 'closed';
      }
      break;
    }
    case 'impeach':
      apply(state, target, { prestige: -12, suspicion: 10 });
      if (target !== 'pc' && t && t.profile.prestige < 240) {
        t.status = 'exiled';
        vacateThrone(state);
      } else if (target === 'pc' && state.pc.prestige < 250) {
        vacateThrone(state);
      }
      break;
    case 'pass': a.passUntil = intent.turn + 8; break;
    case 'shop': {
      const closed = Object.keys(a.shops).find((key) => a.shops[key] === 'closed');
      a.shops[closed || intent.id] = 'open';
      break;
    }
    case 'bazaar': {
      const item = pick(['poison_slow', 'scheme_doll', 'gift_sachet', 'gift_tea'], rng);
      a.inventory[item] = (a.inventory[item] || 0) + 1;
      break;
    }
    case 'loan': a.profile.silver += 125; a.debt = 125; a.loanDue = intent.turn + 9; break;
    case 'intercept':
      // 御辇当旬即行，不能把本旬的截宠延到下旬另一块牌子上。
      if (rng() * 100 >= Math.max(5, Math.min(72, 32 + (a.profile.cunning - state.pc.cunning) * 0.025 +
        (a.profile.favor - state.pc.favor) * 0.025 - state.emp.reserve * 0.15))) {
        apply(state, id, { suspicion: 4 });
        break;
      }
      lockAction(state, 'intercept', 6);
      a.profile.favor = afterEffect('favor', a.profile.favor, 5);
      if (state.consort.summoned && state.consort.source !== '御前留宿') {
        state.consort.tabletId = id;
        state.consort.tabletReply = a.profile.name + '托人递话，御辇临时改道。';
        recordTablet(state, state.consort.tabletReply);
        state.consort.summoned = false;
        state.consort.source = '';
      }
      if (state.pc.favor >= 650) apply(state, 'pc', { favor: -2 });
      break;
    case 'mask':
      if (!changeMask(state, pick(MASKS.filter(mask => mask.id !== a.profile.maskId), rng).id, a.profile)) break;
      a.profile.maskCrack = Math.max(0, a.profile.maskCrack - 18);
      break;
    case 'adoption': {
      state.court.adoptionClaims[target] = id;
      const heir = state.otherHeirs.find((row) => row.id === target);
      if (heir) {
        heir.adopted = true;
        heir.motherName = a.profile.name;
        heir.motherNpcId = id;
        heir.adoptable = false;
      }
      a.profile.prestige = afterEffect('prestige', a.profile.prestige, 6);
      break;
    }
    case 'coup':
      a.lastCoup = intent.turn;
      if (rng() * 100 < a.profile.military / 10 - state.emp.tyranny / 4 &&
        startCrisis(state, 'rival', '禁军哗变 · 六宫待审', 84, id)) {
        state.coup.empWeakened = true;
        state.emp.tyranny = bounded(state.emp.tyranny - 18);
      } else {
        a.status = 'exiled';
        if (state.queenState.holderNpcId === id) vacateThrone(state);
        a.profile.military = afterEffect('military', a.profile.military, -20);
      }
      break;
  }
  const detail = courtNames(state, id) + '：' + COURT_ACTIONS[action].label;
  const publicResult = (target === 'pc' && COURT_ACTIONS[action].hostile) || intent.witnessed ||
    ['coup', 'impeach', 'intercept', 'adoption'].includes(action);
  const externalDetail = intent.known || intent.witnessed || target !== 'pc' ? detail : '本旬有一桩暗中谋算牵连到你。';
  courtFact(state, { actor: id, target, kind: COURT_ACTIONS[action].hostile ? 'attack' : action, detail, public: Boolean(publicResult) && externalDetail === detail });
  if (publicResult) tell(state, '六宫动向', externalDetail);
}

function plotForTurn(state: GameState, plot: CourtPlot, turn: number) {
  if (plot.status === 'active' && !isActive(state, plot.actor)) {
    if (plot.stage >= 2) {
      plot.status = 'orphan';
      const successor = activeActors(state).filter(([id, a]) =>
        id !== plot.target && (id === plot.ally || a.profile.cunning >= 640))
        .sort(([ia, a], [ib, b]) => Number(ib === plot.ally) - Number(ia === plot.ally) || b.profile.cunning - a.profile.cunning)[0];
      const pending = state.court.pending.find((entry) => entry.plotId === plot.id && entry.status === 'scheduled');
      if (successor) {
        if (pending) pending.actor = successor[0];
        plot.actor = successor[0];
        plot.status = 'active';
        courtFact(state, { actor: successor[0], target: plot.target, kind: 'plot', detail: '有人接过了一桩未了的暗局。', public: false });
      }
    } else {
      plot.status = 'failed';
    }
  }
  if (plot.status !== 'active') return false;
  if (!isActive(state, plot.target)) {
    plot.status = 'failed';
    courtFact(state, { actor: plot.actor, target: plot.target, kind: 'plot', detail: '原定目标已离局，谋划未能收网。', public: false });
    return false;
  }
  if (plot.stage === 1 && plot.ally && !plot.intercepted) {
    const ally = state.npcs.find((npc) => npc.id === plot.ally);
    if (ally && ally.bond >= 780 && (state.court.actors[plot.actor]?.allies[plot.ally] || 30) <= 45) {
      plot.intercepted = true;
      tell(state, '暗盟反水', ally.name + '托人向你递来一桩计划，愿以此为投名状。');
    }
  }
  return plot.stage < 3 && state.month >= plot.months[plot.stage] &&
    !state.court.pending.some((entry) => entry.plotId === plot.id && entry.turn < turn && entry.status === 'scheduled');
}

function planIntent(state: GameState, id: string, actionId: string, target: string, turn: number, plot?: CourtPlot) {
  const rule = COURT_ACTIONS[actionId];
  const actor = state.court.actors[id];
  actor.ap -= rule.ap;
  actor.profile.silver -= rule.silver || 0;
  if (rule.item) actor.inventory[rule.item]--;
  const known = hasEyes(state, rule.location) || Boolean(plot?.intercepted);
  const intent: CourtIntent = {
    id: id + ':' + turn + ':' + actor.ap, actor: id, target, action: actionId, location: rule.location,
    sub: Math.min(rule.sub, (MAP_LOCATIONS.find((row) => row.id === rule.location)?.subs.length || 1) - 1),
    turn, ap: rule.ap, status: 'scheduled', known, witnessed: false, plotId: plot?.id
  };
  if (plot) {
    if (actionId !== plot.steps[plot.stage]) {
      plot.fallbackUsed = true;
      plot.stage = 3;
    } else {
      plot.stage++;
    }
    if (plot.stage >= 3) plot.status = 'completed';
    if (plot.stage === 2 && known) plot.intercepted = true;
  }
  const playerImpact = target === 'pc' && rule.hostile || ['turn_maid', 'coup'].includes(actionId);
  if (playerImpact || (plot && rule.hostile)) {
    state.court.pending.push(intent);
    if (playerImpact && (rule.ap >= 2 || known)) state.court.notes.unshift(known
      ? courtNames(state, id) + '正打算' + rule.label + '，眼线已记下地点。'
      : '有一桩待发的暗局与你有关，本旬仍可查探。');
  }
  return intent;
}

function marketTrendBias(assetId: string, trendId?: string): number {
  if (!trendId) return 0;
  const map: Record<string, Record<string, number>> = {
    luxury: { silk: 12, tribute: 14, storefront: 8 },
    frugal: { land: 8, grain: 8, herb: 6, tribute: -10, silk: -6 },
    martial: { salt: 12, herb: 10, grain: 10 },
    pious: { herb: 6, land: 5, tribute: -6 },
    literary: { silk: 8, storefront: 6, estate: 6 },
    omen: { grain: 10, herb: 8, tribute: -8 }
  };
  return map[trendId]?.[assetId] ?? 0;
}

export function settleMarket(state: GameState, turn: number, rng: () => number) {
  const world = state.court;
  const market = world.market;
  market.rumorBias ??= {};
  market.playerShorts ??= [];
  const active = world.current?.macro.filter((item) => item.month === state.month) || [];
  const shock = rng() < 0.04 ? (rng() < 0.5 ? -14 : 14) : 0;
  for (const asset of MARKET_ASSETS) {
    const history = market.history[asset.id];
    const price = market.prices[asset.id];
    const trend = price - (history.at(-2) || price);
    const bias = active.reduce((total, row) => total + (MACRO_TEMPLATES[row.template]?.bias[asset.id] || 0), 0);
    const capTrend = marketTrendBias(asset.id, state.capitalTrend?.id);
    const rumor = market.rumorBias[asset.id];
    let rumorDelta = 0;
    if (rumor) {
      if (rumor.untilTurn >= turn) rumorDelta = rumor.delta;
      else delete market.rumorBias[asset.id];
    }
    const normal = (rng() + rng() + rng() + rng() - 2) * 7;
    const next = Math.round(bounded(price + (asset.price - price) * 0.13 + trend * 0.32 + normal + (bias + capTrend) / 3 + rumorDelta + shock,
      Math.round(asset.price * 0.34), Math.round(asset.price * 2.7)));
    market.prices[asset.id] = next;
    market.history[asset.id] = [...history, next].slice(-6);
    if (state.xun === 0) {
      state.pc.silver += (market.playerHoldings[asset.id] || 0) * asset.dividend;
      for (const [, actor] of activeActors(state)) actor.profile.silver += (actor.holdings[asset.id] || 0) * asset.dividend;
    }
  }
  if (market.playerMargin && (turn >= market.playerMarginDue || market.prices.grain < market.playerMargin * 1.15)) {
    state.pc.silver += Math.max(0, Math.floor(market.prices.grain * 0.97) - market.playerMargin);
    market.playerMargin = 0;
    tell(state, '漕粮合约结算', '本局持有的漕粮保证金合约已平仓。');
  }
  if (market.playerShorts.length) {
    const remaining = [];
    for (const sc of market.playerShorts) {
      const curPrice = market.prices[sc.assetId] || sc.entryPrice;
      const pnl = Math.round((sc.entryPrice - curPrice) * sc.qty);
      const equityLeft = sc.margin + pnl;
      if (turn >= sc.dueTurn || equityLeft <= sc.margin * 0.15) {
        const payout = Math.max(0, Math.floor(equityLeft * 0.97));
        state.pc.silver += payout;
        const assetName = MARKET_ASSETS.find((a) => a.id === sc.assetId)?.name || sc.assetId;
        const net = payout - sc.margin;
        tell(state, '压价对赌结算', `「${assetName}」看空契约（${sc.qty}手）已平仓，实收 ${payout} 两（${net >= 0 ? '+' : ''}${net} 两）。`);
      } else {
        remaining.push(sc);
      }
    }
    market.playerShorts = remaining;
  }
  for (const [id, actor] of activeActors(state)) {
    if (state.xun === 0) {
      if (!actor.debt && actor.profile.silver >= 20 && actor.profile.health < 850) {
        setVitalHealth(state,id,vitalHealth(state,id)+6);
        actor.profile.silver -= 5;
      }
      actor.profile.monthsInRank++;
      actor.profile.silver += monthlyAllowance(actor.profile.rankIdx).sal +
        Object.values(actor.shops).filter((status) => status === 'open').length * 17;
      if (actor.debt) actor.debt = Math.min(Number.MAX_SAFE_INTEGER, Math.ceil(actor.debt * 1.1));
    }
    if (actor.debt && turn >= actor.loanDue) {
      if (actor.profile.silver >= actor.debt) {
        actor.profile.silver -= actor.debt;
        actor.debt = 0;
      } else {
        const shop = Object.keys(actor.shops).find((key) => actor.shops[key] === 'open');
        if (shop) {
          actor.shops[shop] = 'closed';
          actor.debt = Math.max(0, actor.debt - 120);
        } else {
          const paid = Math.max(0, actor.profile.silver - 10);
          actor.profile.silver -= paid;
          actor.debt -= paid;
          if (paid < 10) actor.profile.health = afterEffect('health', actor.profile.health, -4);
        }
        actor.loanDue = turn + 3;
      }
    }
    if (actor.profile.health <= 0) {
      actor.status = 'dead';
      setVitalHealth(state,id,0);const npc=state.npcs.find(n=>n.id===id);if(npc)npc.deceased=true;
      if (state.queenState.holderNpcId === id) vacateThrone(state);
      continue;
    }
    if (actor.margin && (turn >= actor.marginDue || market.prices.grain < actor.margin * 1.15)) {
      actor.profile.silver += Math.max(0, Math.floor(market.prices.grain * 0.97) - actor.margin);
      actor.margin = 0;
      courtFact(state, { actor: id, target: '', kind: 'market', detail: actor.profile.name + '结清了漕粮合约。', public: false });
    }
    const duePlot = world.current?.plots.find(p => p.actor === id && p.status === 'active' && p.stage < 3 && p.months[p.stage] <= state.month);
    const reservedAction = duePlot ? COURT_ACTIONS[duePlot.steps[duePlot.stage]] : undefined;
    const reserveAp = reservedAction?.ap ?? 0;
    const reserveSilver = reservedAction?.silver ?? 0;
    if (actor.passUntil >= turn && actor.ap > reserveAp && rng() < 0.24) {
      const asset = pick(MARKET_ASSETS, rng);
      const quote = market.prices[asset.id];
      let trade = '';
      const equity = Math.ceil(quote * 0.4);
      if (asset.id === 'grain' && !actor.margin && actor.profile.silver - reserveSilver > equity + Math.ceil(quote * 0.03) && quote < asset.price) {
        actor.profile.silver -= equity + Math.ceil(quote * 0.03);
        actor.margin = quote - equity;
        actor.marginDue = turn + 3;
        trade = '购入一笔漕粮保证金合约';
      } else if (actor.holdings[asset.id] && (quote > asset.price * 1.12 || actor.debt > 0)) {
        actor.holdings[asset.id]--;
        actor.profile.silver += Math.floor(quote * 0.97);
        trade = '售出' + asset.name;
      } else if (actor.profile.silver - reserveSilver >= Math.ceil(quote * 1.03) && quote < asset.price * 1.18) {
        actor.holdings[asset.id] = (actor.holdings[asset.id] || 0) + 1;
        actor.profile.silver -= Math.ceil(quote * 1.03);
        trade = '购入' + asset.name;
      }
      if (trade) {
        actor.ap--;
        world.schedule.push({ id: id + ':' + turn + ':market', actor: id, target: '', action: 'shop',
          location: 'loc_teahouse', sub: 0, turn, ap: 1, status: 'done', known: false, witnessed: false, marketLabel: trade });
        courtFact(state, { actor: id, target: '', kind: 'market', detail: actor.profile.name + trade, public: false });
      }
    }
  }
  if (state.xun === 0) for (const row of active) {
    const macro = MACRO_TEMPLATES[row.template];
    if (!macro) continue;
    apply(state, 'pc', macro.fx || {});
    for (const [id] of activeActors(state)) apply(state, id, macro.fx || {});
    if (macro.amnesty) {
      const exile = Object.entries(world.actors).find(([, item]) => item.status === 'exiled');
      if (exile) {
        const [id, actor] = exile;
        actor.status = 'active';
        if (actor.profile.rankIdx === 7 && state.queenState.holderNpcId !== id) {
          actor.profile.rankIdx = 3;
          const npc = state.npcs.find(n => n.id === id);
          if (npc) npc.title = '嫔（赦归）';
        }
      }
    }
    courtFact(state, { actor: '', target: '', kind: 'market', detail: macro.label, public: true });
    tell(state, '天下大势', macro.label + '传入京师，各行市已受影响。');
  }
}

export function runCourtTurn(state: GameState) {
  const world = state.court;
  const turn = courtTurn(state);
  if (!world.current || turn <= world.lastTurn || state.pc.health <= 0 || state.terminal) return;
  world.lastTurn = turn;
  if (world.current.year < state.year) {
    world.current = world.next?.year === state.year ? world.next : makeCourtPackage(state, state.year);
    world.next = null;
  }
  const rng = rngFor(world.id + ':turn:' + turn);
  const current = world.current;
  world.schedule = [];
  for (const [, actor] of activeActors(state)) actor.ap = 3;
  for (const plot of current.plots) {
    plotForTurn(state, plot, turn);
  }
  for (const intent of world.pending.filter((entry) => entry.turn < turn && entry.status === 'scheduled')) {
    settleAction(state, intent, rng);
  }
  world.pending = world.pending.filter((entry) => entry.status === 'scheduled');
  settleMarket(state, turn, rng);
  const actionIds = Object.keys(COURT_ACTIONS);
  const claimed = new Set<string>();
  const actors = activeActors(state);
  const first = turn % Math.max(1, actors.length);
  for (const [id, actor] of actors.slice(first).concat(actors.slice(0, first))) {
    const plot = current.plots.find((entry) => entry.actor === id && plotForTurn(state, entry, turn));
    const chosen = new Set<string>();
    while (actor.ap > 0) {
      const scheduled = plot && !chosen.has('plot') ? plot : undefined;
      const planned = scheduled ? [scheduled.steps[scheduled.stage], scheduled.backup] : [];
      const weighted = actionIds.map((key) => ({ key, score: rng() * (current.weights[id]?.[key] || 4) }))
        .sort((a, b) => b.score - a.score).map((entry) => entry.key);
      let intent: CourtIntent | undefined;
      for (const action of [...planned, ...weighted]) {
        if (chosen.has(action)) continue;
        const target = targetFor(state, id, action, scheduled?.target || '', rng);
        if (!validAction(state, id, action, target)) continue;
        if (target === 'pc' && COURT_ACTIONS[action].hostile &&
          world.pending.some((item) => item.turn === turn && item.target === 'pc' && item.status === 'scheduled')) continue;
        const collisionKey = action + ':' + (action === 'intercept' || action === 'coup' ? 'seat' : target);
        if (['adoption', 'marriage', 'intercept', 'coup'].includes(action) && claimed.has(collisionKey)) continue;
        claimed.add(collisionKey);
        const strategic = planned.includes(action) ? scheduled : undefined;
        intent = planIntent(state, id, action, target, turn, strategic);
        if (strategic) chosen.add('plot');
        chosen.add(action);
        break;
      }
      if (!intent) break;
      world.schedule.push(intent);
      const npc = state.npcs.find((item) => item.id === id);
      if (npc) {
        npc.loc = intent.location;
        npc.activity = '有事在身';
        npc.age = actor.profile.age;
      }
      if (!world.pending.includes(intent)) settleAction(state, intent, rng);
    }
    if (plot && !isActive(state, plot.target) && plot.stage < 3) plot.status = 'failed';
  }
  const plotIntents = world.schedule.filter((item) => item.plotId && COURT_ACTIONS[item.action].target === 'rival');
  const clashTargets = new Set<string>();
  for (const intent of plotIntents) {
    if (clashTargets.has(intent.target)) continue;
    const rival = plotIntents.find((other) => other.actor !== intent.actor && other.target === intent.target);
    if (!rival) continue;
    clashTargets.add(intent.target);
    const allied = (world.actors[intent.actor].allies[rival.actor] || 0) >= 60;
    const exposed = !allied && (intent.known || rival.known);
    if (!allied && rival.status === 'scheduled') rival.status = 'stopped';
    if (exposed && intent.status === 'scheduled') intent.status = 'stopped';
    if (exposed) {
      apply(state, rival.actor, { suspicion: 5, prestige: -2 });
      apply(state, intent.actor, { suspicion: 5, prestige: -2 });
    } else if (!allied) {
      apply(state, rival.actor, { suspicion: 5 });
    }
    const detail = allied ? '两桩暗计在同一目标汇合，两宫暂时合谋。' :
      exposed ? '两宫行迹互撞，经眼线递来的线索一并露了底。' : '两宫抢先下手，行迹互撞，有人反被扣上嫌疑。';
    courtFact(state, { actor: intent.actor, target: rival.actor, kind: 'plot', detail, public: false });
    if (exposed) tell(state, '双妃撞车', detail);
  }
  const knownThreat = world.schedule.find((entry) => entry.known && entry.target === 'pc' && entry.status === 'scheduled');
  if (knownThreat) state.xunRumor = '眼线暗报：有人正在筹划与你有关的事，可到宫志查看。';
  if (world.notes.length > 8) world.notes.length = 8;
}

export function findCourtEvent(state: GameState, location?: string): CourtEvent | undefined {
  const events = state.court.current?.events || [];
  for (const event of events) {
    if (event.status !== 'pending' || event.month > state.month) continue;
    if ((event.actor && participant(state, event.actor) && !isActive(state, event.actor)) ||
      (event.target && participant(state, event.target) && !isActive(state, event.target))) {
      event.status = 'skipped';
      tell(state, '暗流简报', '旧案因涉事人已离局而搁置。');
    }
  }
  return events.find((event) => (event.status === 'pending' || event.status === 'offered') &&
    event.month <= state.month && event.location === location);
}

export function settleCourtEvent(state: GameState, id: string, respond: boolean) {
  const event = state.court.current?.events.find((entry) => entry.id === id && entry.status === 'offered');
  if (!event) return false;
  const template = COURT_EVENTS[event.template];
  if (respond && state.pc.silver < -(template.fx.silver || 0)) return false;
  const fx = respond ? template.fx : { mood: -1 };
  apply(state, 'pc', fx);
  if (event.major) for (const [actor, profile] of activeActors(state)) {
    const response = profile.profile.silver < -(template.fx.silver || 0) ? { suspicion: 2 } : template.fx;
    apply(state, actor, actor === event.actor ? { ...response, suspicion: 6 } : response);
  }
  const detail = respond ? '你应下了眼前的变局，六宫各有得失。' : '你暂且置身事外，余波仍在。';
  event.status = 'resolved';
  tell(state, template.title, detail);
  courtFact(state, { actor: event.actor, target: event.target, kind: 'event', detail: template.title, public: true });
  return true;
}

export function witnessCourtIntent(state: GameState, location: string, sub?: number) {
  const intent = state.court.schedule.find((item) => item.location === location && (sub === undefined || item.sub === sub) &&
    !item.witnessed && item.status !== 'stopped');
  if (!intent) return null;
  intent.witnessed = true;
  intent.known = true;
  const pending = state.court.pending.find((entry) => entry.id === intent.id);
  if (pending) {
    pending.witnessed = true;
    pending.known = true;
  }
  const plot = state.court.current?.plots.find((entry) => entry.id === intent.plotId);
  if (plot && plot.stage === 2) plot.intercepted = true;
  const evidence = courtFact(state, { actor: intent.actor, target: intent.target, kind: 'evidence', hostile: !!COURT_ACTIONS[intent.action]?.hostile,
    detail: courtNames(state, intent.actor) + '在此' + (intent.marketLabel || COURT_ACTIONS[intent.action].label) + '，你亲眼看见了。', public: true });
  state.court.playerEvidence.unshift(evidence.id);
  tell(state, '现场证实', evidence.detail);
  return evidence;
}

export function counterCourtPlot(state: GameState, plotId: string, method: 'stop' | 'redirect' | 'abet') {
  const plot = state.court.current?.plots.find((entry) => entry.id === plotId && entry.intercepted && entry.status === 'active');
  if (!plot || state.ap < 1) return null;
  const target = activeActors(state).find(([id]) => id !== plot.actor && id !== plot.target)?.[0];
  if (method === 'redirect' && !target) return null;
  state.ap--;
  const pending = state.court.pending.find((entry) => entry.plotId === plotId && entry.status === 'scheduled');
  let detail: string;
  if (method === 'stop') {
    plot.status = 'failed';
    if (pending) pending.status = 'stopped';
    detail = '你借眼线及时拆掉了一桩暗局。';
  } else if (method === 'redirect' && target) {
    plot.target = target;
    if (pending && COURT_ACTIONS[pending.action].target === 'rival') pending.target = target;
    detail = '你暗中转移了这条谋算的矛头，事后仍有追查风险。';
    apply(state, 'pc', { suspicion: 3 });
  } else {
    if (pending) pending.known = true;
    apply(state, 'pc', { ruthless: 4, suspicion: 5 });
    apply(state, plot.actor, { prestige: 5 });
    detail = '你递出有利筹码助其落地，并留下自己的参与痕迹。';
  }
  plot.intercepted = false;
  tell(state, '暗线反制', detail);
  courtFact(state, { actor: 'pc', target: plot.actor, kind: 'plot', detail, public: false });
  return detail;
}

export function yearlyCourtReview(state: GameState) {
  const turn = courtTurn(state);
  const rng = rngFor(state.court.id + ':closing:' + state.year);
  for (const intent of state.court.pending.filter((entry) => entry.turn <= turn && entry.status === 'scheduled')) {
    settleAction(state, intent, rng);
  }
  state.court.pending = state.court.pending.filter((entry) => entry.status === 'scheduled');
  for (const event of state.court.current?.events ?? []) {
    if (event.status !== 'pending') continue;
    if (event.major && event.month <= state.month) {
      event.status = 'offered';
      settleCourtEvent(state, event.id, false);
    } else {
      event.status = 'skipped';
    }
  }
  const outstanding = state.court.current?.plots.filter((plot) => plot.status === 'active' && plot.intercepted) || [];
  state.court.memories = state.court.facts
    .filter((fact) => fact.turn >= turn - 35 && ['attack', 'plot', 'market', 'event'].includes(fact.kind))
    .slice(0, 3).map((fact) => fact.kind + '·' + fact.detail.slice(0, 32));
  const known = state.court.facts.filter((fact) => fact.public && fact.turn >= turn - 35).slice(0, 6);
  const notes = known.map((item) => item.detail);
  if (outstanding.length) notes.push('另有 ' + outstanding.length + ' 桩已截获的图谋尚未收网。');
  const review = notes.length ? notes : ['本年暂无查明的争端。'];
  tell(state, '岁末六宫复盘', review.join('。'));
  return review;
}

export function canShortMarket(state: GameState): { ok: boolean; reason?: string } {
  if (state.pc.rankIdx >= 2) return { ok: true };
  const hasOfficial = (state.courtOfficials || []).some((o) => isLiving(state, o.id) && o.bond >= 500);
  if (hasOfficial) return { ok: true };
  return { ok: false, reason: '需位份达贵人以上或结交任一前朝官员好感 ≥ 500 方可开立「压价对赌契」。' };
}

export function injectMarketRumor(
  state: GameState,
  assetId: string,
  direction: 'bull' | 'bear',
  rng: () => number = Math.random
): { ok: boolean; message: string } {
  const asset = MARKET_ASSETS.find((entry) => entry.id === assetId);
  if (!asset) return { ok: false, message: '未找到该行市标的。' };
  if (state.ap < 1) return { ok: false, message: '行动点不足，本旬无法散布商市风声。' };
  if (state.pc.silver < 60) return { ok: false, message: '私房银两不足（需 60 两打点茶楼说书人）。' };
  state.ap--;
  state.pc.silver -= 60;
  state.estate.auditRisk = Math.min(100, (state.estate.auditRisk || 0) + 3);
  const pct = 0.15 + rng() * 0.1;
  const delta = Math.max(10, Math.round(asset.price * pct * 0.55)) * (direction === 'bull' ? 1 : -1);
  const market = state.court.market;
  market.rumorBias ??= {};
  const label = direction === 'bull' ? '利好风声' : '利空风声';
  market.rumorBias[assetId] = { delta, untilTurn: courtTurn(state) + 2, label };
  const rumorText = direction === 'bull'
    ? `京城盛传「${asset.name}」将获内务府大宗采办，行市看涨。`
    : `坊间疯传「${asset.name}」货源受阻、查账风紧，行市看跌。`;
  state.rumors.unshift({ id: `mkt_${assetId}_${courtTurn(state)}`, target: asset.name, content: rumorText, spread: 42, cred: 48 });
  return { ok: true, message: `已耗银 60 两向「${asset.name}」注入两旬${label}（预计波动 ${direction === 'bull' ? '+' : '-'}${Math.round(pct * 100)}%）。` };
}

export function tradeCourtMarket(
  state: GameState,
  assetId: string,
  order: 'buy' | 'sell' | 'margin' | 'short',
  opts?: { qty?: number; proxy?: boolean }
) {
  const asset = MARKET_ASSETS.find((entry) => entry.id === assetId);
  const market = state.court.market;
  if (!asset) return '未找到该行市标的。';
  const hasPass = hasSafeOuterPass(state).ok;
  if (!hasPass && !opts?.proxy) return '须凭出宫许可进入京城行市。';
  if (state.ap < 1) return '行动点不足，本旬无法交易。';
  const isProxy = !hasPass && !!opts?.proxy;
  const taxRate = isProxy ? (hasBankLv3(state) ? 0.03 : 0.06) : 0.03;
  const qty = Math.max(1, Math.floor(opts?.qty || 1));
  const quote = market.prices[assetId];
  market.playerAvgCost ??= {};

  if (order === 'buy') {
    const cost = Math.ceil(quote * qty * (1 + taxRate));
    if (state.pc.silver < cost) return '私房银两不足。';
    state.ap--;
    state.pc.silver -= cost;
    const oldQty = market.playerHoldings[assetId] || 0;
    const oldAvg = market.playerAvgCost[assetId] || quote;
    market.playerHoldings[assetId] = oldQty + qty;
    market.playerAvgCost[assetId] = Math.round((oldQty * oldAvg + qty * quote) / (oldQty + qty));
    const tag = isProxy ? `（暗桩代持 · 契税${Math.round(taxRate * 100)}%）` : '';
    return `购入${asset.name} ${qty} 手${tag}，含契税共 ${cost} 两。`;
  }
  if (order === 'sell') {
    const held = market.playerHoldings[assetId] || 0;
    if (held <= 0) return '名下没有这笔持仓。';
    const sellQty = Math.min(held, qty);
    state.ap--;
    const paid = Math.floor(quote * sellQty * (1 - taxRate));
    const avg = market.playerAvgCost[assetId];
    market.playerHoldings[assetId] = held - sellQty;
    if (market.playerHoldings[assetId] <= 0) delete market.playerAvgCost[assetId];
    state.pc.silver += paid;
    const pnlNote = avg ? `（较均价 ${quote >= avg ? '+' : ''}${Math.round((quote - avg) * sellQty)} 两）` : '';
    const tag = isProxy ? `（暗桩代卖 · 契税${Math.round(taxRate * 100)}%）` : '';
    return `售出${asset.name} ${sellQty} 手${tag}，扣契税后实收 ${paid} 两${pnlNote}。`;
  }
  if (order === 'short') {
    const gate = canShortMarket(state);
    if (!gate.ok) return gate.reason || '尚未解锁压价对赌契。';
    market.playerShorts ??= [];
    if (market.playerShorts.length >= 2) return '同时最多持有 2 笔「压价对赌契」。';
    const margin = Math.ceil(quote * qty * 0.5);
    const fee = Math.ceil(quote * qty * taxRate);
    if (state.pc.silver < margin + fee) return `保证金与契税不足（需 ${margin + fee} 两）。`;
    state.ap--;
    state.pc.silver -= margin + fee;
    market.playerShorts.push({
      id: `short_${assetId}_${courtTurn(state)}_${market.playerShorts.length}`,
      assetId,
      entryPrice: quote,
      qty,
      margin,
      dueTurn: courtTurn(state) + 3
    });
    return `已立「${asset.name}」压价对赌契 ${qty} 手（押金 ${margin} 两，三旬后按跌幅结算）。`;
  }
  if (assetId !== 'grain' || market.playerMargin) return '已有待结算的漕粮合约。';
  const equity = Math.ceil(quote * 0.4);
  const fee = Math.ceil(quote * taxRate);
  if (state.pc.silver < equity + fee) return '保证金或契税不足。';
  state.ap--;
  state.pc.silver -= equity + fee;
  market.playerMargin = quote - equity;
  market.playerMarginDue = courtTurn(state) + 3;
  return '漕粮合约入账，三旬后结算，保证金不足将提前平仓。';
}

export function useCourtEvidence(state: GameState, id: string, method: 'confront' | 'report') {
  const world = state.court;
  const fact = world.facts.find((entry) => entry.id === id && world.playerEvidence.includes(id));
  if (!fact || world.usedEvidence.includes(id) || state.ap < 1 || !isActive(state, fact.actor)) return null;
  const person = participant(state, fact.actor);
  if (!person) return null;
  const againstPlayer = fact.target === 'pc';
  // Old saves did not distinguish an observed attack from an ordinary visit.
  const reportable = fact.hostile ?? (againstPlayer || world.facts.some(entry =>
    entry.actor === fact.actor && entry.kind === 'attack' && entry.turn === fact.turn));
  if (method === 'report' && !reportable) return null;
  state.ap--;
  world.usedEvidence.push(id);
  breakPact(state, fact.actor, method === 'report' ? '在约定期间递交了针对对方的证据。' : '以秘密要求对方私下赔付。');
  const npc = state.npcs.find((entry) => entry.id === fact.actor);
  if (npc) npc.hostility = afterEffect('hostility', npc.hostility, (method === 'report' ? 12 : 6));
  if (method === 'report') {
    apply(state, fact.actor, { prestige: -9, suspicion: 12 });
    apply(state, 'pc', { prestige: 5 });
    for (const intent of world.pending.filter((entry) => entry.actor === fact.actor && entry.target === 'pc')) intent.status = 'stopped';
  } else {
    const payment = Math.min(person.profile.silver, 35);
    person.profile.silver -= payment;
    state.pc.silver += payment;
  }
  const detail = method === 'report' ? '你把目击证据送交慎刑司，一桩暗案已立案。' : '对方认下了这笔人情，私下给你赔银。';
  tell(state, '用证', detail);
  courtFact(state, { actor: 'pc', target: fact.actor, kind: 'plot', detail, public: method === 'report' });
  return detail;
}
