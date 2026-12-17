import { beforeEach, describe, expect, it } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import { useGameStore } from '@/stores/gameStore';
import { bondPages, secretPages, mergeCollection, collectSaves, endingCount } from '@/engine/collections';
import { createSnapshot } from '@/engine/stateFactory';
import { successionOptions } from '@/engine/succession';
import { relationshipEndings } from '@/engine/relationships';
import { secretInvitation } from '@/engine/secretBonds';

beforeEach(() => setActivePinia(createPinia()));
function ready() {
  const g = useGameStore();
  const s = g.state;
  s.tab = 'chamber';
  s.year = 15;
  s.emp.age = 52;
  Object.assign(s.pc, { rankIdx: 6, age: 38, prestige: 960, popularity: 800, suspicion: 120, cunning: 950 });
  for (const o of s.courtOfficials.slice(0, 3)) Object.assign(o,{ bond: 850, clanRel: 'ally' });
  s.otherHeirs = [];
  Object.assign(s.children[0], { age: 9, support: 950, virtue: 800 });
  return g;
}
function choose(g: ReturnType<typeof useGameStore>, index: number) {
  g.state.vn!.beatIdx = g.state.vn!.beats.length - 1;
  g.chooseTheaterOption(index);
}

describe('隐卷、缘簿与顾命', () => {
  it('未揭晓时只有空位，定约和隐卷解锁彼此独立，能从旧存档恢复', () => {
    const g = ready();
    expect(endingCount).toBe(39);
    expect(secretPages(g.collection)).toEqual(Array(14).fill(null));
    expect(bondPages(g.collection)).toEqual(Array(14).fill(null));
    g.state.relationships.concubine_shen = { stage: 2, trust: 8, lastChapterTurn: 12 };
    expect(bondPages(mergeCollection(g.collection, g.state)).every(n => !n)).toBe(true);
    g.state.relationships.concubine_shen.committed = true;
    g.state.unlockedEndings = ['end_kites','end_kites'];
    const book = collectSaves(g.collection, { auto: createSnapshot(g.state, '旧档'), slot1: null, slot2: null, slot3: null });
    expect(bondPages(book).filter(Boolean)).toEqual(['沈知微']);
    expect(secretPages(book).filter(Boolean)).toHaveLength(1);
    expect(book.endings).toHaveLength(1);
  });
  it.each([[0, 1, 'end_unveil'], [1, 0, 'end_guardian']] as const)('顾命 %s / %s 决定终局', (oath, choice, id) => {
    const g = ready();
    g.openEndingSettlement('end_guardian', '', true);
    expect(g.state.vn?.event).toBe('regency');
    choose(g, oath);
    expect(g.state.vn?.choices.length).toBe(oath ? 1 : 2);
    choose(g, choice);
    expect(g.state.vn?.event).toBe('ending');
    expect(g.state.terminal?.endId).toBe(id);
    expect(g.collection.endings).toContain(id);
    expect(g.state.pc.rankIdx).toBe(8);
    expect(g.collection.achievements).toContain(oath ? '珠帘听政' : '守诺还政');
  });
  it('缺少支持或皇子未领先不得托孤，可暂缓结算', () => {
    const g = ready();
    const s = g.state;
    const has = () => successionOptions(s).some(row => row.id === 'end_guardian');
    s.courtOfficials[0].bond = 300;
    expect(has()).toBe(false);
    s.courtOfficials[0].bond = 880;
    s.children[0].support = 780;
    expect(has()).toBe(false);
    s.children[0].support = 900;
    g.openEndingSettlement('end_guardian', '', true);
    choose(g, 2);
    expect(s.terminal).toBeNull();
    expect(s.unlockedEndings).toEqual([]);
    expect(has()).toBe(true);
  });
  it('两宫共议、公主入阁与三仓各有独立前置条件', () => {
    const s = ready().state;
    const ids = () => successionOptions(s).map(e => e.id);
    Object.assign(s.children[0], { age: 20, titled: true, talent: 920 });
    expect(ids()).toEqual(['end_two_courts']);
    Object.assign(s.children[1], { age: 18, titled: true, talent: 960, virtue: 900, support: 800 });
    expect(ids()).toContain('end_princess');
    s.pc.silver = 7500;
    s.court.market.playerHoldings = { grain: 6, land: 7, herb: 4 };
    expect(ids()).not.toContain('end_relief');
    s.court.market.playerHoldings.herb++;
    expect(ids()).toContain('end_relief');
  });
  it.each(['concubine_shen','concubine_liu'])('%s 三次邀约可定约，选择暂缓后能重新相约', id => {
    const g = ready();
    const s = g.state;
    const n = s.npcs.find(n => n.id === id)!;
    Object.assign(n, { bond: 940, hostility: 50, allied: false });
    Object.assign(s.pc, { talent: 950, mood: 880, silver: 2000 });
    n.age = 17;
    expect(secretInvitation(s, id)).toBeUndefined();
    n.age = 21;
    for (const [i, choice] of [0,1,1,0].entries()) {
      s.year++;
      s.ap = 3;
      if (i === 2) {
        expect(secretInvitation(s, id)).toBeUndefined();
        g.offerNpcFavor(id);
        expect(n.allied).toBe(true);
      }
      g.openSheet('npc_detail', { npcId: id });
      g.openSecret(id);
      expect(s.vn?.event).toBe('private');
      choose(g, choice);
      expect(secretInvitation(s, id)).toBeUndefined();
      expect(!!g.collection.bonds[id]).toBe(i === 3);
    }
    expect(relationshipEndings(s)).toHaveLength(0);
    s.year++;
    s.month = id === 'concubine_shen' ? 3 : 8;
    s.estate.shops.find(sh => sh.id === 'teahouse')!.owned = true;
    s.items.find(i => i.id === 'rare_map_escape')!.qty = 1;
    expect(relationshipEndings(s)[0].npcId).toBe(id);
    g.triggerRomanceEnding(id);
    expect(s.terminal?.endId).toBe(id === 'concubine_shen' ? 'end_twin_ink' : 'end_kites');
  });
});