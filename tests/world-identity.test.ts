import { afterEach, describe, expect, it, vi } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import { useGameStore } from '@/stores/gameStore';
import { createInitialGameState, createSnapshot, restoreSnapshot } from '@/engine/stateFactory';
import { acceptCourtPlan, initCourt, makeCourtPackage } from '@/engine/courtPlan';
import { applyIdentityHints, dowagerAlive, identityCandidates, recreatedLines, relationshipNeeds, syncDowager, worldText } from '@/engine/worldIdentity';
import { adaptFixedEvent } from '@/engine/worldEvents';
import { disposition } from '@/engine/lifeReactions';
import { giftBlock, goodwillAction, officialGiftBlock } from '@/engine/socialRules';
import { nextRelationshipChapter } from '@/engine/relationships';
import { canSocializeWithNpc } from '@/engine/actionLimits';
import { personAvailable, ensurePalaceLife } from '@/engine/palaceLife';
import { findPendingFixedEvent, moveNpcsBySchedule, evaluateQualifiedEndings } from '@/engine/progression';
import { calcCoupOdds, calcEmpressRace, applyCreationBonuses } from '@/engine/formulas';
import { imperialVisit } from '@/engine/imperialVisits';
import { exitRoutes } from '@/engine/outerAccess';
import { birthdayBeats } from '@/data/festivalScenes';
import { FIXED_ANNUAL_EVENTS } from '@/data/events';
import { rollDestinyDraft } from '@/engine/names';
import { lifePerson, startLifeEpisode, drawLifeLine } from '@/engine/courtLife';
import { requestCourtPlan } from '@/engine/ai';
import { courtOptions } from '@/engine/courtCareers';
import { officialRequestBlock } from '@/engine/worldIdentity';
import { progressLife } from '@/engine/mortality';

afterEach(()=>{vi.unstubAllGlobals();vi.restoreAllMocks();});
const game=(ai=true)=>{const s=createInitialGameState();initCourt(s,ai,'identity-test',true);return s;};
const hint=(id='wen',name='顾怀川',temperament='principled',approach='learning')=>({id,name,age:35,personality:'清正好学',temperament,approach,
  attributes:{insight:650,tact:520,resolve:720,integrity:850,ambition:430,greed:170,loyalty:650,empathy:600,discretion:620}});

