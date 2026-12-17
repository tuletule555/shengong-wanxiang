import { afterEach, describe, expect, it, vi } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import { createInitialGameState, createSnapshot, restoreSnapshot } from '@/engine/stateFactory';
import { acceptCourtPlan, initCourt, makeCourtPackage } from '@/engine/courtPlan';
import { currentTurn } from '@/engine/actionLimits';
import { requestCourtPlan } from '@/engine/ai';
import { useGameStore } from '@/stores/gameStore';
import { banquetScene, breakPact, callFavor, chooseBanquet, ensurePalaceLife, householdAction, lifeDigest, neutralPact, observePerson, pactAction, personRoster, petitionAction, prepareBanquet, resolveOldTie, secretAction, startBanquet, tickPalaceLife } from '@/engine/palaceLife';
import { banquetThemes, petitions } from '@/data/palaceLife';
import type { GameState } from '@/types/game';

afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); });
function pass(s: GameState, count = 1) {
  const n = currentTurn(s) + count;
  s.year = Math.floor(n / 36) + 1; s.month = Math.floor(n % 36 / 3) + 1; s.xun = n % 3 as 0 | 1 | 2; s.ap = 3;
}
function game() {
  const s = createInitialGameState(); initCourt(s, false, 'affairs-test');
  ensurePalaceLife(s); return s;
}
function offer(s: GameState, actor = 'wen', template = 'school') {
  const id = 'test:' + actor;
  s.court.current!.affairs = [{ id, kind: 'petition', template, actor, target: 'pc', month: s.month, causedBy: 'court' }];
  tickPalaceLife(s); return id;
}

describe('人物内在差异与迁移', () => {
  it('全名册、孩子、未来朝臣都有不同属性，重复查询和存读档不重掷，青黛只有一人', () => {
    const s = game();
    const roster = personRoster(s);
    for (const p of roster) {
      expect(s.life.people[p.id]).toBeDefined();
      expect(Object.values(s.life.people[p.id].stats).every(n => n >= 0 && n <= 1000)).toBe(true);
    }
    expect(roster.filter(p => p.name === '青黛')).toHaveLength(1);
    expect(new Set(Object.values(s.life.people).map(p => JSON.stringify(p.stats))).size).toBe(Object.keys(s.life.people).length);
    const before = JSON.stringify(s.life.people);
    ensurePalaceLife(s); expect(JSON.stringify(s.life.people)).toBe(before);
    const loaded = createInitialGameState(); restoreSnapshot(loaded, createSnapshot(s, '人物'));
    expect(loaded.life.people).toEqual(s.life.people);
    const old = createSnapshot(s, '旧档'); delete old.payload.life;
    restoreSnapshot(loaded, old); expect(loaded.life.people.wen).toBeDefined();
  });
  it('未识人物不显示，察人消耗行动与共用冷却，提供观感并记忆', () => {
    const s = game(); s.npcs.find(n => n.id === 'wen')!.unlocked = false;
    expect(observePerson(s, 'wen')).toContain('尚未认识'); expect(s.ap).toBe(3);
    observePerson(s, 's1'); expect(s.ap).toBe(2);
    observePerson(s, 'off_lin'); expect(s.ap).toBe(2);
    expect(s.life.people.s1.memories[0].text).toContain('观感');
  });
});

describe('主动请托和信用', () => {
  it('需应承、跨旬办理再回话，零银可办，不能同旬刷完或重复领奖', () => {
    const s = game(); s.pc.talent = 600; s.pc.silver = 0;
    const id = offer(s);
    petitionAction(s,id,'work'); expect(s.ap).toBe(3);
    petitionAction(s,id,'accept'); petitionAction(s,id,'deliver'); expect(s.ap).toBe(3);
    petitionAction(s,id,'work'); petitionAction(s,id,'work'); expect(s.ap).toBe(2);
    pass(s); petitionAction(s,id,'work'); petitionAction(s,id,'deliver');
    expect(s.life.petitions[0].status).toBe('done'); expect(s.life.people.wen.owed).toBe(1);
    const b = s.npcs.find(n => n.id === 'wen')!.bond;
    petitionAction(s,id,'deliver'); expect(s.npcs.find(n => n.id === 'wen')!.bond).toBe(b);
    expect(s.pc.silver).toBe(0);
  });
  it('清正的人不接受先谈回报，婉拒不算失约，答应失期会被记住', () => {
    const s = game(); const id = offer(s);
    expect(petitionAction(s,id,'bargain')).toContain('不肯'); expect(s.ap).toBe(3);
    petitionAction(s,id,'decline'); expect(s.life.people.wen.resentment).toBe(0);
    pass(s,6); s.life.lastTurn = -1;
    const second = offer(s, 'lu'); petitionAction(s,second,'accept');
    pass(s,13); tickPalaceLife(s,false);
    expect(s.life.petitions[0].status).toBe('broken'); expect(s.life.people.lu.resentment).toBeGreaterThan(0);
    const resentment = s.life.people.lu.resentment; tickPalaceLife(s,false); expect(s.life.people.lu.resentment).toBe(resentment);
  });
  it('当事人倒台熔断，不让玩家承担无从兑现的承诺', () => {
    const s = game(); const id = offer(s,'hua','accounts');
    petitionAction(s,id,'accept'); s.court.actors.hua.status = 'dead';
    pass(s); tickPalaceLife(s,false);
    expect(s.life.petitions[0].status).toBe('void'); expect(s.life.people.hua.resentment).toBe(0);
  });
});

