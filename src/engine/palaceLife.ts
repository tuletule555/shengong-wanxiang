import { rememberImperial, imperialBreach } from './emperorBond';
import type { GameState, TheaterState } from '@/types/game';
import type { Banquet, InnerPerson, LifeAgenda, PalaceDuty, PalaceLife, PalaceStyle, PactTerm, PersonalStat, PersonRole, Petition } from '@/types/palaceLife';
import { banquetAftermath, banquetThemes, banquetTurns, oldTieStories, palaceStyles, personalStats, petitions, requestGreetings, requestRefusals, type BanquetTheme, type PetitionTemplate } from '@/data/palaceLife';
import { prospects } from '@/data/courtCareers';
import { RECRUITABLE_SERVANTS } from '@/data/rosters';
import { characterAccess } from './worldIdentity';
import { vitalId, vitalRefs, setVitalHealth, isLiving, vitalAge } from './vitals';
import { isServingOfficial } from './officialStatus';

const turn = (s: GameState) => ((s.year - 1) * 12 + s.month - 1) * 3 + s.xun;
const cap = (v: number, max = 1000) => Math.max(0, Math.min(max, Math.round(v)));
function hash(text: string) { let n = 2166136261; for (const c of text) n = Math.imul(n ^ c.charCodeAt(0), 16777619); return n >>> 0; }
const select = <T,>(list: readonly T[], key: string): T => list[hash(key) % list.length];
const note = (s: GameState, title: string, detail: string) => {
  s.chronicles.unshift({ date: `${s.era}${s.year}年·${s.month}月`, title, detail });
  if (s.chronicles.length > 400) s.chronicles.length = 400;
};
export function emptyPalaceLife(): PalaceLife {
  return { seed: '', growthYear: 0, people: {}, agendaDone: [], petitions: [], secrets: [], pacts: [],
    household: { style: 'letters', duties: {}, lastSettlement: -1, diligence: 0 }, banquet: null,
    oldTies: [], lastTurn: -1, lastPetition: -99, lastBanquet: -99 };
}
export function personRoster(s: GameState) {
  const list: { id: string; name: string; role: PersonRole; age: number; known: boolean; sprite: string }[] = [];
  const add = (id: string, name: string, role: PersonRole, age: number, known: boolean, sprite: string) => {
    id=vitalId(s,id);
    if(id!=='emperor'&&!vitalRefs(s,id).length){
      const cycle=s.lifeCycle??={records:{},lastTurn:-1};
      (cycle.supporting??={})[id]={id,name,age,health:720+hash(s.court.id+':health:'+id)%161};
    }
    if (!list.some(p => p.id === id)) list.push({ id, name, role, age:vitalAge(s,id), known, sprite });
  };
  for (const n of s.npcs) add(canonicalPerson(s, n.id), n.id === 'emperor' ? s.emp.name : n.name,
    n.id === 'emperor' ? 'sovereign' : n.id === 'dowager' ? 'royal' : n.group === 'harem' || n.id === 'rom_concubine' ? 'consort' : n.group === 'servant' ? 'retainer' : 'companion', n.age, n.unlocked, n.sprite);
  for (const n of s.courtOfficials) add(n.id, n.name, 'official', n.age, true, n.sprite);
  for (const n of s.servants) add(n.id, n.name, 'retainer', n.age??24, true, n.sprite);
  for (const n of s.palaceServants) add(n.id, n.name, 'attendant', n.age??30, n.isSpy || n.bribe > 0 || n.master === 'pc' || !!s.life?.people[n.id]?.met, n.sprite);
  for (const n of s.children) add(n.id, n.name, n.age >= 18 ? 'royal' : 'child', n.age, true, s.pc.lookId);
  for (const n of s.otherHeirs) add(canonicalPerson(s, n.id), n.name, 'royal', n.age, true, n.sprite);
  for (const p of prospects) add(p.id, p.name, 'pupil', p.age + s.year - 1, !!s.apprentices[p.id], p.sprite);
  for (const p of s.subordinates) add(p.id, p.name, 'consort', 22, p.vassal || !!s.life?.people[p.id]?.met, p.sprite);
  for (const p of RECRUITABLE_SERVANTS) add(p.id, p.name, 'retainer', 22, !!s.life?.people[p.id]?.met, p.sprite);
  for (const p of s.courtCandidates) add(p.id, p.name, 'consort', 18, !!s.life?.people[p.id]?.met, p.look);
  for (const [id, name] of [['doctor_zhang', '张院正'], ['doctor_lin', '林太医'], ['doctor_chen', '陈药童']]) add(id, name, 'companion', id === 'doctor_chen' ? 18 : 36, !!s.life?.people[id]?.met, 'wen');
  return list;
}
export function canonicalPerson(s: GameState, id: string) {
  return vitalId(s,id);
}
export function personAvailable(s: GameState, id: string, known = true) {
  id = canonicalPerson(s, id);
  if (!characterAccess(s,id)) return false;
  if (!isLiving(s,id))return false;
  const n = personRoster(s).find(p => p.id === id);
  if (!n || known && !n.known) return false;
  if([...s.npcs,...s.courtOfficials,...s.palaceServants,...s.servants,...s.children,...s.otherHeirs].some(p=>p.id===id&&p.deceased))return false;
  const actor = s.court.actors[id];
  if (actor && (!['active','retired'].includes(actor.status) || actor.profile.health <= 0)) return false;
  if (id === 'emperor' && s.emp.health <= 0) return false;
  if (s.children.some(c => c.id === id && c.health <= 0)) return false;
  if (s.courtCandidates.some(c => c.id === id && c.status === '撂牌子')) return false;
  return true;
}
export function intrinsicPerson(id: string, role: PersonRole = 'companion', seed = ''): InnerPerson {
  const stats = Object.fromEntries(Object.keys(personalStats).map(key => [key, 180 + hash(seed + ':' + id + ':' + key) % 641])) as Record<PersonalStat, number>;
  if (role === 'sovereign') { stats.ambition = Math.max(650, stats.ambition); stats.discretion = Math.max(600, stats.discretion); }
  if (role === 'child') stats.insight = Math.min(320, stats.insight);
  if (role === 'retainer') stats.loyalty = Math.max(380, stats.loyalty);
  // Established character boundaries survive differing playthroughs.
  if (['wen', 'rom_minister', 'rom_master', 'concubine_shen', 'off_xie', 'off_shen', 'off_lin', 'off_jiang'].includes(id)) {
    stats.integrity = Math.max(830, stats.integrity); stats.greed = Math.min(180, stats.greed);
  }
  return { role, stats, observations: 0, owed: 0, resentment: 0, memories: [] };
}
export function ensurePalaceLife(s: GameState) {
  s.life ??= emptyPalaceLife();
  const w = s.life;
  if (!w.seed) w.seed = s.court.id || `${s.era}:${s.pc.name}:${s.generation}`;
  for (const n of personRoster(s)) {
    if (!w.people[n.id]) {
      const oldId = n.id.startsWith('adopt_') ? n.id.slice(6) : '';
      if (oldId && w.people[oldId]) {
        w.people[n.id] = w.people[oldId]; delete w.people[oldId];
        for (const p of w.pacts) { if (p.person === oldId) p.person = n.id; if (p.target === oldId) p.target = n.id; }
        for (const p of w.petitions) if (p.actor === oldId) p.actor = n.id;
        for (const c of w.secrets) { if (c.actor === oldId) c.actor = n.id; if (c.witness === oldId) c.witness = n.id; }
        continue;
      }
      const p = intrinsicPerson(n.id, n.role, w.seed);
      const servant = s.servants.find(x => x.id === n.id);
      const actor = s.court.actors[n.id]?.profile;
      if (servant) Object.assign(p.stats, { insight: servant.clever * 10, loyalty: servant.loyalty * 10, ambition: servant.ambition * 10 });
      if (actor) Object.assign(p.stats, { insight: actor.cunning, tact: actor.talent, ambition: Math.round((actor.ruthless + actor.family) / 2) });
      const heir = s.children.find(c => c.id === n.id);
      if (heir) Object.assign(p.stats, { insight: Math.min(650, heir.talent), integrity: heir.virtue,
        ambition: heir.ambition*10, resolve: 1000 - heir.recklessness*10 });
      if (n.id === 'emperor') {
        if (s.emp.persId === 'emp_kind') { p.stats.empathy = 820; p.stats.integrity = 720; }
        if (s.emp.persId === 'emp_suspicious') p.stats.discretion = 920;
        if (s.emp.persId === 'emp_fierce') { p.stats.resolve = 850; p.stats.empathy = 200; }
      }
      w.people[n.id] = p;
    } else w.people[n.id].role = n.role;
  }
  return w;
}
export function rememberPerson(s: GameState, id: string, text: string) {
  id = canonicalPerson(s, id);
  const p = ensurePalaceLife(s).people[id];
  if (!p) return;
  p.memories.unshift({ turn: turn(s), text });
  p.memories.length = Math.min(8, p.memories.length);
}
function bond(s: GameState, id: string) {
  if (id === 'emperor') return s.pc.favor;
  return s.npcs.find(n => n.id === id)?.bond ?? s.courtOfficials.find(n => n.id === id)?.bond ??
    (s.servants.find(n => n.id === id)?.loyalty ?? 30) * 10;
}
function changeBond(s: GameState, id: string, delta: number) {
  if (id === 'emperor') { s.pc.favor = cap(s.pc.favor + delta); return; }
  const n = s.npcs.find(n => n.id === id) ?? s.courtOfficials.find(n => n.id === id) ?? s.otherHeirs.find(n => n.id === id);
  if (n) n.bond = cap(n.bond + delta);
  const servant = s.servants.find(n => n.id === id);
  if (servant) servant.loyalty = cap(servant.loyalty + delta / 10, 100);
  const alias = servant && s.npcs.find(n => n.group === 'servant' && n.name === servant.name && n.sprite === servant.sprite);
  if (alias) alias.bond = cap(alias.bond + delta);
}
function fact(s: GameState, actor: string, target: string, kind: string, detail: string, publicInfo = false) {
  const id = `life:${turn(s)}:${s.court.facts.length}:${hash(detail)}`;
  s.court.facts.unshift({ id, turn: turn(s), actor, target, kind, detail, public: publicInfo });
  if (s.court.facts.length > 650) s.court.facts.length = 650;
}
function allowed(s: GameState, ap = 1, silver = 0) {
  return s.terminal || s.pc.health <= 0 ? '本世已终。' : s.crisis.active ? '请先处理眼前的大案。' : s.pc.rankIdx >= 8 && !s.pc.courtesyTitle ? '眼下无法经营此事。' : s.ap < ap ? `需要 ${ap} 行动点。` : s.pc.silver < silver ? `需备银 ${silver} 两。` : '';
}
function spend(s: GameState, ap = 1, silver = 0) { s.ap -= ap; s.pc.silver -= silver; }
const availableAdults = (s: GameState) => personRoster(s).filter(p => p.age >= 18 && personAvailable(s, p.id));

