import { DOWAGER_PERSONALITIES, EMP_PERSONALITIES, ORIGINS, PC_PERSONALITIES, TRAITS } from '@/data/creation';
import { FIXED_ANNUAL_EVENTS } from '@/data/events';
import { COURT_ACTIONS, COURT_EVENTS, MACRO_TEMPLATES, MARKET_ASSETS } from '@/data/court';
import { ITEMS_60, MASKS, RANKS } from '@/data/items';
import { IMPERIAL_PLACES } from './imperialVisits';
import type { CourtActor, CourtBirth, CourtFact, CourtPackage, CourtWorld } from '@/types/court';
import type { GameState } from '@/types/game';

import { generateRandomPcName } from './names';
import { acceptLifeAgenda, emptyPalaceLife, ensurePalaceLife, lifeDigest, makeLifeAgenda } from './palaceLife';
import { initializePalaceFamily, rollPalaceOrientation } from './palaceBirths';
import { banquetThemes, petitions } from '@/data/palaceLife';
import { applyIdentityHints, dowagerAlive, identityCandidates, syncDowager, validIdentityHints } from './worldIdentity';
import { initializeVitalBodies } from './vitals';

export const bounded = (n: number, min = 0, max = 100) => Math.max(min, Math.min(max, n));
export const courtTurn = (state: GameState) => ((state.year - 1) * 12 + state.month - 1) * 3 + state.xun;
export const courtNames = (state: GameState, id: string) => id === 'pc' ? state.pc.name :
  state.npcs.find((npc) => npc.id === id)?.name || state.courtOfficials.find((official) => official.id === id)?.name || '旧案当事人';

export function rngFor(seed: string) {
  let hash = [...seed].reduce((value, letter) => Math.imul(16777619, value ^ letter.charCodeAt(0)), 2166136261);
  return () => {
    hash = (Math.imul(1664525, hash) + 1013904223) >>> 0;
    return hash / 4294967296;
  };
}

export const pick = <T,>(items: readonly T[], rng: () => number) => items[Math.floor(rng() * items.length)];

export function emptyCourt(id = '', aiEnabled = false): CourtWorld {
  const prices = Object.fromEntries(MARKET_ASSETS.map((asset) => [asset.id, asset.price]));
  return {
    id, aiEnabled, actors: {}, current: null, next: null, annualRequest: 0, lastTurn: -1,
    schedule: [], pending: [], facts: [], notes: [], memories: [], playerEvidence: [], usedEvidence: [],
    marriageClaims: {}, adoptionClaims: {},
    market: { prices, history: Object.fromEntries(MARKET_ASSETS.map((asset) => [asset.id, [asset.price]])),
      playerHoldings: {}, playerMargin: 0, playerMarginDue: 0 }
  };
}

export function courtFact(state: GameState, detail: Omit<CourtFact, 'id' | 'turn'>) {
  const turn = courtTurn(state);
  const facts = state.court.facts;
  let index = 0;
  while (facts[index]?.turn === turn) index++;
  const fact = { id: 'f' + turn + '-' + index, turn, ...detail };
  // Keep a rolling log. Save witnessed evidence separately from the rotating tail.
  const next = [fact, ...facts];
  if (next.length > 600) {
    const held = state.court.playerEvidence.filter((id) => !state.court.usedEvidence.includes(id)).slice(0, 60);
    const tail = next.slice(600).filter((item) => held.includes(item.id));
    next.length = 600;
    next.push(...tail);
    if (state.court.playerEvidence.length > 120) {
      const retained = new Set(next.map((item) => item.id));
      state.court.playerEvidence = state.court.playerEvidence.filter((id) => retained.has(id));
      state.court.usedEvidence = state.court.usedEvidence.filter((id) => retained.has(id));
    }
  }
  state.court.facts = next;
  return fact;
}

export function activeActors(state: GameState) {
  return Object.entries(state.court.actors).filter(([, entry]) => entry.status === 'active');
}

function visibleRank(title: string) {
  const index = RANKS.slice(0, 8).map((rank) => title.includes(rank.name)).lastIndexOf(true);
  return index < 0 ? 1 : index;
}

