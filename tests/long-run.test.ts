import { requestExit } from '@/engine/outerAccess';
import { beforeEach, describe, expect, it } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import { useGameStore } from '@/stores/gameStore';
import { createInitialGameState, createSnapshot, restoreSnapshot } from '@/engine/stateFactory';
import { advanceXun, evaluateQualifiedEndings } from '@/engine/progression';
import { admitDraft, courtFact, initCourt, prepareDraft } from '@/engine/courtPlan';
import { useCourtEvidence, witnessCourtIntent } from '@/engine/court';
import { crisisEvidence } from '@/engine/crisis';
import { settleEstateMonth } from '@/engine/economy';
import { legacySteps } from '@/engine/legacies';
import { availableStories } from '@/engine/palaceStories';
import { ENDINGS } from '@/data/events';

beforeEach(() => setActivePinia(createPinia()));

describe('跨年游历', () => {
  it.each([['school', 11], ['river', 20], ['archive', 30]] as const)('%s 双分支可达且不强制退休', (route, year) => {
    const outcomes = new Set<string>();
    for (const choice of [0, 1]) {
      const g = useGameStore();
      const s = g.state;
      Object.assign(s, createInitialGameState());
      s.emp.persId = 'emp_kind';
      s.tab = 'map';
      s.mapLevel = 2;
      Object.assign(s.pc, { suspicion: 0, silver: 40000, popularity: 900, talent: 990, prestige: 900, cunning: 990, rankIdx: 6 });
      for (const o of s.courtOfficials) { o.bond = 850; o.clanRel = 'ally'; }
      for (const shop of s.estate.shops) shop.owned = true;
      Object.assign(s.npcs.find(n => n.id === 'wen')!, { unlocked: true, bond: 950, hostility: 0 });
      s.relationships.wen = { trust: 9, stage: 3, lastChapterTurn: 1 };
      s.year = route === 'school' ? 2 : route === 'river' ? 3 : 5;
      s.month = 1;
      for (let i = 0; i < 4; i++) {
        const step = legacySteps(s).find(x => x.key === 'legacy:' + route);
        if (!step) break;
        s.year = step.nextYear;
        s.month = step.chapter.month;
        s.selectedLocId = step.place.id;
        s.ap = 3;
        if(step.place.zone === 'outer') requestExit(s,'rank');
        g.visitLegacy(step.key);
        expect(s.vn?.event, step.name + step.block + g.toasts.at(-1)?.text).toBe('legacy');
        g.chooseTheaterOption(choice);
        if (step.final) break;
        const snap = createSnapshot(s, '旧约');
        s.storyHistory = {};
        expect(restoreSnapshot(s, snap)).toBe(true);
        expect(s.storyHistory[step.key].result).toHaveLength(i + 1);
      }
      expect(s.year).toBe(year);
      expect(s.vn?.event).toBe('ending');
      const id = s.vn!.ending!.endId;
      expect(ENDINGS.some(e => e.id === id)).toBe(false);
      outcomes.add(id);
      s.vn!.beatIdx = s.vn!.beats.length - 1;
      g.chooseTheaterOption(0);
      expect(g.activeSheet?.name).toBe('ending_settlement');
      if (choice) g.settleDiscoveredEnding();
      else g.closeSheet();
      expect(!!s.terminal).toBe(!!choice);
      g.activeSheet = null;
    }
    expect(outcomes.size).toBe(2);
  });

  it('错过月份可重来，地点、通行证和钱均需核对', () => {
    const g = useGameStore();
    const s = g.state;
    Object.assign(s, { year: 2, month: 5, tab: 'map', mapLevel: 2, selectedLocId: 'loc_academy' });
    expect(legacySteps(s)[0].nextYear).toBe(3);
    s.year = 3;
    s.month = 2;
    s.items.forEach(i => i.qty = 0);
    g.visitLegacy('legacy:school');
    expect(s.vn).toBeNull();
    s.pc.rankIdx = 6;
    requestExit(s,'rank');
    s.pc.silver = 90;
    g.visitLegacy('legacy:school');
    g.chooseTheaterOption(0);
    expect(s.pc.silver).toBe(90);
    expect(s.vn?.event).toBe('legacy');
    g.chooseTheaterOption(1);
    expect(s.storyHistory['legacy:school'].result).toBe('1');
    expect(legacySteps(s)[0].nextYear).toBe(7);
  });

  it('只纳留牌者，不重复入宫，也不重置旧人', () => {
    const s = createInitialGameState();
    initCourt(s, false, 'draft');
    s.year = 12;
    s.triggeredFixedEvents = ['fy_y12_m3'];
    prepareDraft(s);
    const original = s.court.actors.hua;
    s.courtCandidates.forEach((c, i) => c.status = i ? '撂牌子' : '留牌子');
    expect(admitDraft(s)).toBe(1);
    expect(admitDraft(s)).toBe(0);
    expect(s.court.actors.hua).toBe(original);
    expect(s.court.actors.court_consort_12_cand1.profile.name).toBe(s.courtCandidates[0].name);
    expect(s.court.actors.court_consort_12_cand2).toBeUndefined();
  });

  it('跨年分娩和受封记入正月，新生儿不多算一岁', () => {
    const s = createInitialGameState();
    Object.assign(s, { month: 12, xun: 2, children: [] });
    Object.assign(s.pregnancy, { active: true, discovered: true, month: 9 });
    Object.assign(s.pc, { monthsInRank: 9, prestige: 550, favor: 550 });
    advanceXun(s, () => 0.5);
    expect(s.children[0]).toMatchObject({ age: 0, birthYear: 2 });
    expect(s.chronicles.some(c => c.date.includes('13月'))).toBe(false);
  });

  it('降位后凤印归还，资历重新计算', () => {
    const s = createInitialGameState();
    Object.assign(s.pc, { rankIdx: 7, monthsInRank: 38 });
    s.queenState.holderNpcId = 'pc';
    Object.assign(s.crisis, { active: true, day: 3, pressure: 76 });
    advanceXun(s);
    expect(s.queenState).toMatchObject({ status: 'vacant', holderNpcId: '' });
    expect(s.pc).toMatchObject({ rankIdx: 6, monthsInRank: 0 });
  });

  it('未收账也计息，已记功不会每月反复受赏', () => {
    const s = createInitialGameState();
    s.estate.debt = 100;
    s.xun = 2;
    advanceXun(s, () => 0.6);
    expect(s.estate.debt).toBe(110);
    s.estate.mode = 'treasury';
    settleEstateMonth(s, () => 0.6);
    const favor = s.pc.favor;
    s.xun = 2;
    advanceXun(s, () => 0.6);
    const afterPassage = s.pc.favor;
    expect(afterPassage).toBeLessThanOrEqual(favor);
    expect(s.estate.debt).toBe(121);
    settleEstateMonth(s, () => 0.6);
    expect(s.pc.favor).toBe(afterPassage);
  });

  it('亲眼所见可以当庭出证，普通送礼不能用来举报暗害', () => {
    const s = createInitialGameState();
    initCourt(s, false, 'reports');
    s.crisis.accuserId = 'hua';
    for (const action of ['gift', 'frame']) {
      s.court.schedule.push({ id: action, action, actor: 'hua', target: 'pc', ap: 1, location: 'loc_prison',
        sub: 0, status: 'scheduled', known: false, turn: 6, witnessed: false });
      const evidence = witnessCourtIntent(s, 'loc_prison')!;
      if (action === 'gift') expect(useCourtEvidence(s, evidence.id, 'report')).toBeNull();
      else {
        for (let i = 0; i < 605; i++) courtFact(s, { actor: 'queen', kind: 'plot', target: 'hua', detail: '后事', public: false });
        expect(crisisEvidence(s)?.fact?.id).toBe(evidence.id);
        expect(useCourtEvidence(s, evidence.id, 'report')).toBeTruthy();
        expect(crisisEvidence(s)).toBeUndefined();
      }
    }
  });

  it('定约后可重叙，同类结局保留每位同行人', () => {
    const s = createInitialGameState();
    s.pc.age = 23;
    s.pc.mood = 950;
    s.pc.talent = 800;
    s.items.find(i => i.id === 'rare_map_escape')!.qty = 1;
    for (const id of ['rom_actor', 'rom_master']) {
      Object.assign(s.npcs.find(n => n.id === id)!, { unlocked: true, bond: 960, hostility: 0 });
      s.relationships[id] = { committed: true, trust: 10, stage: 4, lastChapterTurn: 6 };
      s.storyHistory[id === 'rom_actor' ? 'actor_understudy' : 'master_clock'] = { result: 'ally', turn: 1 };
    }
    const choices = () => evaluateQualifiedEndings(s).filter(e => e.id === 'end_elope_other');
    expect(choices()).toHaveLength(0);
    s.month = 6;
    expect(availableStories(s, 'rom_actor', 'personal').some(e => e.id === 'promise_rom_actor')).toBe(true);
    s.storyHistory.promise_rom_actor = { result: 'secret', turn: 15 };
    expect(choices()).toHaveLength(1);
    s.year++;
    expect(choices().map(c => c.npcId)).toEqual(['rom_actor', 'rom_master']);
  });
});