export function observePerson(s: GameState, id: string) {
  id = canonicalPerson(s, id);
  const w = ensurePalaceLife(s), p = w.people[id];
  if (!p || !personAvailable(s, id)) return '尚未认识此人。';
  const block = allowed(s) || ((s.actionReadyTurns['observe-person'] ?? 0) > turn(s) ? '近日已留心察人，三旬后再看。' : '');
  if (block) return block;
  spend(s); s.actionReadyTurns['observe-person'] = turn(s) + 3;
  p.observations = Math.min(9, p.observations + 1);
  const keys = Object.keys(personalStats) as PersonalStat[];
  const key = keys[(p.observations - 1 + hash(id) % keys.length) % keys.length];
  const high = p.stats[key] >= 600;
  const lines: Record<PersonalStat, [string, string]> = {
    insight: ['对方能从话尾听出未说的意思。', '对方更相信亲眼所见，复杂的暗示未必能听懂。'],
    tact: ['几句话便替席上双方留了体面。', '说起难处时直来直去，时常忘了旁人的脸色。'],
    resolve: ['遇事先按住杯盖，听完原委才表态。', '一旦被戳中旧事，便很难遮住情绪。'],
    integrity: ['礼单才展开，对方便先问这件事是否合规。', '对方办事留着余地，也肯谈规矩之外的价钱。'],
    ambition: ['闲谈总会绕回下一次机会。', '比起争一席高位，对方更愿守住眼前日子。'],
    greed: ['对方记得每一份礼值多少，却未必记得送礼时的话。', '贵重的东西没有让对方多看一眼。'],
    loyalty: ['提起多年前的旧约，连日期都没有记错。', '对方谈起约定，总要先问局势是否还与当初相同。'],
    empathy: ['听到无辜者受累，对方放下了手中原本急办的事。', '对方先问损失由谁承担，才问受累的人如今怎样。'],
    discretion: ['见到生面孔进门，对方便自然换了话题。', '兴起时说漏了一句，被你听出了原委。']
  };
  const message = lines[key][high ? 0 : 1] + ' 此为近日观感，仍须以行事印证。';
  rememberPerson(s, id, message); note(s, '察人小记', personName(s, id) + ' · ' + message);
  return message;
}
export function personName(s: GameState, id: string) { return id === 'pc' ? s.pc.name : personRoster(s).find(p => p.id === canonicalPerson(s, id))?.name ?? '故人'; }