function creationPool(state: GameState): CourtBirth[] {
  const rng = rngFor(state.court.id + state.pc.originId + state.pc.persId + state.emp.persId + state.dowager.persId);
  const rivals = state.npcs.filter((npc) => npc.group === 'harem' || npc.id === 'rom_concubine');
  return rivals.map((npc, index) => {
    const highRank = visibleRank(npc.title) > 3;
    const origin = highRank ? ORIGINS[(index + 1) % ORIGINS.length] : pick(ORIGINS, rng);
    const hostile = state.emp.tyranny >= 60 || npc.hostility >= 450;
    const personality = hostile ? pick(PC_PERSONALITIES.filter((entry) => entry.id !== state.pc.persId), rng) : pick(PC_PERSONALITIES, rng);
    const first = pick(TRAITS, rng);
    return {
      actor: npc.id,
      origin: origin.id,
      personality: personality.id,
      traits: [first.id, pick(TRAITS.filter((trait) => trait.id !== first.id), rng).id],
      mask: pick(MASKS, rng).id,
      official: state.courtOfficials[index % state.courtOfficials.length]?.id || '',
      tilt: bounded(Math.round((npc.bond - npc.hostility) / 80), -8, 8),
      secret: npc.secret
    };
  });
}

function addActors(state: GameState, births: CourtBirth[]) {
  for (const birth of births) {
    const npc = state.npcs.find((entry) => entry.id === birth.actor);
    if (!npc) continue;
    const rank = visibleRank(npc.title);
    const origin = ORIGINS.find((entry) => entry.id === birth.origin) || ORIGINS[0];
    const base = 24 + rank * 4;
    const rng = rngFor(state.court.id + birth.actor);
    const attribute = (adj = 0) => 10 * bounded(base + adj + Math.floor(rng() * 13) - 6, 20, 84);
    const primary = rank >= 4 ? 'scheme_doll' : 'gift_tea';
    const extra = ITEMS_60.filter((item) => item.price >= 10 && item.price <= 35 &&
      ![primary, 'gift_sachet', 'poison_slow'].includes(item.id));
    const supplies = ['gift_sachet', primary, 'poison_slow', pick(extra, rng)?.id || 'gift_jade'];
    const inventory = Object.fromEntries(supplies.slice(0, 2 + Math.floor(rng() * 3)).map((id) => [id, 1]));
    const actor: CourtActor = {
      profile: {
        ...state.pc, growthProgress:undefined, lastMaskTurn: undefined, merit: false, name: npc.name, gender: npc.gender ?? 'female', age: npc.age, lookId: npc.sprite,
        rankIdx: rank, monthsInRank: 0, originId: origin.id, persId: birth.personality,
        traitIds: [...birth.traits], maskId: birth.mask, maskCrack: bounded(18 - birth.tilt, 8, 30),
        beauty: attribute(4), cunning: attribute(birth.tilt), talent: attribute(), health: attribute(43-rank*2),
        luck: attribute(6), prestige: attribute(-10), ruthless: attribute(-10), mood: attribute(40-rank*2),
        silver: bounded(origin.silver + rank * 30 + birth.tilt * 3, 80, 480),
        family: 6 * bounded(origin.family + rank * 3, 8, 90), military: 5 * bounded(rank*3+Math.floor(rng()*12)-4,0,60),
        popularity: attribute(-14), favor: attribute(birth.tilt - 10), suspicion: 80+Math.floor(rng()*161)
      },
      status: 'active', ap: 3, inventory, debt: 0, shops: {}, allies: { [birth.official]: rank > 3 ? 42 : 28 },
      evidence: [], passUntil: -1, secret: birth.secret, holdings: {}, margin: 0, marginDue: 0, loanDue: -1, lastCoup: -36
    };
    npc.secret = birth.secret;
    state.court.actors[birth.actor] = actor;
  }
}

export function prepareDraft(state: GameState) {
  const rng = rngFor(state.court.id + ':draft:' + state.year);
  const taken = new Set([state.pc.name, ...state.npcs.map((npc) => npc.name)]);
  for (const candidate of state.courtCandidates) {
    candidate.status = '待定';
    for (let i = 0; i < 30; i++) {
      const name = generateRandomPcName('female', state.pc.name, rng);
      if (!taken.has(name)) {
        candidate.name = name;
        taken.add(name);
        break;
      }
    }
  }
}