describe('密卷查证与交易', () => {
  it('目击也须补两路旁证，不能重复查同旬或凭传闻告发，交易仅能一次', () => {
    const s = game(); s.pc.cunning=700;
    s.court.facts.unshift({ id:'real', actor:'hua', target:'pc', turn:currentTurn(s), kind:'attack', public:true, detail:'有原簿可查的一笔差账。' });
    secretAction(s,'hua','seek'); const c=s.life.secrets[0];
    secretAction(s,c.id,'report'); expect(c.status).toBe('open');
    secretAction(s,c.id,'verify'); const ap=s.ap; secretAction(s,c.id,'verify'); expect(s.ap).toBe(ap);
    expect(c.clues).toHaveLength(2); secretAction(s,c.id,'report'); expect(c.status).toBe('open');
    pass(s); secretAction(s,c.id,'verify');
    s.life.people.hua.stats.integrity=400; s.life.people.hua.stats.resolve=500;
    secretAction(s,c.id,'trade'); expect(c.status).toBe('traded'); expect(s.life.people.hua.owed).toBe(1);
    secretAction(s,c.id,'trade'); expect(s.life.people.hua.owed).toBe(1);
    expect(s.life.people.hua.resentment).toBeGreaterThan(0);
  });
  it('失实传闻查明后不能使用，照应证人只付费一次，跨年过期', () => {
    const s=game(); s.pc.cunning=700;
    secretAction(s,'hua','seek'); const c=s.life.secrets[0]; c.truth=false;
    secretAction(s,c.id,'verify'); pass(s); secretAction(s,c.id,'verify');
    expect(c.quality).toBe(0); expect(c.clues.some(x=>x.includes('失实'))).toBe(true);
    const before=s.pc.silver;
    secretAction(s,c.id,'protect'); secretAction(s,c.id,'protect'); expect(s.pc.silver).toBe(before-35);
    secretAction(s,c.id,'report'); expect(c.status).toBe('open');
    pass(s,28); tickPalaceLife(s,false); expect(c.status).toBe('expired');
  });
});

describe('约定、差使与兑现人情', () => {
  it('停争不能凭空变成盟友，按季履行或被设局破坏，无法立即重订', () => {
    const s=game(); s.pc.cunning=600; s.life.people.hua.stats.resolve=500;
    const old=s.npcs.find(n=>n.id==='hua')!.bond;
    pactAction(s,'hua','neutral'); expect(neutralPact(s,'hua')).toBe(true);
    expect(s.npcs.find(n=>n.id==='hua')!.bond).toBe(old);
    breakPact(s,'hua','试图设局'); expect(neutralPact(s,'hua')).toBe(false);
    expect(s.npcs.find(n=>n.id==='hua')!.bond).toBe(old-45);
    pactAction(s,'hua','neutral'); expect(s.life.pacts).toHaveLength(1);
    pass(s,18); pactAction(s,'hua','neutral'); pass(s,9); tickPalaceLife(s);
    expect(s.life.pacts[1].status).toBe('kept');
  });
  it('一人一职，失信管事不能委办，训练有上限且每三旬限一次', () => {
    const s=game(); householdAction(s,'duty','s1','steward');
    householdAction(s,'duty','s1','inquiry'); expect(s.life.household.duties.steward).toBeUndefined();
    expect(s.life.household.duties.inquiry).toBe('s1');
    const skill=s.life.people.s1.stats.insight;
    householdAction(s,'train','s1'); householdAction(s,'train','s1');
    expect(s.life.people.s1.stats.insight).toBe(Math.max(skill,Math.min(780,skill+12)));
    expect(s.servants[0].clever).toBeGreaterThanOrEqual(82);
    pass(s); s.life.household.duties.steward='s1'; s.servants[0].bribedBy='hua';
    s.life.lastTurn=-1; const id=offer(s); petitionAction(s,id,'accept');
    expect(petitionAction(s,id,'delegate')).toContain('能胜任'); expect(s.ap).toBe(3);
  });
  it('兑现人情要有可办的实事，拒绝不扣人情，不能靠请托同旬刷完', () => {
    const s=game(); s.pc.talent=600; s.life.people.lu.owed=2; s.life.people.lu.stats.insight=700;
    callFavor(s,'lu','help'); expect(s.life.people.lu.owed).toBe(2);
    const id=offer(s); petitionAction(s,id,'accept'); petitionAction(s,id,'work');
    callFavor(s,'lu','help'); expect(s.life.people.lu.owed).toBe(2);
    pass(s); callFavor(s,'lu','help'); expect(s.life.people.lu.owed).toBe(1); expect(s.life.petitions[0].progress).toBe(2);
  });
});