function choosePetition(s: GameState, id: string, year = s.year): PetitionTemplate {
  const p = ensurePalaceLife(s).people[id];
  if (id === 'emperor') return 'emperor';
  if ((s.npcs.find(n => n.id === id)?.hostility ?? 0) > 400) return 'truce';
  if ((s.court.actors[id]?.profile.health ?? 1000) < 400) return 'medicine';
  const pool = (Object.keys(petitions) as PetitionTemplate[]).filter(k => k !== 'emperor' && k !== 'truce');
  if (p.role === 'official') pool.push('accounts', 'school', 'grain', 'bridge', 'genealogy');
  if (p.role === 'retainer' || p.role === 'attendant') pool.push('household', 'guard', 'winter', 'mourning', 'apprentice');
  if (p.stats.empathy >= 650) pool.push('medicine', 'grain');
  if (p.stats.integrity >= 700) pool.push('school', 'testimony');
  if (p.stats.greed >= 650) pool.push('accounts', 'keepsake');
  pool.push(...pool.filter(k => petitions[k].style === s.life.household.style));
  return select(pool, s.life.seed + ':' + year + ':' + id);
}
export function makeLifeAgenda(s: GameState, year: number): LifeAgenda[] {
  ensurePalaceLife(s);
  const adults = availableAdults(s);
  if (!adults.length) return [];
  const recent = s.court.facts.filter(f => f.public).slice(0, 12);
  const free = [2, 4, 6, 8, 11].filter((m, i) => (year === s.year || i !== year % 5) && (year > s.year || m > s.month));
  const banquetIndex = hash(s.life.seed + ':banquet-month:' + year) % Math.min(4, Math.max(1, free.length));
  const used = new Set<string>();
  return free.slice(0, 4).map((month, i) => {
    const pool = adults.filter(p => !used.has(p.id));
    const n = select(pool.length ? pool : adults, s.life.seed + ':agenda:' + year + ':' + i);
    used.add(n.id);
    const kind = i === banquetIndex ? 'banquet' as const : 'petition' as const;
    const themePool = month < 3 || month >= 11 ? ['snow', 'plum', 'chess', 'lanterns'] : month < 6 ? ['flowers', 'painting', 'tea', 'books'] : month < 9 ? ['lotus', 'tea', 'chess', 'painting'] : ['moon', 'harvest', 'books', 'lanterns'];
    return { id: `y${year}:life:${i}`, kind, template: kind === 'petition' ? choosePetition(s, n.id, year) : select(themePool, s.life.seed + ':theme:' + year),
      actor: n.id, target: 'pc', month, causedBy: recent[i % recent.length]?.id ?? 'court' };
  });
}
export function acceptLifeAgenda(s: GameState, base: LifeAgenda[], output: unknown): LifeAgenda[] {
  if (!Array.isArray(output)) return base;
  return base.map((event, i) => {
    const h = output[i];
    if (!h || typeof h !== 'object') return event;
    const row = h as Record<string, unknown>;
    const kind = row.kind === 'banquet' || row.kind === 'petition' ? row.kind : event.kind;
    if (kind !== event.kind) return event;
    const actor = typeof row.actor === 'string' && availableAdults(s).some(p => p.id === row.actor) ? row.actor : event.actor;
    const cause = s.court.facts.find(f => f.id === row.causedBy);
    const catalog = kind === 'petition' ? petitions : banquetThemes;
    const template = typeof row.template === 'string' && Object.hasOwn(catalog, row.template) ? row.template : event.template;
    if (kind === 'petition' && (actor === 'emperor' ? template !== 'emperor' : template === 'emperor')) return event;
    if (kind === 'banquet' && template === 'birthday' && event.month !== 10) return event;
    // The model may select a template and public motivation. Rules and rewards stay local.
    return { ...event, actor, template, causedBy: cause?.id ?? event.causedBy,
      narrative: cause?.public && typeof row.narrative === 'string' ? row.narrative.trim().slice(0, 160) : undefined };
  });
}
export function lifeDigest(s: GameState) {
  ensurePalaceLife(s);
  return {
    people: availableAdults(s).map(p => ({ id: p.id, role: p.role, age: p.age, bond: bond(s, p.id),
      health: p.id === 'emperor' ? s.emp.health : s.court.actors[p.id]?.profile.health ?? s.children.find(c => c.id === p.id)?.health,
      attributes: s.life.people[p.id].stats, owed: s.life.people[p.id].owed,
      resentment: s.life.people[p.id].resentment, memories: s.life.people[p.id].memories.slice(0, 2) })),
    petitions: s.life.petitions.slice(0, 6).map(p => [p.actor, p.template, p.status]),
    household: s.life.household.style, pacts: s.life.pacts.filter(p => p.status === 'active'),
    oldTies: s.life.oldTies.slice(-3), banquet: s.life.banquet?.status
  };
}
function offerPetition(s: GameState, agenda: LifeAgenda) {
  if (!personAvailable(s, agenda.actor) || s.life.petitions.some(p => p.actor === agenda.actor && ['offered', 'accepted'].includes(p.status))) return false;
  if (!Object.hasOwn(petitions, agenda.template)) return false;
  const t = petitions[agenda.template as PetitionTemplate];
  if (agenda.actor === 'emperor' && s.pc.favor < 380) return false;
  const key = agenda.id + ':' + s.life.seed;
  const text = (agenda.narrative ? agenda.narrative + ' ' : '') + select(t.opening, key) + '“' + select(requestGreetings, key + ':greeting') + '”' + t.ask;
  s.life.petitions.unshift({ id: agenda.id, template: agenda.template, actor: agenda.actor, target: agenda.target,
    opened: turn(s), deadline: turn(s) + 6, due: turn(s) + 12, status: 'offered', progress: 0, text });
  note(s, '有人递来一封私信', personName(s, agenda.actor) + '求见，详见寝殿「宫中往来」。六旬内可答复，拒绝不会算失约。');
  return true;
}
export function petitionAction(s: GameState, id: string, mode: 'accept' | 'decline' | 'bargain' | 'work' | 'delegate' | 'deliver') {
  tickPalaceLife(s, false);
  const p = s.life.petitions.find(p => p.id === id);
  if (!p || !['offered', 'accepted'].includes(p.status)) return '这封请托已有了结果。';
  if (!personAvailable(s, p.actor)) return '对方已无法往来。';
  const t = petitions[p.template as PetitionTemplate];
  const profile = s.life.people[p.actor];
  const block = allowed(s, mode === 'decline' || mode === 'accept' ? 0 : 1);
  if (block) return block;
  if (mode === 'decline') {
    if (p.status === 'accepted') return '既已应承，可继续办事或等期限届满，不能把失约当作未曾答应。';
    p.status = 'declined'; p.result = select(requestRefusals, p.id); note(s, t.title, p.result); return p.result;
  }
  if (mode === 'accept' || mode === 'bargain') {
    if (p.status !== 'offered') return '已经答应此事。';
    if (s.life.petitions.filter(x => x.status === 'accepted').length >= 2) return '手中已有两桩承诺，先办完再应人。';
    if (mode === 'bargain' && (p.actor === 'emperor' || profile.stats.integrity >= 800 || profile.stats.empathy >= 800 && p.template === 'medicine')) return '对方将条件推了回来，这件事不肯拿人情作价。';
    if (mode === 'bargain') spend(s);
    p.status = 'accepted'; p.due = turn(s) + 12; p.method = mode === 'bargain' ? 'bargain' : 'personal';
    rememberPerson(s, p.actor, '你应承了「' + t.title + '」，尚待兑现。');
    return '约定已记下。需分两旬办事，再当面回话，十二旬内须兑现。' + (mode === 'bargain' ? '对方答应事成偿还一份人情，但也会记得你先谈的条件。' : '');
  }
  if (p.status !== 'accepted') return '请先决定是否应承。';
  if (mode === 'deliver') {
    if (p.progress < 2 || turn(s) <= p.opened) return '事情尚未办妥，不能只凭一句话交差。';
    spend(s); p.status = 'done';
    if (p.actor === 'emperor') rememberImperial(s,'petition:'+p.id,'responsibility');
    profile.resentment = cap(profile.resentment - (p.method === 'bargain' ? 5 : 25));
    profile.owed = Math.min(3, profile.owed + (p.method === 'delegate' ? 0 : 1));
    changeBond(s, p.actor, p.method === 'bargain' ? 10 : 24);
    if (p.method === 'bargain') profile.resentment = cap(profile.resentment + 15);
    p.result = select(t.done, p.id + ':' + p.method);
    if (p.template === 'truce') {
      const npc = s.npcs.find(n => n.id === p.actor); if (npc) npc.hostility = cap(npc.hostility - 55);
    }
    rememberPerson(s, p.actor, '你兑现了「' + t.title + '」。' + p.result);
    fact(s, p.actor, 'pc', 'promise', '「' + t.title + '」已兑现，留下了一段往来。', false);
    note(s, t.title + ' · 回信', p.result); return p.result;
  }
  if (p.progress >= 2) return '事情已办妥，可以回话。';
  const key = 'petition-work:' + id;
  if ((s.actionReadyTurns[key] ?? 0) > turn(s)) return '刚刚托付下去，下旬再来听回音。';
  if (mode === 'delegate') {
    const delegate = capableDelegate(s, t.need);
    if (!delegate) return '须先在宫苑安排一位能胜任的总理宫务。';
    if (s.pc.silver < t.silver) return `委办需备银 ${t.silver} 两。`;
    spend(s, 1, t.silver); p.method = p.method === 'bargain' ? 'bargain' : 'delegate';
  } else {
    const bonus = s.life.household.style === t.style ? 35 : 0;
    if (s.pc[t.skill] + bonus < t.need) return `亲办需${t.skill === 'talent' ? '才艺' : t.skill === 'cunning' ? '心计' : '体质'} ${t.need}，或委托能干的宫务管事。`;
    spend(s);
  }
  p.progress++; s.actionReadyTurns[key] = turn(s) + 1;
  return p.progress === 2 ? '两边的回话已经对上，可以去交差了。' : t.task + '。事情已递出去，下旬再核对另一边的回话。';
}