export function admitDraft(state: GameState) {
  const key = 'draft:' + state.year;
  if (!state.court.id || state.storyHistory[key] || !state.triggeredFixedEvents.includes('fy_y' + state.year + '_m3')) return 0;
  const rng = rngFor(state.court.id + ':' + key);
  const confirmed = state.courtCandidates.filter((c) => c.status === '留牌子');
  const spots = Math.max(0, 7 - activeActors(state).length - confirmed.length);
  const unjudged = state.courtCandidates.filter((c) => c.status === '待定');
  const entrants = [...confirmed, ...unjudged.slice(0, Math.min(2, spots))];
  for (const person of entrants) {
    person.status = '留牌子';
    state.npcs.push({
      id: 'court_consort_' + state.year + '_' + person.id, name: person.name, gender: 'female',
      orientation: rollPalaceOrientation('female', rng), age: 18 + Math.floor(rng() * 5),
      sprite: person.look, group: 'harem', title: pick(['答应', '常在', '贵人'], rng),
      loc: 'loc_concubines', unlocked: false, bond: 150 + Math.floor(rng() * 180), hostility: Math.floor(rng() * 240),
      personality: pick(['沉静持重', '利落爽直', '工于辞令'], rng),
      bio: person.origin + '出身，第' + state.year + '年春入宫。',
      secret: pick(['家中隐下了旧年亏空。', '曾替同乡藏过落榜的试卷。', '与京中票号另有一笔旧账。'], rng)
    });
  }
  for (const c of unjudged) if (c.status === '待定') c.status = '撂牌子';
  addActors(state, creationPool(state).filter((birth) => !state.court.actors[birth.actor]));
  state.storyHistory[key] = { turn: courtTurn(state), result: String(entrants.length) };
  return entrants.length;
}

export function initCourt(state: GameState, aiEnabled = false, id?: string, newFamily = false) {
  const runId = id || globalThis.crypto?.randomUUID?.() || String(Date.now());
  state.court = emptyCourt(runId, aiEnabled);
  syncDowager(state);
  if (newFamily) initializePalaceFamily(state, rngFor(runId + ':family'));
  if (newFamily) state.life = emptyPalaceLife();
  const births = creationPool(state);
  addActors(state, births);
  initializeVitalBodies(state);
  ensurePalaceLife(state);
  courtFact(state, { actor: 'pc', target: '', kind: 'birth', detail: '新人入宫，六宫重排座次。', public: true });
  for (const [id, actor] of activeActors(state)) {
    courtFact(state, { actor: id, target: 'pc', kind: 'status', detail: actor.profile.name + '已有既定门路与旧交。', public: false });
  }
  state.court.current = makeCourtPackage(state, state.year);
  return births;
}

const plotPatterns: [string, string, string][] = [
  ['leverage', 'rumor', 'expose'],
  ['bribe', 'frame', 'rumor'],
  ['alliance', 'leverage', 'audit'],
  ['leverage', 'rumor', 'impeach']
];

function fixedCourtMonths(year: number): number[] {
  const months = FIXED_ANNUAL_EVENTS.filter((event) => event.year === year).map((event) => event.month);
  return [...new Set([10, 12, ...(year % 3 === 0 ? [3] : []), ...months])].sort((a, b) => a - b);
}