describe('宴席与多年回响', () => {
  for (const theme of Object.keys(banquetThemes)) it('宴题「'+banquetThemes[theme as keyof typeof banquetThemes].title+'」各阶段均有正文并可结席',()=>{
    const s=game();s.month=10;s.pc.silver=1000;s.pc.cunning=700;
    prepareBanquet(s,theme,['wen','lu'],'harmony','music','careful');pass(s);expect(startBanquet(s)).toBe('');
    for(let i=0;i<3;i++) {
      expect(banquetScene(s)?.beats[0].text.length).toBeGreaterThan(40);
      expect(banquetScene(s)?.beats[0].text).not.toContain('undefined');
      chooseBanquet(s,[0,2,0][i]);
    }
    expect(s.life.banquet!.stage).toBe(3);chooseBanquet(s,0);expect(s.life.banquet!.status).toBe('finished');
  });
  it('筹备扣费、宾客会拒绝，不能随意邀请天子、当旬开席或半年内重办', () => {
    const s=game(); s.pc.silver=1000;
    expect(prepareBanquet(s,'flowers',['emperor','wen'],'harmony','plain','ordinary')).toContain('两至四');
    expect(s.pc.silver).toBe(1000);
    s.npcs.find(n=>n.id==='hua')!.hostility=800;
    prepareBanquet(s,'flowers',['wen','lu','hua'],'harmony','poetry','careful');
    expect(s.pc.silver).toBe(850); expect(s.life.banquet!.declined).toContain('hua');
    expect(startBanquet(s)).toContain('下旬'); pass(s); expect(startBanquet(s)).toBe('');
    for (const i of [0,2,0,0]) chooseBanquet(s,i);
    expect(s.life.banquet!.status).toBe('finished');
    expect(prepareBanquet(s,'moon',['wen','lu'],'harmony','plain','ordinary')).toContain('半年');
  });
  it('三次连续选择改变同一场宴席的后文与人物关系，存读档可续席且不能反复领奖', () => {
    const make=()=>{const s=game();s.pc.silver=1000;s.pc.cunning=700;prepareBanquet(s,'books',['wen','lu'],'harmony','poetry','careful');pass(s);startBanquet(s);return s;};
    const first=make(), second=make();
    chooseBanquet(first,0); const loaded=createInitialGameState(); restoreSnapshot(loaded,createSnapshot(first,'席间'));
    expect(banquetScene(loaded)?.beats[0].text).toContain('留了余地');
    chooseBanquet(loaded,2);chooseBanquet(loaded,0);
    for (const i of [1,1,0]) chooseBanquet(second,i);
    expect(loaded.life.banquet!.text).not.toBe(second.life.banquet!.text);
    expect(loaded.npcs.find(n=>n.id==='wen')!.bond).toBeGreaterThan(second.npcs.find(n=>n.id==='wen')!.bond);
    const favor=loaded.npcs.find(n=>n.id==='wen')!.bond;
    chooseBanquet(loaded,0); chooseBanquet(loaded,0); expect(loaded.npcs.find(n=>n.id==='wen')!.bond).toBe(favor);
  });
  it('昔日学生入仕一年才带来原则冲突，选择有代价且只结算一次', () => {
    const s=game(); s.apprentices.pupil_wen={stage:3,started:currentTurn(s),training:0,trust:15,choices:[]};
    s.courtOfficials.push({...s.courtOfficials[0], id:'pupil_wen',name:'许照临'});
    tickPalaceLife(s); expect(s.life.oldTies).toHaveLength(0);
    pass(s,36); tickPalaceLife(s); expect(s.life.oldTies).toHaveLength(1);
    const family=s.pc.family;
    resolveOldTie(s,'pupil_wen','principle'); expect(s.pc.family).toBe(family-25);
    const ap=s.ap; resolveOldTie(s,'pupil_wen','protect'); expect(s.ap).toBe(ap);
    expect(lifeDigest(s).oldTies[0].outcome).toBe('principle');
  });
});