export function secretAction(s: GameState, id: string, mode: 'seek' | 'verify' | 'protect' | 'report' | 'trade' | 'suppress') {
  if (mode === 'seek') id = canonicalPerson(s, id);
  tickPalaceLife(s, false);
  const block = allowed(s); if (block) return block;
  if (mode === 'seek') {
    if (!personAvailable(s, id) || ['emperor', 'dowager'].includes(id)) return '此人不宜作为私查对象。';
    if ((s.actionReadyTurns['seek-secret'] ?? 0) > turn(s)) return '耳目还在探听，六旬后再寻新线。';
    if (s.life.secrets.filter(c => c.status === 'open').length >= 3) return '先理清手中的三条线索。';
    const real = s.court.facts.find(f => f.actor === id && (f.public || s.court.playerEvidence.includes(f.id)) &&
      (f.kind === 'attack' || f.hostile === true) && !s.court.usedEvidence.includes(f.id) && !s.life.secrets.some(c => c.source === f.id));
    const held = !s.consort.reportedDirt.includes(id) && (!!s.npcs.find(n => n.id === id)?.dirtHeld || !!s.courtOfficials.find(o => o.id === id)?.dirtFound);
    const existingHeld = s.life.secrets.some(c => c.actor === id && c.source === '旧证');
    const certain = !!real || held && !existingHeld;
    const witness = select(availableAdults(s).filter(p => p.id !== id && p.id !== 'emperor'), s.life.seed + id + turn(s));
    if (!witness) return '尚无可靠的消息来路。';
    spend(s); s.actionReadyTurns['seek-secret'] = turn(s) + 6;
    const caseId = `secret:${id}:${turn(s)}`;
    s.life.secrets.unshift({ id: caseId, actor: id, witness: witness.id,
      source: real?.id ?? (certain ? '旧证' : '茶间传闻'),
      subject: real?.detail ?? (certain ? '旧日掌握的把柄，仍需补齐来路与旁证。' : select(['采办单上的印记与经手人口述不符。', '有人称曾在换防后看见一封未登记的递信。', '库房领条上的日期与宫门簿相差一日。', '流传的诗笺被人改过两字，出处却说不清。'], caseId)),
      truth: certain || hash(s.life.seed + caseId) % 100 < 62, clues: [certain ? '有旧证可循，尚缺独立旁证。' : '只有转述，尚不能据此指罪。'],
      quality: certain ? 45 : 20, protection: false, deadline: turn(s) + 18, status: 'open' });
    return '线索已记入密卷。先查证来源，至少取得两次独立核验后再作打算。';
  }
  const c = s.life.secrets.find(c => c.id === id && c.status === 'open');
  if (!c || !personAvailable(s, c.actor)) return '此卷已失去查办条件。';
  if (!personAvailable(s, c.witness)) return '关键证人已无法作证，不能沿用这条线索。';
  if (mode === 'verify') {
    if ((s.actionReadyTurns['verify:' + id] ?? 0) > turn(s)) return '两边都刚问过，下旬再去核对。';
    if (c.quality >= 90 || c.clues.some(x => x.includes('失实'))) return '此卷已经查明。';
    spend(s); s.actionReadyTurns['verify:' + id] = turn(s) + 1;
    const power = s.pc.cunning + (s.life.household.style === 'news' ? 50 : 0) + delegatePower(s, 'inquiry') / 5;
    const gain = power >= 550 ? 30 : 20;
    c.quality = Math.min(90, c.quality + gain);
    if (!c.truth && c.clues.length >= 2) {
      c.clues.push('核验出转述失实，原始名簿不支持指控。'); c.quality = 0;
      return '查出传闻失实。现在可以封存此卷，无法拿它告发或勒索。';
    }
    c.clues.push(select(['经手人的原簿已与抄件对照。', '另一路回话补齐了时辰与出处。', '当值名册与递送人的说法可以互相印证。'], c.id + c.clues.length));
    return '补得一处独立旁证。' + (c.quality >= 75 && c.clues.length >= 3 ? '此卷已具备交涉条件。' : '仍需继续核验。');
  }
  if (mode === 'protect') {
    if (c.protection) return '已经安排证人照应。';
    if (s.pc.silver < 35) return '安置证人需备银 35 两。';
    spend(s, 1, 35); c.protection = true; c.deadline += 9;
    return '证人的住处与原件分开安置，线索多保留九旬，递卷时也更难被迫改口。';
  }
  if (mode === 'suppress') { spend(s); c.status = 'suppressed'; return '原件与传闻分开封存。此卷不再用于交涉。'; }
  if (!c.truth || c.quality < 75 || c.clues.length < 3) return '证据尚不完整，不能凭传言定罪或讨人情。';
  if (c.source === '旧证' ? s.consort.reportedDirt.includes(c.actor) : s.court.usedEvidence.includes(c.source)) {
    c.status = 'expired'; return '这份原始材料已经用于交涉，不能再拿同一份证据换一次回报。';
  }
  const actor = s.life.people[c.actor];
  if (mode === 'trade') {
    if (actor.stats.integrity >= 800 || actor.stats.resolve >= 850) return '对方宁愿走明面查核，也不肯以此与你交易。';
    spend(s); c.status = 'traded'; consumeCaseSource(s, c.source, c.actor); actor.owed = Math.min(3, actor.owed + 1); actor.resentment = cap(actor.resentment + 70);
    changeBond(s, c.actor, -25); breakPact(s, c.actor, '以秘密迫使对方应下人情');
    rememberPerson(s, c.actor, '你用一卷秘密换走了一份人情，对方也记下了被胁迫的滋味。');
    fact(s, 'pc', c.actor, 'leverage', '私下交换了一卷已核验的秘密。');
    return '换得一份可兑现的人情，也留下了怨意。这不会令对方自动效忠。';
  }
  const risk = s.life.people[c.actor].stats.discretion >= 750 && !c.protection;
  spend(s); c.status = 'reported'; consumeCaseSource(s, c.source, c.actor); breakPact(s, c.actor, '递交了针对对方的证据');
  const target = s.court.actors[c.actor]?.profile;
  if (target) { target.prestige = cap(target.prestige - (risk ? 15 : 40)); target.suspicion = cap(target.suspicion + (risk ? 20 : 55)); }
  changeBond(s, c.actor, -35); s.pc.prestige = cap(s.pc.prestige + (risk ? 6 : 15));
  actor.resentment = cap(actor.resentment + 60);
  fact(s, 'pc', c.actor, 'report', '一卷经核实的材料递交查办，尚未构成定谳。', true);
  note(s, '密卷递呈', c.subject + (risk ? '证人临堂缩回部分说辞，调查仍在继续。' : '原件与旁证对上，查办已有依据。'));
  return risk ? '证人受到压力，缩回部分说辞。材料立案，影响有限。' : '材料已立案，声誉与忌惮受到影响，最终问责仍须后续局势。';
}
function consumeCaseSource(s: GameState, source: string, actor: string) {
  if (source === '旧证') s.consort.reportedDirt.push(actor);
  else if (source !== '茶间传闻' && !s.court.usedEvidence.includes(source)) s.court.usedEvidence.push(source);
}