describe('开局太后生死',()=>{
  it('天命能产生在世与已故，旧预设的生死选项不能覆盖随机',()=>{
    const s=createInitialGameState();let i=0;
    const rng=()=>[.1,.2,.01,.01,.1,.8,.7,.6,.5,.4,.3][i++%11];
    rollDestinyDraft(s.setupDraft,rng);expect(s.setupDraft.dowagerAlive).toBe(false);
    s.setupDraft.dowagerFate='alive';i=0;rollDestinyDraft(s.setupDraft,rng);expect(s.setupDraft.dowagerAlive).toBe(false);
    expect(s.setupDraft.dowagerFate).toBe('random');
    s.setupDraft.dowagerFate='deceased';i=0;rollDestinyDraft(s.setupDraft,rng);expect(s.setupDraft.dowagerAlive).toBe(false);
    const aliveRoll=[.1,.2,.01,.99,.1,.8,.7,.6,.5,.4,.3];i=0;
    rollDestinyDraft(s.setupDraft,()=>aliveRoll[i++%aliveRoll.length]);expect(s.setupDraft.dowagerAlive).toBe(true);
  });
  it('太后已故无法见面、出行、作保、参加往来，佛堂仍然可存在',()=>{
    const s=game();s.dowager.alive=false;syncDowager(s);
    const d=s.npcs.find(n=>n.id==='dowager')!;d.bond=1000;
    expect(canSocializeWithNpc(s,d)).toBe(false);expect(personAvailable(s,d.id)).toBe(false);expect(lifePerson(s,d.id)).toBeUndefined();
    expect(startLifeEpisode(s,d.id)).toBeUndefined();
    const before=s.pc.silver;
    expect(calcCoupOdds(s).notes.some(n=>n.includes('太后'))).toBe(false);
    s.pc.rankIdx=0;expect(exitRoutes(s).find(r=>r.id==='edict')!.block).not.toBe('');
    s.emp.persId='emp_filial';
    for(let i=0;i<40;i++){imperialVisit(s,()=>i/40);expect(s.npcs.find(n=>n.id==='emperor')!.loc).not.toBe('loc_dowager');moveNpcsBySchedule(s,()=>.9);expect(d.loc).toBe('');}
    expect(s.pc.silver).toBe(before);
  });
  it('立后评分不计算已故太后，旧好感不会解锁礼佛结局',()=>{
    const s=game();const d=s.npcs.find(n=>n.id==='dowager')!;d.bond=1000;d.hostility=0;
    const alive=calcEmpressRace(s).pcScore;s.dowager.alive=false;syncDowager(s);
    expect(calcEmpressRace(s).pcScore).toBe(alive-25);
    s.pc.mood=1000;s.pc.suspicion=0;
    for(let y=1;y<=3;y++)s.storyHistory['cining-vow-'+y]={result:'prayer',turn:y*36};
    expect(evaluateQualifiedEndings(s).some(e=>e.id==='end_buddha')).toBe(false);
    const old=d.bond;applyCreationBonuses(s,{});expect(d.bond).toBe(old);
  });
  it('万寿节、祈雨和先帝旧案有无太后均能结算，已故者不再说话或给虎符',()=>{
    const s=game();s.dowager.alive=false;s.queenState.status='vacant';syncDowager(s);
    expect(birthdayBeats(s).some(b=>b.sprite==='dowager')).toBe(false);
    for(const id of ['fy_y1_m10','fy_y2_m3','fy_y6_m9']){
      const base=FIXED_ANNUAL_EVENTS.find(e=>e.id===id)!;
      const event=adaptFixedEvent(s,base);
      const old=s.npcs.find(n=>n.id==='dowager')!.bond;
      const choice=id==='fy_y1_m10'?1:0;
      expect(event.choices[choice].label).not.toContain('太后');
      const message=event.choices[choice].fn(s,()=>{});expect(message).not.toContain('太后将');
      expect(s.npcs.find(n=>n.id==='dowager')!.bond).toBe(old);
    }
    s.year=2;s.month=3;expect(findPendingFixedEvent(s)?.title).toBe('京畿春旱 · 奉旨祈雨大典');
  });
  it('保存生死，旧档恢复默认在世，跨存档不残留另一个档的缺席状态',()=>{
    const s=game();s.dowager.alive=false;syncDowager(s);const snap=createSnapshot(s,'太后已故');
    const loaded=createInitialGameState();restoreSnapshot(loaded,snap);expect(dowagerAlive(loaded)).toBe(false);
    const old=createSnapshot(createInitialGameState(),'旧档');delete (old.payload.dowager as Record<string,unknown>).alive;
    restoreSnapshot(loaded,old);expect(dowagerAlive(loaded)).toBe(true);expect(loaded.npcs.find(n=>n.id==='dowager')!.unlocked).toBe(true);
  });
  it('新开局会执行选择，不能直接打开已故太后详情或付银请其保举',()=>{
    setActivePinia(createPinia());const g=useGameStore();g.state.setupDraft.dowagerAlive=false;g.enterPalaceFromSetup();
    expect(g.dowagerAlive).toBe(false);g.prologueOpen=false;g.guideOpen=false;g.closeSheet();
    g.openSheet('npc_detail',{npcId:'dowager'});expect(g.activeSheet).toBeNull();
    g.state.pc.rankIdx=6;g.state.pc.monthsInRank=24;g.state.pc.prestige=1000;g.state.queenState={status:'vacant',holderName:'',holderNpcId:'',vacantMonths:12};
    g.openSheet('empress_selection');const money=g.state.pc.silver;g.handleEmpressBoost('dowager');expect(g.state.pc.silver).toBe(money);
  });
  it('寿命推进不会令开局已故太后复活，太后在游玩中去世也会停用相关玩法',()=>{
    const s=game();s.dowager.alive=false;syncDowager(s);progressLife(s);
    expect(s.npcs.find(n=>n.id==='dowager')!.health).toBe(0);expect(s.lifeCycle?.records.dowager.illness).toBe(-1);
    const another=game();const d=another.npcs.find(n=>n.id==='dowager')!;d.health=0;
    progressLife(another);expect(d.deceased).toBe(true);expect(dowagerAlive(another)).toBe(false);
    expect(personAvailable(another,'dowager')).toBe(false);expect(calcCoupOdds(another).notes.some(n=>n.includes('太后'))).toBe(false);
  });
});

