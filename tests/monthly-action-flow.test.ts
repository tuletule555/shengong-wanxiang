import { describe,it,expect,afterEach,vi } from 'vitest';
import { nextTick } from 'vue';
import { createPinia,setActivePinia } from 'pinia';
import { useGameStore } from '@/stores/gameStore';
import { initCourt,courtTurn } from '@/engine/courtPlan';
import { createSnapshot,restoreSnapshot } from '@/engine/stateFactory';
import { requestExit,hasSafeOuterPass,recallExpiredOuting } from '@/engine/outerAccess';

afterEach(()=>{vi.restoreAllMocks();vi.useRealTimers();});
function game(){
 vi.useFakeTimers();vi.spyOn(Math,'random').mockReturnValue(0.999);
 setActivePinia(createPinia());const g=useGameStore(),s=g.state;
 s.tab='chamber';s.month=5;s.xun=0;s.year=1;s.ap=3;
 s.settings.soundOn=false;s.settings.autoSave=false;
 s.emp.persId='emp_kind';s.emp.tyranny=0;s.emp.health=100;
 s.consort.quietUntilTurn=99999;s.pc.suspicion=0;s.pc.favor=100;s.pc.health=1000;s.pc.rankIdx=0;
 s.triggeredFixedEvents=Array.from({length:12},(_,i)=>'fy_y1_m'+(i+1));
 initCourt(s,false,'monthly-action-tests');
 s.court.current!.events=[];s.court.current!.macro=[];s.court.current!.plots=[];
 for(const npc of s.npcs){npc.hostility=0;npc.allied=true;}
 return g;
}
describe('三旬自动推进与月度门禁',()=>{
 it('真实执行三次行动后自动进入中旬，再三次进下旬，九点后停住并只提示一次',async()=>{
  const g=game(),s=g.state;
  for(let turn=0;turn<3;turn++){
   for(const [i,id] of ['mirror','study','incense'].entries()){
    g.performDailyAction(id,{mood:1},id);
    if(i<2){await nextTick();expect(s.xun).toBe(turn);expect(s.ap).toBe(2-i);}
   }
   await nextTick();
   expect(s.month).toBe(5);expect(s.xun).toBe(Math.min(turn+1,2));expect(s.ap).toBe(turn<2?3:0);
  }
  expect(g.monthActionsLeft).toBe(0);
  expect(g.toasts.filter(t=>t.text.includes('本月九点行动'))).toHaveLength(1);
  g.openSheet('inventory');g.closeSheet();await nextTick();
  expect(s.month).toBe(5);expect(s.ap).toBe(0);
  expect(g.toasts.filter(t=>t.text.includes('本月九点行动'))).toHaveLength(1);
 });
 it('多步剧情先办完，最后一点不会在问答途中换旬',async()=>{
  const g=game(),s=g.state;s.ap=1;
  s.npcs.find(n=>n.id==='wen')!.unlocked=true;
  g.openLifeEpisode('wen');await nextTick();
  expect(s.ap).toBe(0);expect(s.xun).toBe(0);expect(s.vn?.event).toBe('life');
  g.chooseTheaterOption(0);await nextTick();
  expect(s.xun).toBe(0);expect(s.vn?.choices).toHaveLength(3);
  g.chooseTheaterOption(0);await nextTick();expect(s.xun).toBe(0);
  g.closeTheater();await nextTick();expect(s.xun).toBe(1);expect(s.ap).toBe(3);
 });
 it('直接由引擎扣点的行为也自动换旬，不仅监听起居按钮',async()=>{
  const g=game(),s=g.state;s.ap=1;
  expect(g.startPoetry('imperial')).toBe(true);await nextTick();
  expect(s.xun).toBe(1);expect(s.ap).toBe(3);
 });
 it('普通操作最后一点结清后自动收起窗口换旬，不需另点关闭且不重复扣行动',async()=>{
  const g=game(),s=g.state;s.ap=1;
  g.openSheet('inventory');g.consumeAp(1);await nextTick();
  expect(g.activeSheet).toBeNull();expect(s.xun).toBe(1);expect(s.ap).toBe(3);
  await nextTick();expect(s.xun).toBe(1);
 });
 it('耗尽本月后点击下月只跨到下一月，发新行动点',async()=>{
  const g=game(),s=g.state;s.xun=2;s.ap=0;await nextTick();
  g.requestNextMonth();await nextTick();
  expect(s.month).toBe(6);expect(s.xun).toBe(0);expect(s.ap).toBe(3);expect(g.monthActionsLeft).toBe(9);
  await nextTick();expect(s.month).toBe(6);expect(s.xun).toBe(0);
 });
 it('提前下月先提示剩余点数，取消保留当前进度，确认后依序推进三旬',async()=>{
  const g=game(),s=g.state;
  g.requestNextMonth();expect(g.activeSheet?.name).toBe('next_month');expect(g.monthActionsLeft).toBe(9);
  g.closeSheet();await nextTick();expect(s.month).toBe(5);expect(s.ap).toBe(3);
  const before=courtTurn(s);g.requestNextMonth();g.startNextMonth();await nextTick();
  expect(courtTurn(s)-before).toBe(3);expect(s.month).toBe(6);expect(s.xun).toBe(0);expect(s.ap).toBe(3);
 });
 it('提前下月遇节庆会停下，处理完再继续，无需重复点下月',async()=>{
  const g=game(),s=g.state;
  s.triggeredFixedEvents=[];g.requestNextMonth();g.startNextMonth();await nextTick();
  expect(g.activeSheet?.name).toBe('fixed_event');expect(s.month).toBe(5);
  g.resolveFixedEventChoice(0);await nextTick();
  // 下一月的固定节庆也正常出现，但月份不再继续跨越。
  expect(s.month).toBe(6);expect(s.xun).toBe(0);
  if(g.activeSheet?.name==='fixed_event')g.resolveFixedEventChoice(0);
  await nextTick();expect(s.month).toBe(6);expect(s.xun).toBe(0);
 });
 it('危机使用专门逐日流程，自动换旬和下月都不能跳过庭审',async()=>{
  const g=game(),s=g.state;s.crisis.active=true;s.crisis.day=1;s.ap=0;
  await nextTick();expect(s.xun).toBe(0);expect(s.crisis.day).toBe(1);
  g.requestNextMonth();await nextTick();expect(s.month).toBe(5);expect(s.crisis.day).toBe(1);
 });
 it('两点行动不足时不扣点，不凭空补充本旬AP',async()=>{
  const g=game(),s=g.state;s.ap=1;
  expect(g.consumeAp(2)).toBe(false);await nextTick();expect(s.ap).toBe(1);expect(s.xun).toBe(0);
 });
 it('读档中耗尽的行动会继续自动换旬，九点已尽仍留在当月',async()=>{
  const g=game(),s=g.state;s.ap=0;
  restoreSnapshot(s,createSnapshot(s,'upper'));await nextTick();expect(s.xun).toBe(1);expect(s.ap).toBe(3);
  s.xun=2;s.ap=0;restoreSnapshot(s,createSnapshot(s,'last'));await nextTick();
  expect(s.month).toBe(5);expect(s.xun).toBe(2);expect(s.ap).toBe(0);
 });
 it('当月三旬共用一次许可，回宫再出去也不重收费，跨月失效',()=>{
  const g=game(),s=g.state;s.pc.rankIdx=6;
  expect(requestExit(s,'rank').ok).toBe(true);
  const ap=s.ap,silver=s.pc.silver;
  for(const xun of [1,2] as const){s.xun=xun;expect(hasSafeOuterPass(s).ok).toBe(true);expect(recallExpiredOuting(s)).toBe(false);requestExit(s,'bribe',()=>0);}
  expect(s.ap).toBe(ap);expect(s.pc.silver).toBe(silver);
  s.month++;expect(hasSafeOuterPass(s).ok).toBe(false);expect(recallExpiredOuting(s)).toBe(true);
 });
 it('旧旬许可读档自动兼容为原月份通行，跨年不能延长',()=>{
  const g=game(),s=g.state;s.month=12;s.year=2;s.xun=2;
  s.outerPass={grantedXunKey:'2_12_0',method:'本旬已验放，换旬回宫'};
  restoreSnapshot(s,createSnapshot(s,'old'));
  expect(hasSafeOuterPass(s).ok).toBe(true);expect(hasSafeOuterPass(s).reason).toContain('本月');
  s.year=3;s.month=1;s.xun=0;expect(hasSafeOuterPass(s).ok).toBe(false);
 });
});
