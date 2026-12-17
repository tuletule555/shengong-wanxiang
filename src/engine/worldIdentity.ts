import type { GameState } from '@/types/game';
import type { PersonalStat } from '@/types/palaceLife';
import { NPCS_INIT, DEFAULT_COURT_OFFICIALS } from '@/data/rosters';

export const temperaments = ['principled', 'considerate', 'reflective', 'cautious', 'dutiful', 'pragmatic', 'proud', 'independent'] as const;
export type Temperament = typeof temperaments[number];
export interface WorldIdentity {
  name: string;
  originalName: string;
  personality: string;
  temperament: Temperament;
  age: number;
  approach: 'learning' | 'service' | 'candor' | 'patience';
}
export const approachLabels = { learning: '论学相知', service: '共事见心', candor: '坦诚相待', patience: '久处生信' };
export const dowagerAlive = (s: GameState) => s.dowager.alive !== false && !s.npcs.find(n=>n.id==='dowager')?.deceased;
export function syncDowager(s: GameState) {
  const n = s.npcs.find(n => n.id === 'dowager');
  if (n && !dowagerAlive(s)) { s.dowager.alive=false; n.deceased=true; n.health=0; n.unlocked = false; n.loc = ''; n.activity = '已故'; }
}
export function characterAccess(s: GameState, id: string) { return id !== 'dowager' || dowagerAlive(s); }
const fields: PersonalStat[] = ['insight', 'tact', 'resolve', 'integrity', 'ambition', 'greed', 'loyalty', 'empathy', 'discretion'];
const object = (value: unknown): Record<string, unknown> => value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};
const text = (value: unknown, max: number) => typeof value === 'string' && value.trim().length <= max && !/[<>\r\n]/.test(value) ? value.trim() : '';
const bounded = (value: unknown, min: number, max: number): number | undefined => typeof value === 'number' && Number.isFinite(value) ? Math.max(min, Math.min(max, Math.round(value))) : undefined;