describe('年度AI与离线一致性', () => {
  for(const key of Object.keys(petitions)) it('私请「'+petitions[key as keyof typeof petitions].title+'」离线可完成并留回信',()=>{
    const s=game();s.pc.talent=700;s.pc.cunning=700;s.pc.health=800;s.pc.favor=500;
    const id=offer(s,key==='emperor'?'emperor':'wen',key);
    expect(s.life.petitions).toHaveLength(1);expect(s.life.petitions[0].text.length).toBeGreaterThan(60);
    petitionAction(s,id,'accept');petitionAction(s,id,'work');pass(s);petitionAction(s,id,'work');petitionAction(s,id,'deliver');
    expect(s.life.petitions[0].status).toBe('done');expect(s.life.petitions[0].result!.length).toBeGreaterThan(20);
  });
  it('年度最多三请一宴，已处理的事件不回放，危机期间不塞来信', () => {
    const s=game(); const plan=makeCourtPackage(s,2);
    expect(plan.affairs!.filter(a=>a.kind==='petition')).toHaveLength(3);
    expect(plan.affairs!.filter(a=>a.kind==='banquet')).toHaveLength(1);
    const id=offer(s); const count=s.life.petitions.length;
    tickPalaceLife(s); expect(s.life.petitions).toHaveLength(count);
    expect(s.life.agendaDone).toContain(id);
    pass(s,6); s.court.current!.affairs!.push({id:'crisis',kind:'petition',template:'school',actor:'lu',target:'pc',month:s.month,causedBy:'court'});
    s.crisis.active=true; tickPalaceLife(s); expect(s.life.petitions).toHaveLength(count);
  });
  it('AI只能改有限槽位的合法模板和已认识的发起者，不能注入数值或泄露私密因由', () => {
    const s=game(); const plan=makeCourtPackage(s,2);
    const packet=acceptCourtPlan(s,plan,{version:1,year:2,affairs:plan.affairs!.map(a=>({...a,template:a.kind==='petition'?'school':'books',actor:'wen',month:1,causedBy:'bad',narrative:'隐藏的真相',silver:9999}))})!;
    expect(packet).not.toBeNull(); expect(packet.source).toBe('remote');
    expect(packet.affairs!.every((a,i)=>a.month===plan.affairs![i].month)).toBe(true);
    expect(packet.affairs![0].narrative).toBeUndefined(); expect(s.pc.silver).toBeLessThan(9999);
    s.npcs.find(n=>n.id==='wen')!.unlocked=false;
    const again=acceptCourtPlan(s,plan,{version:1,year:2,affairs:[{...plan.affairs![0],actor:'wen'}]})!;
    expect(again.affairs![0].actor).toBe(plan.affairs![0].actor);
  });
  it('求助与宴帖随同一次年度请求输出，没有每旬AI请求', async () => {
    const s=game(); s.court.aiEnabled=true; s.court.next=makeCourtPackage(s,2);
    s.settings.apiProfiles[0].apiKey='test-only';
    const fetcher=vi.fn(async(_url: unknown, _init: { body: string })=>({ok:true,json:async()=>({choices:[{message:{content:'{"version":1,"year":2}'}}]})}));
    vi.stubGlobal('fetch',fetcher); await requestCourtPlan(s,2,false);
    expect(fetcher).toHaveBeenCalledTimes(1);
    const request=JSON.parse(fetcher.mock.calls[0][1].body);
    expect(request.messages[0].content).toContain('affairs');
    const digest=JSON.parse(request.messages[1].content);
    expect(digest.socialTemplates.slots).toHaveLength(4);
    expect(digest.socialLife.people.some((p:{id:string})=>p.id==='off_lin')).toBe(true);
    tickPalaceLife(s);pass(s);tickPalaceLife(s);expect(fetcher).toHaveBeenCalledTimes(1);
    expect(Object.keys(petitions)).toHaveLength(24);expect(Object.keys(banquetThemes)).toHaveLength(12);
  });
  it('剧场必须读到末句才接受选择，关闭重开宴席可接着演', () => {
    setActivePinia(createPinia()); const g=useGameStore(); const s=g.state;
    initCourt(s,false,'stage-test'); s.pc.silver=1000;s.pc.cunning=700;
    prepareBanquet(s,'moon',['wen','lu'],'harmony','plain','careful');pass(s);
    g.beginPalaceBanquet();expect(s.vn?.event).toBe('palace_banquet');
    s.vn!.beats.unshift({speaker:'旁白',sprite:'emperor',text:'前言'});
    g.chooseTheaterOption(0);expect(s.life.banquet!.stage).toBe(0);
    s.vn!.beatIdx=1;g.chooseTheaterOption(0);expect(s.life.banquet!.stage).toBe(1);
    g.closeTheater();g.beginPalaceBanquet();expect(s.vn?.event).toBe('palace_banquet');expect(s.life.banquet!.stage).toBe(1);
  });
});
