import { describe, it, expect } from 'vitest';
import { createInitialGameState, createSnapshot, restoreSnapshot } from '@/engine/stateFactory';
import { currentTurn } from '@/engine/actionLimits';
import { offices, prospects } from '@/data/courtCareers';
import { courtOptions, workWithOfficial, currentBrief, pupilStatus, supportPupil } from '@/engine/courtCareers';
import { supportingDialogue } from '@/data/relationshipDialogue';
import { trustedOfficials } from '@/engine/endings';
import { canPetitionCourt, hasCourtAlly } from '@/engine/palaceAccess';
import type { GameState } from '@/types/game';

function pass(s: GameState, turns: number) {
  const t = currentTurn(s) + turns;
  s.year = Math.floor(t / 36) + 1;
  s.month = Math.floor(t % 36 / 3) + 1;
  s.xun = t % 3 as 0 | 1 | 2;
  s.ap = 3;
}

describe('前朝往来', () => {
  it('五派均有公事，零银低位可以投书到熟识，不能直接请托', () => {
    const s = createInitialGameState();
    s.pc.rankIdx = 0; s.pc.silver = 0; s.pc.talent = 650;
    for (const o of s.courtOfficials) expect(offices[o.faction].briefs).toHaveLength(3);
    const lin = s.courtOfficials.find(o => o.id === 'off_lin')!;
    workWithOfficial(s, lin.id, 'letter');
    expect(lin.bond).toBe(382);
    workWithOfficial(s, lin.id, 'letter');
    expect(s.ap).toBe(2);
    for (let i=0;i<14;i++) { pass(s,3); workWithOfficial(s, lin.id, 'letter'); }
    expect(lin.bond).toBe(550);
    expect(canPetitionCourt(s)).toBe(false);
    expect(s.pc.silver).toBe(0);
  });
  it('不能同旬结案或抢换对象，跨季读档保留案情，过期不能领奖', () => {
    const s = createInitialGameState();
    const [one,two] = s.courtOfficials;
    s.month=12; s.xun=2;
    const title = courtOptions(s,one).brief[0];
    workWithOfficial(s,one.id,'start');
    workWithOfficial(s,two.id,'start');
    workWithOfficial(s,one.id,'public');
    expect(s.ap).toBe(2);
    pass(s,1);
    restoreSnapshot(s,createSnapshot(s,'待复'));
    expect(currentBrief(s)?.owner.id).toBe(one.id);
    const o = s.courtOfficials[0];
    expect(courtOptions(s,o).brief[0]).toBe(title);
    workWithOfficial(s,o.id,'private');
    workWithOfficial(s,o.id,'private');
    expect(o.bond).toBe(one.bond+64);
    expect(s.ap).toBe(2);
    pass(s,8); workWithOfficial(s,o.id,'start'); pass(s,7);
    expect(currentBrief(s)).toBeUndefined();
    workWithOfficial(s,o.id,'private');
    expect(s.ap).toBe(3);
  });
  it('宿仇不能作保，公议可和解但会招忌惮，引荐消耗人情', () => {
    const s = createInitialGameState();
    const foe = s.courtOfficials.find(o=>o.clanRel==='feud')!;
    foe.bond = 720;
    expect(hasCourtAlly(s)).toBe(false);
    expect(trustedOfficials(s)).toBe(0);
    const old = s.pc.suspicion;
    workWithOfficial(s,foe.id,'start'); pass(s,1); workWithOfficial(s,foe.id,'public');
    expect(foe.clanRel).toBe('neutral');
    expect(s.pc.suspicion).toBeGreaterThan(old);
    expect(trustedOfficials(s)).toBe(1);
    const target = s.courtOfficials[0], initial = target.bond;
    workWithOfficial(s,target.id,'introduce');
    expect(foe.bond).toBe(685);
    expect(target.bond).toBe(initial+48);
    expect(trustedOfficials(s)).toBe(0);
  });
});

describe('识拔寒微', () => {
  for (const p of prospects) it(p.start+'可零银入仕，入册后不可重复授官', () => {
    const s = createInitialGameState();
    Object.assign(s.pc,{ rankIdx:0, silver:0, talent:620, health:620, cunning:620 });
    const start = currentTurn(s);
    for (let stage=0;stage<3;stage++) {
      for (let i=0; i<[2,4,6][stage];i++) {
        const a = pupilStatus(s,p);
        if (a.training < a.threshold) supportPupil(s,p.id,'teach');
        pass(s,9);
      }
      restoreSnapshot(s,createSnapshot(s,'寒门'));
      expect(pupilStatus(s,p).ready).toBe(true);
      supportPupil(s,p.id,'honest');
    }
    expect(currentTurn(s)-start).toBe(108);
    expect(s.pc.silver).toBe(0);
    expect(pupilStatus(s,p).official?.clanRel).toBe('ally');
    supportPupil(s,p.id,'shortcut');
    restoreSnapshot(s,createSnapshot(s,'入仕'));
    expect(s.courtOfficials.filter(o=>o.id===p.id)).toHaveLength(1);
    expect(s.courtOfficials).toHaveLength(17);
    expect(new Set(supportingDialogue(p.id)).size).toBeGreaterThanOrEqual(10);
  });
  it('只出银钱且走捷径换来短期回报，未必获得同盟', () => {
    const s = createInitialGameState();
    const p = prospects[2];
    s.pc.silver = 2000;
    const before = s.pc.suspicion;
    for (const duration of [18,36,54]) {
      for (let t = 0; t < duration; t += 9) {
        const a = pupilStatus(s,p);
        if (a.training < a.threshold) supportPupil(s,p.id,'fund');
        pass(s,9);
      }
      const silver = s.pc.silver;
      supportPupil(s,p.id,'shortcut');
      if (duration === 54) expect(s.pc.silver).toBe(silver + 160);
    }
    expect(s.pc.suspicion).toBeGreaterThan(before);
    expect(pupilStatus(s,p).official?.clanRel).toBe('neutral');
    expect(pupilStatus(s,p).official!.bond).toBeLessThan(450);
  });
  it('不能跳考、超支或同季同时资助多人，危机暂停，举荐消耗同派交情', () => {
    const s = createInitialGameState();
    const [a,b] = prospects;
    s.pc.silver=84;
    supportPupil(s,a.id,'fund'); supportPupil(s,a.id,'shortcut');
    expect(s.ap).toBe(3);
    s.pc.silver=85; s.crisis.active=true;
    supportPupil(s,a.id,'fund'); expect(s.pc.silver).toBe(85);
    s.crisis.active=false; supportPupil(s,a.id,'fund');
    supportPupil(s,b.id,'teach');
    expect(s.ap).toBe(2); expect(s.apprentices[b.id]).toBeUndefined();
    expect(s.pc.silver).toBe(0); expect(s.apprentices[a.id].trust).toBe(0);
    pass(s,9);
    const ref = s.courtOfficials.find(o=>o.faction===a.faction && o.clanRel==='ally')!;
    ref.bond=510;
    supportPupil(s,a.id,'recommend');
    expect(ref.bond).toBe(470);
    expect(pupilStatus(s,a).ready).toBe(false);
    pass(s,9); supportPupil(s,a.id,'shortcut');
    expect(s.apprentices[a.id]).toMatchObject({ training:2, stage:1, trust:0 });
  });
});
