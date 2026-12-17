import { tickEmperorBond, imperialContact } from '@/engine/emperorBond';
import { describe, it, expect } from 'vitest';
import { createInitialGameState, createSnapshot, restoreSnapshot } from '@/engine/stateFactory';
import { applyFx, calcCoupOdds, calcYangxinPassRate } from '@/engine/formulas';
import { afterEffect } from '@/engine/scores';
import { checkMonthlyRankAndDanger } from '@/engine/progression';
import { initCourt, courtTurn } from '@/engine/courtPlan';
import { appearance, changeMask, maskWait, masks } from '@/engine/appearances';
import { answerTablet, rollGreenTablet } from '@/engine/imperialAudience';
import { empressSelectionBlock } from '@/engine/palaceAccess';

describe('千分属性与六宫争宠', () => {
  function ready() {
    const s = createInitialGameState();
    s.pc.age = 23; s.emp.orientation = 'both'; s.emp.persId = 'emp_playboy';
    initCourt(s, false, 'tablet-tests');
    return s;
  }
  it('真实千分储存、递减增长、封顶实际反馈，风险和伤害保留分量', () => {
    const s = ready();
    s.emp.persId = 'emp_playboy';
    s.pc.talent = 400;
    applyFx(s, { talent: 10 });
    expect(s.pc.talent).toBe(418);
    s.pc.talent = 900;
    applyFx(s, { talent: 10 });
    expect(s.pc.talent).toBe(903);
    s.pc.talent = 999;
    expect(applyFx(s, { talent: 10 })).toEqual(['才艺+1']);
    expect(applyFx(s, { talent: 10 })).toEqual([]);
    s.pc.health = 700; s.pc.suspicion = 200;
    applyFx(s, { health: -15, suspicion: 10 });
    expect(s.pc.health).toBe(550); expect(s.pc.suspicion).toBe(300);
    expect(afterEffect('maskCrack', 50, 5)).toBe(55);
    expect(afterEffect('silver', 100, 5)).toBe(105);
  });
  it('所有在档人物按比例升级，重复读档不再乘十', () => {
    const s = ready(), save = createSnapshot(s, 'test');
    const payload = save.payload as unknown as typeof s;
    save.schemaVersion = 4; payload.schemaVersion = 4;
    payload.pc.favor = 80; payload.pc.health = 75;
    payload.npcs[0].bond = 62; payload.courtOfficials[0].bond = 60;
    payload.children[0].health = 70;
    Object.values(payload.court.actors)[0].profile.talent = 65;
    restoreSnapshot(s, save);
    expect(s.pc.favor).toBe(800); expect(s.pc.health).toBe(750);
    expect(s.npcs[0].bond).toBe(620); expect(s.courtOfficials[0].bond).toBe(600);
    expect(s.children[0].health).toBe(700);
    expect(Object.values(s.court.actors)[0].profile.talent).toBe(650);
    restoreSnapshot(s, createSnapshot(s, 'test'));
    expect(s.pc.favor).toBe(800);
  });
  it('高分人物不会让概率随量纲放大十倍', () => {
    const s = ready();
    s.pc.favor = 600; s.pc.suspicion = 300;
    expect(calcYangxinPassRate(s)).toBeGreaterThan(8);
    expect(calcYangxinPassRate(s)).toBeLessThan(98);
    s.pc.military = 200; s.pc.popularity = 200; s.pc.prestige = 200;
    expect(calcCoupOdds(s).odds).toBeLessThan(96);
  });
  it('低位可破格而非一年硬限，正常资历不能一年连升三级，危机不能晋封', () => {
    const s = ready();
    Object.assign(s.pc, { rankIdx: 0, monthsInRank: 0, favor: 1000, prestige: 1000, suspicion: 0 });
    s.emp.tyranny = 0;
    let count = 0;
    for (let month = 0; month < 12; month++) {
      const before = s.pc.rankIdx;
      checkMonthlyRankAndDanger(s, () => 0);
      count += Number(s.pc.rankIdx > before);
    }
    expect(count).toBe(1);
    s.pc.monthsInRank = 30; s.crisis.active = true;
    checkMonthlyRankAndDanger(s, () => 0); expect(s.pc.rankIdx).toBe(1);
    s.pc.rankIdx = 5; s.queenState.status = 'vacant';
    expect(empressSelectionBlock(s)).not.toBe('');
  });
  it('风流帝王近期伴驾少扣宠，疏远时仍会失宠', () => {
    const s = ready();
    s.emp.tyranny = 0;
    s.pc.favor = 500;
    s.consort.lastEmpMonth = s.year * 12 + s.month - 1;
    imperialContact(s);
    s.month++;
    tickEmperorBond(s);
    expect(s.pc.favor).toBe(500);
    s.month += 4;
    tickEmperorBond(s);
    expect(s.pc.favor).toBeLessThan(500);
  });
  it('当旬脉象可识破伪装，下旬不能沿用', () => {
    const s = ready(), n = s.npcs.find(n => s.court.actors[n.id])!;
    Object.assign(s.court.actors[n.id].profile, { health: 250, maskId: 'mask_flirty', maskCrack: 0 });
    s.storyHistory['pulse-' + n.id] = { turn: courtTurn(s), result: 'checked' };
    expect(appearance(s, n)).toContain('脉虚');
    s.month++;
    expect(appearance(s, n)).not.toContain('脉虚');
  });
  it('健康受假面显著扭曲，同旬稳定，无泄漏真实数值和隐性偏好', () => {
    const s = ready(), n = s.npcs.find(n => s.court.actors[n.id])!;
    const p = s.court.actors[n.id].profile;
    p.health = 650; p.maskCrack = 0; p.maskId = 'mask_innocent';
    const sick = appearance(s, n);
    expect(appearance(s, n)).toBe(sick);
    p.maskId = 'mask_flirty';
    const strong = appearance(s, n);
    expect(Number(strong.match(/\d+/)![0]) - Number(sick.match(/\d+/)![0])).toBeGreaterThan(700);
    const emperor = appearance(s, s.npcs.find(n => n.id === 'emperor')!);
    expect(emperor).toContain('男女皆宜'); expect(emperor).not.toMatch(/reserve|taste/);
    expect(Object.values(masks).every(m => m.cost > 0)).toBe(true);
  });
  it('玩家及宫妃换面均须过36旬，跨年与读档不能绕过', () => {
    const s = ready();
    s.month = 12; s.xun = 2;
    expect(changeMask(s, 'mask_flirty')).toBe(true);
    const old = courtTurn(s);
    s.year++; s.month = 1; s.xun = 0;
    expect(changeMask(s, 'mask_clumsy')).toBe(false);
    restoreSnapshot(s, createSnapshot(s, 'test'));
    expect(maskWait(s)).toBe(35);
    s.month = 12; s.xun = 2;
    expect(courtTurn(s) - old).toBe(36);
    expect(changeMask(s, 'mask_clumsy')).toBe(true);
    const p = Object.values(s.court.actors)[0].profile;
    const id = p.maskId === 'mask_flirty' ? 'mask_clumsy' : 'mask_flirty';
    expect(changeMask(s, id, p)).toBe(true); expect(maskWait(s, p)).toBe(36);
  });
  it('具体翻牌遵循性向并支持男妃，隐名宫妃仍不因此自动认识', () => {
    const s = ready(); s.emp.orientation = 'male';
    const n = s.npcs.find(n => s.court.actors[n.id])!;
    n.gender = 'male'; n.unlocked = false;
    const p = s.court.actors[n.id].profile; p.gender = 'male'; p.age = 25;
    const seq = [0, 0.99, 0, 0]; let i = 0;
    rollGreenTablet(s, () => seq[i++] ?? 0);
    expect(s.consort.tabletId).toBeTruthy();
    expect(s.consort.tabletId).not.toBe('pc');
    expect(s.consort.tabletHistory?.[0]).toContain('翻了');
    expect(s.court.actors[s.consort.tabletId!].profile.gender).toBe('male');
    expect(n.unlocked).toBe(false);
    expect(s.consort.summoned).toBe(false);
  });
  it('截宠可失败和结怨，成功才可侍寝，一旬只能应对一次且读档保留', () => {
    const s = ready(), n = s.npcs.find(n => s.court.actors[n.id])!;
    n.age = 25; n.gender = 'female';
    s.court.actors[n.id].profile.age = 25; s.court.actors[n.id].profile.gender = 'female';
    s.consort.tabletId = n.id;
    const hostility = n.hostility;
    let i = 0; const seq = [0.99, 0];
    expect(answerTablet(s, 'music', () => seq[i++])).toContain('未停');
    expect(s.consort.summoned).toBe(false); expect(n.hostility).toBeGreaterThan(hostility);
    const ap = s.ap;
    restoreSnapshot(s, createSnapshot(s, 'test')); answerTablet(s, 'petition', () => 0);
    expect(s.ap).toBe(ap);
    s.consort.tabletReply = '';
    expect(answerTablet(s, 'petition', () => 0)).toContain('御辇转向');
    expect(s.consort.summoned).toBe(true); expect(s.consort.tabletId).toBe('pc');
  });
  it('不争宠也能赚人情，静养时无空截宠，记录有界', () => {
    const s = ready(), n = s.npcs.find(n => s.court.actors[n.id])!;
    s.consort.tabletId = n.id; const bond = n.bond;
    answerTablet(s, 'cover', () => 0);
    expect(n.bond).toBeGreaterThan(bond); expect(s.consort.summoned).toBe(false);
    for (let t = 0; t < 20; t++) {
      s.month = Math.floor(t / 3) + 1; s.xun = (t % 3) as 0 | 1 | 2;
      s.consort.quietUntilTurn = 9999; rollGreenTablet(s, () => 0);
    }
    expect(s.consort.tabletId).toBe(''); expect(s.consort.tabletHistory).toHaveLength(12);
  });
});