export function makeCourtPackage(state: GameState, year: number): CourtPackage {
  const world = state.court;
  const rng = rngFor(world.id + ':' + year);
  const rivals = activeActors(state);
  const facts = world.facts;
  const priorFacts = facts.filter((fact) => fact.turn >= courtTurn(state) - 36);
  const scored = [...(priorFacts.length ? priorFacts : facts)].sort((a, b) => {
    const priority = (f: CourtFact) => (f.kind === 'plot' ? 3 : f.kind === 'attack' ? 2 : f.public ? 1 : 0);
    return priority(b) - priority(a);
  });
  const nextMonth = year === state.year ? Math.min(12, state.month + 1) : 1;
  const scheduled = (index: number) => Math.min(12, nextMonth + index);
  const anchor = (index: number) => scored[index % scored.length]?.id || 'court';
  const collisionMonths = fixedCourtMonths(year);
  const freeMonths = Array.from({length: 12}, (_, i) => i + 1).filter((m) => m >= nextMonth && !collisionMonths.includes(m));
  const plots = rivals.map(([id, actor], i) => {
    const rival = rivals.find(([other]) => other !== id && scored[i]?.actor === other);
    const nextRival = rivals[(i + 1) % rivals.length]?.[0];
    const target = rival?.[0] || (i % 3 === 0 || actor.profile.ruthless > 550 ? 'pc' : nextRival || 'pc');
    const ally = rivals.find(([other]) => other !== id && other !== target)?.[0] || '';
    const steps = plotPatterns[(i + Math.floor(rng() * plotPatterns.length)) % plotPatterns.length];
    return { id: 'y' + year + '-' + id, actor: id, target, ally, steps: [...steps] as [string, string, string],
      backup: 'rumor', months: [scheduled(i % 3 + 1), scheduled(i % 3 + 3), scheduled(i % 3 + 5)] as [number, number, number],
      causedBy: anchor(i), stage: 0, status: 'active' as const, intercepted: false };
  });
  const themes = ['audit', 'faction', 'relief', 'favor'];
  const majorTheme = (fact: CourtFact | undefined, i: number) =>
    fact?.kind === 'market' ? 'relief' : fact?.kind === 'attack' ? 'favor' : themes[(i + year) % themes.length];
  const major = [majorTheme(scored[0], 0), majorTheme(scored[1], 1)];
  if (major[1] === major[0]) major[1] = themes[(themes.indexOf(major[0]) + 1) % themes.length];
  const minor = Object.keys(COURT_EVENTS).slice(4);
  const events = [...major, ...minor.slice(0, 6 + (year % 3))].map((template, i) => ({
    id: 'y' + year + '-event-' + i, template,
    month: freeMonths[(i * 2 + 1) % freeMonths.length] || scheduled(i),
    actor: scored[i % scored.length]?.actor || '',
    target: scored[i % scored.length]?.target || '',
    causedBy: anchor(i),
      major: i < 2, location: i < 2 ? undefined : COURT_EVENTS[template].location, status: 'pending' as const
  }));
  const affinities = state.emp.tyranny >= 60 ? ['war', 'survey', 'salt_reform'] : ['exams', 'delegation', 'amnesty'];
  const economic = scored.some((fact) => fact.kind === 'market' || fact.kind === 'audit');
  const pool = [...Object.keys(MACRO_TEMPLATES), ...affinities, ...(economic ? ['survey', 'trade', 'salt_reform'] : [])];
  const macro: CourtPackage['macro'] = [];
  for (let i = 0; i < 2 + year % 2; i++) {
    const template = pick(pool.filter((name) => !macro.some((entry) => entry.template === name)), rng);
    macro.push({ template, month: scheduled(i * 3 + 1), causedBy: anchor(i) });
  }
  const weights = Object.fromEntries(rivals.map(([id, actor]) => [id, Object.fromEntries(
    Object.entries(COURT_ACTIONS).map(([key, action]) => {
      const profile = actor.profile;
      const boost = action.hostile ? (profile.ruthless - 300) / 90 : (profile.mood - 460) / 120;
      const special = key === 'leverage' ? profile.cunning / 150 : key === 'gift' && state.dowager.persId.includes('kind') ? 3 : 0;
      const person = state.life?.people[id]?.stats;
      const character = !person ? 0 : action.hostile ? (450 - person.integrity) / 180 + (450 - person.empathy) / 220 :
        ['shop', 'loan', 'bazaar'].includes(key) ? (person.greed - 450) / 150 :
        ['alliance', 'courtier', 'marriage'].includes(key) ? (person.tact + person.ambition - 900) / 280 : 0;
      return [key, bounded(Math.round(4 + boost + special + character), 1, 12)];
    })
  )]));
  return { year, source: 'local', plots, weights, events, macro, affairs: makeLifeAgenda(state, year) };
}

