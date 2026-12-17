import { describe, expect, it } from 'vitest';
import { ENDINGS, FIXED_ANNUAL_EVENTS, SCENES, SPECIAL_EVENTS } from '@/data/events';
import { NPC_ACTIVITIES, XUN_RUMORS_POOL } from '@/data/rosters';
import { DAILY_FLAVOR_LOGS, ENDING_EPILOGUES, MONTH_SEASONS, POETRY_QUIZ_POOL, getMonthSeason } from '@/data/flavor';
import { ROMANCE_STAGE_CHAPTERS } from '@/data/romanceStories';
import { MAP_LOCATIONS } from '@/data/map';
import { requestExit } from '@/engine/outerAccess';
import { applyCreationBonuses, applyFx, hasSafeOuterPass } from '@/engine/formulas';
import { advanceXun, resolveCrisisAction } from '@/engine/progression';
import { createInitialGameState } from '@/engine/stateFactory';

describe('V3.2 内容扩充与机制合理化', () => {
  it('内容库规模达标且结构完整', () => {
    expect(Object.keys(SCENES).length).toBe(16);
    expect(FIXED_ANNUAL_EVENTS.length).toBe(18);
    expect(SPECIAL_EVENTS.length).toBeGreaterThanOrEqual(54);
    expect(XUN_RUMORS_POOL.length).toBe(36);
    expect(NPC_ACTIVITIES.length).toBe(28);
    expect(POETRY_QUIZ_POOL.length).toBe(18);
    POETRY_QUIZ_POOL.forEach((q) => {
      expect(q.options.length).toBeGreaterThanOrEqual(2);
      expect(q.answerIdx).toBeGreaterThanOrEqual(0);
      expect(q.answerIdx).toBeLessThan(q.options.length);
    });
    expect(MONTH_SEASONS.length).toBe(12);
    expect(getMonthSeason(13)).toBeTruthy();
    ['mirror', 'study', 'incense', 'garden_herb'].forEach((k) => {
      expect((DAILY_FLAVOR_LOGS as Record<string, unknown[]>)[k].length).toBeGreaterThan(0);
    });
  });

  it('特殊事件 ID 唯一，地图剧场引用的场景均存在', () => {
    const ids = SPECIAL_EVENTS.map((e) => e.id);
    expect(new Set(ids).size).toBe(ids.length);
    MAP_LOCATIONS.forEach((l) => {
      if (l.theater) expect(SCENES[l.theater]).toBeTruthy();
    });
  });

  it('9 条攻略线各 4 阶段剧情，20 结局均有判词', () => {
    const chars = Object.keys(ROMANCE_STAGE_CHAPTERS);
    expect(chars.length).toBe(9);
    chars.forEach((c) => {
      const stages = (ROMANCE_STAGE_CHAPTERS as Record<string, unknown>)[c];
      expect(Object.keys(stages as object).length).toBe(4);
    });
    ENDINGS.forEach((e) => {
      const ep = ENDING_EPILOGUES[e.id];
      expect(ep, e.id).toBeTruthy();
      expect(ep.poem.length).toBeGreaterThan(4);
      expect(ep.chronicle.length).toBeGreaterThan(4);
    });
  });

  it('applyFx 联动帝王/主角性格与天赋词条', () => {
    const s = createInitialGameState();
    s.pc.suspicion = 100;
    s.emp.persId = 'emp_kind';
    applyFx(s, { suspicion: 8 });
    expect(s.pc.suspicion).toBe(160);

    s.emp.persId = 'emp_suspicious';
    s.pc.suspicion = 100;
    applyFx(s, { suspicion: 8 });
    expect(s.pc.suspicion).toBe(200);

    s.pc.persId = 'pc_hedonist';
    s.pc.mood = 500;
    applyFx(s, { mood: 10 });
    expect(s.pc.mood).toBe(640);

    s.pc.traitIds = ['trait_cold'];
    s.pc.mood = 500;
    applyFx(s, { mood: -10 });
    expect(s.pc.mood).toBe(450);
  });

  it('applyCreationBonuses 兑现出身与词条承诺', () => {
    const s = createInitialGameState();
    s.pc.originId = 'origin_scholar';
    s.pc.traitIds = ['trait_rebirth'];
    const dwBefore = s.npcs.find((n) => n.id === 'dowager')!.bond;
    const notes = applyCreationBonuses(s, undefined);
    expect(s.npcs.find((n) => n.id === 'dowager')!.bond).toBe(Math.min(1000, dwBefore + 100));
    expect(s.npcs.find((n) => n.id === 'hua')!.dirtHeld).toBe(true);
    expect(notes.length).toBeGreaterThanOrEqual(2);
  });

  it('九门提督霍无忌交情可放行出宫', () => {
    const s = createInitialGameState();
    s.pc.rankIdx = 0;
    const huo = s.courtOfficials.find((o) => o.id === 'off_huo');
    expect(huo).toBeTruthy();
    huo!.bond = 800;
    expect(hasSafeOuterPass(s).ok).toBe(false);
    expect(requestExit(s,'marshal').ok).toBe(true);
    expect(hasSafeOuterPass(s).ok).toBe(true);
  });

  it('三日庭审限制每天一策，旧把柄须指向本案，打点可能失败', () => {
    const s = createInitialGameState();
    expect(resolveCrisisAction(s, 'debate').ok).toBe(false);
    s.crisis = { ...s.crisis, active: true, source: 'rival', title: '测试构陷', day: 1, maxDays: 3, pressure: 77, accuserId: 'hua' };
    const wrong = s.npcs.find((n) => n.id === 'queen')!;
    wrong.dirtHeld = true;
    expect(resolveCrisisAction(s, 'counter_dirt').ok).toBe(false);
    const hua = s.npcs.find((n) => n.id === 'hua')!;
    hua.dirtHeld = true;
    expect(resolveCrisisAction(s, 'counter_dirt', () => 0).ok).toBe(true);
    expect(s.crisis.pressure).toBe(68);
    expect(s.consort.reportedDirt).toContain('hua');
    expect(resolveCrisisAction(s, 'debate').ok).toBe(false);
    advanceXun(s, () => 0);
    expect(resolveCrisisAction(s, 'counter_dirt').ok).toBe(false);
    s.items = s.items.filter((x) => x.id !== 'scheme_confess_note');
    s.pc.silver = 500;
    const result = resolveCrisisAction(s, 'bribe_note', () => 0.99);
    expect(result.ok).toBe(true);
    expect(result.resolved).toBe(false);
    expect(s.pc.silver).toBe(340);
    expect(s.crisis.pressure).toBe(86);
    advanceXun(s, () => 0);
    const rank = s.pc.rankIdx;
    advanceXun(s, () => 0);
    expect(s.crisis.active).toBe(false);
    expect(s.pc.rankIdx).toBe(rank - 1);
  });

  it('体质耗尽触发自然终章', () => {
    const s = createInitialGameState();
    let fatal: string | undefined;
    for (let i = 0; i < 3 && !fatal; i++) {
      s.pc.health = 0;
      fatal = advanceXun(s, () => 0.99).fatalEndingId;
    }
    expect(fatal).toBe('end_natural');
  });

});
