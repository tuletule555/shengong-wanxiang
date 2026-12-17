import { describe, expect, it } from 'vitest';
import { createInitialGameState } from '@/engine/stateFactory';
import { initCourt } from '@/engine/courtPlan';
import { educateHeir } from '@/engine/heirCare';
import { eventNarrative, settleSpecialChoice } from '@/engine/eventEffects';
import { addMaskCrack } from '@/engine/formulas';
import { healthCeiling, setVitalHealth } from '@/engine/vitals';

function game() { const s = createInitialGameState(); initCourt(s, false, 'scale-audit'); return s; }

describe('百分指标与千分属性边界', () => {
  it('零骄纵不会经教导反弹，零乳母安全不会被当成缺失值', () => {
    const s = game(), child = s.children[0];
    child.recklessness = 0; child.nurseSafe = 0; child.health = 990;
    educateHeir(s, child, 'study'); educateHeir(s, child, 'virtue');
    expect(child.recklessness).toBe(0);
    const message = educateHeir(s, child, 'nurse');
    expect(child.nurseSafe).toBe(10); expect(child.health).toBe(1000);
    expect(message).toContain('健康+10'); expect(message).toContain('10/100');
  });
  it('护理同步养子双名册且不能抹除衰老上限或复活', () => {
    const s = game(), heir = s.otherHeirs[0];
    const child = { ...s.children[0], id: 'adopt_' + heir.id, age: 90, health: 200 };
    s.children.push(child); heir.age = 90; heir.health = 200;
    setVitalHealth(s, child.id, healthCeiling(s, child.id) - 5);
    const msg = educateHeir(s, child, 'nurse');
    expect(child.health).toBe(healthCeiling(s, child.id)); expect(heir.health).toBe(child.health);
    expect(msg).toContain('健康+5'); child.deceased = true;
    expect(educateHeir(s, child, 'nurse')).toContain('已逝');
  });
  it('奇遇按递减、性格、封顶后的真实值反馈，关系不出现负值', () => {
    const s = game(), npc = s.npcs.find(n => n.id === 'wen')!;
    s.pc.favor = 999; s.pc.suspicion = 5; s.emp.persId = 'emp_kind'; npc.bond = 2;
    const receipt = settleSpecialChoice(s, { label: '', fx: { favor: 14, suspicion: -9 }, npcBond: { id: npc.id, delta: -8 } });
    expect(receipt).toContain('圣宠+1'); expect(receipt).toContain('忌惮-5');
    expect(receipt).toContain(npc.name + '交情-2'); expect(npc.bond).toBe(0);
    expect(eventNarrative('圣宠暴涨 +14（忌惮-90 · 羁绊+8）')).toBe('圣宠提升');
  });
  it('零忠诚和零月入均合法，奖励不凭空补默认值，满忠诚显示实际增量', () => {
    const s = game(); s.servants[0].loyalty = 0; s.servants[1].loyalty = 99; s.estate.monthlyIncome = 0;
    const receipt = settleSpecialChoice(s, { label: '', servantLoyalty: 14, estateUp: 15 });
    expect(s.servants[0].loyalty).toBe(14); expect(s.servants[1].loyalty).toBe(100);
    expect(receipt).toContain(s.servants[1].name + '忠诚+1'); expect(s.estate.monthlyIncome).toBe(15);
  });
  it('一次抽取只发一个道具，已故人物不能借奇遇改变关系', () => {
    const s = game(), npc = s.npcs.find(n => n.id === 'wen')!, item = s.items.at(-1)!;
    npc.deceased = true; const bond = npc.bond, qty = item.qty;
    settleSpecialChoice(s, { label: '', npcBond: { id: npc.id, delta: 8 }, giveItem: [s.items[0].id, item.id] }, () => .99);
    expect(item.qty).toBe(qty + 1); expect(npc.bond).toBe(bond);
  });
  it('破绽保留百分制，崩塌威望惩罚使用统一负向基础点换算', () => {
    const s = game(); s.pc.maskId = 'mask_innocent'; s.pc.maskCrack = 84; s.pc.prestige = 400; s.pc.suspicion = 300;
    expect(addMaskCrack(s, 2).cracked).toBe(true);
    expect(s.pc.maskCrack).toBe(86); expect(s.pc.prestige).toBe(376); expect(s.pc.suspicion).toBe(420);
  });
});
