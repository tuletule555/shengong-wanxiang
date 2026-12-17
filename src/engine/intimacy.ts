import type { GameState, TheaterState } from '@/types/game';
import { INTIMATE_SCENES } from '@/data/intimateScenes';
import { currentTurn, actionOnCooldown, lockAction, canSocializeWithNpc } from './actionLimits';
import { royalCompanion } from './royalRelationships';
import { applyFx } from './formulas';
import { officialOrientation, officialTemper } from './officialAffections';
import { rngFor } from './courtPlan';
import { conceptionChance } from './startingBalance';

export function intimatePartner(s:GameState,id:string){
 if(s.pc.age<18||s.terminal||s.crisis.active||s.pc.health<=0)return;
 const npc=s.npcs.find(n=>n.id===id&&n.unlocked);
 const official=s.courtOfficials.find(o=>o.id===id&&!o.deceased);
 const royal=royalCompanion(s,id);
 const p=npc??official??royal;if(!p||(id==='emperor'?s.emp.age:p.age)<18||'deceased'in p&&p.deceased)return;
 const bond=id==='emperor'?s.pc.favor:'bond'in p?p.bond:0;
 if(npc&&id!=='emperor'&&!canSocializeWithNpc(s,npc))return;
 if(id==='emperor'&&(s.emp.deceased||s.pc.rankIdx>=8))return;
 if(official){const orientation=officialOrientation(s,id);if(orientation!=='both'&&orientation!==s.pc.gender)return;}
 const gender=id==='emperor'?'male':s.court.actors[id]?.profile.gender??('gender'in p?p.gender:undefined)??
  (npc&&(npc.group==='harem'||['rom_concubine','concubine_shen','concubine_liu','dowager','queen'].includes(id))?'female':'male');
 if(id!=='emperor'&&'orientation'in p&&p.orientation&&p.orientation!=='unset'&&p.orientation!=='both'&&p.orientation!==s.pc.gender)return;
 return {person:p,name:id==='emperor'?s.emp.name:p.name,sprite:p.sprite,gender,bond,
  hostility:npc?.hostility??0};
}
export function intimacyBlock(s:GameState,id:string){
 const p=intimatePartner(s,id);
 if(!p)return '此时无法与对方私下相见。';
 if(id==='emperor')return '御前伴驾由当旬召幸或留宿安排。';
 if(!s.relationships[id]?.committed||s.relationships[id].trust<7||p.bond<800||p.hostility>=250)return '还没有彼此定约并建立足够信任。';
 if(actionOnCooldown(s,'private:'+id))return '近三旬已单独相见过。';
 return '';
}
export function makeIntimateScene(s:GameState,id:string,imperial=false):TheaterState|undefined{
 const p=intimatePartner(s,id);
 if(!p||imperial&&id!=='emperor'||!imperial&&intimacyBlock(s,id))return;
 const personality=imperial?s.emp.persId:s.courtOfficials.some(o=>o.id===id)?officialTemper(s,id):
  ('personality'in p.person?p.person.personality??'':'');
 const reserved=/ascetic|谨慎|端方|沉静|冷|寡言/.test(personality);
 const playful=/playboy|风流|活泼|爽直|直率|洒脱/.test(personality);
 const mood=s.pc.health<400?'recovering':p.hostility>=150||s.pc.suspicion>=600?'tense':
  reserved?'reserved':playful?'playful':p.bond>=900?'devoted':s.pc.persId==='pc_hedonist'?'playful':'gentle';
 const key='private-scenes:'+id;
 const used=s.dialogueHistory[key]??[];
 const fitting=INTIMATE_SCENES.filter(x=>x.mood===mood);
 const pool=fitting.filter(x=>!used.includes(x.id));
 const scene=(pool.length?pool:fitting)[Math.floor(rngFor(s.court.id+':'+id+':'+currentTurn(s))()*(pool.length||fitting.length))];
 s.dialogueHistory[key]=[...used.filter(x=>x!==scene.id),scene.id].slice(-30);
 const pair=s.pc.gender==='male'&&p.gender==='male'?'两位男子在灯下收起白日的锋芒，谁也不必用身份证明自己。':
  s.pc.gender==='female'&&p.gender==='female'?'两位女子把白日的称谓留在门外，今夜先听彼此想怎样相伴。':
  s.pc.gender==='male'?'你没有把自己放在被安排的位置，只平静说出自己的心意。她也把愿意与不愿意说得清楚。':
  '你先说清自己的心意。他不替你作主，只等你自己应允。';
 return {bgKey:scene.bg,location:p.name+' · '+scene.title,npcId:id,event:'intimacy',eventId:scene.id,
  intimacy:{id,imperial,step:0,turn:currentTurn(s)},artKey:scene.art,cast:[{name:s.pc.name,sprite:s.pc.lookId},{name:p.name,sprite:p.sprite}],
  beats:[{speaker:'旁白',sprite:p.sprite,text:scene.opening+'\n'+pair},
   {speaker:p.name,sprite:p.sprite,text:scene.invitation}],beatIdx:0,done:false,
  choices:[{label:imperial?'愿意相伴，彼此都舒服再靠近':'愿意相伴，先问清彼此的界限',msg:''},
    {label:'只愿牵手闲谈，今夜到这里',msg:''},{label:'今晚想独处，依礼送别',msg:''}]};
}
export function openPrivateScene(s:GameState,id:string){
 if(s.theaterOpen||intimacyBlock(s,id)||s.ap<1)return;
 const vn=makeIntimateScene(s,id);if(!vn)return;
 s.ap--;lockAction(s,'private:'+id,3);return vn;
}
export function resolveIntimateChoice(s:GameState,index:number){
 const vn=s.vn,meta=vn?.intimacy;
 if(!vn||vn.event!=='intimacy'||!meta||meta.step!==0||meta.turn!==currentTurn(s)||!vn.choices[index])return;
 const p=intimatePartner(s,meta.id);if(!p)return;
 const scene=INTIMATE_SCENES.find(x=>x.id===vn.eventId)!;
 const memory='intimate-resolved:'+meta.id+':'+meta.turn;
 if(s.storyHistory[memory])return;
 s.storyHistory[memory]={result:String(index),turn:currentTurn(s)};
 let text=index===0?scene.close:index===1?'你把今夜的界限说清。对方没有失望地冷下脸，只留在你愿意的距离，陪你把茶饮完。':'你说明想独处，对方应下，没有索取缘由，也没有拿旧日情分来催。';
 if(index===0&&!meta.imperial){
  applyFx(s,{mood:4});
  s.affair.risk=Math.min(100,s.affair.risk+6+(s.emp.persId==='emp_obsessive'?4:0));
  s.affair.lastPartnerName=p.name;
  if(s.pc.gender==='female'&&p.gender==='male'&&!s.pregnancy.active&&!s.consort.avoidConceive&&
    rngFor(s.court.id+':private-pregnancy:'+meta.id+':'+meta.turn)()<conceptionChance(s.pc.age,p.person.age,s.pc.health,.14)){
   s.pregnancy={active:true,discovered:false,month:0,protected:false,risk:0,symptomHinted:false,isAffair:true,
    fatherName:p.name,empCoverOk:false,poisoned:null};
  }
 }else if(!meta.imperial)applyFx(s,{mood:2});
 text+='\n'+(index===0?scene.morning:'翌日的往来照常，昨夜说过的界限仍然有效。');
 return {choice:index,imperial:meta.imperial,vn:{...vn,intimacy:{...meta,step:1},beats:[{speaker:'旁白',sprite:p.sprite,text}],
  beatIdx:0,choices:[{label:'收好这一夜',msg:''}]}};
}