export function generationDigest(state: GameState, year: number, genesis: boolean) {
  return {
    version: 1, kind: genesis ? 'creation' : 'annual', year,
    player: { origin: state.pc.originId, personality: state.pc.persId, rank: state.pc.rankIdx,
      health: state.pc.health, silver: state.pc.silver, favor: state.pc.favor, suspicion: state.pc.suspicion },
    emperor: { personality: EMP_PERSONALITIES.find((item) => item.id === state.emp.persId)?.id,
      age: state.emp.age, health: state.emp.health, tyranny: state.emp.tyranny },
    dowager: dowagerAlive(state) ? { alive:true, age:state.dowager.age, personality:state.dowager.persId } : { alive:false },
    ...(genesis ? { characters: identityCandidates(state) } : {}),
    court: activeActors(state).map(([id, actor]) => [id, actor.profile.rankIdx, actor.profile.favor, actor.profile.silver,
      actor.debt, actor.profile.family, Object.keys(actor.shops), actor.profile.persId]),
    fixedMonths: fixedCourtMonths(year),
    plotResults: state.court.current?.plots.map(({ actor, target, status, stage }) => [actor, target, status, stage]) || [],
    facts: state.court.facts.slice(0, 25).map((fact) => [fact.id, fact.actor, fact.target, fact.kind, fact.detail.slice(0, 48)]),
    memories: state.court.memories.slice(0, 3),
    socialLife: lifeDigest(state),
    officialCareers: state.courtOfficials.filter(o=>!o.deceased).map(o=>[o.id,o.title,o.rank,o.power,o.career?.status,o.career?.merit])
  };
}

const record = (value: unknown): Record<string, unknown> => value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};
const inCatalog = (catalog: Record<string, unknown>, id: unknown): id is string =>
  typeof id === 'string' && Object.prototype.hasOwnProperty.call(catalog, id);

