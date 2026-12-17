import { accessLine, accessTemperLine } from '@/data/imperialAccessLines';
import type { GameState, TheaterState } from '@/types/game';
import { isActiveConsort } from './actionLimits';
import { emperorTemper, imperialContact } from './emperorBond';
import { afterEffect } from './scores';

export type ReferralPurpose='learning'|'service'|'companionship';
type Phase='conversation'|'consented'|'considering'|'observing'|'closed';
export interface ConsortReferral {
  id:string;target:string;purpose:ReferralPurpose;phase:Phase;started:number;due:number;deadline:number;
  consentRoll:number;decisionRoll:number;meetingRoll:number;delay:number;prepared:boolean;message:string;
  outcome?:'refused'|'declined'|'lapsed'|'met'|'withdrawn'|'void';
  meetingTurn?:number;boostUntil?:number;
}
export interface ReferralWorld {
  current?:ConsortReferral;
  nextTurn:number;
  previous:Record<string,{turn:number;fingerprint:string;outcome:string}>;
  gratitude:Record<string,{value:number;lastContact:number}>;
  lastMonth:number;
  history:string[];
}
const turn=(s:GameState)=>((s.year-1)*12+s.month-1)*3+s.xun;
const month=(s:GameState)=>(s.year-1)*12+s.month;
const cap=(n:number,a=0,b=100)=>Math.max(a,Math.min(b,n));
function initial(s:GameState):ReferralWorld {
  return {nextTurn:0,previous:{},gratitude:{},lastMonth:month(s),history:[]};
}
export const readReferrals=(s:GameState)=>s.emp.referrals??initial(s);
export const ensureReferrals=(s:GameState)=>s.emp.referrals??=initial(s);
const person=(s:GameState,id:string)=>s.npcs.find(n=>n.id===id);
function finger(s:GameState,id:string) {
  const n=person(s,id),p=s.court.actors[id]?.profile;
  return [s.emp.persId,Math.floor((n?.bond??0)/100),Math.floor((n?.hostility??0)/100),
    Math.floor((p?.talent??0)/100),Math.floor((p?.suspicion??0)/100),Math.floor((p?.health??0)/200),s.pc.rankIdx].join(':');
}
function roll(s:GameState,key:string) {
  let n=2166136261;for(const c of (s.court.id||s.pc.name)+':referral:'+key)n=Math.imul(n^c.charCodeAt(0),16777619);
  return (n>>>0)/4294967296;
}
function effect(s:GameState,key:'favor'|'prestige'|'suspicion',v:number) {
  s.pc[key]=afterEffect(key,s.pc[key],v,false,s.pc.growthProgress??={});
}
function note(s:GameState,text:string) {
  const w=ensureReferrals(s);w.history.unshift(text);w.history=w.history.slice(0,12);
  s.chronicles.unshift({date:s.era+s.year+'年·'+s.month+'月',title:'荐见回音',detail:text});
}
function goodwill(s:GameState,id:string,amount:number) {
  const w=ensureReferrals(s),g=w.gratitude[id]??={value:0,lastContact:turn(s)};
  g.value=cap(g.value+amount);g.lastContact=turn(s);
  const n=person(s,id);if(n)n.bond=cap(n.bond+amount,0,1000);
}
export function referralGratitude(s:GameState,id:string) {
  const g=readReferrals(s).gratitude[id],n=person(s,id);
  if(!g||!n?.unlocked)return '';
  return g.value>=25?'对方记得你的提携，近来较愿与你相互照应。':g.value>=8?'对方记着这次代荐，但仍要看往后的来往。':
    g.value>0?'旧日的荐见还有情分，久未共事也会慢慢变淡。':'';
}
export function referralRestraint(s:GameState,id:string) {
  const n=person(s,id),g=readReferrals(s).gratitude[id];
  return !!g&&!!n&&g.value>=20&&n.bond>=500&&n.hostility<350&&
    roll(s,'restraint:'+id+':'+turn(s))<Math.min(.7,g.value*.012);
}
export function markReferralContact(s:GameState,id:string) {
  const g=s.emp.referrals?.gratitude[id];if(g)g.lastContact=turn(s);
}
export function referralBaseBlock(s:GameState,id:string,purpose:ReferralPurpose) {
  const n=person(s,id),p=s.court.actors[id]?.profile,w=readReferrals(s),old=w.previous[id];
  if(s.terminal||s.pc.health<300||s.emp.deceased||s.emp.health<300||s.crisis.active||s.pc.rankIdx>=8)return '此时不宜议荐见。';
  if(s.pc.rankIdx<5)return '晋至贵妃后，才有身份正式为其他宫妃递荐。';
  if(s.pc.age<18||s.emp.age<18)return '尚不宜安排此类荐见。';
  if(!n||!p||!isActiveConsort(s,n)||n.age<18||p.age<18)return '只可与已相识、成年且仍在六宫正常生活的人商议。';
  if(n.id===s.queenState.holderNpcId||p.rankIdx>=s.pc.rankIdx)return '不宜越过名分替中宫或同位以上者安排荐见。';
  if(p.health<400||p.suspicion>=550)return '对方眼下不愿接下这份荐见，可先继续相处，不替对方作主。';
  if(n.bond<450||n.hostility>=250)return '交情尚不足或旧怨未解，对方不愿将这件事托付给你。';
  if(s.pc.suspicion>=450)return '御前对你的往来尚有疑虑，此时递荐容易被视作结党。';
  if(purpose==='companionship'&&s.emp.bond?.exclusive==='active')return '独处之约仍在，不能一面守约一面替他宫安排伴驾。仍可商议公开论学或办差。';
  if(w.current&&w.current.phase!=='closed')return '先处理正在商议的这一人，不同时许下多份荐见。';
  if(turn(s)<w.nextTurn)return '近来才递过荐，至少隔十八旬再议下一人。';
  if(old&&(turn(s)-old.turn<36||old.outcome!=='met'&&old.fingerprint===finger(s,id)))return '同一人一年内不重复提议。先前未成时，还须关系、能力或身份有实在变化，不能只靠换月重试。';
  if(s.ap<1)return '商议荐见需一点行动。';
  return '';
}
export function referralTargets(s:GameState) {
  return s.npcs.filter(n=>n.unlocked&&!!s.court.actors[n.id]&&isActiveConsort(s,n)&&n.age>=18&&s.court.actors[n.id].profile.rankIdx<s.pc.rankIdx)
    .map(n=>({id:n.id,name:n.name,block:referralBaseBlock(s,n.id,'service')}));
}
export const referralPurposeLabel=(purpose:ReferralPurpose)=>purpose==='learning'?'论学展示':purpose==='service'?'宫务共事':'伴驾接触';
function referralScene(s:GameState,r:ConsortReferral,text:string,choices:string[]):TheaterState {
  const n=person(s,r.target)!;
  return {bgKey:'garden',location:'商议荐见 · '+n.name,event:'consort_referral',eventId:r.id,npcId:n.id,
    beats:[{speaker:n.name,sprite:n.sprite,text}],beatIdx:0,done:false,choices:choices.map(label=>({label,msg:''}))};
}
export function startConsortReferral(s:GameState,id:string,purpose:ReferralPurpose) {
  if(!['learning','service','companionship'].includes(purpose))return {message:'请说明想争取怎样的机会。'};
  const block=referralBaseBlock(s,id,purpose);if(block)return {message:block};
  s.ap--;const t=turn(s),w=ensureReferrals(s);
  const r:ConsortReferral={id:id+':'+t,target:id,purpose,phase:'conversation',started:t,due:t,deadline:t+18,
    consentRoll:roll(s,id+':consent:'+t),decisionRoll:roll(s,id+':decision:'+t),meetingRoll:roll(s,id+':meeting:'+t),delay:0,prepared:false,message:'尚在当面询问意愿，未向御前递荐。'};
  w.current=r;w.nextTurn=t+18;
  return {vn:referralScene(s,r,accessLine(s,'consent')+'你提起可代为争取「'+referralPurposeLabel(purpose)+'」。对方先问：这件事要自己付出什么，若不愿意，是否还能照常往来？',
    ['说明只代为争取，不担保召幸，也不索取效忠','要求得了机会以后，凡事都听我的','暂且不提，不替对方决定'])};
}
export function decideReferralConsent(s:GameState,index:number) {
  const w=ensureReferrals(s),r=w.current,vn=s.vn;
  if(!r||vn?.event!=='consort_referral'||vn.eventId!==r.id||!Number.isInteger(index)||!vn.choices[index]||s.terminal||s.crisis.active)return;
  if(r.phase!=='conversation')return {done:true};
  const n=person(s,r.target),p=s.court.actors[r.target]?.profile;
  if(!n||!p||!isActiveConsort(s,n)||s.emp.deceased||p.health<400||n.hostility>=250||n.bond<350||s.pc.rankIdx<5||s.pc.rankIdx>=8){close(s,r,'void','当事人的处境已改变，此议搁置。');return {done:true};}
  if(index===2){close(s,r,'withdrawn','你没有替'+n.name+'作决定，这次暂不递荐。');return {done:true};}
  const inner=s.life.people[n.id]?.stats;
  const ambitious=p.persId==='pc_ambitious'||(inner?.ambition??0)>=650;
  const principled=(inner?.integrity??0)>=750;
  const cautious=(inner?.discretion??0)>=750;
  const chance=cap(30+n.bond*.055-n.hostility*.06+(ambitious?14:0)-
    (cautious?12:0)+(principled&&r.purpose==='service'?10:0)-(r.purpose==='companionship'&&principled?20:0),8,92);
  if(index===1||r.consentRoll>=chance/100){
    if(index===1){n.bond=Math.max(0,n.bond-30);n.hostility=cap(n.hostility+20,0,1000);}
    close(s,r,'refused',index===1?n.name+'：'+accessLine(s,'coercion'):n.name+'：'+accessLine(s,'refusal'));
  } else {r.phase='consented';r.due=turn(s);r.message=n.name+'愿意争取「'+referralPurposeLabel(r.purpose)+'」，请你按原话转呈，不夸大、不替自己答应侍寝。';note(s,r.message);}
  return {vn:referralScene(s,r,r.message,['记下对方的意思'])};
}
function close(s:GameState,r:ConsortReferral,outcome:NonNullable<ConsortReferral['outcome']>,text:string) {
  r.phase='closed';r.outcome=outcome;r.message=text+(['declined','lapsed','met'].includes(outcome)?accessTemperLine(s):'');
  ensureReferrals(s).previous[r.target]={turn:turn(s),fingerprint:finger(s,r.target),outcome};
  note(s,r.message);
}
export function sendReferralBlock(s:GameState) {
  const r=readReferrals(s).current,n=r&&person(s,r.target);
  if(!r||r.phase!=='consented'||!n||turn(s)>r.deadline)return '尚无人同意由你递荐。';
  if(s.terminal||s.crisis.active||s.emp.deceased||s.emp.age<18||s.emp.health<300||s.pc.health<300||s.pc.rankIdx<5||s.pc.rankIdx>=8||s.pc.suspicion>=450)return '当前不宜递荐。';
  if(!isActiveConsort(s,n)||n.age<18||s.court.actors[n.id].profile.health<400||n.hostility>=250)return '对方的处境或意愿已有变化，先不要递荐。';
  if(r.purpose==='companionship'&&s.emp.bond?.exclusive==='active')return '独处之约已生效，不能另递伴驾之荐。';
  if(s.consort.audienceTurn!==turn(s)||s.consort.audienceResolvedTurn===turn(s))return '须先获准求见，再按原意向御前递荐。';
  return '';
}
export function sendConsortReferral(s:GameState) {
  const block=sendReferralBlock(s);if(block)return block;
  const r=ensureReferrals(s).current!;
  r.phase='considering';r.due=turn(s)+(s.emp.persId==='emp_disguised'?6:3);r.deadline=turn(s)+18;
  effect(s,'suspicion',['emp_suspicious','emp_disguised','emp_obsessive'].includes(s.emp.persId)?1:0);
  imperialContact(s);goodwill(s,r.target,3);
  r.message='御前收下「'+referralPurposeLabel(r.purpose)+'」之荐，未许下召见，更未许下留宿。待数旬后听回话。';note(s,r.message);
  return r.message;
}
function decisionRate(s:GameState,r:ConsortReferral) {
  const p=s.court.actors[r.target].profile,focus=emperorTemper(s).focus;
  const trust=s.relationships.emperor?.trust??0,romance=r.purpose==='companionship';
  if(romance&&(!['both','unset',p.gender].includes(s.emp.orientation)||s.emp.bond?.exclusive==='active'))return 0;
  let rate=25+trust*2+s.pc.prestige*.02-s.pc.suspicion*.025;
  if(r.purpose==='learning')rate+=p.talent*.045+(['learning','poetry'].includes(focus)?18:0);
  if(r.purpose==='service')rate+=p.cunning*.035+(['accounts','decision','mercy','family'].includes(focus)?12:0);
  if(romance)rate+=(p.beauty*(s.emp.taste/100)+p.talent*(1-s.emp.taste/100))*.035+(focus==='novelty'?24:focus==='learning'?-32:0);
  if(focus==='evidence'||focus==='discretion')rate-=p.suspicion*.06+(trust<4?12:0);
  if(focus==='boundary'&&romance&&s.relationships.emperor?.committed)rate-=30;
  if(focus==='mood')rate+=month(s)%3===0?10:-10;
  if(s.emp.health<500)rate-=20;
  return cap(rate,0,88);
}
export function prepareReferral(s:GameState) {
  const r=ensureReferrals(s).current,n=r&&person(s,r.target);
  if(!r||r.phase!=='observing'||r.prepared||!n||turn(s)>r.deadline)return '眼下没有需要准备的展示。';
  if(s.terminal||s.crisis.active||s.emp.deceased||s.pc.health<300||s.emp.health<300||s.pc.rankIdx<5||s.pc.rankIdx>=8)return '当前不宜另办展示。';
  if(!isActiveConsort(s,n)||n.hostility>=250)return '当事人的处境或意愿已改变。';
  if(s.ap<1||s.pc.silver<20)return '核明展示与经手安排需一点行动和20两。';
  s.ap--;s.pc.silver-=20;r.prepared=true;r.message='展示与回话的安排已核清。只是把准备做好，仍不保证御前赴见。';return r.message;
}
export function withdrawReferral(s:GameState) {
  const r=ensureReferrals(s).current;
  if(!r||r.phase==='closed')return '眼下没有未结的荐见。';
  if(s.terminal||s.crisis.active||s.pc.health<=0)return '此时暂不能另议。';
  close(s,r,'withdrawn','你向双方说明暂缓荐见，没有谎称已获御前许诺。');
  return r.message;
}
export function tickReferrals(s:GameState) {
  const w=ensureReferrals(s),r=w.current,t=turn(s),messages:string[]=[];
  if(month(s)>w.lastMonth){
    const elapsed=Math.min(12,month(s)-w.lastMonth);w.lastMonth=month(s);
    for(const [id,g] of Object.entries(w.gratitude)){
      const n=person(s,id);
      g.value=cap(g.value-(n&&n.hostility>=350?8: t-g.lastContact>=9?3:1)*elapsed);
    }
  }
  if(!r||r.phase==='closed')return messages;
  const n=person(s,r.target),p=s.court.actors[r.target]?.profile;
  if(s.emp.deceased||s.pc.rankIdx>=8||s.terminal||!n||!p||!isActiveConsort(s,n)||n.age<18||p.health<=0){
    close(s,r,'void','荐见涉及的人已离局，原议留档中止。');return [r.message];
  }
  if(n.hostility>=250||n.bond<350||p.health<400||p.suspicion>=550||s.pc.rankIdx<5||
    r.purpose==='companionship'&&s.emp.bond?.exclusive==='active'){
    close(s,r,'void','当事人的意愿、身体或宫中安排已变化，原荐暂止，不强行赴见。');return [r.message];
  }
  if(t>r.deadline){
    close(s,r,'lapsed','荐见迟迟未能排定，御前已将此议搁置。未召见不算引荐者失信，也没有凭空增加召幸。');return [r.message];
  }
  if(r.phase==='conversation'||r.phase==='consented')return messages;
  if(t<r.due)return messages;
  if(s.crisis.active||s.emp.health<400||s.pc.suspicion>=650){
    if(!r.delay){r.delay=1;r.due=t+3;r.message=accessLine(s,'deferred')+'三旬后再听回话。';note(s,r.message);messages.push(r.message);}
    return messages;
  }
  if(r.phase==='considering'){
    if(r.decisionRoll>=decisionRate(s,r)/100){
      close(s,r,'declined',n.name+'的荐帖已有回话。'+accessLine(s,'declined')+
        (r.purpose==='companionship'?'未安排私人伴驾，仍可循礼共事。':'作品与实绩可留档，未另定相见。'));
      return [r.message];
    }
    r.phase='observing';r.due=t+3;goodwill(s,n.id,7);
    r.message='御前愿先留意'+n.name+'的「'+referralPurposeLabel(r.purpose)+'」，请准备一项可核验的展示或回话，三旬后再定是否见面。';
    note(s,r.message);return [r.message];
  }
  if(r.phase==='observing'){
    const rate=cap(.28+(r.prepared?.16:0)+(r.purpose==='learning'?p.talent:p.cunning)*.00025-
      (s.emp.persId==='emp_ascetic'&&r.purpose==='companionship'?.22:0),.05,.8);
    if(r.meetingRoll>=rate){
      close(s,r,'lapsed',accessLine(s,'noMeeting')+n.name+'知道你认真代办，没有因此承诺效忠。');
      return [r.message];
    }
    r.meetingTurn=t;r.boostUntil=t+6;
    p.favor=cap(p.favor+12,0,1000);goodwill(s,n.id,24);
    effect(s,'favor',-4);effect(s,'prestige',2);
    close(s,r,'met','御前安排与'+n.name+'简短相见，谈的是「'+referralPurposeLabel(r.purpose)+'」。'+
      accessLine(s,'thanks')+'你也分出了一些关注；这次相见不等于留宿，之后仍由皇帝与对方决定。');
    return [r.message];
  }
  return messages;
}
export function referralTabletBonus(s:GameState,id:string,t=turn(s)) {
  const r=s.emp.referrals?.current;
  return r?.target===id&&r.outcome==='met'&&r.purpose==='companionship'&&(r.boostUntil??-1)>=t?20:0;
}
export function referralMeetingLocation(s:GameState) {
  const r=s.emp.referrals?.current;
  if(!r||r.outcome!=='met'||r.meetingTurn!==turn(s))return;
  return r.purpose==='service'?'loc_queen':'loc_garden';
}
export function referralPanel(s:GameState) {
  const r=readReferrals(s).current,n=r&&person(s,r.target);
  return {current:r?{name:n?.name??'旧人',purpose:referralPurposeLabel(r.purpose),phase:r.phase,message:r.message}:undefined,
    sendBlock:sendReferralBlock(s),canPrepare:r?.phase==='observing'&&!r.prepared,history:readReferrals(s).history.slice(0,4)};
}
