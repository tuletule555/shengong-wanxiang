import {describe,it,expect} from 'vitest';
import {createInitialGameState,createSnapshot,restoreSnapshot} from '@/engine/stateFactory';
import {initCourt,rngFor} from '@/engine/courtPlan';
import {initializeStartingAbilities,conceptionChance} from '@/engine/startingBalance';
import {applyFx} from '@/engine/formulas';
import {lifeCycle,progressLife,succeedEmperor,treatIllness} from '@/engine/mortality';
import {ageWorldOneYear,healthCeiling,isLiving,setVitalHealth,vitalHealth} from '@/engine/vitals';
import {reviewCourtPersonnel} from '@/engine/courtPersonnel';
import {accrueLoanInterest,buyOrReopenShop,settleEstateMonth,monthlyAllowance} from '@/engine/economy';
import {canHoldRegency,hasSuccessionLead,trustedOfficials} from '@/engine/endings';
import {hasCourtAlly,seniorRankSupport,coupBlock} from '@/engine/palaceAccess';
import {advanceXun,birthNewChild,evaluateQualifiedEndings} from '@/engine/progression';
import {personAvailable,householdAction} from '@/engine/palaceLife';
import {lifeCatalog} from '@/engine/courtLife';
import {crisisBacker} from '@/engine/crisis';
import {pupilStatus,supportPupil} from '@/engine/courtCareers';
import {prospects} from '@/data/courtCareers';
import {createPinia,setActivePinia} from 'pinia';
import {useGameStore} from '@/stores/gameStore';
import {decideLegacy,legacySteps} from '@/engine/legacies';

