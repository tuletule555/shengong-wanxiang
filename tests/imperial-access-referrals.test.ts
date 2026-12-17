import {afterEach,describe,it,expect,vi} from 'vitest';
import {createPinia,setActivePinia} from 'pinia';
import {nextTick} from 'vue';
import {createInitialGameState,createSnapshot,restoreSnapshot} from '@/engine/stateFactory';
import {initCourt,rngFor,courtTurn} from '@/engine/courtPlan';
import {useGameStore} from '@/stores/gameStore';
import {IMPERIAL_ACCESS_LINES,accessLine} from '@/data/imperialAccessLines';
import {
  ensureImperialAccess,accessActionBlock,handleAccessAction,tickImperialAccess,claimImperialAppointment,
  initialImperialEncounter,decideImperialEntry,noteImperialAudience,noteAudienceFailure,eligibleSponsors,accessPanel
} from '@/engine/imperialAccess';
import {
  ensureReferrals,referralBaseBlock,startConsortReferral,decideReferralConsent,sendConsortReferral,sendReferralBlock,
  prepareReferral,tickReferrals,withdrawReferral,referralTabletBonus,referralRestraint,markReferralContact,referralGratitude,referralMeetingLocation
} from '@/engine/consortReferrals';
import type {ReferralPurpose} from '@/engine/consortReferrals';
import {calcGreenTabletRate,rollGreenTablet,offerAudienceStay} from '@/engine/imperialAudience';
import {imperialVisit} from '@/engine/imperialVisits';
import {advanceXun} from '@/engine/progression';
import {ensureEmperorBond} from '@/engine/emperorBond';

