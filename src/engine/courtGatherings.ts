import type { GameState, TheaterState } from '@/types/game';
import { MAP_LOCATIONS } from '@/data/map';
import { consortEnsembles } from '@/data/courtEnsembleEpisodes';
import { attendantEnsembles, palaceDailyEpisodes } from '@/data/palaceDailyEpisodes';
import { actionOnCooldown, currentTurn, isActiveConsort, lockAction } from './actionLimits';
import { afterEffect } from './scores';
import { applyFx } from './formulas';
import { drawDialogue } from './dialogue';
import { disposition } from './lifeReactions';

export type GatheringKind='consorts'|'attendants'|'daily';
export const gatheringCatalogs={consorts:consortEnsembles,attendants:attendantEnsembles,daily:palaceDailyEpisodes};

function people(s:GameState,kind:GatheringKind,location:string,sub?:number){
  if(kind==='daily')return [];
  if(kind==='attendants') {
    const staff=s.palaceServants.filter(p=>!p.deceased&&(location==='loc_eunuch'||
      location==='loc_emperor'&&['ps_lidequan','ps_zhanggong'].includes(p.id)||
      location==='loc_queen'&&['ps_cuiwei','ps_zhougugu'].includes(p.id)||
      location==='loc_dowager'&&p.id==='ps_guimomo'));
    const own=location==='loc_home'?s.servants.filter(p=>!p.deceased):location==='loc_eunuch'?s.servants.filter(p=>!p.deceased&&p.id!=='s1'):[];
    return [...staff,...own];
  }
  return s.npcs.filter(n=>isActiveConsort(s,n)&&(
    s.court.actors[n.id]?s.court.schedule.some(i=>i.actor===n.id&&i.location===location&&i.turn===currentTurn(s)&&
      (sub===undefined||i.sub===sub)&&i.status!=='stopped'):n.loc===location));
}
function episodeFits(s:GameState,kind:GatheringKind,index:number,location:string){
  if(kind==='consorts'){
    if([0,21,25].includes(index)&&![10,11,12,1,2].includes(s.month))return false;
    if([3,24].includes(index)&&!s.consort.tabletId)return false;
    return ['loc_garden','loc_concubines','loc_queen','loc_dowager','loc_eunuch','loc_emperor','loc_hospital'].includes(location);
  }
  if(kind==='attendants')return location==='loc_eunuch'||location==='loc_emperor'||location==='loc_queen'||location==='loc_home'||location==='loc_dowager';
  if(index===0)return location==='loc_garden'&&s.month>=5&&s.month<=9;
  if(index===3)return [11,12,1,2].includes(s.month);
  if(index===5||index===9||index===18)return location==='loc_garden';
  if(index===6)return location==='loc_hospital';
  if(index===7||index===15)return [1,2,12].includes(s.month);
  if(index===8)return location==='loc_dowager'||location==='loc_garden';
  if(index===11)return s.month>=3&&s.month<=7;
  return MAP_LOCATIONS.some(p=>p.id===location&&p.zone==='inner');
}
function catalogId(kind:GatheringKind,id:number,cast:string[]){return 'gather:'+kind+':'+id+':'+[...cast].sort().join(',');}
function render(text:string,s:GameState,cast:string[]){
  const name=(id:string)=>s.npcs.find(n=>n.id===id)?.name??s.palaceServants.find(n=>n.id===id)?.name??s.servants.find(n=>n.id===id)?.name??'当差的人';
  return text.replaceAll('{a}',name(cast[0])).replaceAll('{b}',name(cast[1]));
}

export function gatheringOptions(s:GameState,location:string,sub?:number){
  if(s.terminal||s.crisis.active||s.theaterOpen)return [];
  const options:{kind:GatheringKind;index:number;cast:string[];title:string;resume:boolean}[]=[];
  for(const kind of ['consorts','attendants','daily'] as const){
    const present=people(s,kind,location,sub);
    if(kind!=='daily'&&present.length<2)continue;
    const offset=present.length?currentTurn(s)%present.length:0;
    const cast=present.length?[present[offset].id,present[(offset+1)%present.length].id]:[];
    gatheringCatalogs[kind].forEach((scene,index)=>{
      const old=s.storyHistory[catalogId(kind,index,cast)];
      if(old?.result==='pending'){options.push({kind,index,cast,title:scene.title,resume:true});return;}
      if(old||actionOnCooldown(s,'gatherings')||actionOnCooldown(s,'gathering:'+kind)||!episodeFits(s,kind,index,location))return;
      options.push({kind,index,cast,title:scene.title,resume:false});
    });
  }
  return options;
}

export function startGathering(s:GameState,location:string,sub?:number,rng=Math.random,guaranteed=false,alreadyPaid=false):TheaterState|undefined{
  const options=gatheringOptions(s,location,sub);
  if(!options.length)return;
  const pending=options.find(o=>o.resume);
  if(!pending&&(!guaranteed&&rng()>=0.30||!alreadyPaid&&s.ap<1))return;
  const eligible=options.filter(o=>o.kind!=='daily');
  const pool=eligible.length&&rng()<0.7?eligible:options;
  const chosen=pending??pool[Math.min(pool.length-1,Math.floor(rng()*pool.length))]??options[0];
  // 日常剧场有全局冷却，玩家主动探索才耗一点。
  if(!chosen.resume){
    if(!alreadyPaid)s.ap--;lockAction(s,'gatherings',4);lockAction(s,'gathering:'+chosen.kind,9);
    s.storyHistory[catalogId(chosen.kind,chosen.index,chosen.cast)]={result:'pending',turn:currentTurn(s)};
  }
  return gatheringScene(s,chosen.kind,chosen.index,chosen.cast,location,false);
}