export function neutralPact(s: GameState, id: string) { return s.life?.pacts.some(p => p.person === id && p.term === 'neutral' && p.status === 'active' && p.expires >= turn(s)) ?? false; }
export function breakPact(s: GameState, id: string, reason: string) {
  if (!s.life) return;
  for (const p of s.life.pacts.filter(p => p.person === id && p.status === 'active')) {
    p.status = 'broken'; changeBond(s, id, -45);
    const inner = s.life.people[id]; if (inner) inner.resentment = cap(inner.resentment + 90);
    rememberPerson(s, id, '约定失守。' + reason); note(s, '旧约生隙', personName(s, id) + '记下了这次失约。' + reason);
  }
}
export function pactAction(s: GameState, id: string, term: PactTerm, target = '') {
  id = canonicalPerson(s, id);
  tickPalaceLife(s, false); const block = allowed(s); if (block) return block;
  const person = availableAdults(s).find(p => p.id === id), inner = s.life.people[id];
  if (!person || !inner || ['sovereign', 'child', 'pupil'].includes(person.role)) return '此人眼下无法与你议定此约。';
  if (s.life.pacts.some(p => p.person === id && p.status === 'active')) return '与此人的旧约尚未了结。';
  if ((s.actionReadyTurns['pact:' + id] ?? 0) > turn(s)) return '往来的信用须慢慢重建，尚未到再议之时。';
  const hostility = s.npcs.find(n => n.id === id)?.hostility ?? (s.courtOfficials.find(o => o.id === id)?.clanRel === 'feud' ? 800 : 0);
  if (term !== 'neutral' && (bond(s, id) < 460 || hostility >= 420 || inner.resentment > 400)) return '还须先熟识并化解戒心，才能谈这份约定。';
  if (term === 'neutral' && (s.pc.cunning < 450 || inner.stats.resolve > 800 && hostility >= 720)) return '眼下尚无足够的周旋余地，对方不肯暂息争端。';
  if (term === 'ward' && (!s.children.some(c => c.id === target && c.health > 0) || inner.stats.empathy < 420 || inner.stats.ambition > 850)) return '须选一名在世皇嗣，对方也得愿意承担照护责任。';
  if (term === 'news' && inner.stats.discretion > 820 && bond(s, id) < 680) return '此人谨慎，交情达到 680 才肯互通消息。';
  spend(s); s.actionReadyTurns['pact:' + id] = turn(s) + 18;
  s.life.pacts.push({ id: `pact:${id}:${turn(s)}`, person: id, term, target, started: turn(s), expires: turn(s) + 9, lastBenefit: turn(s), status: 'active' });
  rememberPerson(s, id, '双方立下一季之约，只约定此事，不许诺永远同路。');
  return '约定记下了，期限九旬。立约本身不增加好感，须看后续是否履行。';
}
export function callFavor(s: GameState, id: string, kind: 'news' | 'care' | 'help') {
  id = canonicalPerson(s, id);
  tickPalaceLife(s, false); const block = allowed(s); if (block) return block;
  const p = s.life.people[id];
  if (!p || !personAvailable(s, id) || p.owed <= 0) return '尚无可向此人兑现的人情。';
  if ((s.actionReadyTurns['call-favor'] ?? 0) > turn(s)) return '近日才请人帮忙，三旬后再议。';
  if (p.resentment > 550 || (s.npcs.find(n => n.id === id)?.hostility ?? 0) >= 720) return '旧怨未解，对方不愿再承这份情。';
  const task = s.life.petitions.find(t => t.status === 'accepted' && t.actor !== id && t.progress < 2);
  const intent = s.court.schedule.find(i => !i.known && i.actor !== id && i.status !== 'stopped' && personAvailable(s, i.actor));
  if (kind === 'help' && (!task || p.stats.insight < 450)) return '须有一桩正在办理且对方能胜任的请托。';
  if (kind === 'help' && (s.actionReadyTurns['petition-work:' + task!.id] ?? 0) > turn(s)) return '此事刚托下去，下旬再找人核对另一边。';
  if (kind === 'news' && (!intent || p.stats.discretion > 820 && bond(s, id) < 680)) return '对方眼下没有愿意分享的实情。';
  if (kind === 'care' && (s.pc.health >= 980 || p.stats.empathy < 420)) return '眼下无需照护，或对方不愿为此出面。';
  spend(s); p.owed--; s.actionReadyTurns['call-favor'] = turn(s) + 3;
  if (kind === 'help') { task!.progress++; s.actionReadyTurns['petition-work:' + task!.id] = turn(s) + 1; }
  if (kind === 'news') intent!.known = true;
  if (kind === 'care') setVitalHealth(s,'pc',s.pc.health + 18);
  rememberPerson(s, id, '旧日欠下的人情，今日用一趟实事还清了一份。');
  return kind === 'news' ? '对方给出了一条有来路的本旬日程，已记入六宫暗流。' : kind === 'help' ? '对方替你办妥一处接洽，请托进度推进一步。' : '对方安排妥当的休养与饮食，体质略有恢复。';
}
function delegatePower(s: GameState, duty: PalaceDuty) {
  const id = s.life.household.duties[duty];
  const servant = s.servants.find(p => p.id === id);
  if (!servant || !isLiving(s,servant.id) || servant.exposed || servant.bribedBy) return 0;
  const p = s.life.people[servant.id];
  if (!p || servant.loyalty < 55) return 0;
  return Math.round((p.stats.insight + p.stats.loyalty + servant.clever * 10) / 3);
}
function capableDelegate(s: GameState, need: number) { return delegatePower(s, 'steward') >= need ? s.life.household.duties.steward : undefined; }
export function householdAction(s: GameState, kind: 'style' | 'duty' | 'train', value: string, duty: PalaceDuty = 'steward') {
  ensurePalaceLife(s); const block = allowed(s); if (block) return block;
  const w = s.life.household;
  if (kind === 'style') {
    if (!Object.hasOwn(palaceStyles, value)) return '未识得的宫苑章法。';
    if (w.style === value) return '宫中已按此章法办事。';
    if ((s.actionReadyTurns['household-style'] ?? 0) > turn(s)) return '一季之内不宜反复改换章法。';
    spend(s); w.style = value as PalaceStyle; w.diligence = 0; s.actionReadyTurns['household-style'] = turn(s) + 9;
    return '宫苑改行「' + palaceStyles[w.style].name + '」，九旬内不再改动。';
  }
  const servant = s.servants.find(p => p.id === value);
  if (!servant) return '只能给本宫所属宫人安排差使。';
  if (kind === 'duty') {
    if (servant.loyalty < 55 || servant.exposed || servant.bribedBy) return '此人眼下不宜独当一面，须先解决信任问题。';
    if (w.duties[duty] === value) return '此人已担任这项差使。';
    spend(s);
    for (const key of Object.keys(w.duties) as PalaceDuty[]) if (w.duties[key] === value) delete w.duties[key];
    w.duties[duty] = value; return '差使已记下，一人只兼一职。月初依本事与信任结算。';
  }
  if ((s.actionReadyTurns['household-training'] ?? 0) > turn(s)) return '三旬内已教习过本宫宫人。';
  spend(s); s.actionReadyTurns['household-training'] = turn(s) + 3;
  const p = s.life.people[value];
  if (p.stats.insight < 780) p.stats.insight = Math.min(780, p.stats.insight + 12);
  if (servant.clever < 78) servant.clever = Math.min(78, servant.clever + 1);
  if (s.pc.cunning >= 500 && servant.loyalty < 90) servant.loyalty = Math.min(90, servant.loyalty + 1);
  return '你与' + servant.name + '核了一遍近日的差事。识见略有长进，能否独当一面仍须时日。';
}

