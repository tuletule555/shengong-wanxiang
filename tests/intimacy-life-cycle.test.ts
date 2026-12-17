import { describe,it,expect,vi,afterEach } from 'vitest';
import { createPinia,setActivePinia } from 'pinia';
import { createInitialGameState,createSnapshot,restoreSnapshot } from '@/engine/stateFactory';
import { initCourt,courtTurn,rngFor } from '@/engine/courtPlan';
import { INTIMATE_SCENES } from '@/data/intimateScenes';
import { openPrivateScene,intimatePartner,makeIntimateScene,resolveIntimateChoice } from '@/engine/intimacy';
import { officialEncounter,flirtOfficial,officialOrientation,officialInvitation,officialChapter,resolveOfficialChapter,OFFICIAL_MEETING_SCENES } from '@/engine/officialAffections';
import { lifeCatalog } from '@/engine/courtLife';
import { lifeCycle,progressLife,treatIllness,considerSeparation,answerMortalPlot,mortalPlanBlock,beginMortalPlan,succeedEmperor } from '@/engine/mortality';
import { personAvailable } from '@/engine/palaceLife';
import { canSocializeWithNpc } from '@/engine/actionLimits';
import { birthNewChild,advanceXun } from '@/engine/progression';
import { useGameStore } from '@/stores/gameStore';