export function acceptCourtPlan(state: GameState, base: CourtPackage, output: unknown, genesis = false): CourtPackage | null {
  const root = record(output);
  if (root.version !== 1 || root.year !== base.year) return null;
  const plots = Array.isArray(root.plots) ? root.plots : [];
  const actors = new Set(['pc', ...activeActors(state).map(([id]) => id)]);
  const ids = new Set(state.court.facts.map((fact) => fact.id));
  const anchors = (id: unknown, fallback: string) => typeof id === 'string' && ids.has(id) ? id : fallback;
  const revised = base.plots.map((plot) => {
    const suggestion = record(plots.find((candidate) => record(candidate).actor === plot.actor));
    const steps = Array.isArray(suggestion.steps) && suggestion.steps.length === 3 &&
      suggestion.steps.every((action) => inCatalog(COURT_ACTIONS, action))
      ? suggestion.steps as [string, string, string] : plot.steps;
    const target = typeof suggestion.target === 'string' && actors.has(suggestion.target) &&
      suggestion.target !== plot.actor ? suggestion.target : plot.target;
    const ally = typeof suggestion.ally === 'string' && actors.has(suggestion.ally) &&
      suggestion.ally !== plot.actor && suggestion.ally !== target && suggestion.ally !== 'pc' ? suggestion.ally : plot.ally;
    return { ...plot, target, ally, steps, backup: inCatalog(COURT_ACTIONS, suggestion.backup) ? suggestion.backup : plot.backup,
      causedBy: anchors(suggestion.causedBy, plot.causedBy) };
  });
  const weights = Object.fromEntries(Object.entries(base.weights).map(([id, defaults]) => {
    const requested = record(record(root.weights)[id]);
    const knownWeights = Object.entries(requested).filter(([key, value]) =>
      inCatalog(COURT_ACTIONS, key) && typeof value === 'number' && Number.isFinite(value));
    return [id, { ...defaults, ...Object.fromEntries(knownWeights.map(([key, value]) => [key, bounded(Number(value), 1, 30)])) }];
  }));
  const proposedEvents = Array.isArray(root.events) ? root.events : [];
  const proposedMacro = Array.isArray(root.macro) ? root.macro : [];
  const usable = plots.some((hint) => {
    const row = record(hint);
    return base.plots.some((plot) => plot.actor === row.actor) && actors.has(String(row.target)) ||
      base.plots.some((plot) => plot.actor === row.actor) && Array.isArray(row.steps) &&
        row.steps.length === 3 && row.steps.every((id) => inCatalog(COURT_ACTIONS, id));
  }) || Object.entries(record(root.weights)).some(([id, values]) =>
    base.weights[id] && Object.entries(record(values)).some(([key, value]) =>
      inCatalog(COURT_ACTIONS, key) && typeof value === 'number' && Number.isFinite(value))) ||
    proposedEvents.some((entry) => inCatalog(COURT_EVENTS, record(entry).template)) ||
    proposedMacro.some((entry) => inCatalog(MACRO_TEMPLATES, record(entry).template)) ||
    Array.isArray(root.affairs) && root.affairs.some(entry => {
      const row = record(entry);
      return row.kind === 'petition' && inCatalog(petitions, row.template) || row.kind === 'banquet' && inCatalog(banquetThemes, row.template);
    });
  const imperialVisits = (Array.isArray(root.imperialVisits) ? root.imperialVisits : []).slice(0, 12).flatMap(value => {
    const row = record(value);
    return typeof row.month === 'number' && Number.isInteger(row.month) && row.month >= 1 && row.month <= 12 &&
      IMPERIAL_PLACES.includes(row.location as typeof IMPERIAL_PLACES[number]) &&
      typeof row.weight === 'number' && Number.isFinite(row.weight) && row.weight >= 1 && row.weight <= 8
      ? [{ month: row.month, location: row.location as string, weight: row.weight }] : [];
  });
  const identities = genesis && state.court.aiEnabled ? validIdentityHints(state,root.characters) : [];
  if (!usable && !imperialVisits.length && !identities.length) return null;
  const events = base.events.map((event, i) => {
    const hint = record(proposedEvents[i]);
    const template = inCatalog(COURT_EVENTS, hint.template) && (i < 2) === (Object.keys(COURT_EVENTS).indexOf(hint.template) < 4)
      ? hint.template : event.template;
    const causedBy = event.major ? event.causedBy : anchors(hint.causedBy, event.causedBy);
    const cause = state.court.facts.find((fact) => fact.id === causedBy);
    return { ...event, template, causedBy, actor: cause?.actor || event.actor, target: cause?.target || event.target,
      location: event.major ? undefined : COURT_EVENTS[template].location,
      narrative: cause?.public && typeof hint.narrative === 'string' ? hint.narrative.trim().slice(0, 110) : undefined };
  });
  const macro = base.macro.map((entry, i) => {
    const hint = record(proposedMacro[i]);
    return { ...entry, template: inCatalog(MACRO_TEMPLATES, hint.template) ? hint.template : entry.template,
      causedBy: anchors(hint.causedBy, entry.causedBy) };
  });
  if (genesis && Array.isArray(root.births)) {
    const hints = root.births;
    const validId = (values: { id: string }[], value: unknown, fallback: string) => values.find((entry) => entry.id === value)?.id || fallback;
    const births = creationPool(state).map((birth) => {
      const suggestion = record(hints.find((row) => record(row).actor === birth.actor));
      const traits = Array.isArray(suggestion.traits) ? suggestion.traits : [];
      const first = validId(TRAITS, traits[0], birth.traits[0]);
      const second = validId(TRAITS.filter((trait) => trait.id !== first), traits[1], birth.traits.find((id) => id !== first)!);
      return { ...birth, origin: validId(ORIGINS, suggestion.origin, birth.origin),
        personality: validId(PC_PERSONALITIES, suggestion.personality, birth.personality),
        traits: [first, second] as [string, string], mask: validId(MASKS, suggestion.mask, birth.mask),
        official: validId(state.courtOfficials, suggestion.official, birth.official),
        tilt: typeof suggestion.tilt === 'number' && Number.isFinite(suggestion.tilt) ? bounded(Math.round(suggestion.tilt), -8, 8) : birth.tilt,
        secret: typeof suggestion.secret === 'string' && suggestion.secret.trim() ? suggestion.secret.trim().slice(0, 70) : birth.secret };
    });
    addActors(state, births);
  }
  if (genesis && state.court.aiEnabled && !state.court.identitiesFinalized) {
    applyIdentityHints(state,root.characters);
    state.court.identitiesFinalized = true;
  }
  return { ...base, source: 'remote' as const, plots: revised, weights, events, macro, imperialVisits,
    affairs: acceptLifeAgenda(state, base.affairs ?? makeLifeAgenda(state, base.year), root.affairs) };
}
