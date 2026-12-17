import { createPinia, setActivePinia } from 'pinia';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { EMPEROR_TEMPERS } from '@/data/emperorRelations';
import { createInitialGameState, createSnapshot, restoreSnapshot } from '@/engine/stateFactory';
import {
  ensureEmperorBond, emperorChapter, emperorChapterBlock, imperialContext, imperialContact,
  imperialEndingOptions, imperialBreach, rememberImperial, resolveImperialReply,
  openImperialScene, decideImperialScene, tickEmperorBond
} from '@/engine/emperorBond';
import { nextRelationshipChapter, relationshipEndings } from '@/engine/relationships';
import { accuseConsort, calcGreenTabletRate, offerAudienceStay, rollGreenTablet } from '@/engine/imperialAudience';
import { initCourt, rngFor } from '@/engine/courtPlan';
import { currentTurn } from '@/engine/actionLimits';
import { setVitalHealth } from '@/engine/vitals';
import { useGameStore } from '@/stores/gameStore';
import { availableStories, recordStoryOutcome } from '@/engine/palaceStories';
import { calcYangxinPassRate } from '@/engine/formulas';
import { homeVisitChance } from '@/engine/imperialHome';
import { officialRequestBlock } from '@/engine/worldIdentity';

afterEach(()=>vi.restoreAllMocks());
function ready(pers='emp_kind') {
 const s=createInitialGameState();
 s.pc.age=24;s.emp.age=30;s.emp.orientation='both';s.emp.persId=pers;s.pc.suspicion=100;
 s.pc.favor=650;s.pc.talent=650;s.pc.cunning=650;s.pc.prestige=650;
 s.pc.silver=2000;s.pc.rankIdx=3;s.settings.autoSave=false;s.consort.avoidConceive=true;
 return s;
}
function at(s:ReturnType<typeof ready>,n:number) {
 s.year=Math.floor(n/36)+1;s.month=Math.floor(n%36/3)+1;s.xun=n%3 as 0|1|2;s.ap=3;
}
function choose(s:ReturnType<typeof ready>,id:string,index:number) {
 const vn=openImperialScene(s,id);expect(vn,id).toBeTruthy();s.vn=vn!;
 const out=decideImperialScene(s,index);if(out.vn)s.vn=out.vn;
 return out;
}
function experiences(s:ReturnType<typeof ready>) {
 for(let i=0;i<12;i++) {
  at(s,6+i*6);rememberImperial(s,'test:'+i,['learning','service','care','discretion'][i%4]);
 }
 s.pc.favor=950;s.pc.suspicion=100;
}
describe('帝心相知与长期相处',()=>{
 it.each(Object.keys(EMPEROR_TEMPERS))('%s 正常通传与实际收益可在长期共事中定情，不预填信任或圣宠',pers=>{
  const s=ready(pers);s.pc.favor=130;s.pc.rankIdx=1;s.pc.talent=500;s.pc.cunning=500;
  const rng=rngFor('natural-courtship:'+pers),first=currentTurn(s);
  let committedAt=0;
  for(let elapsed=0;elapsed<720;elapsed++){
   at(s,first+elapsed);s.pc.age=24+Math.floor(elapsed/36);s.emp.age=30+Math.floor(elapsed/36);
   tickEmperorBond(s);
   if(rng()*100>=calcYangxinPassRate(s))continue;
   s.ap--;imperialContact(s);
   const b=ensureEmperorBond(s);
   if(s.pc.silver<40)s.pc.silver+=30; // monthly allowance is outside this focused model
   if(elapsed%36===0&&s.pc.rankIdx<4&&s.pc.favor>=180+s.pc.rankIdx*100)s.pc.rankIdx++;
   if(s.pc.suspicion>=200){resolveImperialReply(s,'review');continue;}
   if(b.breaches){choose(s,'repair',0);continue;}
   if(b.confidence&&!b.confidence.resolved&&currentTurn(s)>=b.confidence.due){choose(s,'confidence_return',0);continue;}
   if(emperorChapter(s)){choose(s,'chapter',emperorChapter(s)!.stage===5?0:EMPEROR_TEMPERS[pers].favored);}
   else if(openImperialScene(s,'affair'))choose(s,'affair',EMPEROR_TEMPERS[pers].favored);
   else if(openImperialScene(s,'confidence'))choose(s,'confidence',0);
   else if((s.actionReadyTurns['imperial-routine:'+(pers==='emp_literary'||pers==='emp_ascetic'?'poetry':'counsel')]??0)>currentTurn(s))resolveImperialReply(s,'tea',rng);
   else resolveImperialReply(s,pers==='emp_literary'||pers==='emp_ascetic'?'poetry':'counsel',rng);
   if(s.relationships.emperor?.committed){committedAt=elapsed;break;}
  }
  expect(s.relationships.emperor?.committed,pers+' favor '+s.pc.favor+' '+emperorChapterBlock(s)).toBe(true);
  console.log('COURTSHIP_FOCUSED_MODEL',pers,{years:Number((committedAt/36).toFixed(2)),favor:s.pc.favor,trust:s.relationships.emperor.trust});
  expect(committedAt).toBeGreaterThanOrEqual(pers==='emp_playboy'?108:72);
  expect(s.consort.lastEmpMonth).toBe(-99);
 });
 it('奉茶只续来往，重复收益递减，不刷信任或清除大额疑虑',()=>{
  const s=ready();s.pc.favor=580;const start=s.pc.favor, suspicion=s.pc.suspicion;
  resolveImperialReply(s,'tea',()=>0);const after=s.pc.favor;
  expect(after).toBeGreaterThan(start);expect(s.pc.suspicion).toBe(suspicion-3);
  expect(s.relationships.emperor?.trust??0).toBe(0);
  resolveImperialReply(s,'tea',()=>0);expect(s.pc.favor).toBe(after);
  s.pc.suspicion=700;at(s,24);resolveImperialReply(s,'tea',()=>0);
  expect(s.pc.suspicion).toBe(700);expect(s.relationships.emperor?.trust??0).toBe(0);
 });
 it('奏对失败不增加信任，同一话题不能反复刷共同经历',()=>{
  const s=ready('emp_literary');resolveImperialReply(s,'counsel',()=>.99);
  expect(s.relationships.emperor?.trust??0).toBe(0);
  at(s,18);resolveImperialReply(s,'counsel',()=>0);
  const b=ensureEmperorBond(s),count=Object.keys(b.memories).length,trust=s.relationships.emperor.trust;
  at(s,36);resolveImperialReply(s,'counsel',()=>0);
  at(s,54);resolveImperialReply(s,'counsel',()=>0);
  expect(Object.keys(b.memories).length).toBeLessThanOrEqual(count+2);
  expect(s.relationships.emperor.trust).toBeLessThanOrEqual(trust+2);
 });
 it('性格和话题实际改变同能力同骰值下的结果，风声不暴露数值',()=>{
  const literary=ready('emp_literary'),fierce=ready('emp_fierce');
  expect(resolveImperialReply(literary,'poetry',()=>.6)?.accepted).toBe(true);
  expect(resolveImperialReply(fierce,'poetry',()=>.6)?.accepted).toBe(false);
  expect(imperialContext(literary).clue).not.toContain('信任');
  expect(imperialContext(literary).clue).not.toBe(imperialContext(fierce).clue);
 });
 it('风流重鲜活，多疑重实据，阴晴变化有当旬线索',()=>{
  const fresh=ready('emp_playboy');expect(resolveImperialReply(fresh,'poetry',()=>.6)?.accepted).toBe(true);
  at(fresh,24);expect(resolveImperialReply(fresh,'poetry',()=>.6)?.accepted).toBe(false);
  const suspicious=ready('emp_suspicious');
  expect(resolveImperialReply(suspicious,'remonstrate',()=>.72)?.accepted).toBe(false);
  at(suspicious,18);suspicious.court.playerEvidence=['fact'];expect(resolveImperialReply(suspicious,'remonstrate',()=>.5)?.accepted).toBe(true);
  const moody=ready('emp_capricious'),clue=imperialContext(moody).clue;
  at(moody,12);expect(imperialContext(moody).clue).not.toBe(clue);
 });
 it('侍疾尊重体弱者与医嘱，只改善真实病中状态，健康镜像同步',()=>{
  const s=ready('emp_weak');setVitalHealth(s,'emperor',500);
  expect(resolveImperialReply(s,'care')?.accepted).toBe(true);
  expect(s.emp.health).toBe(512);expect(s.npcs.find(n=>n.id==='emperor')!.health).toBe(512);
  resolveImperialReply(s,'care');expect(s.emp.health).toBe(512);
  at(s,18);setVitalHealth(s,'emperor',800);expect(resolveImperialReply(s,'care')?.accepted).toBe(false);
 });
 it('私下请托可能消耗信任，被猜疑时不能无代价动用朝臣职权',()=>{
  const s=ready('emp_kind');s.relationships.emperor={trust:6,stage:2,lastChapterTurn:0};
  const family=s.pc.family;resolveImperialReply(s,'family');expect(s.pc.family).toBeGreaterThan(family);expect(s.relationships.emperor.trust).toBe(5);
  s.emp.persId='emp_suspicious';s.pc.suspicion=700;expect(officialRequestBlock(s,'off_su','perk')).toContain('御前');
 });
 it.each(Object.keys(EMPEROR_TEMPERS))('%s 可不靠侍寝推进五阶段，不能只刷同一经历',pers=>{
  const s=ready(pers),t=EMPEROR_TEMPERS[pers];
  s.pc.favor=950;experiences(s);const b=ensureEmperorBond(s);
  at(s,120);
  for(let n=1;n<=5;n++) {
   if(pers==='emp_obsessive'&&n===4) {
    choose(s,'affair',t.favored);expect(b.memories.boundary).toBeTruthy();at(s,144);
   }
   expect(emperorChapter(s)?.stage,emperorChapterBlock(s)).toBe(n);
   choose(s,'chapter',n===5?0:t.favored);at(s,currentTurn(s)+6);
  }
  expect(s.relationships.emperor).toMatchObject({stage:5,committed:true});
  expect(s.consort.lastEmpMonth).toBe(-99);expect(s.terminal).toBeNull();
 });
 it('满圣宠不能越过高忌惮、旧约裂痕与岁月门槛',()=>{
  const s=ready();s.pc.favor=1000;s.pc.suspicion=900;
  expect(nextRelationshipChapter(s,s.npcs.find(n=>n.id==='emperor')!)).toBeUndefined();
  s.pc.suspicion=100;s.relationships.emperor={stage:4,trust:12,lastChapterTurn:-999};
  expect(emperorChapter(s)).toBeUndefined();
  experiences(s);at(s,120);imperialBreach(s,'泄露秘密',2);expect(emperorChapter(s)).toBeUndefined();
 });
 it('同一选择遇不同皇帝有不同后果，偏执者须真的谈妥边界',()=>{
  const kind=ready('emp_kind'),obsessive=ready('emp_obsessive');
  choose(kind,'affair',0);choose(obsessive,'affair',0);
  expect(ensureEmperorBond(kind).breaches).toBe(0);expect(ensureEmperorBond(obsessive).breaches).toBe(1);
  at(obsessive,18);choose(obsessive,'affair',1);expect(ensureEmperorBond(obsessive).memories.boundary).toBeTruthy();
 });
 it('密卷有跨旬回报，救人披露可解释，谋私与逾期确实伤害关系',()=>{
  const s=ready();s.relationships.emperor={stage:2,trust:6,lastChapterTurn:0};
  choose(s,'confidence',1);const trust=s.relationships.emperor.trust;
  expect(openImperialScene(s,'confidence_return')).toBeUndefined();at(s,12);
  choose(s,'confidence_return',0);expect(s.relationships.emperor.trust).toBeGreaterThan(trust);
  expect(ensureEmperorBond(s).breaches).toBe(0);
  const bad=ready();bad.relationships.emperor={stage:2,trust:6,lastChapterTurn:0};
  choose(bad,'confidence',2);expect(bad.relationships.emperor.trust).toBe(4);
  at(bad,24);tickEmperorBond(bad);expect(ensureEmperorBond(bad).breaches).toBe(3);
 });
 it('修复要分旬实际补办，送礼无效，不能同旬恢复如初',()=>{
  const s=ready();imperialBreach(s,'谋私',2);
  const b=ensureEmperorBond(s),silver=s.pc.silver;
  choose(s,'repair',1);expect(s.pc.silver).toBe(silver-60);expect(b.breaches).toBe(2);
  choose(s,'repair',0);expect(b.breaches).toBe(2);
  expect(choose(s,'repair',0).message).toContain('三旬');
  at(s,12);choose(s,'repair',0);expect(b.breaches).toBe(1);
 });
 it('残灯负面结果不能解锁深情结局，修补之后才可重建',()=>{
  const s=ready();experiences(s);at(s,120);
  s.relationships.emperor={stage:5,trust:12,committed:true,lastChapterTurn:0};
  ensureEmperorBond(s).commitmentTurn=0;s.storyHistory.quiet_chamber={result:'pressure',turn:0};
  expect(imperialEndingOptions(s)).toEqual([]);
  s.storyHistory.quiet_chamber.result='ally';expect(imperialEndingOptions(s).map(e=>e.id)).toContain('end_imperial_confidant');
  s.storyHistory.quiet_chamber.result='pressure';s.storyHistory.imperial_repaired={result:'proof',turn:12};
  expect(imperialEndingOptions(s).length).toBeGreaterThan(0);
 });
 it('定情后可共议与照顾，不结束游历；独宠要处理旧有责任并实际排除他宫翻牌',()=>{
  const s=ready();initCourt(s);experiences(s);at(s,240);
  const b=ensureEmperorBond(s);b.commitmentTurn=120;
  s.relationships.emperor={stage:5,trust:12,committed:true,lastChapterTurn:120};
  b.memories.responsibilities={kind:'responsibility',turn:120};b.memories['life:care']={kind:'care',turn:130};
  expect(homeVisitChance(s)).toBeGreaterThan(0);
  choose(s,'life',0);expect(s.terminal).toBeNull();
  choose(s,'exclusive',0);expect(b.exclusive).toBe('discussed');
  expect(choose(s,'exclusive',0).message).toContain('六旬');
  at(s,246);choose(s,'exclusive',0);at(s,252);choose(s,'exclusive',0);
  expect(b.exclusive).toBe('active');
  const rng=rngFor('exclusive');
  for(let i=0;i<72;i++){at(s,253+i);rollGreenTablet(s,rng);expect(['','pc']).toContain(s.consort.tabletId);}
  s.pc.favor=950;s.pc.suspicion=100;s.storyHistory.quiet_chamber={result:'ally',turn:120};
  const ids=relationshipEndings(s).map(e=>e.id);expect(ids).toContain('end_beloved');expect(ids).toContain('end_imperial_years');
  choose(s,'renegotiate',0);expect(b.exclusive).toBe('broken');
  expect(imperialEndingOptions(s).map(e=>e.id)).not.toContain('end_beloved');
  expect(calcGreenTabletRate(s)).toBeGreaterThanOrEqual(0);
 });
 it('风流帝王需更长时间才愿认真商量专一，定情本身不会关闭他宫召幸',()=>{
  const s=ready('emp_playboy');s.relationships.emperor={stage:5,trust:12,committed:true,lastChapterTurn:0};
  const b=ensureEmperorBond(s);b.commitmentTurn=0;s.pc.favor=950;
  b.memories.responsibilities={kind:'responsibility',turn:1};b.memories['life:care']={kind:'care',turn:2};
  at(s,90);expect(choose(s,'exclusive',0).message).toContain('尚不能');
  expect(b.exclusive).toBe('none');
  at(s,180);choose(s,'exclusive',0);expect(b.exclusive).toBe('discussed');
 });
 it('所有性格长期冷落都会失宠，风流更快、清心更慢，不能重复月结扣除',()=>{
  for(const pers of Object.keys(EMPEROR_TEMPERS)){
   const s=ready(pers);s.pc.favor=800;s.relationships.emperor={stage:4,trust:10,lastChapterTurn:0};
   at(s,30);const out=tickEmperorBond(s),after=s.pc.favor;
   expect(after,pers).toBeLessThan(800);expect(out.length).toBeGreaterThan(0);
   tickEmperorBond(s);expect(s.pc.favor).toBe(after);expect(s.relationships.emperor.trust).toBe(9);
  }
  const fast=ready('emp_playboy'),slow=ready('emp_ascetic');at(fast,30);at(slow,30);tickEmperorBond(fast);tickEmperorBond(slow);
  expect(fast.pc.favor).toBeLessThan(slow.pc.favor);
 });
 it('问安可维持关注但不能代替深入交流，重病不会被算作主动冷落',()=>{
  const s=ready();s.relationships.emperor={stage:3,trust:8,lastChapterTurn:0};at(s,30);imperialContact(s);tickEmperorBond(s);
  expect(s.pc.favor).toBe(650);expect(s.relationships.emperor.trust).toBe(7);
  const sick=ready();sick.pc.health=200;at(sick,30);tickEmperorBond(sick);expect(sick.pc.favor).toBe(650);
 });
 it('告发处理因性格不同，复核有延迟、不可重复呈同案，退出者不再受罚',()=>{
  const s=ready('emp_suspicious');initCourt(s);const n=s.npcs.find(n=>n.id==='hua')!,a=s.court.actors[n.id];n.dirtHeld=true;
  const favor=a.profile.favor;expect(accuseConsort(s,n,false,()=>0)?.pending).toBe(true);expect(a.profile.favor).toBe(favor);
  expect(accuseConsort(s,n,false,()=>0)).toBeNull();at(s,9);tickEmperorBond(s);expect(a.profile.favor).toBe(favor-100);
  const mercy=ready('emp_kind');initCourt(mercy);const r=mercy.npcs.find(n=>n.id==='hua')!;r.dirtHeld=true;
  accuseConsort(mercy,r,false,()=>0);mercy.court.actors[r.id].status='exiled';at(mercy,9);expect(tickEmperorBond(mercy).join('')).not.toContain('圣宠下降');
 });
 it('御前失败不会因界面流程增加信任或得到留宿，不能绕过通传开专属事件',()=>{
  setActivePinia(createPinia());const g=useGameStore();g.state.pc.age=24;g.state.pc.suspicion=100;
  g.openEmperorScene('affair');expect(g.state.theaterOpen).toBe(false);
  vi.spyOn(Math,'random').mockReturnValue(0);g.tryImperialAudience();
  vi.mocked(Math.random).mockReturnValue(.99);g.replyToEmperor('counsel');
  expect(g.state.relationships.emperor?.trust??0).toBe(0);expect(g.state.consort.summoned).toBe(false);
 });
 it('性向不合仍可凭真实共事成为帝心知己，不能因此定情或独宠',()=>{
  const s=ready();experiences(s);at(s,120);s.emp.orientation='male';s.pc.gender='female';
  s.storyHistory.quiet_chamber={result:'ally',turn:20};
  expect(emperorChapter(s)).toBeUndefined();
  expect(imperialEndingOptions(s).map(e=>e.id)).toEqual(['end_imperial_confidant']);
 });
 it('既有他宫召幸不可被普通求见无声替换，仍须走截宠',()=>{
  const s=ready();s.consort.tabletId='hua';s.consort.audienceTurn=currentTurn(s);
  expect(offerAudienceStay(s,'tea',()=>0)).toBe(false);expect(s.consort.tabletId).toBe('hua');
 });
 it('旧档保留定情并补全状态，新档的独宠、旧疑与跨旬任务读档不丢',()=>{
  const s=ready();delete s.emp.bond;s.relationships.emperor={trust:9,stage:4,lastChapterTurn:30,committed:true};
  const legacy=createSnapshot(s,'旧情约');const loaded=ready();expect(restoreSnapshot(loaded,legacy)).toBe(true);
  expect(loaded.relationships.emperor.stage).toBe(5);expect(loaded.relationships.emperor.committed).toBe(true);
  const b=ensureEmperorBond(loaded);b.exclusive='active';b.exclusiveTurn=12;b.breaches=1;b.repair={turn:3,ready:6,target:2};
  const save=createSnapshot(loaded,'旧事待补');const again=ready();expect(restoreSnapshot(again,save)).toBe(true);
  expect(again.emp.bond).toEqual(loaded.emp.bond);
 });
 it('共议分支的负面选择损害信任，普通奉茶无法洗去，旧事件仍只结算一次',()=>{
  const s=ready();s.relationships.emperor={stage:2,trust:6,lastChapterTurn:0};
  expect(recordStoryOutcome(s,'quiet_chamber','pressure')).toBe(true);
  expect(recordStoryOutcome(s,'quiet_chamber','ally')).toBe(false);
  resolveImperialReply(s,'tea');expect(ensureEmperorBond(s).breaches).toBe(1);expect(s.relationships.emperor.trust).toBe(5);
 });
});
