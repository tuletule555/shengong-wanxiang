import { afterEach,describe,it,expect,vi } from 'vitest';
import { createPinia,setActivePinia } from 'pinia';
import { createInitialGameState,createSnapshot,restoreSnapshot } from '@/engine/stateFactory';
import { exitRoutes,requestExit,hasSafeOuterPass,recallExpiredOuting } from '@/engine/outerAccess';
import { rollHomeVisit,offerHomeVisit,decideHomeVisit,homeVisitChance } from '@/engine/imperialHome';
import { offerHomeStay } from '@/engine/imperialAudience';
import { courtTurn } from '@/engine/courtPlan';
import { useGameStore } from '@/stores/gameStore';

afterEach(()=>{vi.restoreAllMocks();vi.useRealTimers();});
function state(){
 const s=createInitialGameState();s.tab='chamber';s.settings.soundOn=false;
 s.pc.age=23;s.pc.rankIdx=1;s.pc.silver=500;s.pc.suspicion=0;s.pc.favor=800;
 s.emp.age=35;s.emp.health=850;s.emp.persId='emp_kind';s.emp.orientation='both';
 s.consort.tabletId='';s.consort.summoned=false;
 s.items.forEach(i=>i.qty=0);return s;
}
describe('出宫前验放与御驾主动到访',()=>{
 it('道具、好感和位分只解锁途径，未办本旬许可不能自动出城',()=>{
  const s=state();
  for(const id of ['intel_disguise_pass','intel_makeup_kit','rare_map_escape'])s.items.find(i=>i.id===id)!.qty=1;
  s.pc.rankIdx=6;s.courtOfficials.find(o=>o.id==='off_huo')!.bond=900;
  expect(hasSafeOuterPass(s).ok).toBe(false);
  expect(requestExit(s,'badge').ok).toBe(true);
  expect(hasSafeOuterPass(s).ok).toBe(true);expect(s.ap).toBe(3);
  s.items.find(i=>i.id==='intel_disguise_pass')!.qty=0;
  expect(hasSafeOuterPass(s).ok).toBe(true);
 });
 it('同月只办理一次，换月换年都失效，实际出游先回宫',()=>{
  const s=state();s.pc.rankIdx=6;
  s.month=12;s.xun=2;expect(requestExit(s,'rank').ok).toBe(true);
  const ap=s.ap,silver=s.pc.silver;requestExit(s,'bribe',()=>0);
  expect(s.ap).toBe(ap);expect(s.pc.silver).toBe(silver);
  s.mapZone='outer';s.mapLevel=2;s.selectedLocId='loc_academy';
  s.year++;s.month=1;s.xun=0;
  expect(hasSafeOuterPass(s).ok).toBe(false);expect(recallExpiredOuting(s)).toBe(true);
  expect(s.mapZone).toBe('inner');expect(s.selectedLocId).toBe('loc_home');
  expect(requestExit(s,'rank').ok).toBe(true);
 });
 it('内廷读档不乱改地图，过期黑市读档回到寝殿',()=>{
  const s=state();s.tab='map';s.mapLevel=2;s.selectedLocId='loc_garden';
  restoreSnapshot(s,createSnapshot(s,'inner'));expect(s.mapLevel).toBe(2);
  s.tab='room';s.activeRoom='blackmarket';s.mapZone='outer';s.selectedLocId='loc_blackmarket';
  restoreSnapshot(s,createSnapshot(s,'old'));expect(s.tab).toBe('chamber');expect(s.mapZone).toBe('inner');
 });
 it('申请与人情受条件限制，纠纷中不放行，不收无资格者的银与AP',()=>{
  const s=state();const lu=s.npcs.find(n=>n.id==='lu')!;
  lu.unlocked=true;lu.bond=800;lu.hostility=600;
  expect(requestExit(s,'guard').ok).toBe(false);expect(s.ap).toBe(3);
  lu.hostility=0;expect(requestExit(s,'guard').ok).toBe(true);
  expect(s.ap).toBe(2);
  s.crisis.active=true;expect(hasSafeOuterPass(s).ok).toBe(false);
  expect(requestExit(s,'bribe').ok).toBe(false);expect(s.pc.silver).toBe(500);
 });
 it('贿门可能失败，消耗不退，失败后不可连点再刷，可改走正规途径',()=>{
  const s=state();expect(requestExit(s,'bribe',()=>0.99).ok).toBe(false);
  expect(s.pc.silver).toBe(440);expect(s.ap).toBe(2);
  expect(s.pc.suspicion).toBeGreaterThan(0);
  expect(requestExit(s,'sneak',()=>0).ok).toBe(false);expect(s.ap).toBe(2);
  s.items.find(i=>i.id==='intel_disguise_pass')!.qty=1;
  expect(requestExit(s,'badge').ok).toBe(true);
 });
 it('易容匣与密道只改变潜出检定，成功会留下风险与破绽',()=>{
  const s=state(), before=exitRoutes(s).find(r=>r.id==='sneak')!.chance;
  expect(requestExit(s,'tunnel').ok).toBe(false);
  s.items.find(i=>i.id==='intel_makeup_kit')!.qty=1;
  expect(exitRoutes(s).find(r=>r.id==='sneak')!.chance).toBeGreaterThan(before);
  expect(requestExit(s,'sneak',()=>0).ok).toBe(true);expect(s.pc.maskCrack).toBeGreaterThan(0);
 });
 it('选择外城区前拦截，办妥后才切地图，取消不改变所在区域',()=>{
  vi.useFakeTimers();setActivePinia(createPinia());const g=useGameStore();Object.assign(g.state,state());
  g.state.tab='map';g.state.mapZone='inner';g.state.selectedLocId='loc_garden';
  expect(g.selectMapZone('outer')).toBe(false);
  expect(g.state.mapZone).toBe('inner');expect(g.state.selectedLocId).toBe('loc_garden');
  expect(g.activeSheet?.name).toBe('palace_exit');g.closeSheet();
  expect(g.state.mapZone).toBe('inner');
  g.state.items.find(i=>i.id==='intel_disguise_pass')!.qty=1;
  g.selectMapZone('outer');g.completeOuterPass('badge');
  expect(g.state.mapZone).toBe('outer');expect(g.state.mapLevel).toBe(1);expect(g.activeSheet).toBeNull();
 });
 it('直接点行市或赌场也先验放，完成后恢复原操作，不误跳到别处',()=>{
  vi.useFakeTimers();setActivePinia(createPinia());const g=useGameStore();Object.assign(g.state,state());
  g.state.items.find(i=>i.id==='intel_disguise_pass')!.qty=1;
  g.openSheet('casino');expect(g.activeSheet?.name).toBe('palace_exit');
  g.completeOuterPass('badge');expect(g.activeSheet?.name).toBe('casino');
  g.closeSheet();g.state.month++;
  g.openSheet('court_market');expect(g.activeSheet?.name).toBe('palace_exit');
  g.completeOuterPass('badge');expect(g.activeSheet?.name).toBe('court_market');
 });
 it('腰牌、易容匣和密道图在行囊中不会误消耗，也不能重复购买刷属性',()=>{
  vi.useFakeTimers();setActivePinia(createPinia());const g=useGameStore();Object.assign(g.state,state());
  for(const id of ['intel_disguise_pass','intel_makeup_kit','rare_map_escape']){
   const item=g.state.items.find(i=>i.id===id)!;item.qty=1;
   const silver=g.state.pc.silver,cunning=g.state.pc.cunning;
   g.useOrBuyItem(id);expect(item.qty).toBe(1);expect(g.activeSheet?.name).toBe('palace_exit');
   g.useOrBuyItem(id,true);expect(item.qty).toBe(1);expect(g.state.pc.silver).toBe(silver);
   expect(g.state.pc.cunning).toBe(cunning);g.closeSheet();
  }
 });
 it('宫外交易后浏览名册仍算外出，回寝殿才结束行程且同旬许可保留',()=>{
  vi.useFakeTimers();setActivePinia(createPinia());const g=useGameStore();Object.assign(g.state,state());
  g.state.pc.rankIdx=6;g.openSheet('court_market');g.completeOuterPass('rank');
  expect(g.state.outerPass.outside).toBe(true);g.closeSheet();g.setTab('archive');
  rollHomeVisit(g.state,()=>0);expect(g.state.homeVisit?.status).toBe('missed');
  g.setTab('chamber');expect(g.state.outerPass.outside).toBe(false);
  expect(hasSafeOuterPass(g.state).ok).toBe(true);
 });
 it('皇帝来访有低概率、性格差别与半年的冷却，召幸别人时不再来访',()=>{
  const s=state();const kind=homeVisitChance(s);expect(kind).toBeGreaterThan(0);expect(kind).toBeLessThan(0.055);
  s.emp.persId='emp_ascetic';expect(homeVisitChance(s)).toBeLessThan(kind);
  s.emp.persId='emp_kind';s.consort.tabletId='hua';expect(homeVisitChance(s)).toBe(0);
  s.consort.tabletId='';expect(rollHomeVisit(s,()=>0)).toBe(true);
  expect(s.homeVisit?.status).toBe('pending');expect(homeVisitChance(s)).toBe(0);
  expect(rollHomeVisit(s,()=>0)).toBe(false);
 });
 it('探病、查问、诗谈依状态触发，不在寝宫会错过且不直接扣宠',()=>{
  const s=state();s.pc.health=200;expect(rollHomeVisit(s,()=>0)).toBe(true);expect(s.homeVisit?.kind).toBe('care');
  const t=state();t.pc.suspicion=800;t.emp.persId='emp_suspicious';
  rollHomeVisit(t,()=>0);expect(t.homeVisit?.kind).toBe('inspection');
  const away=state();away.tab='map';away.mapZone='outer';away.selectedLocId='loc_teahouse';
  const favor=away.pc.favor;expect(rollHomeVisit(away,()=>0)).toBe(false);
  expect(away.homeVisit?.status).toBe('missed');expect(away.pc.favor).toBe(favor);
  expect(away.chronicles[0].title).toBe('错过来访');
 });
 it('来访读档可继续，选择只结算一次，探病与性向不合均不强制侍寝',()=>{
  const s=state();s.pc.health=250;rollHomeVisit(s,()=>0);
  s.vn=offerHomeVisit(s)!;expect(s.vn.event).toBe('home_visit');
  s.vn=decideHomeVisit(s,0).vn!;
  const step=s.homeVisit!.step;
  restoreSnapshot(s,createSnapshot(s,'visit'));expect(s.homeVisit!.step).toBe(step);
  s.vn=offerHomeVisit(s)!;expect(s.vn.choices).toHaveLength(3);
  s.vn=decideHomeVisit(s,0).vn!;const favor=s.pc.favor;
  expect(s.consort.summoned).toBe(false);expect(s.npcs.find(n=>n.id==='emperor')!.loc).toBe('loc_emperor');decideHomeVisit(s,0);expect(s.pc.favor).toBe(favor);
  const t=state();t.emp.orientation=t.pc.gender==='female'?'male':'female';
  t.homeVisit={turn:courtTurn(t),status:'settled',kind:'quiet',step:1};
  expect(offerHomeStay(t,()=>0)).toBe(false);
 });
 it('亲临后仍须另行通过留宿判定，不可借读档反复刷判定',()=>{
  const s=state();s.emp.persId='emp_playboy';s.consort.quietUntilTurn=0;
  s.homeVisit={turn:courtTurn(s),status:'settled',kind:'quiet',step:1};
  expect(offerHomeStay(s,()=>0.99)).toBe(false);expect(offerHomeStay(s,()=>0)).toBe(false);
  s.homeVisit.stayChecked=false;expect(offerHomeStay(s,()=>0)).toBe(true);
  expect(s.consort.source).toBe('御驾留宿');
 });
 it('高优先级弹窗期间不抢占来访，回寝殿后仍有迎驾入口',()=>{
  vi.useFakeTimers();setActivePinia(createPinia());const g=useGameStore();Object.assign(g.state,state());
  g.state.homeVisit={turn:courtTurn(g.state),status:'pending',kind:'quiet',step:0};
  g.openSheet('inventory');expect(g.welcomeHomeVisit()).toBe(false);expect(g.state.vn).toBeNull();
  g.closeSheet();expect(g.welcomeHomeVisit()).toBe(true);expect(g.state.vn?.event).toBe('home_visit');
 });
});
