import { describe, expect, it } from 'vitest';
import { MAP_LOCATIONS } from '@/data/map';
import { getAudienceReplyOptions } from '@/engine/emperorBond';
import { recommendAtCourt, recommendAtCourtBlock } from '@/engine/imperialAudience';
import { createInitialGameState } from '@/engine/stateFactory';

describe('御前奏对动态精简、后期举荐与二级舆图外景规范', () => {
  it('御前奏对按场景条件动态筛选且不超过 4 项', () => {
    const state = createInitialGameState();
    state.emp.health = 850;
    state.pc.suspicion = 20;
    const healthyOpts = getAudienceReplyOptions(state);
    expect(healthyOpts.length).toBeLessThanOrEqual(4);
    expect(healthyOpts.some((o) => o.id === 'tea')).toBe(true);
    expect(healthyOpts.some((o) => o.id === 'care')).toBe(false);
    expect(healthyOpts.some((o) => o.id === 'review')).toBe(false);

    state.emp.health = 620;
    state.pc.suspicion = 240;
    const urgentOpts = getAudienceReplyOptions(state);
    expect(urgentOpts.length).toBeLessThanOrEqual(4);
    expect(urgentOpts.some((o) => o.id === 'care')).toBe(true);
    expect(urgentOpts.some((o) => o.id === 'review')).toBe(true);
  });

  it('新人无法使用御前举荐，后期晋至嫔位并达标后可举荐交好妃嫔或朝臣', () => {
    const state = createInitialGameState();
    state.pc.rankIdx = 1; // 常在
    expect(recommendAtCourtBlock(state)).toContain('嫔');

    state.pc.rankIdx = 4; // 嫔
    state.pc.favor = 480;
    state.pc.prestige = 360;
    state.pc.suspicion = 80;
    expect(recommendAtCourtBlock(state)).toBe('');

    const consort = state.npcs.find((n) => n.id === 'rom_concubine')!;
    consort.unlocked = true;
    consort.bond = 520;
    consort.hostility = 40;
    const res = recommendAtCourt(state, 'consort', consort.id, () => 0.1);
    expect(res.ok).toBe(true);
    expect(res.hit).toBe(true);
    expect(consort.bond).toBeGreaterThan(520);

    const official = state.courtOfficials[0];
    official.bond = 500;
    const prevPower = official.power;
    const offRes = recommendAtCourt(state, 'official', official.id, () => 0.1);
    expect(offRes.ok).toBe(true);
    expect(offRes.hit).toBe(true);
    expect(official.power).toBeGreaterThan(prevPower);
  });

  it('二级舆图不使用纯室内房间背景图', () => {
    const indoorOnly = new Set(['chamber', 'palace_hall', 'cining', 'hospital']);
    for (const loc of MAP_LOCATIONS) {
      expect(indoorOnly.has(loc.subBg)).toBe(false);
    }
    expect(MAP_LOCATIONS.find((l) => l.id === 'loc_hospital')?.subBg).toBe('submap_palace');
    expect(MAP_LOCATIONS.find((l) => l.id === 'loc_observatory')?.subBg).toBe('submap_palace');
    expect(MAP_LOCATIONS.find((l) => l.id === 'loc_prison')?.subBg).toBe('submap_palace');
  });
});
