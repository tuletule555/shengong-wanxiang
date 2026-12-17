import { describe, it, expect, afterEach, vi } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import { createInitialGameState, createSnapshot, restoreSnapshot } from '@/engine/stateFactory';
import { initCourt, makeCourtPackage, acceptCourtPlan, rngFor } from '@/engine/courtPlan';
import { imperialVisit } from '@/engine/imperialVisits';
import { moveNpcsBySchedule, consumeAp } from '@/engine/progression';
import { lifeLines, nextLifeEpisode, startLifeEpisode, decideLifeEpisode } from '@/engine/courtLife';
import { startContest, answerContest, currentQuestion, contestHint } from '@/engine/poetryContest';
import { CONTEST_QUESTIONS } from '@/data/poetryContest';
import { useGameStore } from '@/stores/gameStore';
import { MAP_LOCATIONS } from '@/data/map';

afterEach(() => { vi.restoreAllMocks(); vi.useRealTimers(); });

describe('宫中人物、外出遇驾与五轮飞花令', () => {
  function ready() {
    const s = createInitialGameState();
    s.pc.age = 23; s.pc.silver = 500; s.pc.favor = 800;
    initCourt(s, false, 'life-tests');
    for (const n of s.npcs) n.unlocked = true;
    return s;
  }
  it('主名册、官员、宫人、皇嗣都有新增对白及分支，隐藏人物仍不可访问', () => {
    const s = ready();
    for (const p of [...s.npcs, ...s.courtOfficials, ...s.palaceServants, ...s.children, ...s.otherHeirs, ...s.servants, ...s.subordinates]) {
      expect(lifeLines(s,p.id).length,p.name).toBeGreaterThanOrEqual(6);
      expect(nextLifeEpisode(s,p.id),p.name).toBeDefined();
    }
    s.npcs.find(n => n.id === 'wen')!.unlocked = false;
    expect(nextLifeEpisode(s,'wen')).toBeUndefined();
    expect(startLifeEpisode(s,'nobody')).toBeUndefined();
  });
  it('事件有两步选择、真实代价和留存记忆，不能重领同一奖励', () => {
    const s = ready(), id = 'off_su', silver = s.pc.silver;
    s.vn = startLifeEpisode(s,id)!;
    const episode = s.vn.eventId;
    expect(s.ap).toBe(2);
    s.vn = decideLifeEpisode(s,0).vn!;
    expect(s.vn.choices).toHaveLength(3);
    s.vn = decideLifeEpisode(s,0).vn!;
    expect(s.pc.silver).toBe(silver-20);
    expect(s.storyHistory['life:' + id + ':' + episode].result).toBe('careful');
    expect(lifeLines(s,id)[0].length).toBeGreaterThan(10);
    decideLifeEpisode(s,0);
    expect(s.pc.silver).toBe(silver-20);
    expect(startLifeEpisode(s,id)).toBeUndefined();
  });
  it('办不成可以明说，少银不能透支，选了捷径也会结怨', () => {
    const s = ready(), id = 'hua', p = s.npcs.find(n=>n.id===id)!;
    s.vn = startLifeEpisode(s,id)!;
    const episode = s.vn.eventId;
    s.vn = decideLifeEpisode(s,0).vn!;
    s.pc.silver = 0;
    expect(decideLifeEpisode(s,0).message).toBeTruthy();
    expect(s.storyHistory['life:hua:' + episode].result).toBe('pending');
    const before=p.hostility;
    decideLifeEpisode(s,1);
    expect(p.hostility).toBeGreaterThan(before);
    expect(s.pc.silver).toBe(0);
  });
  it('中断事件、读档后可继续，继续不重复扣行动点', () => {
    const s = ready();
    startLifeEpisode(s,'off_su');
    const ap = s.ap;
    restoreSnapshot(s,createSnapshot(s,'test'));
    expect(startLifeEpisode(s,'off_su')).toBeDefined();
    expect(s.ap).toBe(ap);
  });
  it('皇帝有性格专属话语及季节场景，生病静养，花费AP不乱刷行程', () => {
    const s = ready(), rng=rngFor('emperor-outings');
    s.emp.persId='emp_filial';
    const first=lifeLines(s,'emperor');
    s.emp.persId='emp_literary';
    expect(lifeLines(s,'emperor')).not.toEqual(first);
    const locs=new Set<string>();
    for(let i=0;i<80;i++){imperialVisit(s,rng);locs.add(s.npcs.find(n=>n.id==='emperor')!.loc);}
    expect(locs.has('loc_garden')).toBe(true);
    expect(locs.has('loc_emperor')).toBe(true);
    const before=s.npcs.find(n=>n.id==='emperor')!.loc;
    consumeAp(s,1,rng);
    expect(s.npcs.find(n=>n.id==='emperor')!.loc).toBe(before);
    s.emp.health=100;
    moveNpcsBySchedule(s,rng);
    expect(s.npcs.find(n=>n.id==='emperor')!.loc).toBe('loc_emperor');
  });
  it('AI可调整年度出行倾向，未知地点、无限权重与错误月份被过滤', () => {
    const s=ready(), base=makeCourtPackage(s,1);
    const accepted=acceptCourtPlan(s,base,{version:1,year:1,imperialVisits:[
      {month:5,location:'loc_garden',weight:8},
      {month:5,location:'nowhere',weight:8},
      {month:13,location:'loc_garden',weight:8},
      {month:5,location:'loc_garden',weight:Infinity}
    ]});
    expect(accepted?.imperialVisits).toEqual([{month:5,location:'loc_garden',weight:8}]);
    s.court.current=accepted!; s.court.aiEnabled=true;s.month=5;s.emp.health=900;
    imperialVisit(s,()=>0.99999);
    expect(s.npcs.find(n=>n.id==='emperor')!.loc).toBe('loc_garden');
  });
  it('真实偶遇入口能触发外出的皇帝，御前入口仍须通传', () => {
    vi.useFakeTimers(); setActivePinia(createPinia());
    const g=useGameStore(), s=g.state;
    s.settings.soundOn=false;
    s.npcs.find(n=>n.id==='emperor')!.loc='loc_garden';
    s.npcs.forEach(n=>{if(n.id!=='emperor')n.loc='loc_home';});
    s.pc.favor=800;s.court.actors={};
    g.openLifeEpisode('emperor');expect(s.vn).toBeNull();
    g.triggerDynamicLocEncounter(MAP_LOCATIONS.find(l=>l.id==='loc_garden')!,null,undefined,true);
    expect(s.theaterOpen).toBe(true);
    expect(s.vn?.npcId).toBe('emperor');
  });
  it('隐藏/倒台人物没有事件按钮，危机中不能推进新人物事件', () => {
    const s=ready(), n=s.npcs.find(n=>s.court.actors[n.id])!;
    s.court.actors[n.id].status='dead';
    expect(nextLifeEpisode(s,n.id)).toBeUndefined();
    s.crisis.active=true;
    expect(startLifeEpisode(s,'off_su')).toBeUndefined();
  });
  it('题库无重复选项，四十二题含辨字和典故，难度递进且选项打乱', () => {
    expect(CONTEST_QUESTIONS.length).toBeGreaterThanOrEqual(42);
    for(const q of CONTEST_QUESTIONS)expect(new Set(q.options).size).toBe(q.input ? 1 : 3);
    const s=ready();
    startContest(s,'imperial',rngFor('quiz'));
    const levels=s.poetryContest!.questions.map(row=>CONTEST_QUESTIONS.find(q=>q.id===row.id)!.level);
    expect(levels).toEqual([2,2,3,3,3]);
    expect(s.poetryContest!.questions.some(q=>q.answerIdx!==0)).toBe(true);
    expect(new Set(s.poetryContest!.questions.map(q=>q.id)).size).toBe(5);
  });
  it('读档保留题序与答题进度，不能借关闭重开刷题，终局奖励只给一次', () => {
    const s=ready();
    expect(startContest(s,'imperial',rngFor('quiz-save'))).toBe(true);
    answerContest(s,currentQuestion(s)!.answerIdx);
    const questions=structuredClone(s.poetryContest!.questions);
    restoreSnapshot(s,createSnapshot(s,'test'));
    expect(s.poetryContest!.index).toBe(1);
    expect(startContest(s,'imperial')).toBe(false);
    expect(s.poetryContest!.questions).toEqual(questions);
    for(let i=0;i<4;i++)answerContest(s,currentQuestion(s)!.answerIdx);
    expect(s.poetryContest!.score).toBe(5);
    expect(s.chronicles.filter(c=>c.title==='飞花令夺魁')).toHaveLength(1);
    const silver=s.pc.silver;
    answerContest(s,0);
    expect(s.pc.silver).toBe(silver);
  });
  it('提示须有才艺，一席一次，提示后全对可领奖却不计魁首', () => {
    const s=ready(); startContest(s,'imperial',rngFor('hint'));
    s.pc.talent=500;expect(contestHint(s)).toBe(false);
    s.pc.talent=600;expect(contestHint(s)).toBe(true);
    expect(contestHint(s)).toBe(false);
    expect(s.poetryContest!.omitted).not.toBe(currentQuestion(s)!.answerIdx);
    for(let i=0;i<5;i++)answerContest(s,currentQuestion(s)!.answerIdx);
    expect(s.poetryContest!.score).toBe(5);
    expect(s.chronicles.some(c=>c.title==='飞花令夺魁')).toBe(false);
    expect(startContest(s,'salon')).toBe(false);
    s.month+=2;expect(startContest(s,'salon')).toBe(true);
  });
  it('答错会断连，普通清谈全对也不冒充御前魁首', () => {
    const s=ready();startContest(s,'salon',rngFor('salon'));
    answerContest(s,currentQuestion(s)!.answerIdx);
    answerContest(s,(currentQuestion(s)!.answerIdx+1)%3);
    expect(s.poetryContest!.streak).toBe(0);
    for(let i=0;i<3;i++)answerContest(s,currentQuestion(s)!.answerIdx);
    expect(s.poetryContest!.score).toBe(4);
    expect(s.chronicles.some(c=>c.title==='飞花令夺魁')).toBe(false);
  });
});
