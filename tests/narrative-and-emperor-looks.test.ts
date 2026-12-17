import { describe, expect, it } from 'vitest';
import {
  DOWAGER_PERSONALITIES,
  EMP_PERSONALITIES,
  EMPEROR_LOOKS
} from '@/data/creation';
import {
  CHARACTER_LINES,
  DOWAGER_PERSONALITY_LINES,
  EMPEROR_PERSONALITY_LINES,
  LOCATION_DIALOGUE
} from '@/data/characterDialogue';
import {
  EMPEROR_AUDIENCE_LABELS,
  EMPEROR_PERSONALITY_SPECIAL_EVENTS,
  EXTENDED_CONDITIONAL_EVENTS
} from '@/data/emperorPersonalityEvents';
import { EMPEROR_TEMPERS } from '@/data/emperorRelations';
import { SPECIAL_EVENTS } from '@/data/events';
import { supportingDialogue } from '@/data/relationshipDialogue';
import { pickContextualXunRumor } from '@/data/rumorBank';
import { getAudienceReplyOptions } from '@/engine/emperorBond';
import { isSpecialEventEligible, pickWeightedSpecialEvent } from '@/engine/eventRules';
import { rollDestinyDraft } from '@/engine/names';
import { createInitialGameState, ensureImperialPolitics } from '@/engine/stateFactory';

describe('皇帝多形象与全宫性格化文案/条件事件系统', () => {
  it('提供 6 款帝王形象且创角随机与状态同步一致', () => {
    expect(EMPEROR_LOOKS.length).toBe(6);
    const ids = new Set(EMPEROR_LOOKS.map((l) => l.id));
    expect(ids.size).toBe(6);

    const state = createInitialGameState();
    rollDestinyDraft(state.setupDraft);
    expect(ids.has(state.setupDraft.empLookId || '')).toBe(true);

    state.emp.lookId = 'hero_m14';
    ensureImperialPolitics(state);
    const empNpc = state.npcs.find((n) => n.id === 'emperor');
    expect(empNpc?.sprite).toBe('hero_m14');
  });

  it('12 种帝王性格均配备专属台词、御前奏对文案、场景背景与专属事件', () => {
    for (const pers of EMP_PERSONALITIES) {
      expect(EMPEROR_PERSONALITY_LINES[pers.id]?.length).toBeGreaterThanOrEqual(16);
      expect(EMPEROR_AUDIENCE_LABELS[pers.id]).toBeTruthy();
      expect(EMPEROR_TEMPERS[pers.id]?.bgKey).toBeTruthy();
    }
    expect(EMPEROR_PERSONALITY_SPECIAL_EVENTS.length).toBe(24);
    expect(EXTENDED_CONDITIONAL_EVENTS.length).toBeGreaterThanOrEqual(28);

    const state = createInitialGameState();
    state.emp.persId = 'emp_literary';
    const literaryOpts = getAudienceReplyOptions(state);
    expect(literaryOpts.some((o) => o.label === EMPEROR_AUDIENCE_LABELS.emp_literary.tea?.label)).toBe(true);

    state.emp.persId = 'emp_fierce';
    const fierceOpts = getAudienceReplyOptions(state);
    expect(fierceOpts.some((o) => o.label === EMPEROR_AUDIENCE_LABELS.emp_fierce.tea?.label)).toBe(true);
    expect(literaryOpts[0].label).not.toBe(fierceOpts[0].label);
  });

  it('8 种太后性格、核心角色、配角与场景过渡文案均已覆盖且非空', () => {
    for (const dp of DOWAGER_PERSONALITIES) {
      expect(DOWAGER_PERSONALITY_LINES[dp.id]?.length).toBeGreaterThanOrEqual(12);
    }
    expect(Object.keys(CHARACTER_LINES).length).toBeGreaterThanOrEqual(15);
    for (const lines of Object.values(CHARACTER_LINES)) {
      expect(lines.length).toBeGreaterThanOrEqual(20);
    }
    expect(Object.keys(LOCATION_DIALOGUE).length).toBeGreaterThanOrEqual(10);
    for (const lines of Object.values(LOCATION_DIALOGUE)) {
      expect(lines.length).toBeGreaterThanOrEqual(10);
    }

    expect(supportingDialogue('off_xie').length).toBeGreaterThanOrEqual(10);
    expect(supportingDialogue('ps_lidequan').length).toBeGreaterThanOrEqual(10);
    expect(supportingDialogue('doctor_lin').length).toBeGreaterThanOrEqual(10);
    expect(supportingDialogue('court_consort_1').length).toBeGreaterThanOrEqual(20);
    expect(supportingDialogue('child_1', true).length).toBeGreaterThanOrEqual(10);
  });

  it('旬报流言会随帝王性格与时节动态生成', () => {
    const state = createInitialGameState();
    state.emp.persId = 'emp_miser';
    state.month = 11;
    const rumors = new Set<string>();
    for (let i = 0; i < 12; i++) {
      const r = pickContextualXunRumor(state, () => i / 12);
      expect(r.length).toBeGreaterThan(8);
      rumors.add(r);
    }
    expect(rumors.size).toBeGreaterThanOrEqual(3);
  });

  it('条件随机事件严格按帝王性格、太后存亡与当前局势过滤并按权重防重复抽取', () => {
    const state = createInitialGameState();
    state.emp.persId = 'emp_suspicious';
    const suspiciousEv = SPECIAL_EVENTS.find((e) => e.id === 'ev_emp_suspicious_ledger');
    const playboyEv = SPECIAL_EVENTS.find((e) => e.id === 'ev_emp_playboy_lantern');
    const dowagerEv = SPECIAL_EVENTS.find((e) => e.id === 'ev_dowager_iron_test');

    expect(suspiciousEv).toBeTruthy();
    expect(playboyEv).toBeTruthy();
    expect(dowagerEv).toBeTruthy();

    expect(isSpecialEventEligible(state, suspiciousEv!)).toBe(true);
    expect(isSpecialEventEligible(state, playboyEv!)).toBe(false);

    state.dowager.alive = false;
    expect(isSpecialEventEligible(state, dowagerEv!)).toBe(false);

    state.dowager.alive = true;
    const eligible = SPECIAL_EVENTS.filter((e) => isSpecialEventEligible(state, e));
    const picked = pickWeightedSpecialEvent(state, eligible, ['ev_emp_suspicious_ledger'], () => 0.25);
    expect(picked).toBeTruthy();
    expect(picked!.id).not.toBe('ev_emp_suspicious_ledger');
  });
});
