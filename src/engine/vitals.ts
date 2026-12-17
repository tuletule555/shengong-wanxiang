import type { GameState } from '@/types/game';

interface VitalPerson {id:string;age?:number;health?:number;deceased?:boolean;}
interface VitalIndex {lists:unknown[][];sizes:number[];tails:unknown[];supporting:unknown;supportSize:number;turn:string;aliases:Map<string,string>;refs:Map<string,VitalPerson[]>;}
const indexes=new WeakMap<GameState,VitalIndex>();
function indexFor(s:GameState) {
  const lists=[s.npcs,s.courtOfficials,s.children,s.otherHeirs,s.palaceServants,s.servants,s.subordinates];
  const supporting=s.lifeCycle?.supporting,supportSize=Object.keys(supporting??{}).length;
  const turn=s.year+':'+s.month+':'+s.xun;
  const previous=indexes.get(s);
  if(previous&&previous.turn===turn&&previous.supporting===supporting&&previous.supportSize===supportSize&&lists.every((list,i)=>previous.lists[i]===list&&previous.sizes[i]===list.length&&previous.tails[i]===list.at(-1)))return previous;
  const aliases=new Map<string,string>();
  for(const n of s.npcs.filter(n=>n.group==='servant')){
    const staff=s.servants.find(v=>v.name===n.name&&v.sprite===n.sprite);if(staff)aliases.set(n.id,staff.id);
  }
  for(const child of s.children)if(child.id.startsWith('adopt_'))aliases.set(child.id.slice(6),child.id);
  for(const subordinate of s.subordinates){const npc=s.npcs.find(n=>n.name===subordinate.name||subordinate.id==='sub_liu'&&n.id==='concubine_liu');if(npc)aliases.set(subordinate.id,npc.id);}
  const refs=new Map<string,VitalPerson[]>();
  for(const p of [...s.npcs,...s.courtOfficials,...s.children,...s.otherHeirs,...s.palaceServants,...s.servants,...Object.values(supporting??{})]){
    const id=aliases.get(p.id)??p.id;const group=refs.get(id)??[];group.push(p);refs.set(id,group);
  }
  const index={lists,sizes:lists.map(l=>l.length),tails:lists.map(l=>l.at(-1)),supporting,supportSize,turn,aliases,refs};
  indexes.set(s,index);return index;
}

// One person may appear in the household, social roster and adoption register.
// They share a body, even when the player sees different amounts of information.
export function vitalId(s: GameState, id: string): string {
  return indexFor(s).aliases.get(id)??id;
}

export function vitalRefs(s: GameState, id: string) {
  const index=indexFor(s);
  return index.refs.get(index.aliases.get(id)??id)??[];
}

export function vitalHealth(s: GameState, id: string) {
  id = vitalId(s, id);
  if (id === 'pc') return s.pc.health;
  if (id === 'emperor') return s.emp.health;
  return s.court.actors[id]?.profile.health ?? vitalRefs(s, id).find(p => p.id === id)?.health ??
    vitalRefs(s, id).find(p => p.health !== undefined)?.health ?? 780;
}

export function vitalAge(s: GameState, id: string) {
  id = vitalId(s, id);
  if (id === 'pc') return s.pc.age;
  if (id === 'emperor') return s.emp.age;
  return s.court.actors[id]?.profile.age ?? vitalRefs(s, id).find(p => p.age !== undefined)?.age ?? 30;
}

export function isLiving(s: GameState, id: string) {
  id = vitalId(s, id);
  if (s.lifeCycle?.records[id]?.illness === -1 || vitalHealth(s, id) <= 0) return false;
  if (id === 'pc') return !s.terminal;
  if (id === 'emperor') return !s.emp.deceased;
  return !vitalRefs(s, id).some(p => p.deceased) && s.court.actors[id]?.status !== 'dead';
}

export function healthCeiling(s: GameState, id: string) {
  id = vitalId(s, id);
  const age = vitalAge(s, id), frailty = s.lifeCycle?.records[id]?.frailty ?? 0;
  let seed=2166136261;for(const ch of s.court.id+':senescence:'+id)seed=Math.imul(seed^ch.charCodeAt(0),16777619);
  const rate=.35+(seed>>>0)%651/1000;
  // Care treats illness; it cannot remove accumulated frailty or senescence.
  return Math.max(0, Math.floor(1000 - frailty * .7 - Math.max(0, age - 70) ** 2 * rate));
}

export function setVitalHealth(s: GameState, id: string, value: number) {
  id = vitalId(s, id);
  const dead=s.lifeCycle?.records[id]?.illness===-1 || vitalRefs(s,id).some(p=>p.deceased) || id==='emperor'&&s.emp.deceased;
  const health = dead?0:Math.max(0, Math.min(healthCeiling(s, id), Math.round(value)));
  if (id === 'pc') s.pc.health = health;
  if (id === 'emperor') s.emp.health = health;
  if (s.court.actors[id]) s.court.actors[id].profile.health = health;
  for (const p of vitalRefs(s, id)) p.health = health;
}

export function ageWorldOneYear(s: GameState) {
  s.pc.age++;
  if (!s.emp.deceased) s.emp.age++;
  const seen = new Set<string>(['pc', 'emperor']);
  for (const p of [...s.npcs, ...s.courtOfficials, ...s.palaceServants, ...s.servants,...Object.values(s.lifeCycle?.supporting??{})]) {
    const id = vitalId(s, p.id);
    if (seen.has(id) || !isLiving(s, id)) continue;
    seen.add(id);
    const age = vitalAge(s, id) + 1;
    for (const ref of vitalRefs(s, id)) ref.age = age;
    if (s.court.actors[id]) s.court.actors[id].profile.age = age;
  }
  const emperor = s.npcs.find(n => n.id === 'emperor');
  if (emperor) emperor.age = s.emp.age;
  const dowager = s.npcs.find(n => n.id === 'dowager');
  if (dowager) s.dowager.age = dowager.age;
}

export function initializeVitalBodies(s:GameState) {
  for(const [id,refs] of indexFor(s).refs){
    if(id==='emperor')continue;
    const knownAge=refs.find(p=>p.age!==undefined)?.age;
    const age=s.court.actors[id]?.profile.age??knownAge??(id.includes('momo')?58:30);
    let hash=2166136261;for(const ch of s.court.id+':body:'+id)hash=Math.imul(hash^ch.charCodeAt(0),16777619);
    const health=s.court.actors[id]?.profile.health??refs.find(p=>p.health!==undefined)?.health??
      Math.max(400,680+(hash>>>0)%201-Math.max(0,age-55)*3);
    for(const ref of refs){ref.age=age;if(ref.health===undefined)ref.health=health;}
  }
}
