import { accessLine, accessTemperLine } from '@/data/imperialAccessLines';
import type { GameState, TheaterState } from '@/types/game';
import { emperorTemper, ensureEmperorBond, imperialContact, rememberImperial } from './emperorBond';
import { afterEffect } from './scores';
import { isActiveConsort } from './actionLimits';
import { dowagerAlive } from './worldIdentity';

export type AccessJob = 'copy'|'accounts'|'relief'|'rites';
export interface ImperialAccess {
  firstTurn:number;
  met:boolean;
  introductoryUsed:boolean;
  failures:number;
  feedback:string;
  lastTick:number;
  job?:{id:AccessJob;started:number;step:number;lastWork:number;quality:number};
  request?:{kind:'intro'|'duty'|'work'|'sponsor';ready:number;label:string;quality:number;roll:number};
  appointment?:{kind:'intro'|'duty'|'work'|'sponsor';label:string;expires?:number;quality:number};
  cooldowns:Record<string,number>;
  completed:Record<string,number>;
  encounterTurn?:number;
  encounterStep?:'asked'|'done';
  lead?:{turn:number;location:string};
}
const now=(s:GameState)=>((s.year-1)*12+s.month-1)*3+s.xun;
const clamp=(v:number,a:number,b:number)=>Math.max(a,Math.min(b,v));
export const ACCESS_JOBS:Record<AccessJob,{label:string;skill:'talent'|'cunning'|'health';need:number;focus:string[];text:string}>={
  copy:{label:'核抄典籍与回执',skill:'talent',need:140,focus:['learning','poetry','discretion'],text:'先对照原卷，再于下旬核齐出处与经手回执。'},
  accounts:{label:'核清冬炭与采买账目',skill:'cunning',need:160,focus:['accounts','evidence','decision'],text:'先列实领数，下旬再与库房原簿对照，不以克扣换省银。'},
  relief:{label:'协助药房与宫人善后',skill:'health',need:450,focus:['mercy','care','boundary'],text:'先按医嘱整理份例，下旬核对药物去向，不擅自进药。'},
  rites:{label:'协办节庆与礼单',skill:'talent',need:160,focus:['family','novelty','mood'],text:'先核来客与份例，下旬再查漏项，给经手人留出准备时辰。'}
};
function initial(s:GameState):ImperialAccess {
  const b=ensureEmperorBond(s);
  return {firstTurn:now(s),met:s.consort.audienceTurn>=0||s.consort.lastEmpMonth>-99||Object.keys(b.memories).length>0||
    !!s.relationships.emperor?.committed,introductoryUsed:false,failures:0,feedback:'',lastTick:now(s),cooldowns:{},completed:{}};
}
export function ensureImperialAccess(s:GameState) {
  return s.emp.access??=initial(s);
}
function read(s:GameState) {
  return s.emp.access??{firstTurn:now(s),met:false,introductoryUsed:false,failures:0,feedback:'',lastTick:now(s),cooldowns:{},completed:{}} as ImperialAccess;
}
function seeded(s:GameState,key:string) {
  let n=2166136261;for(const c of (s.court.id||s.pc.name)+':access:'+key)n=Math.imul(n^c.charCodeAt(0),16777619);
  return (n>>>0)/4294967296;
}
function effect(s:GameState,key:'favor'|'prestige'|'mood',points:number) {
  s.pc[key]=afterEffect(key,s.pc[key],points,false,s.pc.growthProgress??={});
}
function chronicle(s:GameState,text:string) {
  s.chronicles.unshift({date:s.era+s.year+'年·'+s.month+'月',title:'御前门路',detail:text});
}
export function imperialAccessBlock(s:GameState) {
  if(s.terminal||s.pc.health<=0||s.emp.deceased||s.emp.health<=0||s.pc.rankIdx>=8)return '此时不能办理御前来往。';
  if(s.crisis.active)return '待审期间须先应对当前案件。';
  if(s.pc.health<300||s.emp.health<300||s.playerPoison)return '身体不宜见人，手续与回话暂缓，已有召见会顺延。';
  if(s.pc.suspicion>=650)return '御前正在留意内外往来，先循例澄清旧疑，不宜另求荐见。';
  return '';
}
function occupied(s:GameState) {
  const a=read(s);return !!(a.job||a.request||a.appointment);
}
export function eligibleSponsors(s:GameState) {
  return s.npcs.filter(n=>{
    const trust=s.relationships[n.id]?.trust??0,inner=s.life.people[n.id]?.stats;
    if(!n.unlocked||n.deceased||n.hostility>=200||n.bond<500||trust<3)return false;
    if((s.emp.bond?.breaches??0)>=2||s.pc.suspicion>=450)return false;
    if((inner?.discretion??0)>=750&&(n.bond<650||trust<5))return false;
    if((inner?.integrity??0)>=750&&(s.pc.suspicion>=250||s.pc.prestige<100))return false;
    if(n.id==='dowager')return dowagerAlive(s);
    if(n.id==='queen')return s.queenState.holderNpcId==='queen'&&isActiveConsort(s,n);
    return n.id==='rom_concubine'&&isActiveConsort(s,n)||n.id==='lu';
  });
}
export function accessActionBlock(s:GameState,action:string,id?:string) {
  const block=imperialAccessBlock(s);if(block)return block;
  const a=read(s),t=now(s);
  if(action==='claim') {
    if(s.consort.audienceTurn===t)return '本旬已经递过牌，下旬再按召回话。';
    if(!a.appointment)return '尚未收到可赴的召见。';
    if(a.appointment.expires!==undefined&&a.appointment.expires<t)return '约定时辰已过，须另行争取机会。';
    return s.ap<1?'赴约需留一点行动。':'';
  }
  if(action==='cancel')return a.job?'':'眼下没有待办的差事。';
  if(s.ap<1)return '需留一点行动办理。';
  if(action==='work') {
    const job=a.job;if(!job)return '先领一件力所能及的差事。';
    if(job.lastWork>=t)return '本旬刚核过一边，下旬再办另一边。';
    const cfg=ACCESS_JOBS[job.id];return s.pc[cfg.skill]<cfg.need?'眼下身体或能力不宜办这件事。':'';
  }
  if(action==='listen')return (a.cooldowns.listen??0)>t?'前次才听过风声，三旬后再问。':'';
  if(occupied(s))return '先办完手里的差事、等回话或赴已有的召见，不重复递呈。';
  if((a.cooldowns[action]??0)>t)return '前次的事才有回话，过些时日再提。';
  if(action==='intro') {
    if(a.met||a.introductoryUsed||s.pc.rankIdx>2||s.pc.favor>=250)return '例见供尚未正式相识的低位新人办理。';
    return t-a.firstTurn<1?'先安顿一旬，下旬可向礼房报入宫名册。':'';
  }
  if(action==='job') {
    if(s.pc.rankIdx>3&&s.pc.favor>=300)return '这些入门差事留给尚未被御前注意的人。';
    const cfg=ACCESS_JOBS[id as AccessJob];if(!cfg)return '请选择一件差事。';
    if((a.completed['job:'+s.year]??0)>=2)return '本年已办两次御前入门差事，仍可走正常奏对与共事。';
    return s.pc[cfg.skill]<cfg.need?'此差事所需能力尚不足，可选另一件或先修习。':'';
  }
  if(action==='submit') {
    if(!['poem','proposal','craft'].includes(id??''))return '请选择递呈的作品。';
    if(s.pc.silver<15)return '誊清与材料需银15两。';
    const skill=id==='proposal'?s.pc.cunning:s.pc.talent;
    return skill<220?'递呈至少需对应才艺或心计220，可先修习或从入门差事开始。':'';
  }
  if(action==='sponsor')return eligibleSponsors(s).some(n=>n.id===id)?'':'引荐者须已相识、交情500、共事信任达到一定程度且没有明显过节，并有御前递话的身份。';
  return '此门路眼下不可办理。';
}
export function handleAccessAction(s:GameState,action:string,id?:string) {
  const a=ensureImperialAccess(s),block=accessActionBlock(s,action,id);if(block)return block;
  const t=now(s);
  if(action==='cancel'){a.job=undefined;a.cooldowns.job=t+3;return '差事已交还管事，没有谎报完成。三旬后可再领。';}
  if(action==='work') {
    s.ap--;const j=a.job!;j.lastWork=t;j.step++;
    const cfg=ACCESS_JOBS[j.id],suited=cfg.focus.includes(emperorTemper(s).focus);
    j.quality=clamp((s.pc[cfg.skill]-cfg.need)/5+(suited?25:0)+45,30,95);
    if(j.step<2)return '原卷已核过一边，下旬再核另一边。';
    a.completed['job:'+s.year]=(a.completed['job:'+s.year]??0)+1;
    a.request={kind:'duty',ready:t+2,label:cfg.label,quality:j.quality,roll:seeded(s,'job:'+t)};
    a.job=undefined;a.cooldowns.job=t+18;return '差事已交管事核验。两旬后有回话，只有实绩受到关注才会安排当面回报。';
  }
  s.ap--;
  if(action==='intro') {
    a.request={kind:'intro',ready:t+2,label:'新人入宫例见',quality:0,roll:0};
    return '礼房已收名册，两旬后安排正式见礼。可能只是简短问话，不保证获宠或留宿。';
  }
  if(action==='job') {
    a.job={id:id as AccessJob,started:t,step:0,lastWork:t-1,quality:0};
    return '管事将原簿与回执交给你。分两旬核办，办完后再等御前回话。';
  }
  if(action==='submit') {
    const skill=id==='proposal'?s.pc.cunning:s.pc.talent,focus=emperorTemper(s).focus;
    const suited=id==='poem'?['poetry','learning'].includes(focus):id==='proposal'?['accounts','decision','evidence','mercy'].includes(focus):['novelty','family','care'].includes(focus);
    s.pc.silver-=15;
    a.request={kind:'work',ready:t+3,label:id==='poem'?'诗画与经义':id==='proposal'?'一页务实策论':'亲制小物与工艺说明',quality:clamp(30+skill*.055+(suited?22:0),25,90),roll:seeded(s,'work:'+t+':'+id)};
    a.cooldowns.submit=t+18;
    return '作品已誊清递呈。三旬后听批复，可能退回、批注、获赏或获召，不能代替通传。';
  }
  if(action==='sponsor') {
    const n=eligibleSponsors(s).find(n=>n.id===id)!;
    n.bond=Math.max(0,n.bond-15);
    a.request={kind:'sponsor',ready:t+3,label:n.name+'代为递名',quality:clamp(35+n.bond*.04-s.pc.suspicion*.025,20,80),roll:seeded(s,'sponsor:'+n.id+':'+t)};
    a.cooldowns.sponsor=t+36;
    return n.name+'愿意以旧日情面转呈姓名，也说明不能担保皇帝召见。三旬后听回话。';
  }
  if(action==='listen') {
    const routes:Record<string,string>={learning:'loc_observatory',poetry:'loc_garden',novelty:'loc_teahouse',family:dowagerAlive(s)?'loc_dowager':'loc_garden',care:'loc_hospital',accounts:'loc_queen'};
    a.lead={turn:t,location:routes[emperorTemper(s).focus]??'loc_garden'};a.cooldowns.listen=t+3;
    return '听到的是公开活动的惯例，不是皇帝眼下的行踪。可按线索探访，不保证遇驾。';
  }
  return '';
}
export function accessPanel(s:GameState) {
  const a=read(s),t=now(s),global=imperialAccessBlock(s);
  const skillNames={talent:'才艺',cunning:'心计',health:'体质'};
  const places:Record<string,string>={loc_observatory:'观星台',loc_garden:'御花园',loc_teahouse:'茶楼',loc_dowager:'慈宁宫',loc_hospital:'太医院',loc_queen:'凤仪宫'};
  const lead=a.lead&&t-a.lead.turn<3?'听来的惯例是，圣上偶尔会留意'+places[a.lead.location]+'的公开事务。此为惯例，不代表此刻就在。':'';
  const status=a.job?'手头差事 · '+ACCESS_JOBS[a.job.id].label+'，已核'+a.job.step+'/2边。':
    a.request?'已递呈 · '+a.request.label+'，'+Math.max(0,a.request.ready-t)+'旬后听回话。':
    a.appointment?'已获安排 · '+a.appointment.label+(a.appointment.expires!==undefined?'，请在'+Math.max(0,a.appointment.expires-t)+'旬内赴约。':'，可依身体与政务情况赴礼。'):
    '低位也能靠例见、实绩与作品获得关注，见面不等于留宿。';
  return {status,feedback:a.feedback,lead,block:global,appointment:a.appointment,
    introBlock:accessActionBlock(s,'intro'),workBlock:accessActionBlock(s,'work'),job:!!a.job,
    cancelBlock:accessActionBlock(s,'cancel'),claimBlock:accessActionBlock(s,'claim'),
    jobs:Object.entries(ACCESS_JOBS).map(([id,cfg])=>({id,label:cfg.label,description:cfg.text,need:skillNames[cfg.skill]+'≥'+cfg.need,block:accessActionBlock(s,'job',id)})),
    submissions:[['poem','诗画与经义'],['proposal','务实策论'],['craft','亲制小物']].map(([id,label])=>({id,label,block:accessActionBlock(s,'submit',id)})),
    sponsors:eligibleSponsors(s).map(n=>({id:n.id,name:n.name,block:accessActionBlock(s,'sponsor',n.id)})),
    listenBlock:accessActionBlock(s,'listen')};
}
export function tickImperialAccess(s:GameState) {
  const a=ensureImperialAccess(s),t=now(s),messages:string[]=[];
  if(a.lastTick===t)return messages;
  const elapsed=Math.max(0,t-a.lastTick);a.lastTick=t;
  if(s.emp.deceased||s.pc.rankIdx>=8||s.terminal){
    a.request=undefined;a.job=undefined;a.appointment=undefined;return messages;
  }
  if(s.pc.health<300||s.emp.health<300||s.crisis.active||s.playerPoison) {
    if(a.request)a.request.ready+=elapsed;
    if(a.appointment?.expires!==undefined)a.appointment.expires+=elapsed;
    return messages;
  }
  if(a.appointment?.expires!==undefined&&a.appointment.expires<t){
    a.appointment=undefined;a.feedback='未在约定时辰赴见，御前已另作安排。可稍后再循其他门路争取。';messages.push(a.feedback);
  }
  if(!a.request||a.request.ready>t||a.appointment)return messages;
  const r=a.request;a.request=undefined;
  if(r.kind==='intro'&&a.met){a.feedback='已正式见过御前，礼房撤去重复例见，不再另耗一次见礼。';return [a.feedback];}
  // The first formal greeting is stable. Work and referrals are considered, not guarantees.
  const accepted=r.kind==='intro'||r.roll<r.quality/100;
  if(accepted){
    a.appointment={kind:r.kind,label:r.label,quality:r.quality,expires:r.kind==='intro'?undefined:t+6};
    a.feedback=r.kind==='intro'?'礼房传来入宫例见安排。只是正式见礼，不保证独处、获宠或召幸。':'御前愿听「'+r.label+'」的当面回话，请在六旬内赴养心殿。';
  } else if(r.kind==='duty'){
    effect(s,'prestige',2);s.pc.silver+=8;a.feedback='管事验收了差事，赏银8两。御前没有另召回话，实绩仍已记下。';
  } else if(r.kind==='work'){
    if(r.quality>=60){effect(s,'prestige',1);a.feedback='作品获了批注，未另召见。可继续修习，等有新意再呈。';}
    else a.feedback='作品原样退回，御前眼下未留意此题。先看性格与时务，再决定下回呈什么。';
  } else a.feedback='引荐者已转呈姓名，御前暂未安排召见。这不代表对方失信，也不保证下一次能见。';
  a.feedback+=accessTemperLine(s);
  chronicle(s,a.feedback);messages.push(a.feedback);return messages;
}
export function noteImperialAudience(s:GameState) {
  const a=ensureImperialAccess(s);a.met=true;a.failures=0;
  if(a.request?.kind==='intro')a.request=undefined;
  if(a.appointment?.kind==='intro')a.appointment=undefined;
}
export function noteAudienceFailure(s:GameState) {
  const a=ensureImperialAccess(s);a.failures++;
  a.feedback=s.emp.health<450?'太医嘱咐短见少言，御前暂停闲叙。先安顿自己，也可准备作品或办差。':
    s.pc.suspicion>=450?'递牌未获通传，值事提醒先核清往来疑处，不宜反复请托。':
    a.failures>=2?accessLine(s,'repeated'):accessLine(s,'waiting');
  return a.feedback;
}
export function claimImperialAppointment(s:GameState) {
  const a=ensureImperialAccess(s),block=accessActionBlock(s,'claim');if(block)return {block};
  const appointment=a.appointment!;a.appointment=undefined;
  s.ap--;s.consort.audienceTurn=now(s);a.met=true;a.failures=0;imperialContact(s);
  if(appointment.kind==='intro') {
    a.introductoryUsed=true;s.consort.audienceResolvedTurn=now(s);
    return {vn:entryScene(s,'intro',accessLine(s,'intro')+accessTemperLine(s))};
  }
  if(appointment.kind==='duty')rememberImperial(s,'access:duty:'+s.year,'service');
  effect(s,'favor',appointment.kind==='duty'?4:2);
  return {audience:true,message:'御前让你就「'+appointment.label+'」简明回话。'};
}
function entryScene(s:GameState,id:string,text:string):TheaterState {
  return {bgKey:'palace_hall',location:id==='intro'?'入宫例见 · 依礼问话':'回廊遇驾 · 一面之缘',event:'imperial_entry',eventId:id,npcId:'emperor',
    beats:[{speaker:s.emp.name,sprite:'emperor',text}],beatIdx:0,done:false,
    choices:[{label:'照实说一件正在做的小事，不急着求赏',msg:''},{label:'借机夸耀才情，要求立刻单独召见',msg:''},{label:'依礼告退，不强求多留',msg:''}]};
}
export function initialImperialEncounter(s:GameState) {
  const a=ensureImperialAccess(s);
  if(s.pc.favor>=200||s.emp.deceased||s.emp.health<300||s.pc.health<=0||s.pc.rankIdx>=8||s.crisis.active||s.terminal||
    (a.cooldowns.encounter??-1)>now(s))return;
  a.encounterTurn=now(s);a.encounterStep='asked';a.cooldowns.encounter=now(s)+9;
  return entryScene(s,'encounter',accessLine(s,'encounter')+accessTemperLine(s));
}
export function decideImperialEntry(s:GameState,index:number) {
  const vn=s.vn,a=ensureImperialAccess(s);
  if(vn?.event!=='imperial_entry'||!Number.isInteger(index)||!vn.choices[index]||s.terminal||s.crisis.active||s.emp.deceased)return;
  if(vn.eventId==='done')return {done:true};
  if(s.pc.health<=0||s.emp.health<=0||s.pc.rankIdx>=8)return;
  if(vn.eventId==='intro'&&(!a.introductoryUsed||a.completed['entry:intro'])||vn.eventId==='encounter'&&(a.encounterTurn!==now(s)||a.encounterStep!=='asked'))return;
  a.encounterStep='done';a.met=true;imperialContact(s);
  const key='entry:'+vn.eventId;
  const first=!a.completed[key];a.completed[key]=1;
  if(index===0&&first)effect(s,'favor',3);
  if(index===1){effect(s,'favor',-2);s.pc.suspicion=Math.min(1000,s.pc.suspicion+10);}
  const text=index===0?'他听完那件小事，让值事记下。没有立刻留宿或许诺，但这次见面不再只是一个模糊的名字。':
    index===1?'他没有答应单独召见，只提醒你先将眼前的小事办好。':'你没有强留，随侍按礼引你退下。往后仍可凭实绩争取机会。';
  chronicle(s,text);
  return {vn:{...vn,eventId:'done',beats:[{speaker:'旁白',sprite:'emperor',text}],beatIdx:0,choices:[{label:'依礼告退',msg:''}]} as TheaterState};
}