function gatheringScene(s:GameState,kind:GatheringKind,index:number,cast:string[],location:string,second:boolean):TheaterState{
  const scene=gatheringCatalogs[kind][index];
  const members=cast.map(id=>s.npcs.find(n=>n.id===id)??s.palaceServants.find(n=>n.id===id)??s.servants.find(n=>n.id===id)).filter(Boolean);
  const person=members[0];
  const hostile=kind==='consorts'&&members.some(n=>n&&'hostility'in n&&n.hostility>=420);
  const line=hostile?'两人都戒备着，连你站在哪一侧也有人留意。':kind==='consorts'?'两边都愿意说话，只是各自先顾着自己宫里的人。':kind==='attendants'?'值房里的人压低声音，谁也不想再替别人白担一次错。':'院中照常有人往来，这件小事却已误了半日。';
  return {bgKey:MAP_LOCATIONS.find(p=>p.id===location)?.bg??'submap_palace',location:scene.title,event:'gathering',
    gathering:{kind,index,cast,location,step:second?1:0},cast:members.map(n=>({name:n!.name,sprite:n!.sprite})),
    beats:[{speaker:second?person?.name??'值房管事':'旁白',sprite:person?.sprite??'maid_qingdai',
      text:render(second?line+'\n'+scene.ask:scene.problem,s,cast)}],beatIdx:0,done:false,
    choices:second?[{label:scene.careful+'（办差银25）',msg:''},{label:scene.bold,msg:''},{label:'只说明亲眼所见，暂不替任何一边作主',msg:''}]:
      [{label:'停步听清来龙去脉',msg:''},{label:'此时不便介入，依礼退开',msg:''}]};
}

export function decideGathering(s:GameState,index:number):{vn?:TheaterState;message?:string}{
  const vn=s.vn,g=vn?.gathering;
  if(!g||vn?.event!=='gathering'||s.terminal||s.crisis.active||!Number.isInteger(index)||!vn.choices[index])return {};
  const key=catalogId(g.kind,g.index,g.cast),scene=gatheringCatalogs[g.kind][g.index];
  if(!scene||s.storyHistory[key]?.result!=='pending')return {};
  if(g.kind==='consorts'&&g.cast.some(id=>!s.npcs.some(n=>n.id===id&&isActiveConsort(s,n))))return {};
  if(g.step===0&&index===0)return {vn:gatheringScene(s,g.kind,g.index,g.cast,g.location,true)};
  const choice=g.step===0||index===2?'withdraw':index===0?'careful':'bold';
  if(choice==='careful'&&s.pc.silver<25)return {message:'办差须二十五两，也可以只说明见闻。'};
  s.storyHistory[key]={result:choice,turn:currentTurn(s)};
  if(choice==='careful')applyFx(s,{silver:-25,prestige:3,popularity:2,cunning:2});
  if(choice==='bold')applyFx(s,{family:4,ruthless:2,suspicion:4});
  for(const [i,id]of g.cast.entries()){
    const npc=s.npcs.find(n=>n.id===id);
    if(npc){
      const agreeable=choice==='careful'||choice==='bold'&&i===0&&['pragmatic','proud'].includes(disposition(s,id));
      npc.bond=afterEffect('bond',npc.bond,agreeable?3:choice==='bold'?-2:0);
      if(choice==='bold'&&!agreeable){npc.hostility=afterEffect('hostility',npc.hostility,6);if(npc.hostility>=420)npc.allied=false;}
      s.storyHistory['gossip:'+id]={result:scene.title+'|'+choice,turn:currentTurn(s)};
    }
  }
  if(g.kind==='consorts'&&g.cast.length===2&&choice!=='withdraw'){
    const [a,b]=g.cast;
    const actorA=s.court.actors[a],actorB=s.court.actors[b];
    if(actorA)actorA.allies[b]=Math.max(0,Math.min(100,(actorA.allies[b]??25)+(choice==='careful'?6:-12)));
    if(actorB)actorB.allies[a]=Math.max(0,Math.min(100,(actorB.allies[a]??25)+(choice==='careful'?6:-12)));
  }
  const text=render(choice==='careful'?scene.good:choice==='bold'?scene.risky:'你没有替他们作主，只把亲眼看见的原样说明。',s,g.cast);
  s.chronicles.unshift({date:s.era+s.year+'年·'+s.month+'月',title:scene.title,detail:text});
  return {vn:{...vn,event:undefined,gathering:undefined,beatIdx:0,choices:[],beats:[{speaker:'旁白',sprite:vn.beats[0].sprite,text}]}};
}

export function courtAmbient(s:GameState,location:string,rng=Math.random){
  if(actionOnCooldown(s,'court-ambient:'+location))return;
  lockAction(s,'court-ambient:'+location,3);
  const place=MAP_LOCATIONS.find(p=>p.id===location);
  if(!place)return;
  const seasonal=s.month<4?'檐下刚换了防风的帘。':s.month<7?'值房把热水移到了阴处。':s.month<10?'宫道上有人扫去新落的叶。':'守门的人轮着捧一只旧手炉。';
  const lines=[seasonal+'一名宫人停下手里的活，向你见礼。',seasonal+'不远处有人对着领条重新数了一遍。',
    seasonal+'新来的小宫人问了三次路，才向偏廊走去。',seasonal+'两位旧识打了个眼色，仍各自去当差。'];
  return drawDialogue(s,'ambient:'+location,lines,rng);
}