describe('AI开局人物重拟',()=>{
  it('只在AI创世重拟，关闭AI保留默认，年度不能给人物重新改名',()=>{
    const offline=game(false), def=offline.npcs.find(n=>n.id==='wen')!.name;
    expect(applyIdentityHints(offline,[hint()])).toHaveLength(0);expect(offline.npcs.find(n=>n.id==='wen')!.name).toBe(def);
    const s=game(), base=s.court.current!;
    const packet=acceptCourtPlan(s,base,{version:1,year:1,characters:[hint()]},true);
    expect(packet?.source).toBe('remote');expect(s.npcs.find(n=>n.id==='wen')!.name).toBe('顾怀川');
    expect(s.court.identitiesFinalized).toBe(true);
    acceptCourtPlan(s,base,{version:1,year:1,characters:[hint('wen','宋知安')]},true);
    expect(s.npcs.find(n=>n.id==='wen')!.name).toBe('顾怀川');
    const yearly=makeCourtPackage(s,2);acceptCourtPlan(s,yearly,{version:1,year:2,characters:[hint('wen','宋知安')],macro:[{template:'war'}]});
    expect(s.npcs.find(n=>n.id==='wen')!.name).toBe('顾怀川');
  });
  it('保留人物职责和关系ID，改名同步履历、业务称呼、旧信与亲属称谓',()=>{
    const s=game();const before=s.courtOfficials.find(o=>o.id==='off_lin')!;const title=before.title,perk=before.perkKey;
    applyIdentityHints(s,[hint(),hint('off_lin','许承礼'),hint('rom_concubine','沈令仪','considerate','service')]);
    expect(worldText(s,'温叙白与温太医共议')).toBe('顾怀川与顾太医共议');
    expect(before.title).toBe(title);expect(before.perkKey).toBe(perk);expect(before.heirMatch.boy).toMatch(/^许/);
    expect(before.personality).toBe('清正好学');expect(s.lettersLog[0].from).toBe('沈令仪');
    expect(s.npcs.find(n=>n.id==='rom_concubine')!.name).toBe('沈令仪');
    expect(s.npcs.find(n=>n.id==='rom_concubine')!.title).not.toContain('苏婉清');
    const loaded=createInitialGameState();restoreSnapshot(loaded,createSnapshot(s,'重拟'));
    expect(loaded.court.identities).toEqual(s.court.identities);expect(loaded.life.people.wen.stats).toEqual(s.life.people.wen.stats);
  });
  it('约束年龄、母子年龄差、数值范围、姓名重复、未知ID和宗室姓氏',()=>{
    const s=game();s.emp.name='赵承安';s.otherHeirs.push({...s.otherHeirs[0],id:'test-child',age:20,motherNpcId:'queen'});
    const ids=applyIdentityHints(s,[{...hint('queen','谢清蘅'),age:5},hint('lu','顾怀川'),hint(),{...hint('off_xie','许怀章'),age:4,power:9999,bond:9999},hint('rom_prince','陈自明'),hint('unlisted','宋清和'),hint('emperor','宋清和')]);
    expect(ids).not.toContain('wen');expect(ids).not.toContain('emperor');expect(ids).not.toContain('unlisted');
    expect(s.npcs.find(n=>n.id==='queen')!.age).toBeGreaterThanOrEqual(36);
    expect(s.npcs.find(n=>n.id==='rom_prince')!.name).toMatch(/^赵/);
    const o=s.courtOfficials.find(o=>o.id==='off_xie')!;expect(o.age).toBe(35);expect(o.power).toBe(95);expect(o.bond).toBe(420);
    expect(identityCandidates(s).some(p=>p.id==='dowager')).toBe(false);
  });
  it('AI性格改变实际收礼、叙事语气和善意行动，职责诊脉仍保留',()=>{
    const s=game();const wen=s.npcs.find(n=>n.id==='wen')!;wen.hostility=0;wen.bond=400;
    expect(giftBlock(s,wen)).not.toBe('');
    applyIdentityHints(s,[{...hint('wen','顾怀川','pragmatic','service'),personality:'务实圆融',attributes:{...hint().attributes,integrity:300,greed:750}}]);
    expect(giftBlock(s,wen)).toBe('');expect(disposition(s,'wen')).toBe('pragmatic');
    expect(goodwillAction(wen,s)?.skill).toBe('cunning');expect(goodwillAction(wen,s)?.label).toContain('公事');
    expect(recreatedLines(s,'wen').length).toBeGreaterThanOrEqual(20);expect(recreatedLines(s,'wen').join('')).not.toContain('温叙白');
    expect(drawLifeLine(s,'wen')).toBeDefined();
    const x=s.courtOfficials.find(o=>o.id==='off_xie')!;
    applyIdentityHints(s,[{...hint('off_xie','许怀章','pragmatic','service'),attributes:{integrity:220,greed:780}}]);
    expect(officialGiftBlock(x,s)).toBe('');
  });
  it('论学、共事、坦诚、久处实际改变章节条件，数值高也不能略过',()=>{
    const s=game();s.pc.age=22;const wen=s.npcs.find(n=>n.id==='wen')!;wen.hostility=0;wen.bond=990;
    applyIdentityHints(s,[hint()]);s.pc.talent=200;s.relationships.wen={stage:0,trust:8,lastChapterTurn:-999};
    expect(nextRelationshipChapter(s,wen)).toBeUndefined();s.pc.talent=700;expect(nextRelationshipChapter(s,wen)).toBeDefined();
    s.court.identities!.wen.approach='service';s.relationships.wen.stage=1;expect(nextRelationshipChapter(s,wen)).toBeUndefined();
    s.storyHistory['life:wen:0']={result:'careful',turn:0};expect(nextRelationshipChapter(s,wen)).toBeDefined();
    s.court.identities!.wen.approach='candor';s.pc.maskCrack=80;expect(nextRelationshipChapter(s,wen)).toBeUndefined();
    s.pc.maskCrack=10;s.court.identities!.wen.approach='patience';expect(relationshipNeeds(s,'wen',1).interval).toBe(9);
    s.relationships.wen.lastChapterTurn=0;expect(nextRelationshipChapter(s,wen)).toBeUndefined();
  });
  it('输出不合法保留默认，清正与谨慎性格不会配上明显矛盾的属性',()=>{
    const s=game();const name=s.npcs.find(n=>n.id==='wen')!.name;
    expect(applyIdentityHints(s,[{...hint(),age:NaN},{...hint('lu','<script>'),age:30}])).toHaveLength(0);
    expect(s.npcs.find(n=>n.id==='wen')!.name).toBe(name);
    applyIdentityHints(s,[{...hint(),attributes:{integrity:5,greed:9999}},hint('lu','江载宁','cautious','patience')]);
    expect(s.life.people.wen.stats.integrity).toBeGreaterThanOrEqual(820);expect(s.life.people.wen.stats.greed).toBeLessThanOrEqual(320);
    expect(s.life.people.lu.stats.discretion).toBeGreaterThanOrEqual(700);
  });
  it('朝臣资质影响投书门槛，清正者只凭证弹劾且拒绝用公权牟私',()=>{
    const s=game(),o=s.courtOfficials.find(o=>o.id==='off_gu')!;
    const before=courtOptions(s,o).letterBlock;
    applyIdentityHints(s,[{...hint('off_gu','许敬之'),attributes:{insight:880,integrity:850,greed:150}}]);
    s.pc.cunning=450;expect(courtOptions(s,o).letterBlock).toContain('须达');
    expect(officialRequestBlock(s,o.id,'perk')).toContain('不肯');
    expect(officialRequestBlock(s,o.id,'impeach','hua')).toContain('实证');
    s.npcs.find(n=>n.id==='hua')!.dirtHeld=true;expect(officialRequestBlock(s,o.id,'impeach','hua')).toBe('');
  });
  it('成年皇嗣可重拟但保留皇族姓氏、年龄与血缘，未成年皇嗣不在生成名册',()=>{
    const s=game();s.emp.age=52;s.emp.name='赵承安';
    s.otherHeirs=[{...createInitialGameState().otherHeirs[0],id:'royal_heir_test',age:20,motherNpcId:'',motherName:'已故妃嫔'}];
    ensurePalaceLife(s);applyIdentityHints(s,[{...hint('royal_heir_test','陈自明'),age:99}]);
    expect(s.otherHeirs[0].name).toBe('赵自明');expect(s.otherHeirs[0].age).toBe(36);expect(s.otherHeirs[0].motherName).toBe('已故妃嫔');
    s.otherHeirs.push({...s.otherHeirs[0],id:'young',age:12});
    expect(identityCandidates(s).some(p=>p.id==='young')).toBe(false);
  });
  it('与原有创世共用一次请求，含重拟契约、太后生死，年度令牌额度保持原样',async()=>{
    const s=game();s.dowager.alive=false;s.settings.apiProfiles[0].apiKey='fixture-only';
    const fetcher=vi.fn(async(_url:unknown,_args:{body:string})=>({ok:true,json:async()=>({choices:[{message:{content:JSON.stringify({version:1,year:1,characters:[hint()]})}}]})}));
    vi.stubGlobal('fetch',fetcher);
    const output=await requestCourtPlan(s,1,true);expect(fetcher).toHaveBeenCalledTimes(1);
    const body=JSON.parse(fetcher.mock.calls[0][1].body), digest=JSON.parse(body.messages[1].content);
    expect(digest.numericUnits.scores).toContain('0..1000');
    expect(digest.numericUnits.percentages).toContain('0..100: tyranny');
    expect(body.max_tokens).toBe(10000);expect(digest.characters.some((n:{id:string})=>n.id==='off_xie')).toBe(true);
    expect(digest.dowager).toEqual({alive:false});expect(body.messages[0].content).toContain('approach');
    acceptCourtPlan(s,s.court.current!,output,true);expect(s.npcs.find(n=>n.id==='wen')!.name).toBe('顾怀川');
  });
});