afterEach(()=>{vi.restoreAllMocks();vi.useRealTimers();});
function state(){
 const s=createInitialGameState();s.pc.age=24;s.pc.gender='female';s.pc.silver=3000;s.settings.soundOn=false;s.settings.autoSave=false;s.tab='chamber';
 initCourt(s,false,'intimacy-tests');
 s.npcs.forEach(n=>n.unlocked=true);s.emp.age=35;s.emp.orientation='both';
 return s;
}
function bond(s:ReturnType<typeof state>,id:string){
 const n=s.npcs.find(n=>n.id===id)!;n.age=25;n.bond=950;n.hostility=0;
 s.relationships[id]={trust:10,stage:4,lastChapterTurn:-99,committed:true};
 return n;
}
describe('成年私语、朝臣边界与宫中生死',()=>{
 it('五十种以上独立亲密题面、九种插画，保留开场、确认、留白与次日',()=>{
  expect(INTIMATE_SCENES.length).toBeGreaterThanOrEqual(50);
  expect(new Set(INTIMATE_SCENES.map(x=>x.title)).size).toBe(INTIMATE_SCENES.length);
  expect(new Set(INTIMATE_SCENES.map(x=>x.art)).size).toBe(9);
  for(const x of INTIMATE_SCENES){expect(x.opening.length).toBeGreaterThanOrEqual(20);expect(x.invitation.length).toBeGreaterThan(6);
  expect(x.close.length).toBeGreaterThan(25);expect(x.morning.length).toBeGreaterThan(10);}
 });
 it('未成年、已故、无定约与低信任均不能开私密场景',()=>{
  const s=state(),n=bond(s,'wen');s.pc.age=17;expect(openPrivateScene(s,n.id)).toBeUndefined();
  s.pc.age=24;n.age=17;expect(openPrivateScene(s,n.id)).toBeUndefined();
  n.age=25;s.relationships.wen.committed=false;expect(openPrivateScene(s,n.id)).toBeUndefined();
  s.relationships.wen.committed=true;n.deceased=true;expect(intimatePartner(s,n.id)).toBeUndefined();
 });
 it.each([['male','male','两位男子'],['female','female','两位女子'],['male','female','她也'],['female','male','他不']])('性别组合%s/%s有相应文案与角色', (pc,other,line)=>{
  const s=state();s.pc.gender=pc as 'male';const n=bond(s,'wen');n.gender=other as 'male';n.orientation='both';
  const vn=openPrivateScene(s,n.id)!;expect(vn.beats[0].text).toContain(line);
  expect(vn.cast).toHaveLength(2);expect(vn.artKey).toBeTruthy();
 });
 it('玩家可以止于闲谈或独处，不损好感，不出现暗孕，也不能重复领奖',()=>{
  const s=state(),n=bond(s,'wen'),before=n.bond;s.vn=openPrivateScene(s,n.id)!;
  const first=resolveIntimateChoice(s,1)!;expect(first.choice).toBe(1);
  expect(n.bond).toBe(before);expect(s.pregnancy.active).toBe(false);expect(s.affair.risk).toBe(0);
  s.vn=first.vn;expect(resolveIntimateChoice(s,0)).toBeUndefined();
 });
 it('深厚交情仍保留对方性格，沉静与爽直不会共用同一情绪池',()=>{
  const s=state(),n=bond(s,'wen');n.personality='沉静寡言';
  let vn=makeIntimateScene(s,n.id)!;
  expect(INTIMATE_SCENES.find(x=>x.id===vn.eventId)?.mood).toBe('reserved');
  n.personality='利落爽直';vn=makeIntimateScene(s,n.id)!;
  expect(INTIMATE_SCENES.find(x=>x.id===vn.eventId)?.mood).toBe('playful');
 });
 it('同一人同旬私语不能刷，读档保存已结算记忆与冷却',()=>{
  const s=state();bond(s,'wen');s.vn=openPrivateScene(s,'wen')!;
  const r=resolveIntimateChoice(s,0)!;expect(s.affair.risk).toBeGreaterThan(0);s.vn=r.vn;
  restoreSnapshot(s,createSnapshot(s,'private'));expect(openPrivateScene(s,'wen')).toBeUndefined();
 });
 it('御前仍由玩家确认后才结算，拒绝不扣宠也不生育',()=>{
  vi.useFakeTimers();setActivePinia(createPinia());const g=useGameStore();Object.assign(g.state,state());
  g.state.consort.summoned=true;const favor=g.state.pc.favor;
  g.attendEmperor();expect(g.state.vn?.event).toBe('intimacy');expect(g.state.pc.favor).toBe(favor);
  g.state.vn!.beatIdx=g.state.vn!.beats.length-1;g.chooseTheaterOption(2);
  expect(g.state.pc.favor).toBe(favor);expect(g.state.pregnancy.active).toBe(false);expect(g.state.consort.summoned).toBe(false);
 });
 it('皇帝本人未成年时，即使旧名册年龄未更新也不得开启亲密剧场',()=>{
  const s=state();s.emp.age=12;s.npcs.find(n=>n.id==='emperor')!.age=40;
  expect(makeIntimateScene(s,'emperor',true)).toBeUndefined();
 });
 it('养心殿朝臣可相遇，四十种公私事件；性向不合与端方性格可能拒绝',()=>{
  const s=state();expect(officialEncounter(s,()=>0)).toBeDefined();expect(OFFICIAL_MEETING_SCENES.length).toBeGreaterThanOrEqual(40);
  const o=s.courtOfficials[0];o.met=true;o.bond=800;o.clanRel='neutral';o.temperament='端方重诺';
  expect(lifeCatalog(s,o.id).length).toBeGreaterThanOrEqual(40);
  const old=o.bond;flirtOfficial(s,o.id,()=>0.99);expect(o.bond).toBeLessThan(old);
  const ap=s.ap;flirtOfficial(s,o.id,()=>0);expect(s.ap).toBe(ap);
 });
 it('朝臣定约必须分阶段和跨时日，不替代原业务，不强行改性向',()=>{
  const s=state(),o=s.courtOfficials.find(o=>officialOrientation(s,o.id)==='female'||officialOrientation(s,o.id)==='both')!;
  o.met=true;o.bond=950;o.clanRel='ally';
  s.relationships[o.id]={stage:0,trust:10,lastChapterTurn:-99};
  for(let i=0;i<3;i++){s.ap=3;s.xun=0;s.month=1;s.year=i+1;
   s.vn=officialChapter(s,o.id)!;expect(s.vn).toBeDefined();resolveOfficialChapter(s,0);s.vn=null;}
  expect(s.relationships[o.id].committed).toBe(true);expect(o.perkKey).toBeTruthy();
  expect(openPrivateScene(s,o.id)).toBeDefined();
 });
 it('生病先有阶段与医治窗口，不可同旬反复服药，旧档无病册也可补全',()=>{
  const s=state();s.tab='room';s.activeRoom='hospital';
  lifeCycle(s).records.pc={illness:3,frailty:0,lastTurn:courtTurn(s),warned:true};s.pc.health=400;
  expect(treatIllness(s,'pc')).toContain('诊治');expect(s.pc.health).toBe(480);
  const silver=s.pc.silver;treatIllness(s,'pc');expect(s.pc.silver).toBe(silver);
  restoreSnapshot(s,createSnapshot(s,'medical'));expect(lifeCycle(s).records.pc.illness).toBe(1);
 });
 it('重病与年岁会损耗真实健康，已故者不能再社交，死亡不复活',()=>{
  const s=state(),n=s.npcs.find(n=>s.court.actors[n.id])!;n.age=82;
  s.court.actors[n.id].profile.health=10;
  lifeCycle(s).records[n.id]={illness:4,frailty:500,lastTurn:courtTurn(s),warned:true};
  progressLife(s);expect(n.deceased).toBe(true);expect(canSocializeWithNpc(s,n)).toBe(false);expect(personAvailable(s,n.id)).toBe(false);
  s.xun=1;progressLife(s);expect(s.court.actors[n.id].status).toBe('dead');
 });
 it('自然死亡有独立终章，人物活得久不等于固定年份强行结束',()=>{
  const s=state();s.year=35;s.pc.health=900;
  expect(advanceXun(s,()=>0.99).fatalEndingId).toBeUndefined();
  s.pc.health=0;expect(advanceXun(s,()=>0.99).fatalEndingId).toBe('end_natural');
 });
 it('产后体弱会留下可诊治记录，去母留子须多重危险条件并有反制时间',()=>{
  const s=state();s.pc.health=250;birthNewChild(s,'',()=>0);expect(lifeCycle(s).records.pc.illness).toBe(2);
  s.year=6;s.pc.family=800;s.pc.favor=300;s.pc.suspicion=850;s.emp.persId='emp_suspicious';
  considerSeparation(s);const p=lifeCycle(s).plot!;expect(p.kind).toBe('separate');expect(p.due).toBeGreaterThan(courtTurn(s));
  s.tab='room';s.activeRoom='hospital';s.ap=3;answerMortalPlot(s,'record');
  expect(answerMortalPlot(s,'record')).toContain('已应对');
  s.xun=0;s.month+=1;s.courtOfficials[0].bond=800;answerMortalPlot(s,'backer');
  s.month+=1;progressLife(s);expect(p.status).toBe('stopped');expect(s.pc.health).toBeGreaterThan(0);
 });
 it('御药案有资历、门路和在任支持门槛，不能单击杀帝也不能用保结代刷筹备',()=>{
  const s=state();expect(beginMortalPlan(s)).not.toContain('已记下');
  Object.assign(s.pc,{rankIdx:4,cunning:950,ruthless:850,suspicion:100});s.year=8;s.coup.empWeakened=true;
  s.courtOfficials.slice(0,2).forEach(o=>{o.bond=850;o.clanRel='neutral';});s.items.find(i=>i.cat==='毒药秘药')!.qty=1;
  expect(mortalPlanBlock(s)).toBe('');expect(beginMortalPlan(s)).toContain('计划已记下');
  expect(s.emp.deceased).not.toBe(true);
  expect(answerMortalPlot(s,'backer')).toContain('不能代替');
  s.month+=2;progressLife(s);expect(lifeCycle(s).plot?.status).toBe('stopped');
 });
 it('宫女太监也会生病离世，诊治能找到真实病册而非只变展示',()=>{
  const s=state(),staff=s.palaceServants[0];staff.age=80;staff.health=10;
  lifeCycle(s).records[staff.id]={illness:4,frailty:500,lastTurn:courtTurn(s),warned:true};
  progressLife(s);expect(staff.deceased).toBe(true);expect(personAvailable(s,staff.id)).toBe(false);expect(lifeCatalog(s,staff.id)).toHaveLength(0);
 });
 it('两段准备均完成后，御药案仍须经过三段时序，支持者倒台会熔断',()=>{
  const s=state();Object.assign(s.pc,{rankIdx:4,cunning:990,ruthless:900,suspicion:0});s.year=8;s.coup.empWeakened=true;
  s.courtOfficials.slice(0,2).forEach(o=>{o.bond=900;o.clanRel='neutral';});s.items.find(i=>i.cat==='毒药秘药')!.qty=1;
  beginMortalPlan(s);const plot=lifeCycle(s).plot!;plot.progress=2;
  s.month+=2;progressLife(s);expect(plot.stage).toBe(1);expect(s.emp.deceased).not.toBe(true);
  s.courtOfficials[0].deceased=true;s.month+=2;progressLife(s);expect(plot.status).toBe('stopped');
 });
 it('去母留子的同一份脉案不能当两份铁证，可出宫后付出代价暂避',()=>{
  const s=state();s.year=6;Object.assign(s.pc,{suspicion:850,family:800,favor:300});
  s.emp.persId='emp_suspicious';birthNewChild(s,'',()=>0);considerSeparation(s);
  s.tab='room';s.activeRoom='hospital';answerMortalPlot(s,'record');s.month++;
  expect(answerMortalPlot(s,'record')).toContain('已保存');
  s.outerPass={grantedMonthKey:s.year+'_'+s.month,grantedXunKey:'',method:'试例验放',outside:true};
  s.estate.shops[0].owned=true;s.estate.shops[0].status='open';const silver=s.pc.silver;
  expect(answerMortalPlot(s,'escape')).toContain('暂避');expect(s.pc.silver).toBe(silver-300);
  expect(lifeCycle(s).plot?.status).toBe('stopped');
 });
 it('已经熔断的移养案不能让日后自然病逝被误记为谋害',()=>{
  const s=state();lifeCycle(s).plot={kind:'separate',stage:0,due:1,progress:2,evidence:1,status:'stopped'};
  s.pc.health=0;expect(advanceXun(s,()=>0.99).fatalEndingId).toBe('end_natural');
 });
 it('赐药阶段直接致命时也应记录为谋害，而非自然病逝',()=>{
  const s=state();s.pc.health=300;
  lifeCycle(s).plot={kind:'separate',stage:1,due:courtTurn(s),progress:0,evidence:0,status:'active'};
  expect(advanceXun(s,()=>0.99).fatalEndingId).toBe('end_murder');
  expect(lifeCycle(s).plot?.status).toBe('completed');
 });
 it('帝王身亡有继位剧场后的继续游玩，幼帝不被自动成年化',()=>{
  const s=state();s.emp.health=0;
  s.children=[{...s.children[0],id:'infant',age:2,support:1000,health:800,gender:'male'}];
  s.otherHeirs=[];
  progressLife(s);expect(s.emp.deceased).toBe(true);expect(lifeCycle(s).successionPending).toBe(true);
  expect(succeedEmperor(s)).toBe(true);expect(s.emp.age).toBe(2);expect(s.pc.rankIdx).toBe(8);
  expect(s.terminal).toBeNull();expect(makeIntimateScene(s,'emperor',true)).toBeUndefined();
 });
});