export function prepareBanquet(s: GameState, theme: string, guests: string[], seating: Banquet['seating'], program: Banquet['program'], security: Banquet['security']) {
  tickPalaceLife(s, false);
  const cost = 90 + (security === 'careful' ? 35 : 0) + (program === 'plain' ? 0 : 25);
  const block = allowed(s, 1, cost); if (block) return block;
  if (!Object.hasOwn(banquetThemes, theme)) return '请先定下宴题。';
  if (theme === 'birthday' && s.month !== 10) return '万寿节余宴须在十月贺寿期间筹备。';
  if (s.life.banquet && ['preparing', 'playing'].includes(s.life.banquet.status)) return '已有一场未散的宴席。';
  if (turn(s) - s.life.lastBanquet < 18) return '半年内不宜频繁开宴，先让旧席的余波散一散。';
  const picked = [...new Set(guests)].filter(id => availableAdults(s).some(p => p.id === id && !['sovereign', 'pupil', 'retainer', 'attendant', 'child'].includes(p.role)));
  if (picked.length < 2 || picked.length > 4) return '请邀两至四位认识的成年宾客，天子不接受私宴随意邀约。';
  if (picked.some(id => s.courtOfficials.some(o => o.id === id && (o.bond < 450 || s.pc.rankIdx < 3)))) return '朝臣不轻赴私宴。须达嫔位，并与受邀朝臣交情达到 450，才肯议定赴席。';
  spend(s, 1, cost); s.life.lastBanquet = turn(s);
  const declined = picked.filter(id => (s.npcs.find(n => n.id === id)?.hostility ?? 0) >= 600 && !neutralPact(s, id) ||
    s.courtOfficials.some(o => o.id === id && o.clanRel === 'feud') || s.life.people[id].resentment > 650);
  s.life.banquet = { id: 'banquet:' + turn(s), theme, host: 'pc', guests: picked.filter(id => !declined.includes(id)), declined,
    year: s.year, deadline: turn(s) + 6, status: 'preparing', stage: 0, paths: [], seating, program, security,
    cost, trust: 0, tension: seating === 'bold' ? 2 : 0, text: '' };
  return '请帖送出了。至少下旬再开席，六旬内须赴宴。' + (declined.length ? declined.map(id => personName(s, id)).join('、') + '婉拒了邀请，已置办的酒菜无法退回。' : '众人已回帖，席间会怎样说话，还得看当日情形。');
}
function offerBanquet(s: GameState, agenda: LifeAgenda) {
  if (s.life.banquet && ['preparing', 'playing'].includes(s.life.banquet.status) || turn(s) - s.life.lastBanquet < 18 || !personAvailable(s, agenda.actor)) return false;
  const guests = availableAdults(s).filter(p => p.id !== agenda.actor && !['retainer', 'attendant', 'pupil', 'child', 'sovereign'].includes(p.role));
  if (!guests.length) return false;
  const guest = select(guests, agenda.id);
  s.life.lastBanquet = turn(s);
  s.life.banquet = { id: agenda.id, theme: agenda.template, host: agenda.actor, guests: [agenda.actor, guest.id], declined: [],
    year: s.year, deadline: turn(s) + 6, status: 'preparing', stage: 0, paths: [], seating: 'harmony', program: 'plain', security: 'ordinary',
    cost: 0, trust: 0, tension: 0, text: agenda.narrative ?? '' };
  note(s, '一封宴帖', personName(s, agenda.actor) + '邀你赴' + banquetThemes[agenda.template as BanquetTheme].title + '。六旬内可赴，也可婉拒。');
  return true;
}
export function banquetScene(s: GameState): TheaterState | undefined {
  const b = s.life.banquet;
  if (!b || !['preparing', 'playing'].includes(b.status) || b.deadline < turn(s) || s.terminal || s.crisis.active) return;
  const theme = b.theme as BanquetTheme;
  const t = banquetThemes[theme]; if (!t) return;
  const names = b.guests.map(id => personName(s, id)).join('、');
  const leader = b.guests[0];
  const highPrinciple = b.guests.some(id => s.life.people[id].stats.integrity >= 750);
  const conflict = b.guests.some(id => (s.npcs.find(n => n.id === id)?.hostility ?? 0) >= 420);
  const seasonal = s.month <= 2 || s.month === 12 ? '帘外寒气未散，铜炉里添了新炭。' : s.month <= 5 ? '花影映上帘钩，茶才斟下，便落了一瓣春色。' : s.month <= 8 ? '蝉声断续，宫人悄悄换去席边化开的冰。' : '桂香随风入席，灯下的袖口已换了薄绵。';
  const stageText = [
    select(t.opening, b.id + s.life.seed) + seasonal + `${names}已经落座。` + (b.seating === 'bold' ? '你将素少往来的人排在邻席，笑声里多了几分试探。' : '座次先照顾各人的旧交，席间暂且安稳。'),
    t.question + (b.paths[0] === 1 ? '你先前主动点名相问，众人此时都将目光转向你。' : '你先前给众人留了余地，此时还有转圜的机会。') +
      (highPrinciple ? '有人把杯盏放下，说凡事该先看原本。' : conflict ? '有人冷笑一声，显然不肯就此揭过。' : '片刻沉默后，有人先伸手按住了将要站起的邻座。'),
    (b.paths[1] === 2 && b.security !== 'careful' && s.pc.cunning + delegatePower(s, 'inquiry') / 4 < 550 ? '原件未能及时送来，先前的追问悬在席间，谁也不肯先认下那句传言。' : banquetTurns[theme][b.paths[1] ?? 0]) + (b.tension >= 3 ? '屏风后的私语渐响，有人起身要走。你的一句话，将决定今晚留下的是情面还是旧怨。' : '灯烛已短，酒也温过第三遍。有人提起下回见面的由头，仍等你先开口。') +
      (b.paths[1] === 2 ? '众人记下了要找的出处，往后的话须有凭据。' : b.paths[1] === 1 ? '先前那句公开的评断，已经有人听进了心里。' : '未说完的话被暂时搁下，仍有人等你私下回音。'),
    b.text
  ];
  const choices = b.stage === 0 ? ['按礼叙旧，让众人各说近况', '点名请教，把话题引到时局', b.program === 'music' ? '借乐声开席，先听席间闲谈' : '请侍者续茶，先听席间闲谈'] :
    b.stage === 1 ? ['替双方留台阶，另约核对', '当席作出评断，承担站队的后果', '请经手人带原件说明来由'] :
    b.stage === 2 ? ['留一句私约，将今日往来延续下去', '将争议记清，请众人各守边界', '及时散席，把未说完的话留待来日'] : ['收好席笺，回宫'];
  const sprite = personRoster(s).find(p => p.id === leader)?.sprite ?? s.pc.lookId;
  return { event: 'palace_banquet', eventId: b.id, bgKey: 'palace_hall', location: t.title,
    beatIdx: 0, done: false, cast: b.guests.map(id => ({ name: personName(s, id), sprite: personRoster(s).find(p => p.id === id)?.sprite ?? s.pc.lookId })),
    beats: [{ speaker: b.stage === 3 ? '散席之后' : b.stage === 0 ? '旁白' : personName(s, leader), sprite, text: stageText[b.stage] }], choices: choices.map(label => ({ label, msg: '' })) };
}
export function startBanquet(s: GameState) {
  tickPalaceLife(s, false); const b = s.life.banquet;
  if (!b || b.status !== 'preparing' || b.deadline < turn(s)) return '眼下没有可赴的宴席。';
  if (b.host === 'pc' && turn(s) <= s.life.lastBanquet) return '请帖刚递出去，至少下旬再开席。';
  b.guests = b.guests.filter(id => personAvailable(s, id));
  if (!personAvailable(s, b.host === 'pc' ? b.guests[0] : b.host) || b.guests.length < (b.host === 'pc' ? 2 : 1)) {
    b.status = 'cancelled'; return '宾客因故无法赴宴，此席暂散，已付筹备费用不再退回。';
  }
  const block = allowed(s); if (block) return block;
  spend(s); b.status = 'playing'; return '';
}
export function cancelBanquet(s: GameState) {
  const block = allowed(s, 0); if (block) return block;
  const b = s.life.banquet;
  if (!b || !['preparing', 'playing'].includes(b.status)) return '此席已散。';
  b.status = 'cancelled';
  const text = b.host === 'pc' ? '你遣人向来客致歉，此宴暂罢。置办的酒菜无法退回。' : '你据实回帖婉拒，没有另许空话。';
  note(s, '宴帖回书', text); return text;
}
export function chooseBanquet(s: GameState, index: number) {
  const b = s.life.banquet;
  if (!b || b.status !== 'playing' || s.terminal || s.crisis.active || index < 0 || index > 2) return false;
  if (b.stage === 3) { if (index !== 0) return false; b.status = 'finished'; return true; }
  if (b.stage === 0) {
    b.trust += index === 0 ? 1 : 0; b.tension += index === 1 ? 2 : 0;
    if (index === 0 && b.program === 'poetry' && s.pc.talent >= 550) b.trust++;
    if (index === 2 && (b.program === 'music' || s.pc.talent >= 550)) b.trust++;
  } else if (b.stage === 1) {
    if (index === 0) b.trust++;
    if (index === 1) { b.tension += 2; s.pc.suspicion = cap(s.pc.suspicion + 12); }
    if (index === 2) {
      const ability = s.pc.cunning + delegatePower(s, 'inquiry') / 4;
      if (ability >= 550 || b.security === 'careful') { b.trust += 2; b.tension = Math.max(0, b.tension - 1); }
      else { b.tension++; b.text += '原件未能及时寻来，你的追问让席间多了一分尴尬。'; }
    }
  } else {
    if (index === 0 && b.tension < 3) b.trust++;
    if (index === 1) b.tension = Math.max(0, b.tension - 1);
    if (index === 2) { b.tension = Math.max(0, b.tension - 2); b.trust = Math.max(0, b.trust - 1); }
  }
  b.paths.push(index); b.stage++;
  if (b.stage === 3) {
    const good = b.trust >= 3 && b.tension < 3;
    const reactions: string[] = [];
    for (const [i, id] of b.guests.entries()) {
      const p = s.life.people[id];
      const offense = b.paths[1] === 1 && (p.stats.integrity >= 700 || i > 0) || b.tension >= 4;
      const delta = offense ? -18 : good ? 18 : 5;
      changeBond(s, id, delta);
      if (offense) p.resentment = cap(p.resentment + 25);
      rememberPerson(s, id, '赴「' + banquetThemes[b.theme as BanquetTheme].title + '」，' + (offense ? '记住了当席的评断。' : good ? '记住了你留的体面。' : '仍须留待下回再谈。'));
      reactions.push(personName(s, id) + (offense ? '告辞时没有再接你的话。' : p.stats.empathy >= 600 ? '临走时问起先前被提到的人是否安好。' : p.stats.ambition >= 650 ? '留下了下次可议的一桩事。' : p.stats.discretion >= 700 ? '只留下一张措辞谨慎的谢帖。' : '在廊下与你多说了几句话。'));
    }
    s.pc.prestige = cap(s.pc.prestige + (good ? 10 : 3));
    if (b.paths[1] === 2 && b.trust >= 2) {
      const clue = s.court.schedule.find(i => !i.known && i.status !== 'stopped' && personAvailable(s, i.actor)); if (clue) clue.known = true;
    }
    b.text = (b.text ? b.text + ' ' : '') + select(banquetAftermath, b.id + b.paths.join('')) + reactions.join('') +
      (good ? '这一席让旧交有了新的往来。' : b.tension >= 4 ? '席上站队的余波，仍会留到日后。' : '没有谁因此倾心效忠，下一次往来却已有了开口的由头。');
    fact(s, 'pc', b.guests[0] ?? '', 'banquet', banquetThemes[b.theme as BanquetTheme].title + '散席，席间取舍已留下回响。', true);
    note(s, banquetThemes[b.theme as BanquetTheme].title, b.text);
  }
  return true;
}