export function identityCandidates(s: GameState) {
  return [
    ...s.npcs.filter(n => !n.deceased && !['emperor', 'dowager'].includes(n.id) && n.group !== 'servant').map(n => ({
      id: n.id, name: n.name, title: n.title, role: n.group, age: n.age,
      minAge: Math.max(n.id === 'rom_prince' ? Math.max(18, s.emp.age - 15) : n.id === 'rom_master' ? 26 : 18,
        ...s.otherHeirs.filter(c=>c.motherNpcId===n.id).map(c=>c.age+16)),
      maxAge: n.id === 'rom_prince' ? s.emp.age + 10 : 65,
      personality: n.personality, attributes: s.life.people[n.id]?.stats,
      health: s.court.actors[n.id]?.profile.health
    })),
    ...s.courtOfficials.filter(o=>!o.deceased).map(o => ({ id: o.id, name: o.name, title: o.title, role: 'official', age: o.age,
      minAge: ['正一品', '从一品', '超品国公'].includes(o.rank) ? 35 : 26, maxAge: 75,
      personality: o.personality ?? '', attributes: s.life.people[o.id]?.stats, health: undefined })),
    ...s.otherHeirs.filter(h=>!h.deceased && h.age>=18 && !h.adopted).map(h=>({id:h.id,name:h.name,title:h.title,role:'adult_royal',age:h.age,
      minAge:18,maxAge:Math.max(18,Math.min(s.emp.age-16,(s.npcs.find(n=>n.id===h.motherNpcId)?.age ?? s.emp.age)-16)),
      personality:h.personality,attributes:s.life.people[h.id]?.stats,health:undefined}))
  ];
}
export function validIdentityHints(s: GameState, raw: unknown) {
  if (!s.court.aiEnabled || !Array.isArray(raw) || s.court.identitiesFinalized) return [];
  const candidates = identityCandidates(s);
  const seen = new Set<string>();
  return raw.slice(0, candidates.length * 2).flatMap(value => {
    const h = object(value), who = candidates.find(p => p.id === h.id);
    if (!who || seen.has(who.id)) return [];
    seen.add(who.id);
    const name = text(h.name, 6), personality = text(h.personality, 16);
    if (!/^[\p{Script=Han}·]{2,6}$/u.test(name) || !personality) return [];
    if (!temperaments.includes(h.temperament as Temperament)) return [];
    const age = bounded(h.age, who.minAge, who.maxAge); if (age === undefined) return [];
    const attrs = object(h.attributes);
    const attributes = Object.fromEntries(fields.flatMap(key => {
      const val = bounded(attrs[key], 120, 880); return val === undefined ? [] : [[key, val]];
    })) as Partial<Record<PersonalStat, number>>;
    const total=Object.values(attributes).reduce((sum,v)=>sum+(v??0),0);
    if(total>5800)for(const key of fields)if(attributes[key]!==undefined)attributes[key]=Math.max(120,Math.round(attributes[key]!*5800/total));
    const approach = Object.hasOwn(approachLabels, String(h.approach)) ? h.approach as WorldIdentity['approach'] :
      h.temperament === 'principled' || h.temperament === 'reflective' ? 'learning' :
      h.temperament === 'cautious' ? 'patience' : h.temperament === 'independent' ? 'candor' : 'service';
    if(h.temperament==='principled'){attributes.integrity=Math.max(820,attributes.integrity??830);attributes.greed=Math.min(320,attributes.greed??180);}
    if(h.temperament==='cautious')attributes.discretion=Math.max(700,attributes.discretion??760);
    if(h.temperament==='considerate')attributes.empathy=Math.max(680,attributes.empathy??750);
    return [{ id: who.id, name:who.id==='rom_prince'||who.role==='adult_royal'?s.emp.name[0]+name.slice(1):name, personality, age, temperament: h.temperament as Temperament, approach, attributes,
      bond:bounded(h.bond,who.role==='official'?120:180,who.role==='official'?420:550),
      power:who.role==='official'?bounded(h.power,45,95):undefined }];
  });
}
export function applyIdentityHints(s: GameState, raw: unknown) {
  const hints = validIdentityHints(s, raw);
  const candidates = identityCandidates(s);
  const used = new Set([s.pc.name, s.emp.name, ...candidates.map(p => p.name)]);
  const changed: string[] = [];
  s.court.identities ??= {};
  for (const h of hints) {
    const n = s.npcs.find(n => n.id === h.id), o = s.courtOfficials.find(o => o.id === h.id), heir=s.otherHeirs.find(c=>c.id===h.id);
    const old = n?.name ?? o?.name ?? heir!.name;
    if(h.name!==old && used.has(h.name))continue;
    used.delete(old); used.add(h.name);
    s.court.identities[h.id] = { name: h.name, originalName: old, personality: h.personality, temperament: h.temperament, age: h.age, approach: h.approach };
    if (n) { n.name = h.name; n.age = h.age; n.personality = h.personality; if(h.bond!==undefined)n.bond=h.bond; }
    if(heir){heir.name=h.name;heir.age=h.age;heir.personality=h.personality;if(h.bond!==undefined)heir.bond=h.bond;}
    if (o) {
      o.name = h.name; o.age = h.age; o.personality = h.personality;
      if(h.bond!==undefined)o.bond=h.bond;
      if(h.power!==undefined)o.power=h.power;
      const boy = o.heirMatch.boy.split('·').at(-1) ?? '';
      const girl = o.heirMatch.girl.split('·').at(-1) ?? '';
      o.heirMatch = { boy: h.name[0] + '府公子·' + h.name[0] + boy.slice(1), girl: h.name[0] + '府千金·' + h.name[0] + girl.slice(1) };
    }
    const inner = s.life.people[h.id];
    if (inner) Object.assign(inner.stats, h.attributes);
    if (o?.career && inner) {
      o.career.ability = Math.max(300,Math.min(900,Math.round((inner.stats.insight+inner.stats.resolve)/2)));
      o.career.reputation = Math.max(300,Math.min(850,Math.round((inner.stats.integrity+inner.stats.tact)/2)));
    }
    const actor = s.court.actors[h.id];
    if (actor) {
      actor.profile.name = h.name; actor.profile.age = h.age;
      if (inner) { actor.profile.cunning = Math.min(720, inner.stats.insight); actor.profile.talent = Math.min(720, inner.stats.tact); }
    }
    changed.push(h.id);
  }
  for(const heir of s.otherHeirs){
    const identity=s.court.identities[heir.id];if(!identity)continue;
    const mother=s.npcs.find(n=>n.id===heir.motherNpcId);
    heir.age=Math.min(heir.age,s.emp.age-16,...(mother?[mother.age-16]:[]));
    identity.age=heir.age;
  }
  // Rewrite the saved world as well as new text. IDs and responsibilities remain stable.
  for (const n of s.npcs) { n.title = worldText(s,n.title); n.bio = worldText(s,n.bio ?? ''); n.secret = worldText(s,n.secret); }
  for (const o of s.courtOfficials) { o.bio = worldText(s,o.bio); o.secret = worldText(s,o.secret); }
  for (const c of s.otherHeirs) { c.motherName = worldText(s,c.motherName); c.bio = worldText(s,c.bio); }
  for (const f of s.court.facts) f.detail = worldText(s,f.detail);
  for (const c of s.chronicles) { c.title = worldText(s,c.title); c.detail = worldText(s,c.detail); }
  for (const l of s.lettersLog) { l.from=worldText(s,l.from);l.body=worldText(s,l.body); }
  for (const q of s.palaceServants) { q.master=worldText(s,q.master); q.bio=worldText(s,q.bio); q.intelText=worldText(s,q.intelText); }
  for (const q of s.subordinates) {q.name=worldText(s,q.name);q.title=worldText(s,q.title);}
  s.queenState.holderName=worldText(s,s.queenState.holderName);
  return changed;
}
export function worldText(s: GameState, raw: string) {
  let result = raw;
  const entries = Object.entries(s.court.identities ?? {});
  const replacements: [string,string][] = [];
  for (const [id, p] of entries) {
    replacements.push([p.originalName, p.name]);
    if (p.originalName.length >= 3) replacements.push([p.originalName.slice(1), p.name.slice(1)]);
    if (id === 'wen') replacements.push(['温太医', p.name[0]+'太医']);
    if (id === 'lu') replacements.push(['陆统领', p.name[0]+'统领']);
    if (id.startsWith('off_')) {
      const base = DEFAULT_COURT_OFFICIALS.find(o=>o.id===id);
      if(base) { replacements.push([base.heirMatch.boy,p.name[0]+'府公子']); replacements.push([base.heirMatch.girl,p.name[0]+'府千金']); }
    }
    const base = NPCS_INIT.find(n=>n.id===id);
    if(base && base.title.includes(base.name)) replacements.push([base.title,base.title.replace(base.name,p.name)]);
  }
  if (!dowagerAlive(s)) {
    replacements.push(['太后盯紧兵权', '宗室盯紧兵权'], ['太后笃信佛道', '宗室笃信佛道'], ['点给太后', '递到御前'],
      ['周太后命', '天子命'], ['帝后太后三方摊牌', '帝后与旧臣对质'], ['帝王与慈宁宫太后彻底撕破脸', '帝王与先朝旧臣当庭对质'],
      ['帝后太后', '帝后'], ['帝王、太后与', '帝王与'], ['太后与朝野', '宗室与朝野']);
  }
  const map = new Map(replacements.filter(([a,b])=>a && a!==b));
  if(!map.size)return result;
  const escape=(v:string)=>v.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
  result=result.replace(new RegExp([...map.keys()].sort((a,b)=>b.length-a.length).map(escape).join('|'),'g'),match=>map.get(match) ?? match);
  return result;
}
export function relationshipNeeds(s: GameState, id: string, stage: number) {
  const identity = s.court.identities?.[id], p = s.life.people[id];
  if (!identity || !p) return { bond: [600,720,840,920][stage] ?? 920, trust: [2,4,6,8][stage] ?? 8, interval: 6, block: '' };
  const difficult = Math.round((p.stats.discretion+p.stats.resolve+p.stats.ambition-1500)/18);
  const score = Math.max(0, Math.min(960, ([600,720,840,920][stage] ?? 920) + Math.max(-35, Math.min(40,difficult))));
  const need = 430 + stage*65;
  const fulfilled = s.life.petitions.some(q=>q.actor===id && q.status==='done');
  const shared = Object.keys(s.storyHistory).some(k=>k.startsWith('life:'+id+':') && ['careful','bold'].includes(s.storyHistory[k].result));
  const path = identity.approach;
  const block = p.resentment >= 350 ? '旧约留下的怨意尚未化解。' : path==='learning' && s.pc.talent<need ? `对方重论学，才艺须达${need}。` :
    path==='candor' && s.pc.maskCrack>50 ? '近来言行破绽太多，对方尚难信你。' :
    path==='service' && stage>=1 && !fulfilled && !shared ? '还须一起办成一件事。' : '';
  return { bond:score, trust:([2,4,6,8][stage] ?? 8)+(path==='patience'?1:0), interval:path==='patience'?9:6, block };
}
export function extraRelationshipBlock(s: GameState, id: string, stage: number) {
  return relationshipNeeds(s,id,Math.min(3,stage)).block;
}
export function recreatedLines(s:GameState,id:string):string[] {
  const p=s.court.identities?.[id];if(!p)return [];
  const work=s.npcs.find(n=>n.id===id)?.title ?? s.courtOfficials.find(o=>o.id===id)?.title ?? '手中的差事';
  const manner:Record<Temperament,string[]>={
    principled:['私礼请带回，公事可以坐下慢慢说。','我受过的恩记得，卷上的名字却不能因此改掉。','若连无权开口的人都得不到一句实话，今日的体面还有何用。'],
    considerate:['先问清经手的人冷不冷、饿不饿，再说误了多少工。','我愿帮忙，却也想听一听当事人愿不愿意。','别替我谢谁，把未领到的东西真正送到人手里便好。'],
    reflective:['话未必只有一种解法，你把反对的理由也说给我听。','上一卷书里有句不通的地方，我想了一夜，仍想再问你。','先别忙着赞同，若能指出我错在哪里，倒更好。'],
    cautious:['门外还有谁听见过这句话？','原件收好。人可以改口，留得清的字据不会。','交情是一回事，往后的担保又是一回事。'],
    dutiful:['该我担的责不会推，超出分内的事却须先讲清楚。','名单上少一人，便真会有人站在门外。','你若应下，便留一句何时办成。我也按这个规矩待你。'],
    pragmatic:['不是不能通融，先说代价由谁来付。','先把账算明白，许多争执其实就能少一半。','好听的话我听过不少，这次带来能做成的办法了吗。'],
    proud:['我自己能答的话，不劳旁人替我应下。','你若是来怜悯我，今日这杯茶便不必喝了。','承你的情，但我的名字该写在我自己作的决定旁。'],
    independent:['给我一条能自己走的路，比替我安排结局更好。','我愿听你的打算，也会有自己的答案。','今日与你同路，往后有分歧时，也请容我当面说。']
  };
  const preferences:Record<WorldIdentity['approach'],string[]>={
    learning:['你下回若来，带一卷读过又不赞同的书。','礼物不急，我想先听听你如何看这件事。'],
    service:['相识容易，共同办过一件难事，才知道彼此怎样。','有些话等差事有了回音，再谈也不迟。'],
    candor:['你若有自己的私心，直接说，比遮掩着更好。','真话未必顺耳，我仍愿意听。'],
    patience:['今日到这里便好，不必一次将往后都许尽。','人心须看久些。下次若还记得这一约，再慢慢说。']
  };
  return [...manner[p.temperament],...preferences[p.approach],
    '今日以'+work+'的身份来见你，分内的事仍须照例办理。',
    '手边还有一份未核完的抄件，若你不急，可以先坐片刻。',
    s.month<=3?'倒春寒还未过去，廊下等候的人也添一盏热茶。':s.month<=6?'新雨把旧路冲得很清楚，该怎样走，总要自己定。':s.month<=9?'暑气散了，旧事却未必散。你还记得上回那封信么。':'冬日值夜辛苦，眼下先把该办的差事办完。',
    (s.life.people[id]?.resentment??0)>=350?'以前那句失了期的应承，我还记得。这回先看你怎样做。':
      (s.npcs.find(n=>n.id===id)?.bond??s.courtOfficials.find(o=>o.id===id)?.bond??0)>=700?'你来了。今天不必替旁人问，我想听听你自己的近况。':'你我往来还少，先从这一桩小事说起。',
    '传到我这里的话已过几个人的口，我想先核清最初是谁说的。',
    '当年的路与今日不同，拿旧例办新事，也须留下能复核的缘由。',
    '这一笔若记在你我名下，来日便都须认。你可想好了。',
    '昨夜重新核过了名单，最末那个人原来也在等回话。',
    '你还记得第一次来问的那件事么？后来我又找出一处遗漏。',
    '这封信可以给你看，传信人的名字却暂且不能说。',
    '赏罚落到纸上容易，真正把人安置好，却总比想的久。',
    '今日的难处你不必立刻答，想清楚了再遣人来。',
    '既然你肯问原委，我便从头讲，不拿一句惯例敷衍。',
    '外头的人把此事说得太顺了，真正经手的人倒一句也没说。',
    '若想往后仍能见面，今日便别拿不确定的话当约定。'];
}
export function officialRequestBlock(s:GameState,id:string,kind:'perk'|'impeach',target?:string) {
  if(s.pc.suspicion>=650&&['emp_suspicious','emp_disguised','emp_obsessive'].includes(s.emp.persId)&&!s.emp.deceased)
    return '御前近来留意内外往来，此时不宜私下请托朝臣动用职权。可先循公事往来、澄清旧疑。';
  if(!s.court.identities?.[id])return '';
  const p=s.life.people[id],o=s.courtOfficials.find(o=>o.id===id);if(!p||!o)return '';
  if(p.resentment>=400)return '旧约失信的事尚未解开，对方不愿替你动用职权。';
  if(p.stats.integrity>=800){
    if(kind==='impeach' && !s.npcs.find(n=>n.id===target)?.dirtHeld && !s.court.facts.some(f=>f.actor===target && f.hostile && s.court.playerEvidence.includes(f.id) && !s.court.usedEvidence.includes(f.id)))return '此人只肯凭实证弹劾，不接受空口借刀。';
    if(kind==='perk' && ['silver','salt_wealth','law_shield','city_shield'].includes(o.perkKey))return '此人不肯将这项职权用于私下请托，可以改由公事往来。';
  }
  return '';
}