afterEach(()=>vi.restoreAllMocks());
function low(){
 const s=createInitialGameState();s.pc.age=18;s.pc.rankIdx=0;s.pc.favor=100;s.pc.suspicion=100;s.emp.orientation='both';
 s.emp.persId='emp_literary';s.emp.health=800;s.pc.silver=500;s.pc.talent=250;s.pc.cunning=250;s.pc.health=800;
 s.settings.autoSave=false;s.settings.soundOn=false;return s;
}
function at(s:ReturnType<typeof low>,t:number){
 s.year=Math.floor(t/36)+1;s.month=Math.floor(t%36/3)+1;s.xun=t%3 as 0|1|2;s.ap=3;
}
function high(){
 const s=low();initCourt(s,false,'referral-tests');s.pc.rankIdx=6;s.pc.prestige=700;s.pc.favor=800;
 s.relationships.emperor={trust:8,stage:3,lastChapterTurn:0};
 const n=s.npcs.find(n=>s.court.actors[n.id]?.status==='active'&&s.court.actors[n.id].profile.rankIdx<5&&n.id!=='queen')!;
 n.unlocked=true;n.bond=700;n.hostility=0;n.age=24;
 Object.assign(s.court.actors[n.id].profile,{age:24,health:800,suspicion:100,talent:600,cunning:600,beauty:600,gender:'female'});
 return {s,n,p:s.court.actors[n.id].profile};
}
function consent(s:ReturnType<typeof low>,id:string,purpose:ReferralPurpose='service'){
 const result=startConsortReferral(s,id,purpose);expect(result.vn,result.message).toBeTruthy();s.vn=result.vn!;
 const r=ensureReferrals(s).current!;r.consentRoll=0;
 const out=decideReferralConsent(s,0);if(out?.vn)s.vn=out.vn;
 expect(r.phase).toBe('consented');return r;
}
function send(s:ReturnType<typeof low>){
 s.consort.audienceTurn=courtTurn(s);s.consort.audienceResolvedTurn=-999;
 expect(sendReferralBlock(s)).toBe('');sendConsortReferral(s);s.consort.audienceResolvedTurn=courtTurn(s);
}
describe('低位循礼得见',()=>{
 it('刚入宫先安顿一旬，例见需要登记、等待和赴礼，低宠不靠骰子获得第一次问话',()=>{
  const s=low(),start=courtTurn(s);
  expect(accessActionBlock(s,'intro')).toContain('安顿');
  at(s,start+1);expect(handleAccessAction(s,'intro')).toContain('礼房');expect(s.ap).toBe(2);
  expect(s.consort.summoned).toBe(false);expect(accessActionBlock(s,'intro')).toContain('先办完');
  at(s,start+2);tickImperialAccess(s);expect(s.emp.access?.appointment).toBeUndefined();
  at(s,start+3);tickImperialAccess(s);expect(s.emp.access?.appointment?.kind).toBe('intro');
  const result=claimImperialAppointment(s);expect(result.vn?.event).toBe('imperial_entry');s.vn=result.vn!;
  const favor=s.pc.favor;const response=decideImperialEntry(s,0);s.vn=response!.vn!;
  expect(s.pc.favor).toBeGreaterThan(favor);expect(s.consort.summoned).toBe(false);
  const after=s.pc.favor;decideImperialEntry(s,0);expect(s.pc.favor).toBe(after);
  expect(accessActionBlock(s,'intro')).toContain('尚未正式');
 });
 it('例见不受性向与未成年恋爱门槛限制，但不会解锁亲密或留宿',()=>{
  const s=low();s.pc.age=17;s.emp.orientation='male';const start=courtTurn(s);at(s,start+1);handleAccessAction(s,'intro');
  at(s,start+3);tickImperialAccess(s);const r=claimImperialAppointment(s);
  expect(r.vn).toBeTruthy();expect(s.consort.summoned).toBe(false);expect(offerAudienceStay(s,'tea',()=>0)).toBe(false);
 });
 it('死亡、待审、极低体质、高疑虑与太后身份不能利用门路绕过限制',()=>{
  const mods=[(s:ReturnType<typeof low>)=>{s.terminal={endId:'end_poison',epilogue:'',dead:true};},
   (s:ReturnType<typeof low>)=>{s.crisis.active=true;},(s:ReturnType<typeof low>)=>{s.pc.health=200;},
   (s:ReturnType<typeof low>)=>{s.emp.deceased=true;},(s:ReturnType<typeof low>)=>{s.pc.rankIdx=8;},
   (s:ReturnType<typeof low>)=>{s.pc.suspicion=700;}];
  for(const mod of mods){const s=low();at(s,courtTurn(s)+1);mod(s);const ap=s.ap;expect(accessActionBlock(s,'intro')).not.toBe('');handleAccessAction(s,'intro');expect(s.ap).toBe(ap);}
 });
 it('重病顺延手续与有时限的召见，不因强制休养错过；正常预约过期会回话',()=>{
  const s=low(),a=ensureImperialAccess(s),start=courtTurn(s);
  a.appointment={kind:'work',label:'旧作回话',quality:70,expires:start+2};s.pc.health=200;
  at(s,start+3);tickImperialAccess(s);expect(a.appointment?.expires).toBe(start+5);
  s.pc.health=800;at(s,start+6);expect(tickImperialAccess(s).join('')).toContain('未在约定');expect(a.appointment).toBeUndefined();
 });
 it('普通求见成功会撤去重复的例见安排，旧档不会凭空补一次',()=>{
  const s=low(),start=courtTurn(s);at(s,start+1);handleAccessAction(s,'intro');noteImperialAudience(s);
  expect(s.emp.access?.request).toBeUndefined();expect(accessActionBlock(s,'intro')).not.toBe('');
  delete s.emp.access;s.consort.audienceTurn=2;expect(ensureImperialAccess(s).met).toBe(true);
 });
 it('差事必须分旬核两边，有技能门槛、年内限次，不是点击就能获召',()=>{
  const s=low(),start=courtTurn(s);s.pc.cunning=0;
  expect(accessActionBlock(s,'job','accounts')).toContain('能力');
  expect(handleAccessAction(s,'job','copy')).toContain('原簿');handleAccessAction(s,'work');
  const ap=s.ap;expect(handleAccessAction(s,'work')).toContain('下旬');expect(s.ap).toBe(ap);
  at(s,start+1);handleAccessAction(s,'work');expect(s.emp.access?.request?.kind).toBe('duty');
  s.emp.access!.request!.roll=.999;at(s,start+3);const silver=s.pc.silver;tickImperialAccess(s);
  expect(s.emp.access?.appointment).toBeUndefined();expect(s.pc.silver).toBe(silver+8);
  expect(s.emp.access?.completed['job:'+s.year]).toBe(1);
  s.emp.access!.completed['job:'+s.year]=2;at(s,start+23);expect(accessActionBlock(s,'job','copy')).toContain('两次');
 });
 it('受关注的实绩提供回话预约，赴约有一次收益与经历，不能重复领取',()=>{
  const s=low(),start=courtTurn(s);handleAccessAction(s,'job','copy');handleAccessAction(s,'work');
  at(s,start+1);handleAccessAction(s,'work');s.emp.access!.request!.roll=0;at(s,start+3);tickImperialAccess(s);
  const before=s.pc.favor;expect(claimImperialAppointment(s).audience).toBe(true);expect(s.pc.favor).toBeGreaterThan(before);
  expect(Object.keys(s.emp.bond!.memories).some(k=>k.startsWith('access:duty:'))).toBe(true);
  const after=s.pc.favor;claimImperialAppointment(s);expect(s.pc.favor).toBe(after);
 });
 it('作品类型看性格与能力，低质可退回，优质也不保证召见，重复递呈有间隔',()=>{
  const s=low();s.pc.talent=0;expect(accessActionBlock(s,'submit','poem')).toContain('220');
  s.pc.talent=500;handleAccessAction(s,'submit','poem');const a=s.emp.access!,quality=a.request!.quality;
  expect(quality).toBeGreaterThan(60);expect(accessActionBlock(s,'submit','poem')).not.toBe('');
  a.request!.roll=.999;at(s,courtTurn(s)+3);tickImperialAccess(s);
  expect(a.appointment).toBeUndefined();expect(a.feedback).toContain('批注');
 });
 it('熟人要有资格、交情与共事，正直谨慎者还有额外顾虑，代递姓名也可能未获准',()=>{
  const s=low(),n=s.npcs.find(n=>n.id==='lu')!;
  n.unlocked=true;n.bond=700;n.hostility=0;s.relationships.lu={trust:5,stage:0,lastChapterTurn:-99};s.pc.prestige=200;
  Object.assign(s.life.people.lu.stats,{integrity:500,discretion:500});
  expect(eligibleSponsors(s).some(x=>x.id==='lu')).toBe(true);
  s.relationships.lu.trust=0;expect(eligibleSponsors(s).some(x=>x.id==='lu')).toBe(false);
  s.relationships.lu.trust=5;s.pc.suspicion=300;s.life.people.lu.stats.integrity=900;
  expect(eligibleSponsors(s).some(x=>x.id==='lu')).toBe(false);
  s.pc.suspicion=100;const bond=n.bond;handleAccessAction(s,'sponsor','lu');expect(n.bond).toBeLessThan(bond);
  s.emp.access!.request!.roll=.999;at(s,courtTurn(s)+3);tickImperialAccess(s);
  expect(s.emp.access!.feedback).toContain('不代表对方失信');expect(s.emp.access!.appointment).toBeUndefined();
 });
 it('公开风声只说活动惯例，不暴露眼下行踪或强行移动皇帝',()=>{
  const s=low(),loc=s.npcs.find(n=>n.id==='emperor')!.loc;handleAccessAction(s,'listen');
  expect(accessPanel(s).lead).toContain('不代表此刻');expect(s.npcs.find(n=>n.id==='emperor')!.loc).toBe(loc);
  const ap=s.ap;handleAccessAction(s,'listen');expect(s.ap).toBe(ap);
 });
 it('低宠偶遇也有可选回应，同类初识收益只结算一次，有跨旬间隔',()=>{
  const s=low();s.vn=initialImperialEncounter(s)!;expect(s.vn.choices).toHaveLength(3);
  const favor=s.pc.favor;const r=decideImperialEntry(s,0)!;s.vn=r.vn!;expect(s.pc.favor).toBeGreaterThan(favor);
  expect(initialImperialEncounter(s)).toBeUndefined();
  const after=s.pc.favor;at(s,courtTurn(s)+9);s.vn=initialImperialEncounter(s)!;decideImperialEntry(s,0);expect(s.pc.favor).toBe(after);
 });
 it('连续失败提示门路，文案轮换并随存档保存，单纯查看面板不耗抽签',()=>{
  const s=low(),first=noteAudienceFailure(s);expect(first).toBeTruthy();expect(noteAudienceFailure(s)).toMatch(/差事|作品|旧交|名册|门路|礼房|原簿|实绩/);
  const before=JSON.stringify(s);accessPanel(s);expect(JSON.stringify(s)).toBe(before);
  delete s.dialogueHistory['imperial-access:waiting'];
  const lines=Array.from({length:IMPERIAL_ACCESS_LINES.waiting.length},()=>accessLine(s,'waiting'));
  expect(new Set(lines).size).toBe(lines.length);
 });
});
describe('高位荐妃的意愿与后果',()=>{
 it('低位、陌生、敌对、未成年、中宫同位、病弱与独处之约都限制荐见',()=>{
  const {s,n,p}=high();s.pc.rankIdx=0;expect(referralBaseBlock(s,n.id,'service')).toContain('贵妃');
  s.pc.rankIdx=6;n.unlocked=false;expect(referralBaseBlock(s,n.id,'service')).not.toBe('');n.unlocked=true;
  n.bond=100;expect(referralBaseBlock(s,n.id,'service')).toContain('交情');n.bond=700;
  n.hostility=500;expect(referralBaseBlock(s,n.id,'service')).toContain('旧怨');n.hostility=0;
  n.age=17;expect(referralBaseBlock(s,n.id,'service')).not.toBe('');n.age=24;
  p.rankIdx=6;expect(referralBaseBlock(s,n.id,'service')).toContain('名分');p.rankIdx=2;
  p.health=200;expect(referralBaseBlock(s,n.id,'service')).toContain('不愿');p.health=800;
  ensureEmperorBond(s).exclusive='active';
  expect(referralBaseBlock(s,n.id,'companionship')).toContain('独处');
  expect(referralBaseBlock(s,n.id,'service')).toBe('');
 });
 it('本人可以拒绝，附加效忠条件会伤交情；没有同意不向皇帝递荐',()=>{
  const {s,n}=high();const result=startConsortReferral(s,n.id,'service');s.vn=result.vn!;
  const r=ensureReferrals(s).current!;r.consentRoll=.999;decideReferralConsent(s,0);
  expect(r.outcome).toBe('refused');expect(sendReferralBlock(s)).not.toBe('');
  const other=high(),before=other.n.bond;other.s.vn=startConsortReferral(other.s,other.n.id,'service').vn!;
  decideReferralConsent(other.s,1);expect(other.n.bond).toBe(before-30);expect(other.n.hostility).toBe(20);
 });
 it('只能商议一人，递荐必须实际求见，未成不能无变化重复刷',()=>{
  const {s,n}=high();consent(s,n.id);
  expect(sendReferralBlock(s)).toContain('求见');expect(referralBaseBlock(s,n.id,'service')).not.toBe('');
  send(s);expect(s.emp.referrals!.current!.phase).toBe('considering');
  withdrawReferral(s);at(s,courtTurn(s)+40);expect(referralBaseBlock(s,n.id,'service')).toContain('实在变化');
  n.bond+=100;expect(referralBaseBlock(s,n.id,'service')).toBe('');
 });
 it('同意并认真代荐仅少量人情，御前不采纳不创造来访或召幸',()=>{
  const {s,n}=high();const r=consent(s,n.id),before=n.bond;send(s);
  expect(n.bond).toBe(before+3);r.decisionRoll=.999;at(s,r.due);tickReferrals(s);
  expect(r.outcome).toBe('declined');expect(s.consort.summoned).toBe(false);
  expect(s.homeVisit).toBeUndefined();expect(referralTabletBonus(s,n.id)).toBe(0);
 });
 it('御前可先观察，准备展示仍可能不赴见，不能把引荐当作保证',()=>{
  const {s,n}=high();const r=consent(s,n.id,'learning');r.decisionRoll=0;r.meetingRoll=.999;send(s);
  at(s,r.due);tickReferrals(s);expect(r.phase).toBe('observing');
  expect(prepareReferral(s)).toContain('不保证');const ap=s.ap;prepareReferral(s);expect(s.ap).toBe(ap);
  at(s,r.due);tickReferrals(s);expect(r.outcome).toBe('lapsed');expect(referralTabletBonus(s,n.id)).toBe(0);
 });
 it('性向不合不接受私人伴驾之荐，仍可接受公开共事，未造侍寝',()=>{
  const {s,n}=high();s.emp.orientation='male';const r=consent(s,n.id,'companionship');r.decisionRoll=0;send(s);
  at(s,r.due);tickReferrals(s);expect(r.outcome).toBe('declined');expect(s.consort.summoned).toBe(false);
  const other=high();other.s.emp.orientation='male';const q=consent(other.s,other.n.id,'service');q.decisionRoll=0;send(other.s);
  at(other.s,q.due);tickReferrals(other.s);expect(q.phase).toBe('observing');
 });
 it('真正见面才加较多好感与相助意愿，分走玩家关注，不直接翻牌或来宫',()=>{
  const {s,n,p}=high();const r=consent(s,n.id,'companionship');r.decisionRoll=0;r.meetingRoll=0;send(s);
  at(s,r.due);tickReferrals(s);prepareReferral(s);const before={favor:s.pc.favor,bond:n.bond,other:p.favor,allied:n.allied};
  at(s,r.due);tickReferrals(s);
  expect(r.outcome).toBe('met');expect(n.bond).toBe(before.bond+24);expect(s.pc.favor).toBeLessThan(before.favor);
  expect(p.favor).toBe(before.other+12);expect(n.allied).toBe(before.allied);
  expect(s.consort.summoned).toBe(false);expect(s.homeVisit).toBeUndefined();expect(referralTabletBonus(s,n.id)).toBe(20);
  imperialVisit(s,()=>.99);expect(s.npcs.find(n=>n.id==='emperor')!.loc).toBe(referralMeetingLocation(s));
  expect(n.loc).toBe(referralMeetingLocation(s));expect(referralGratitude(s,n.id)).toContain('照应');
 });
 it('公开荐见只有公开见面效应，不会获得私人翻牌加权；专一仍不召他宫',()=>{
  const {s,n}=high();const r=consent(s,n.id,'learning');r.decisionRoll=0;r.meetingRoll=0;send(s);
  at(s,r.due);tickReferrals(s);at(s,r.due);tickReferrals(s);
  expect(r.outcome).toBe('met');expect(referralTabletBonus(s,n.id)).toBe(0);
  ensureEmperorBond(s).exclusive='active';const rng=rngFor('referral-exclusive');
  for(let i=0;i<36;i++){at(s,courtTurn(s)+1);rollGreenTablet(s,rng);expect(['','pc']).toContain(s.consort.tabletId);}
 });
 it('身亡、入冷宫、病弱、旧怨突增或独处之约生效时熔断，不再按旧荐执行',()=>{
  for(const change of ['exiled','ill','hostile','exclusive'] as const){
   const {s,n,p}=high();const r=consent(s,n.id,'companionship');send(s);r.decisionRoll=0;r.meetingRoll=0;
   if(change==='exiled')s.court.actors[n.id].status='exiled';
   if(change==='ill')p.health=200;if(change==='hostile')n.hostility=400;if(change==='exclusive')ensureEmperorBond(s).exclusive='active';
   at(s,r.due);tickReferrals(s);expect(r.phase,change).toBe('closed');expect(r.outcome).toBe('void');expect(referralTabletBonus(s,n.id)).toBe(0);
  }
 });
 it('政务病情可延期，久未排定有明确搁置回话，不无限挂起',()=>{
  const {s,n}=high();const r=consent(s,n.id);send(s);s.emp.health=350;at(s,r.due);expect(tickReferrals(s).join('')).toContain('三旬');
  expect(r.delay).toBe(1);at(s,r.deadline+1);tickReferrals(s);expect(r.outcome).toBe('lapsed');
 });
 it('感恩实际影响针对玩家行动的克制，会随疏远和敌意下降，叙话能维持旧情',()=>{
  const {s,n}=high(),w=ensureReferrals(s);w.gratitude[n.id]={value:40,lastContact:courtTurn(s)};
  const results=[];for(let i=0;i<30;i++){at(s,courtTurn(s)+1);results.push(referralRestraint(s,n.id));}
  expect(results).toContain(true);expect(results).toContain(false);
  const before=w.gratitude[n.id].value;tickReferrals(s);expect(w.gratitude[n.id].value).toBeLessThan(before);
  markReferralContact(s,n.id);expect(w.gratitude[n.id].lastContact).toBe(courtTurn(s));
  n.hostility=600;expect(referralRestraint(s,n.id)).toBe(false);
 });
 it('读档保存等待、拒绝、同意和感恩，不因读档重新抽签，旧档补空状态',()=>{
  const {s,n}=high();const r=consent(s,n.id);send(s);const save=createSnapshot(s,'荐帖待回');
  const loaded=low();expect(restoreSnapshot(loaded,save)).toBe(true);expect(loaded.emp.referrals).toEqual(s.emp.referrals);
  expect(loaded.emp.referrals!.current!.decisionRoll).toBe(r.decisionRoll);
  const old=createSnapshot(low(),'旧档');delete (old.payload.emp as typeof loaded.emp).access;delete (old.payload.emp as typeof loaded.emp).referrals;
  expect(restoreSnapshot(loaded,old)).toBe(true);expect(loaded.emp.referrals).toBeUndefined();expect(loaded.emp.access).toBeTruthy();
 });
});
describe('真实入口与内容覆盖',()=>{
 it('商议与递荐不可由错误页面调用，例见使用实际入口，结束后不留开放的重复奏对',async()=>{
  setActivePinia(createPinia());const g=useGameStore();g.state.settings.autoSave=false;g.state.pc.age=18;g.state.pc.rankIdx=0;g.state.pc.favor=100;
  const a=ensureImperialAccess(g.state),start=courtTurn(g.state);
  g.runImperialAccess('intro');expect(a.request).toBeUndefined();
  at(g.state,start+1);g.openSheet('yangxin_gate');g.runImperialAccess('intro');expect(a.request).toBeTruthy();
  at(g.state,start+3);tickImperialAccess(g.state);g.runImperialAccess('claim');
  expect(g.state.vn?.event).toBe('imperial_entry');g.chooseTheaterOption(0);g.chooseTheaterOption(0);await nextTick();
  const favor=g.state.pc.favor;g.replyToEmperor('tea');expect(g.state.pc.favor).toBe(favor);
 });
 it('文案库每类至少六句，内容不重复，轮换跨读档保持',()=>{
  for(const lines of Object.values(IMPERIAL_ACCESS_LINES)){expect(lines.length).toBeGreaterThanOrEqual(6);expect(new Set(lines).size).toBe(lines.length);}
  const s=low(),one=accessLine(s,'refusal'),save=createSnapshot(s,'对白');const loaded=low();restoreSnapshot(loaded,save);
  expect(accessLine(loaded,'refusal')).not.toBe(one);
 });
});