export function resolveOldTie(s: GameState, id: string, choice: 'protect' | 'principle' | 'compromise') {
  tickPalaceLife(s, false); const tie = s.life.oldTies.find(t => t.person === id && t.status === 'pending');
  const block = allowed(s, 1, choice === 'compromise' ? 80 : 0); if (block) return block;
  if (!tie || !personAvailable(s, id)) return '旧事已经错过了回话的时机。';
  spend(s, 1, choice === 'compromise' ? 80 : 0); tie.status = 'resolved'; tie.outcome = choice;
  const p = s.life.people[id];
  if (choice === 'protect') {
    s.pc.family = cap(s.pc.family + 15); changeBond(s, id, -45); p.resentment = cap(p.resentment + 70);
  } else if (choice === 'principle') {
    s.pc.family = cap(s.pc.family - 25); s.pc.popularity = cap(s.pc.popularity + 18); changeBond(s, id, 22);
    p.owed = Math.min(3, p.owed + 1);
  } else { changeBond(s, id, 8); s.pc.suspicion = cap(s.pc.suspicion + 8); }
  const text = oldTieStories[id].results[choice === 'protect' ? 0 : choice === 'principle' ? 1 : 2];
  rememberPerson(s, id, text); fact(s, id, 'pc', 'old_tie', text, true); note(s, '故人入朝 · 回响', text); return text;
}