function game(){const s=createInitialGameState();initCourt(s,false,'balance-regression');return s;}
describe('数值与长年生存回归',()=>{
 it('自然死亡可以真正进入终局剧场，不会被资格校验挡住或误写为服毒',()=>{
  setActivePinia(createPinia());const g=useGameStore();g.state.pc.age=80;g.state.pc.health=0;
  g.advanceXun();expect(g.state.terminal?.endId).toBe('end_natural');expect(g.state.vn?.event).toBe('ending');
 });
 it('已故学生不能再受资助或重新入仕，耗尽体质的月末也记自然终章',()=>{
  const s=game(),p=prospects[0];lifeCycle(s).supporting![p.id].deceased=true;
  const silver=s.pc.silver;expect(pupilStatus(s,p).fundBlock).toContain('已逝');supportPupil(s,p.id,'fund');expect(s.pc.silver).toBe(silver);
  s.pc.health=0;s.xun=2;expect(advanceXun(s,()=>.99).fatalEndingId).toBe('end_natural');
 });
 it('六种出身共同使用低起点能力，健康储备不误当熟练度削低',()=>{
  for(let seed=0;seed<100;seed++){
   const s=game();initializeStartingAbilities(s,rngFor('start:'+seed));
   expect(s.pc.cunning).toBeLessThanOrEqual(280);expect(s.pc.talent).toBeLessThanOrEqual(300);
   expect(s.pc.health).toBeGreaterThanOrEqual(720);expect(s.pc.military).toBeLessThanOrEqual(35);
   expect(s.pc.favor).toBe(130);
  }
 });
 it('收账、跳过收账与重复调用计息，月末欠款一致',()=>{
  const a=game(),b=game();a.estate.debt=b.estate.debt=100;
  for(let month=3;month<=10;month++){
   a.month=b.month=month;settleEstateMonth(a,()=>.6);accrueLoanInterest(a);accrueLoanInterest(a);accrueLoanInterest(b);
   expect(a.estate.debt).toBe(b.estate.debt);
  }
  const saved=game();restoreSnapshot(saved,createSnapshot(a,'interest'));const debt=saved.estate.debt;
  accrueLoanInterest(saved);expect(saved.estate.debt).toBe(debt);
 });
 it('旧版账簿已经计过的当月利息不会因升级再扣一次',()=>{
  const s=game();s.estate.debt=100;s.estate.collectedMonth=s.year*12+s.month;
  const snapshot=createSnapshot(s,'old-interest');snapshot.schemaVersion=7;snapshot.payload.schemaVersion=7;
  restoreSnapshot(s,snapshot);accrueLoanInterest(s);expect(s.estate.debt).toBe(100);
  s.month++;accrueLoanInterest(s);expect(s.estate.debt).toBe(110);
 });
 it('三条多年事业的最早年月来自真实阶段记录，分别至11、20、30年',()=>{
  for(const [route,years] of [['school',[2,6,11]],['river',[3,8,14,20]],['archive',[5,12,20,30]]] as const){
   const s=game();Object.assign(s.pc,{silver:100000,cunning:1000,talent:1000,prestige:1000,popularity:1000,suspicion:0});
   s.courtOfficials.forEach(o=>{o.bond=900;o.clanRel='ally';});s.npcs.find(n=>n.id==='wen')!.bond=900;
   s.estate.shops.forEach(shop=>{shop.owned=true;shop.status='open';});s.relationships.wen={trust:10,stage:4,lastChapterTurn:0,committed:true};
   s.year=years[0];s.month=1;
   for(const year of years){const step=legacySteps(s).find(x=>x.key==='legacy:'+route)!;
    expect(step.nextYear).toBe(year);s.year=year;s.month=step.chapter.month;expect(decideLegacy(s,step.key,0).block).toBeUndefined();
   }
  }
 });
 it('已经营业的商号不重复收费',()=>{
  const s=game(),silver=s.pc.silver;expect(buyOrReopenShop(s,'silk').ok).toBe(false);expect(s.pc.silver).toBe(silver);
 });
 it('新朝太妃领取奉养月例，不会误领女帝终局待遇',()=>{
  expect(monthlyAllowance(8,'先帝太妃').sal).toBe(56);expect(monthlyAllowance(8,'太后').sal).toBe(210);
  expect(monthlyAllowance(8).sal).toBe(700);
 });
 it('同一个青黛只有一次病程，分册诊治与年岁保持一致',()=>{
  const s=game(),n=s.npcs.find(n=>n.id==='maid_qingdai')!,staff=s.servants.find(n=>n.id==='s1')!;
  staff.health=n.health=500;
  lifeCycle(s).records[n.id]={illness:2,frailty:50,lastTurn:6,warned:false};
  progressLife(s);expect(lifeCycle(s).records[n.id]).toBeUndefined();expect(lifeCycle(s).records.s1.illness).toBe(2);
  expect(vitalHealth(s,n.id)).toBe(492);expect(n.health).toBe(staff.health);
  s.tab='room';s.activeRoom='hospital';expect(treatIllness(s,n.id)).toContain('诊治');expect(n.health).toBe(staff.health);
  const age=n.age;ageWorldOneYear(s);expect(n.age).toBe(age+1);expect(staff.age).toBe(n.age);
 });
 it('养子与原宗室名册不重复衰老或扣血',()=>{
  const s=game(),other=s.otherHeirs[0];
  s.children=[{...s.children[0],id:'adopt_'+other.id,age:10,health:600}];other.age=10;other.health=600;
  lifeCycle(s).records['adopt_'+other.id]={illness:2,frailty:0,lastTurn:6,warned:false};
  progressLife(s);expect(other.health).toBe(592);expect(s.children[0].health).toBe(592);
 });
 it('太医药童等非主名册同样有真实生老病死',()=>{
  const s=game();const doctor=lifeCycle(s).supporting!.doctor_lin;doctor.health=10;
  lifeCycle(s).records.doctor_lin={illness:3,frailty:0,lastTurn:6,warned:true};progressLife(s);
  expect(doctor.deceased).toBe(true);expect(personAvailable(s,'doctor_lin',false)).toBe(false);
  s.tab='room';s.activeRoom='hospital';expect(lifeCatalog(s,'doctor_lin')).toHaveLength(0);
 });
 it('照料与反复服药不能抹掉衰老上限，已故人物不能补活',()=>{
  const s=game();s.pc.age=90;lifeCycle(s).records.pc={illness:0,frailty:800,lastTurn:0,warned:false};
  applyFx(s,{health:100});expect(s.pc.health).toBeLessThanOrEqual(healthCeiling(s,'pc'));
  const official=s.courtOfficials[0];official.deceased=true;official.health=0;setVitalHealth(s,official.id,1000);
  expect(official.health).toBe(0);expect(isLiving(s,official.id)).toBe(false);
 });
 it('生育同时考虑双方年龄和母体健康，暗孕不伪装成孩子已婚',()=>{
  expect(conceptionChance(25,30,800,.3)).toBeGreaterThan(conceptionChance(42,30,800,.3));
  expect(conceptionChance(25,75,800,.3)).toBeLessThan(conceptionChance(25,30,800,.3));
  expect(conceptionChance(50,30,800,.3)).toBe(0);expect(conceptionChance(17,30,800,.3)).toBe(0);
  const s=game(),child=birthNewChild(s,'隐秘人物',()=>.5);expect(child.spouse).toBe('');expect(child.realFatherName).toBe('隐秘人物');
 });
 it('故去朝臣与孩子不再提供作保、晋升和储位竞争助力',()=>{
  const s=game();for(const n of s.npcs){n.bond=900;n.deceased=true;}for(const o of s.courtOfficials){o.bond=900;o.deceased=true;}
  s.pc.rankIdx=5;expect(hasCourtAlly(s)).toBe(false);expect(trustedOfficials(s)).toBe(0);expect(seniorRankSupport(s)).not.toBe('');
  s.crisis.source='rival';expect(crisisBacker(s)).toBeUndefined();
  s.otherHeirs.forEach(h=>{h.support=1000;h.deceased=true;});expect(hasSuccessionLead(s,800)).toBe(true);
 });
 it('储望上限仍有平局解法，但低于活着的竞争者不会胜出',()=>{
  const s=game();s.otherHeirs=[{...s.otherHeirs[0],gender:'male',support:1000}];
  s.pc.prestige=950;s.courtOfficials.slice(0,3).forEach(o=>{o.bond=800;o.clanRel='ally';});
  expect(hasSuccessionLead(s,1000)).toBe(true);expect(hasSuccessionLead(s,990)).toBe(false);
 });
 it('在任官员离世后岁首补缺，故人、人情、婚约与新任分开',()=>{
  const s=game(),old=s.courtOfficials[0];old.deceased=true;old.bond=950;old.clanRel='inlaw';old.dirtFound=true;
  reviewCourtPersonnel(s);expect(s.courtOfficials).toHaveLength(16);s.year=2;s.month=1;s.xun=0;reviewCourtPersonnel(s);
  const next=s.courtOfficials.find(o=>o.id.startsWith('new_off_'))!;
  expect(next.id).not.toBe(old.id);expect(next.bond).toBeLessThan(200);expect(next.clanRel).toBe('neutral');expect(next.dirtFound).toBe(false);
  reviewCourtPersonnel(s);expect(s.courtOfficials).toHaveLength(17);
  const save=game();restoreSnapshot(save,createSnapshot(s,'office'));expect(save.courtOfficials.some(o=>o.id===next.id)).toBe(true);
 });
 it('新帝不继承先帝亲密关系，旧妃不进入子辈绿头牌，太妃可以继续宫务',()=>{
  const s=game();lifeCycle(s).successionPending=true;s.children=[{...s.children[0],age:12,health:750,support:1000,gender:'male'}];s.otherHeirs=[];
  s.relationships[s.children[0].id]={trust:10,stage:3,lastChapterTurn:1,committed:true};s.relationships.emperor={trust:10,stage:4,lastChapterTurn:1,committed:true};
  succeedEmperor(s);expect(s.emp.age).toBe(12);expect(s.emp.health).toBe(750);expect(s.relationships.emperor).toBeUndefined();expect(s.relationships.c1).toBeUndefined();
  expect(s.queenState.status).toBe('vacant');expect(Object.values(s.court.actors).every(a=>a.status!=='active')).toBe(true);
  expect(householdAction(s,'style','medicine')).not.toContain('冷宫');
 });
 it('普通新人与仅堆兵权不能立即逼宫，成年皇子不能冒充幼帝摄政',()=>{
  const s=game();s.pc.military=1000;s.pc.popularity=1000;expect(coupBlock(s)).not.toBe('');
  s.year=8;s.pc.rankIdx=6;s.emp.tyranny=80;s.pc.ruthless=800;s.courtOfficials.slice(0,2).forEach(o=>{o.bond=800;o.clanRel='ally';});
  s.children=[{...s.children[0],gender:'male',age:30,health:800,support:900,virtue:900}];expect(canHoldRegency(s)).toBe(false);
  s.children[0].age=12;expect(canHoldRegency(s)).toBe(true);s.children[0].deceased=true;expect(canHoldRegency(s)).toBe(false);
 });
 it('高段修习积累的小数跨存档保留，诗名结局不因宫志截断丢失',()=>{
  const s=game();s.pc.talent=950;applyFx(s,{talent:2});const save=game();restoreSnapshot(save,createSnapshot(s,'training'));
  for(let n=0;n<20;n++){applyFx(s,{talent:2});applyFx(save,{talent:2});}expect(save.pc.talent).toBe(s.pc.talent);
  s.pc.talent=990;s.pc.popularity=800;s.items.find(i=>i.id==='rare_zither_score')!.qty=1;s.chronicles=[];
  for(let year=1;year<=3;year++)s.storyHistory['poetry-champion-'+year]={result:'won',turn:year*36};
  expect(evaluateQualifiedEndings(s).some(e=>e.id==='end_master_poet')).toBe(true);
 });
});
