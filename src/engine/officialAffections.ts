import type { GameState, TheaterState } from '@/types/game';
import { relationshipNeeds } from './worldIdentity';
import { currentTurn, actionOnCooldown, lockAction } from './actionLimits';
import { rngFor } from './courtPlan';
import { applyFx } from './formulas';
import { officialPrivateScenes } from '@/data/officialPrivateScenes';
import { adultEpisodes } from '@/data/livingCourt';
import { isServingOfficial } from './officialStatus';

export function officialTemper(s:GameState,id:string){
 const remade=s.court.identities?.[id];
 if(remade)return ({principled:'端方重诺',considerate:'温厚体恤',reflective:'谨慎守界',cautious:'谨慎守界',dutiful:'端方重诺',pragmatic:'务实善谋',proud:'直率重义',independent:'直率重义'} as Record<string,string>)[remade.temperament]??'谨慎守界';
 const o=s.courtOfficials.find(o=>o.id===id);if(!o)return '谨慎守界';
 const inner=s.life?.people[id]?.stats;
 if(o.temperament)return o.temperament;
 if(inner?.integrity>=800)return '端方重诺';
 if(inner?.discretion>=720)return '谨慎守界';
 if(inner?.greed>=650)return '务实善谋';
 return (o.faction==='清流文臣'?'端方重诺':o.faction==='军功武勋'?'直率重义':
  o.faction==='钱粮御史'?'务实善谋':'谨慎守界');
}
export function officialOrientation(s:GameState,id:string){
 const n=rngFor(s.court.id+':official-orientation:'+id)();
 return n<0.18?'male':n<0.45?'both':'female';
}
export function officialEncounter(s:GameState,rng=Math.random){
 if(s.terminal||s.crisis.active||s.pc.age<18)return;
 const candidates=s.courtOfficials.filter(o=>isServingOfficial(o)&&(o.lastSeenTurn===undefined||currentTurn(s)-o.lastSeenTurn>=1));
 if(!candidates.length||rng()>=0.52)return;
 const o=candidates[Math.floor(rng()*candidates.length)];
 o.met=true;o.temperament??=officialTemper(s,o.id);o.lastSeenTurn=currentTurn(s);
 return o;
}
export function officialFlirtBlock(s:GameState,id:string){
 const o=s.courtOfficials.find(o=>o.id===id);
 if(!o||o.deceased||!o.met||s.pc.age<18||o.age<18||s.terminal||s.crisis.active)return '尚不宜私下传情。';
 if(o.bond<450)return '往来尚浅，只宜先谈公务。';
 if(o.clanRel==='feud')return '旧怨未解，对方仍在防备。';
 if(actionOnCooldown(s,'official-flirt:'+id))return '近六旬已试探过心意。';
 return '';
}
export function flirtOfficial(s:GameState,id:string,rng=Math.random){
 const block=officialFlirtBlock(s,id);if(block)return block;
 const o=s.courtOfficials.find(o=>o.id===id)!;
 if(s.ap<1)return '本旬行动点不足。';
 s.ap--;lockAction(s,'official-flirt:'+id,6);
 const temper=officialTemper(s,id),orientation=officialOrientation(s,id);
 const matches=orientation==='both'||orientation===s.pc.gender;
 const trust=s.relationships[id]?.trust??0;
 const inner=s.life?.people[id]?.stats;
 const chance=matches?Math.max(3,Math.min(70,12+o.bond*0.035+s.pc.beauty*0.018-s.pc.suspicion*0.025+
   trust*2-((inner?.integrity??500)-500)*.025-(temper==='端方重诺'?32:temper==='谨慎守界'?20:0))):0;
 if(rng()*100<chance){
  o.bond=Math.min(1000,o.bond+16);
  const p=s.relationships[id]??={trust:0,stage:0,lastChapterTurn:-999};p.trust=Math.min(12,p.trust+1);
  applyFx(s,{suspicion:2});
  return '对方听懂了你的言外之意，稍作回应，仍提醒你公事须按原章办理。';
 }
 o.bond=Math.max(0,o.bond-(temper==='端方重诺'?24:10));applyFx(s,{suspicion:3});
 return temper==='端方重诺'?'对方退后半步，请你仍以公事相交。这一次试探伤了交情。':
  '对方没有接这份试探，礼貌转回公务。也许是心意不合，也许是此刻不愿。';
}
export function officialInvitation(s:GameState,id:string){
 const o=s.courtOfficials.find(o=>o.id===id),p=s.relationships[id];
 if(!o||o.deceased||!o.met||s.pc.age<18||o.age<18||s.crisis.active||s.terminal||p?.committed)return;
 const stage=p?.stage??0;
 const needs=relationshipNeeds(s,id,stage);
 if(needs.block)return;
 const orientation=officialOrientation(s,id);
 if(orientation!=='both'&&orientation!==s.pc.gender)return;
 const shift=s.court.identities?.[id]?needs.bond-([600,720,840][stage]??840):0;
 if(stage>=3||o.bond<Math.min(960,[650,790,920][stage]+shift)||(p?.trust??0)<[3,6,9][stage]||
  currentTurn(s)-(p?.lastChapterTurn??-999)<12)return;
 return {o,stage};
}
export function officialChapter(s:GameState,id:string):TheaterState|undefined{
 const next=officialInvitation(s,id);if(!next||s.ap<1||s.theaterOpen)return;
 s.ap--;const {o,stage}=next;
 const rows=[
  ['廊下两种笔迹','公牍上只能依礼落名。若有一封与你谈旧书的私信，你愿意收么？','只谈旧书，不替任何请托作保'],
  ['一席未散','今日意见与你相左，我也不想隐去。你若愿意，散席后仍可坐下来谈。','保留分歧，继续听彼此的真话'],
  ['名字与承诺','若你我都愿意，这份心意便留下。但我不会拿职权换亲近，也不求你为我冒险。','确认彼此心意，今后的差事照旧办理']
 ][stage];
 return {bgKey:'palace_hall',location:o.name+' · '+rows[0],event:'official_bond',npcId:id,eventId:String(stage),
  beats:[{speaker:o.name,sprite:o.sprite,text:rows[1]}],beatIdx:0,done:false,
  choices:[{label:rows[2],msg:''},{label:'珍惜这份往来，暂不答应更多',msg:''}]};
}
export function resolveOfficialChapter(s:GameState,index:number){
 const vn=s.vn,id=vn?.npcId;if(!id||vn.event!=='official_bond'||!vn.choices[index])return;
 const available=officialInvitation(s,id);if(!available||available.stage!==Number(vn.eventId))return;
 const p=s.relationships[id]??={trust:0,stage:0,lastChapterTurn:-999};
 p.lastChapterTurn=currentTurn(s);
 if(index===0){p.stage++;if(p.stage===3)p.committed=true;}
 return index===0?'你们将能做到的承诺说清，各自的职责仍在，日子也仍继续。':'对方收回多问的那句，往来仍有可自在说话的余地。';
}
export const OFFICIAL_MEETING_SCENES=adultEpisodes('off_su').concat(officialPrivateScenes);
