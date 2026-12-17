import {describe,it,expect} from 'vitest';
import {createPinia,setActivePinia} from 'pinia';
import {createInitialGameState,createSnapshot,restoreSnapshot} from '@/engine/stateFactory';
import {startCrisis,resolveCrisisAction,ensureCrisisDossier,crisisEvidence,crisisBacker,crisisJudgment} from '@/engine/crisis';
import {advanceXun,consumeAp} from '@/engine/progression';
import {currentTurn} from '@/engine/actionLimits';
import {useGameStore} from '@/stores/gameStore';
import type {CrisisActionKind,GameState} from '@/types/game';

function state(){const s=createInitialGameState();Object.assign(s.pc,{rankIdx:4,silver:3000,cunning:900,talent:900,health:900,suspicion:980});s.emp.persId='emp_kind';s.settings.autoSave=false;return s;}
function day(s:GameState,action:CrisisActionKind){const r=resolveCrisisAction(s,action,()=>0);expect(r.ok,r.message).toBe(true);return advanceXun(s,()=>.99);}
function ally(s:GameState){const q=s.npcs.find(n=>n.id==='queen')!;q.bond=950;q.unlocked=true;q.hostility=0;return q;}
function evidence(s:GameState){s.court.facts.unshift({id:'held-proof',turn:currentTurn(s),actor:'hua',target:'pc',kind:'attack',hostile:true,detail:'亲眼目击伪造口供',public:false});s.court.playerEvidence.push('held-proof');}