export function tickPalaceLife(s: GameState, generate = true) {
  const w = ensurePalaceLife(s), now = turn(s);
  if (s.terminal || s.pc.health <= 0 || s.crisis.active) return;
  for (const p of w.petitions.filter(p => p.status === 'offered' || p.status === 'accepted')) {
    if (!personAvailable(s, p.actor)) { p.status = 'void'; p.result = '当事人已离局，请托自然搁置。'; continue; }
    if (now > (p.status === 'offered' ? p.deadline : p.due)) {
      if (p.status === 'accepted') {
        p.status = 'broken'; changeBond(s, p.actor, -30);
        if (p.actor === 'emperor') imperialBreach(s,'答应御前的差事逾期未办，旧约失信。');
        w.people[p.actor].resentment = cap(w.people[p.actor].resentment + 60);
        p.result = '期限已过。对方不再追问，只将当初那句应承记了下来。'; rememberPerson(s, p.actor, '答应的「' + petitions[p.template as PetitionTemplate].title + '」未能如期兑现。');
        note(s, '私约失期', personName(s, p.actor) + '的请托未能兑现。');
      } else { p.status = 'declined'; p.result = '迟迟未得回话，对方另寻了门路，没有算作失约。'; }
    }
  }
  for (const c of w.secrets.filter(c => c.status === 'open')) if (now > c.deadline || !personAvailable(s, c.actor) || !personAvailable(s, c.witness)) c.status = 'expired';
  for (const p of w.pacts.filter(p => p.status === 'active')) {
    if (!personAvailable(s, p.person)) { p.status = 'kept'; continue; }
    const breach = s.court.facts.find(f => f.turn > p.started && f.actor === 'pc' && f.target === p.person && ['attack', 'report', 'leverage'].includes(f.kind));
    if (breach) { breakPact(s, p.person, '与当初的停争约定相违。'); continue; }
    if (now - p.lastBenefit >= 3 && now <= p.expires) {
      p.lastBenefit = now;
      if (p.term === 'news') {
        const intent = s.court.schedule.find(i => !i.known && i.actor !== p.person && i.status !== 'stopped' && personAvailable(s, i.actor));
        if (intent) { intent.known = true; note(s, '旧约递话', personName(s, p.person) + '送来一条有来路的本旬日程。'); }
      }
      if (p.term === 'ward') { const child = s.children.find(c => c.id === p.target && isLiving(s,c.id)); if (child) setVitalHealth(s,child.id,child.health+5); }
    }
    if (now >= p.expires) {
      p.status = 'kept'; changeBond(s, p.person, 14);
      w.people[p.person].resentment = cap(w.people[p.person].resentment - 12);
      rememberPerson(s, p.person, '一季之约走到了末尾，双方没有失信。'); note(s, '一季旧约', '与' + personName(s, p.person) + '的约定如期结束。');
    }
  }
  const b = w.banquet;
  if (b && ['preparing', 'playing'].includes(b.status) && now > b.deadline) { b.status = 'cancelled'; note(s, '宴帖过期', '这一席未能赴成，众人各自散去。'); }
  for (const tie of w.oldTies) if (tie.status === 'pending' && (!personAvailable(s, tie.person) || now > tie.deadline)) {
    tie.status = 'expired'; changeBond(s, tie.person, -12);
    rememberPerson(s, tie.person, '关于母族公事的信迟迟没有回话，公事已自行办理。');
  }
  if (!generate || w.lastTurn === now) return;
  w.lastTurn = now;
  if (!w.growthYear) w.growthYear = s.year;
  if (s.year > w.growthYear) {
    const years = Math.min(30, s.year - w.growthYear);
    for (const person of personRoster(s)) {
      if (person.age < 26 && w.people[person.id].stats.insight < 780) w.people[person.id].stats.insight = Math.min(780, w.people[person.id].stats.insight + 12 * years);
    }
    w.growthYear = s.year;
  }
  if (s.xun === 0 && w.household.lastSettlement !== now) {
    w.household.lastSettlement = now;
    const steward = delegatePower(s, 'steward'), care = delegatePower(s, 'care');
    if (steward >= 500) { w.household.diligence = Math.min(12, w.household.diligence + 1); if (w.household.style === 'commerce') s.estate.auditRisk = Math.max(0, s.estate.auditRisk - 1); }
    if (care >= 500 && s.pc.health < 900) setVitalHealth(s,'pc',s.pc.health + (w.household.style === 'medicine' ? 6 : 3));
    for (const [duty, id] of Object.entries(w.household.duties)) {
      if (!id || delegatePower(s, duty as PalaceDuty)) continue;
      note(s, '宫务回报', personName(s, id) + '未能独立办妥所托差使，请复核忠诚与用人安排。');
    }
  }
  for (const p of prospects) {
    const o = s.courtOfficials.find(o => o.id === p.id), a = s.apprentices[p.id];
    if (!o || !isServingOfficial(o) || !a || a.stage < 3 || now - a.started < 36 || w.oldTies.some(t => t.person === p.id)) continue;
    w.oldTies.push({ person: p.id, opened: now, deadline: now + 18, status: 'pending' });
    note(s, '故人入朝 · ' + oldTieStories[p.id].title, o.name + '核到了你母族的一件公事。昔日受你扶持的人，如今要你在旧恩与公事之间给个答复。详见宫中往来。');
  }
  if (!generate || s.pc.rankIdx >= 8 && !s.pc.courtesyTitle) return;
  const packet = s.court.current;
  if (!packet) return;
  packet.affairs ??= makeLifeAgenda(s, packet.year);
  const agenda = packet.affairs.filter(a => a.month <= s.month && !w.agendaDone.includes(a.id));
  for (const event of agenda) {
    if (!personAvailable(s, event.actor)) { w.agendaDone.push(event.id); continue; }
    if (event.kind === 'petition' && (now - w.lastPetition < 6 || w.petitions.filter(p => ['offered', 'accepted'].includes(p.status)).length >= 2)) continue;
    const offered = event.kind === 'petition' ? offerPetition(s, event) : offerBanquet(s, event);
    if (offered) {
      w.agendaDone.push(event.id); if (event.kind === 'petition') w.lastPetition = now;
      break;
    }
    // A missed host or impossible situation must not keep retrying all year.
    if (s.month > event.month + 2) w.agendaDone.push(event.id);
  }
  w.petitions = w.petitions.filter((p, i) => i < 24 || ['accepted', 'offered'].includes(p.status));
  w.secrets = w.secrets.filter((c, i) => i < 24 || c.status === 'open');
  w.pacts = w.pacts.filter((p, i) => i >= w.pacts.length - 24 || p.status === 'active');
  if (w.agendaDone.length > 64) w.agendaDone = w.agendaDone.slice(-64);
}
export function lifeBadge(s: GameState) {
  const w = s.life;
  return w ? w.petitions.filter(p => p.status === 'offered' || p.status === 'accepted').length +
    Number(w.banquet?.status === 'preparing') + w.oldTies.filter(t => t.status === 'pending').length : 0;
}
