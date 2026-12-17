import type { GameState, TheaterState } from '@/types/game';
import { currentTurn,actionOnCooldown,lockAction } from './actionLimits';
import { applyFx } from './formulas';
import { hasSafeOuterPass } from './outerAccess';
import { rngFor } from './courtPlan';
import { healthCeiling, isLiving, initializeVitalBodies, setVitalHealth as setHealth, vitalAge, vitalHealth, vitalId, vitalRefs } from './vitals';
import { canBackCourt } from './officialStatus';

export interface VitalRecord { illness:number; frailty:number; lastTurn:number; warned:boolean; }
export interface MortalPlot { kind:'separate'|'regicide'; stage:number; due:number; progress:number; evidence:number; backers?:string[]; status:'active'|'stopped'|'completed'; }
export interface LifeCycle { records:Record<string,VitalRecord>; lastTurn:number; supporting?:Record<string,{id:string;name:string;age:number;health:number;deceased?:boolean}>; plot?:MortalPlot; successionPending?:boolean; }

export function lifeCycle(s:GameState):LifeCycle {return s.lifeCycle??={records:{},lastTurn:-1};}
export function living(s:GameState,id:string){return isLiving(s,id);}
export function lifeLog(s:GameState,title:string,detail:string){
 s.chronicles.unshift({date:s.era+s.year+'年·'+s.month+'月',title,detail});
}
export function progressLife(s:GameState){
 const world=lifeCycle(s),now=currentTurn(s);if(world.lastTurn>=now||s.terminal)return;
 world.lastTurn=now;
 initializeVitalBodies(s);
 for(const staff of [...s.palaceServants,...s.servants]){
  staff.age??=vitalRefs(s,staff.id).find(p=>p.age!==undefined)?.age??(staff.id.includes('momo')?58:30);
  staff.health??=780;
 }
 const ids=new Set(['pc','emperor',...[...s.npcs,...s.palaceServants,...s.servants,...s.courtOfficials,...s.children,...s.otherHeirs,...Object.values(world.supporting??{})].map(n=>vitalId(s,n.id))]);
 // Migrate existing alias disease records before advancing; never tick one body twice.
 for(const [id,r] of Object.entries(world.records)){
  const key=vitalId(s,id);if(key===id)continue;
  const target=world.records[key];
  world.records[key]=target?{...target,illness:target.illness===-1||r.illness===-1?-1:Math.max(target.illness,r.illness),frailty:Math.max(target.frailty,r.frailty)}:r;
  delete world.records[id];
 }
 const persons=[...ids].map(id=>({id,age:vitalAge(s,id),health:vitalHealth(s,id)}));
 for(const p of persons){
  const r=world.records[p.id]??={illness:0,frailty:0,lastTurn:now,warned:false};
  if(!isLiving(s,p.id)&&p.id!=='pc'){
   if(p.id==='emperor'&&!s.emp.deceased){s.emp.deceased=true;world.successionPending=true;s.consort.summoned=false;s.consort.tabletId='';lifeLog(s,'大行皇帝','御前传来丧讯，新旧交接须经礼官议定。');}
   r.illness=-1;setHealth(s,p.id,0);for(const ref of vitalRefs(s,p.id))ref.deceased=true;
   if(s.court.actors[p.id])s.court.actors[p.id].status='dead';
   continue;
  }
  if(p.id==='pc'&&s.playerPoison)continue;
  const rng=rngFor(s.court.id+':vital:'+p.id+':'+now);
  if(now%3===0&&p.age>=50)r.frailty=Math.min(950,r.frailty+Math.max(1,Math.floor((p.age-45)/6)));
  if(p.health>0&&!r.illness&&now%3===0&&rng()<Math.min(.10,.005+(p.age>=60?.014:0)+(p.age<5?.008:0)+r.frailty*.00003)){
   r.illness=1;r.lastTurn=now;
   lifeLog(s,'病讯',personName(s,p.id)+'近日身体不适。可在太医院诊治；重病会先有病讯，仍有时间照料。');
  }
  if(r.illness>0&&now-r.lastTurn>=6){
   r.lastTurn=now;
   if(rng()<Math.max(.15,.68-r.frailty*.0005)){r.illness=Math.max(0,r.illness-1);}
   else r.illness++;
   if(r.illness>=3&&!r.warned){r.warned=true;lifeLog(s,'病势转重',personName(s,p.id)+'久病未愈，宜尽快请医。病势并非只看外表气色。');}
  }
  const ageWear=p.age>=50&&now%3===0?Math.max(1,Math.floor((p.age-45)/8)):0;
  const loss=r.illness>=3?18:r.illness===2?8:r.illness===1?3:0;
  let health=p.health-loss-ageWear;
  if(p.health>0&&!r.illness&&p.id!=='pc')health=Math.min(900,health+2);
  health=Math.min(health,healthCeiling(s,p.id));
  setHealth(s,p.id,Math.max(0,health));
  if(health<=0){
   if(p.id==='pc')continue;
   r.illness=-1;
   if(p.id==='emperor'){s.emp.deceased=true;world.successionPending=true;s.consort.summoned=false;s.consort.tabletId='';}
   for(const ref of vitalRefs(s,p.id))ref.deceased=true;
   const npc=s.npcs.find(n=>n.id===p.id);if(npc)npc.unlocked=true;
   const actor=s.court.actors[p.id];if(actor)actor.status='dead';
   const staff=[...s.palaceServants,...s.servants].find(n=>n.id===p.id);if(staff)staff.deceased=true;
   const official=s.courtOfficials.find(n=>n.id===p.id);if(official)official.deceased=true;
   const heir=[...s.children,...s.otherHeirs].find(n=>n.id===p.id);if(heir)heir.deceased=true;
   if(s.queenState.holderNpcId===p.id){
    if(npc)npc.title='故后（已故）';
    s.queenState={status:'vacant',holderNpcId:'',holderName:'中宫空悬',vacantMonths:0};
   }
   lifeLog(s,p.id==='emperor'?'大行皇帝':'讣闻',personName(s,p.id)+'病势终未挽回，宫中已记入丧簿。故人留下的约定仍在，往后却不能再赴旧约。');
  }
 }
 progressMortalPlot(s);
}
function personName(s:GameState,id:string){
 return id==='pc'?s.pc.name:id==='emperor'?s.emp.name:s.npcs.find(n=>n.id===id)?.name??
 s.courtOfficials.find(n=>n.id===id)?.name??s.palaceServants.find(n=>n.id===id)?.name??s.servants.find(n=>n.id===id)?.name??[...s.children,...s.otherHeirs].find(n=>n.id===id)?.name??s.lifeCycle?.supporting?.[id]?.name??'宫中故人';
}
export function treatIllness(s:GameState,id:string){
 const original=id;
 id=vitalId(s,id);
 if(id!==original&&s.lifeCycle?.records[original]&&!s.lifeCycle.records[id]){
  s.lifeCycle.records[id]=s.lifeCycle.records[original];delete s.lifeCycle.records[original];
 }
 const r=lifeCycle(s).records[id];
 if(!r||r.illness<=0||!isLiving(s,id)||s.terminal||s.crisis.active)return '眼下没有可诊治的病症。';
 if(s.tab!=='room'||s.activeRoom!=='hospital')return '请先赴太医院。';
 if(actionOnCooldown(s,'medical:'+id))return '这次治疗尚须时间起效。';
 if(s.ap<1||s.pc.silver<40)return '诊治须一行动点、四十两。';
 s.ap--;s.pc.silver-=40;lockAction(s,'medical:'+id,3);
 r.illness=Math.max(0,r.illness-2);r.lastTurn=currentTurn(s);
 if(!r.illness)r.warned=false;
 const health=id==='pc'?s.pc.health:id==='emperor'?s.emp.health:
  s.court.actors[id]?.profile.health??[...s.courtOfficials,...s.children,...s.otherHeirs,...s.npcs,...s.palaceServants,...s.servants].find(n=>n.id===id)?.health??700;
 setHealth(s,id,Math.min(1000,health+80));lifeLog(s,'诊治',personName(s,id)+'经太医院诊治，病势已稳。年岁带来的衰弱仍须长期调养。');
 return '已按病势诊治，须等下次复诊，不可一日连服多剂。';
}
export function medicalPatients(s:GameState){
 return Object.entries(lifeCycle(s).records).filter(([id,r])=>r.illness>0&&isLiving(s,id)).filter(([id])=>id==='pc'||id==='emperor'||!!s.lifeCycle?.supporting?.[id]&&!!s.life?.people[id]?.met||
  s.npcs.some(n=>n.id===id&&n.unlocked)||s.courtOfficials.some(n=>n.id===id)||s.palaceServants.some(n=>n.id===id)||s.servants.some(n=>n.id===id)||s.children.some(n=>n.id===id)||s.otherHeirs.some(n=>n.id===id))
  .map(([id,r])=>({id,name:personName(s,id),condition:r.illness>=3?'病重':r.illness===2?'病势反复':'初病'}));
}
export function considerSeparation(s:GameState){
 const w=lifeCycle(s);
 if(w.plot?.status==='active'||s.pc.gender!=='female'||s.pc.rankIdx>=8||s.emp.deceased||s.year<5||
  !s.children.some(c=>!c.deceased&&c.age<1)||s.pc.suspicion<780||s.pc.family<650||
  s.pc.favor>450||!['emp_suspicious','emp_disguised','emp_fierce'].includes(s.emp.persId)||
  actionOnCooldown(s,'separation-plot'))return;
 w.plot={kind:'separate',stage:0,due:currentTurn(s)+6,progress:0,evidence:0,status:'active'};
 lockAction(s,'separation-plot',108);
 lifeLog(s,'乳母与脉案异动','皇嗣的移养名册突然另备一份，旧脉案也被索走。青黛请你留意御前风声，可赴太医院保全脉案，也可联络旧交，不宜视作寻常恩典。');
}
function progressMortalPlot(s:GameState){
 const p=lifeCycle(s).plot;if(!p||p.status!=='active'||currentTurn(s)<p.due)return;
 p.stage++;p.due=currentTurn(s)+6;
 if(p.kind==='regicide'){
  if(p.progress<2||s.crisis.active||s.courtOfficials.filter(o=>canBackCourt(o)&&o.bond>=750).length<2||s.pc.cunning<850){p.status='stopped';lifeLog(s,'御药案熔断','前置门路已断，旧计划无法继续，御前却仍会留意相关往来。');return;}
  if(p.stage>=3){s.emp.health=0;p.status='completed';s.emp.deceased=true;lifeCycle(s).successionPending=true;
   lifeLog(s,'大行皇帝','御前久病骤变，宫门已封。旧案并不会因驾崩消失，继位者仍将面对未结的脉案。');s.pc.suspicion=Math.min(1000,s.pc.suspicion+180);}
  else lifeLog(s,'御药案暗流','计划已进入下一段。可随时收手，但已经留下的往来记录不会随之消失。');
 }else{
  if((p.evidence>=1&&p.progress>=1)||p.progress>=2){p.status='stopped';lifeLog(s,'母子同保','脉案、目证与保结相互印证，移养与赐药的原议被搁下。孩子并非抵押，你也不必以一命换一命。');return;}
  if(p.stage===1)lifeLog(s,'御前议移养','名册已递至御前，仍有数旬可保全脉案、请人作保，或赴西华门求生路。');
  if(p.stage>=2){
   s.pc.health=Math.max(0,s.pc.health-450);p.due=currentTurn(s)+3;
   lifeLog(s,'赐药生疑','一碗与原方不同的药送到了翠微宫。旧疾转重，太医院尚来得及施救，也可用已掌握的把柄阻断此案。');
   if(p.stage>=3||s.pc.health<=0){s.pc.health=0;p.status='completed';}
  }
 }
}
export function mortalPlanBlock(s:GameState){
 if(s.terminal||s.crisis.active||s.emp.deceased)return '此刻无法筹划御药案。';
 if(s.pc.rankIdx>=8)return '已为先朝尊长，不再循内廷药路谋局。';
 if(s.year<6||s.pc.rankIdx<4||s.pc.cunning<850||s.pc.ruthless<750)return '须第六年起、妃位、心计850与狠辣750。';
 if(!s.coup.empWeakened||s.pc.suspicion>=550)return '须已掌握御前药路，并在忌惮低于550时才可筹划。';
 if(!s.items.some(i=>i.qty>0&&i.cat==='毒药秘药'))return '尚无游戏中的禁药筹码。';
 if(s.courtOfficials.filter(o=>canBackCourt(o)&&o.bond>=750).length<2)return '须有两位交情750的在任实权朝臣相助。';
 if(lifeCycle(s).plot?.status==='active')return '已有生死大局进行中。';
 return '';
}
export function beginMortalPlan(s:GameState){
 const block=mortalPlanBlock(s);if(block)return block;if(s.ap<2)return '须留两行动点筹备。';
 const prop=s.items.find(i=>i.qty>0&&i.cat==='毒药秘药');if(!prop)return '禁药筹码已不在行囊。';
 prop.qty--;s.ap-=2;lifeCycle(s).plot={kind:'regicide',stage:0,due:currentTurn(s)+6,progress:0,evidence:0,status:'active'};
 lifeLog(s,'御药案起','你选择筹划一桩无法轻易收回的禁中旧案。须分两次建立门路，任一环节断裂都会熔断。');
 return '计划已记下，须经过数旬筹备。现在仍可收手。';
}
export function answerMortalPlot(s:GameState,action:'record'|'backer'|'advance'|'abandon'|'escape'){
 const p=lifeCycle(s).plot;if(!p||p.status!=='active'||s.terminal)return '眼下没有这类未决大局。';
 if(action==='escape'&&p.kind==='separate'){
  if(!hasSafeOuterPass(s).ok||!s.outerPass.outside)return '须先通过宫门验放，并实际到外城。';
  const safe=s.estate.shops.some(shop=>shop.owned&&shop.status==='open')||s.npcs.some(n=>!n.deceased&&n.id==='lu'&&n.bond>=750);
  if(!safe)return '外头尚无可靠落脚处，须有营业商号或陆沉舟的高交情护送。';
  if(s.pc.silver<300)return '安排落脚与安置孩子须三百两。';
  s.pc.silver-=300;p.status='stopped';s.pc.suspicion=Math.min(1000,s.pc.suspicion+100);
  lifeLog(s,'暂避旧案','你与孩子暂避可靠落脚处。原议因人证与脉案未齐而搁下，宫中的疑心却尚未散去。');
  return '已暂避这桩生死案，仍须处理留下的疑心与旧怨。';
 }
 if(action==='abandon'&&p.kind==='regicide'){p.status='stopped';return '已收手，既有往来仍留在旧案里。';}
 if(p.kind==='regicide'&&action!=='advance'&&action!=='abandon')return '御药案须按筹备步骤推进，保结不能代替门路。';
 if(s.ap<1||actionOnCooldown(s,'mortal-action'))return '本旬已应对过，或行动点不足。';
 if(action==='record'&&p.evidence>=1)return '原始脉案已保存，还须另一份独立保结。';
 if(action==='record'&&(s.tab!=='room'||s.activeRoom!=='hospital'))return '须赴太医院保全脉案。';
 if(action==='backer'&&!s.courtOfficials.some(o=>canBackCourt(o)&&o.bond>=700&&!(p.backers??[]).includes(o.id)))return '须有交情700的在任朝臣愿意作保。';
 if(action==='advance'&&p.kind!=='regicide')return '这一步不适用于当前案件。';
 if(action==='advance'&&(s.pc.cunning<850||s.pc.suspicion>=550||s.pc.silver<200||s.courtOfficials.filter(o=>canBackCourt(o)&&o.bond>=750).length<2))return '门路不稳，或不足二百两筹备银。';
 s.ap--;lockAction(s,'mortal-action',3);
 if(action==='advance'){
  s.pc.silver-=200;
  const chance=Math.min(.88,.35+s.pc.cunning*.0004-s.pc.suspicion*.0003);
  if(rngFor(s.court.id+':regicide:'+currentTurn(s))()<chance){p.progress++;return '已打通一段门路，还须等时机与下一段筹备。';}
  p.status='stopped';applyFx(s,{suspicion:22,prestige:-8});return '门路被察觉，计划熔断，御前已追查往来。';
 }
 if(action==='record')p.evidence++;
 else {const ally=s.courtOfficials.find(o=>canBackCourt(o)&&o.bond>=700&&!(p.backers??[]).includes(o.id))!;
 (p.backers??=[]).push(ally.id);ally.bond=Math.max(0,ally.bond-45);p.progress++;}
 return action==='record'?'原始脉案已另存，须下一段证据或人情互相印证。':'旧交已具保结，两份相互印证的筹码可使原议熔断。';
}
export function successionScene(s:GameState):TheaterState|undefined{
 if(!lifeCycle(s).successionPending||s.theaterOpen||s.terminal)return;
 const heirs=[...s.children,...s.otherHeirs].filter(h=>!h.deceased&&h.health!==0&&h.gender==='male')
  .sort((a,b)=>b.support-a.support);
 const h=heirs[0];
 return {bgKey:'palace_hall',location:'国丧 · 新旧之交',event:'succession',eventId:h?.id??'clan',
  beats:[{speaker:'礼官',sprite:'hero_m20',text:'殿上撤去宴乐，旧朝的印玺与未结文书一同封存。'+
   (h?'礼官依储望推举'+h.name+'承统。':'宗室已商议旁支承统。')+'你的本世仍可继续，岁月与旧怨不会因此归零。'}],beatIdx:0,done:false,
  choices:[{label:'依议承统，继续往后的宫中岁月',msg:''}]};
}
export function succeedEmperor(s:GameState){
 const w=lifeCycle(s);if(!w.successionPending)return false;
 const heirs=[...s.children,...s.otherHeirs].filter(h=>!h.deceased&&h.health!==0&&h.gender==='male').sort((a,b)=>b.support-a.support);
 const h=heirs[0],child=h&&s.children.some(c=>c.id===h.id);
 s.pc.courtesyTitle=child?'太后':'先帝太妃';
 s.emp={...s.emp,bond:undefined,orientation:h?.orientation??'unset',name:h?.name??s.pc.name[0]+'承昭',age:h?.age??25,health:h?.health??800,deceased:false,persId:'emp_kind',tyranny:25,reserve:50,taste:50};
 w.records.emperor=h&&w.records[h.id]?{...w.records[h.id]}:{illness:0,frailty:0,lastTurn:currentTurn(s),warned:false};w.successionPending=false;
 if(h){
  s.children=s.children.filter(c=>c.id!==h.id);s.otherHeirs=s.otherHeirs.filter(c=>c.id!==h.id&&'adopt_'+c.id!==h.id);
  delete s.relationships[h.id];delete w.records[h.id];
  if(s.life){delete s.life.people.emperor;s.life.pacts=s.life.pacts.filter(p=>p.person!==h.id&&p.target!==h.id&&p.person!=='emperor');}
 }
 for(const [id,actor] of Object.entries(s.court.actors))if(actor.status==='active'){
  actor.status='retired';actor.profile.courtesyTitle='先朝宫眷';
  const old=s.npcs.find(n=>n.id===id);if(old){old.title=h&&'motherNpcId'in h&&id===h.motherNpcId?'圣母太后':'先朝太妃';}
 }
 delete s.relationships.emperor;
 s.consort.summoned=false;s.consort.source='';s.consort.tabletId='';s.consort.romanceChapters=[];
 s.homeVisit=undefined;
 s.pc.rankIdx=8;s.pc.monthsInRank=0;
 s.pc.favor=0;s.pc.suspicion=Math.min(300,s.pc.suspicion);
 s.queenState={status:'vacant',holderNpcId:'',holderName:'新朝中宫待定',vacantMonths:0};s.pc.merit=false;s.consort.summoned=false;s.consort.tabletId='';
 const npc=s.npcs.find(n=>n.id==='emperor');if(npc){npc.name=s.emp.name;npc.age=s.emp.age;npc.deceased=false;npc.orientation=s.emp.orientation;npc.loc='loc_emperor';}
 lifeLog(s,'新帝承统',(child?'你因亲子承统而晋尊太后。':'你晋为先帝太妃，宗室奉养。')+'可继续处理旧交、宫务与自己的长年心愿。');
 return true;
}