describe('御前对质审查与因果修复',()=>{
 it.each([0,1,2,3])('三日暂停旬历，不论入案前余下%d AP，都不能靠审理补点',ap=>{
  const s=state();s.ap=ap;const before=currentTurn(s);startCrisis(s,'suspicion','御前核查',60);
  expect(s.ap).toBe(1);expect(consumeAp(s)).toBe(false);
  advanceXun(s);expect(s.ap).toBe(1);advanceXun(s);expect(s.ap).toBe(1);advanceXun(s);
  expect(s.ap).toBe(ap);expect(currentTurn(s)).toBe(before);
 });
 it('零AP入案仍可每日应对，同日不可连用或换别的手段',()=>{
  const s=state();s.ap=0;startCrisis(s,'affair','风声走漏',84);
  expect(resolveCrisisAction(s,'review_records').ok).toBe(true);expect(resolveCrisisAction(s,'debate').ok).toBe(false);
  advanceXun(s);expect(resolveCrisisAction(s,'review_records').ok).toBe(false);expect(resolveCrisisAction(s,'debate',()=>0).ok).toBe(true);
 });
 it('旧私德把柄只能削弱清名，近期原始暗害目证才实质影响薄弱指控',()=>{
  const a=state(),b=state();startCrisis(a,'rival','告发',77,'hua');startCrisis(b,'rival','告发',77,'hua');
  a.npcs.find(n=>n.id==='hua')!.dirtHeld=true;evidence(b);
  resolveCrisisAction(a,'counter_dirt');resolveCrisisAction(b,'counter_dirt');
  expect(a.crisis.dossier!.evidence).toBe(40);expect(b.crisis.dossier!.evidence).toBe(10);
  expect(a.crisis.pressure).toBeGreaterThan(b.crisis.pressure!);expect(b.court.usedEvidence).toContain('held-proof');
 });
 it('早年的旧目证与无关人的把柄不可顶替本案材料',()=>{
  const s=state();s.year=3;startCrisis(s,'rival','新案',77,'hua');evidence(s);
  s.court.facts[0].turn=currentTurn(s)-19;s.npcs.find(n=>n.id==='queen')!.dirtHeld=true;
  expect(crisisEvidence(s)).toBeUndefined();expect(resolveCrisisAction(s,'counter_dirt').ok).toBe(false);
 });
 it('弱案有可达的无罪路径，先核原件再答辩与作保，裁决和三日记录入宫志',()=>{
  const s=state();s.ap=2;ally(s);startCrisis(s,'affair','传言指控',84);
  day(s,'review_records');day(s,'debate');day(s,'call_backer');
  expect(s.crisis.dossier!.verdict).toBe('嫌疑洗清');expect(s.ap).toBe(2);
  expect(s.chronicles.some(c=>c.title.startsWith('御前案卷')&&c.detail.includes('第3日'))).toBe(true);
 });
 it('认过可以从轻，但压迫即使归零也不会判成完全无罪',()=>{
  const s=state();startCrisis(s,'suspicion','轻案',10);day(s,'concede');advanceXun(s);advanceXun(s);
  expect(s.crisis.dossier!.verdict).toBe('认过从轻 · 留察');expect(s.pc.silver).toBe(2900);
 });
 it('脉案原始记录不能被口才、靠山或旧私德抹去',()=>{
  const s=state();ally(s);startCrisis(s,'pregnancy','脉案',86,'hua');evidence(s);
  const before=s.crisis.dossier!.evidence;day(s,'counter_dirt');day(s,'debate');day(s,'call_backer');
  expect(s.crisis.dossier!.evidence).toBe(before);expect(s.crisis.dossier!.verdict).toBe('降位问责');expect(s.pc.rankIdx).toBe(3);
 });
 it('普通指控再受压也不等于谋逆铁案，重罪须证据与压力同时满足',()=>{
  const s=state();startCrisis(s,'affair','闲言',100);let r=advanceXun(s);r=advanceXun(s);r=advanceXun(s);
  expect(r.fatalEndingId).toBeUndefined();expect(s.pc.rankIdx).toBe(3);
  const hard=state();hard.items.find(i=>i.id==='rare_amnesty_plate')!.qty=0;startCrisis(hard,'pregnancy','重案',99);
  advanceXun(hard);advanceXun(hard);expect(advanceXun(hard).fatalEndingId).toBe('end_execution');
 });
 it('免死金牌减刑仍降位留察，不再清空疑心、保全全部荣宠',()=>{
  const s=state();s.items.find(i=>i.id==='rare_amnesty_plate')!.qty=1;startCrisis(s,'pregnancy','重案',99);
  advanceXun(s);advanceXun(s);const r=advanceXun(s);
  expect(r.fatalEndingId).toBeUndefined();expect(s.pc.rankIdx).toBe(3);expect(s.pc.suspicion).toBe(980);
  expect(s.items.find(i=>i.id==='rare_amnesty_plate')!.qty).toBe(0);expect(s.crisis.dossier!.verdict).toContain('减刑');
 });
 it('原告不能同时当靠山，已故或离任者同样不能具保',()=>{
  const s=state();const q=ally(s);startCrisis(s,'rival','原告皇后',77,q.id);expect(crisisBacker(s)).toBeUndefined();
  q.deceased=true;const o=s.courtOfficials[0];o.bond=1000;o.career!.status='dismissed';expect(crisisBacker(s)).toBeUndefined();
 });
 it('宫变失败时已经消耗的免死金牌仍计入本案，不能三日后重复判死',()=>{
  const s=state();s.items.find(i=>i.id==='rare_amnesty_plate')!.qty=0;startCrisis(s,'coup','已用金牌保命',99);
  s.crisis.dossier!.amnestyUsed=true;advanceXun(s);advanceXun(s);const r=advanceXun(s);
  expect(r.fatalEndingId).toBeUndefined();expect(s.crisis.dossier!.verdict).toBe('降位问责');
 });
 it('帝王性格影响答辩：相同案情与骰面，宽仁与多疑反应不同',()=>{
  const a=state(),b=state();for(const s of [a,b]){s.pc.cunning=500;s.pc.talent=500;startCrisis(s,'rival','相同案情',77,'hua');}
  a.emp.persId='emp_kind';b.emp.persId='emp_suspicious';resolveCrisisAction(a,'debate',()=>.46);resolveCrisisAction(b,'debate',()=>.46);
  expect(a.crisis.pressure).toBeLessThan(77);expect(b.crisis.pressure).toBeGreaterThan(77);
 });
 it('案卷与每日进度随存档保存，同一选择读档不重新掷骰',()=>{
  const s=state();startCrisis(s,'rival','同一案卷',77,'hua');const snap=createSnapshot(s,'审前');
  const first=resolveCrisisAction(s,'debate').message;restoreSnapshot(s,snap);expect(resolveCrisisAction(s,'debate').message).toBe(first);
  const used=createSnapshot(s,'已答辩');restoreSnapshot(s,used);expect(resolveCrisisAction(s,'review_records').ok).toBe(false);
  expect(s.crisis.dossier!.entries).toHaveLength(1);
 });
 it('旧档没有案卷可补齐，不能凭自动疑心封顶抹掉责任',()=>{
  const s=state();Object.assign(s.crisis,{active:true,source:'suspicion',pressure:90,day:3});delete s.crisis.dossier;
  ensureCrisisDossier(s);advanceXun(s);expect(s.pc.suspicion).toBe(980);expect(s.crisis.dossier!.verdict).toBe('降位问责');
  const old=state();Object.assign(old.crisis,{active:true,source:'rival',pressure:0,day:3,used:['concede']});
  expect(ensureCrisisDossier(old).admitted).toBe(true);advanceXun(old);expect(old.crisis.dossier!.verdict).toContain('认过');
 });
 it('待审期间不能回寝宫刷属性、采买临时改案，结案可查看裁决',()=>{
  setActivePinia(createPinia());const g=useGameStore();Object.assign(g.state,state());startCrisis(g.state,'suspicion','小案',10);
  const silver=g.state.pc.silver;g.useOrBuyItem('scheme_confess_note',true);expect(g.state.pc.silver).toBe(silver);
  expect(g.consumeAp()).toBe(false);g.openSheet('chamber_daily');expect(g.activeSheet).toBeNull();
  g.openSheet('crisis_battle');g.advanceCrisisDay();g.advanceCrisisDay();g.advanceCrisisDay();
  expect(g.activeSheet?.name).toBe('crisis_verdict');expect(g.state.crisis.active).toBe(false);
 });
});
