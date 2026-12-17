import { createPinia, setActivePinia } from 'pinia';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { endingPresentation } from '@/data/endingScenes';
import { CHARACTER_LINES } from '@/data/characterDialogue';
import { RELATIONSHIP_DIALOGUE, supportingDialogue } from '@/data/relationshipDialogue';
import { ENDINGS } from '@/data/events';
import { availableStories, groupStoryAt } from '@/engine/palaceStories';
import { drawDialogue } from '@/engine/dialogue';
import { giftBlock, imperialBribeBlock, officialGiftBlock, servantBribeBlock, socialMood } from '@/engine/socialRules';
import { currentTurn } from '@/engine/actionLimits';
import { initCourt } from '@/engine/courtPlan';
import { evaluateQualifiedEndings, growChildrenOneYear } from '@/engine/progression';
import { startPlayerPoison } from '@/engine/playerPoison';
import { royalCompanion } from '@/engine/royalRelationships';
import { createInitialGameState, createSnapshot, restoreSnapshot } from '@/engine/stateFactory';
import { useGameStore } from '@/stores/gameStore';

afterEach(() => vi.restoreAllMocks());

function makeStore() {
  setActivePinia(createPinia());
  const store = useGameStore();
  store.state.settings.autoSave = false;
  return store;
}

describe('palace stories and endings', () => {
  it('uses the final choice, remembers a path, and gates a later imperial scene', () => {
    const store = makeStore();
    const state = store.state;
    state.pc.favor = 670;
    state.pc.suspicion = 0;
    vi.spyOn(Math, 'random').mockReturnValue(0);
    store.tryImperialAudience();
    store.openPalaceStory('grain_petition');
    expect(state.vn?.branch?.node).toBe('start');
    store.chooseTheaterOption(0);
    expect(state.vn?.branch?.node).toBe('a');
    expect(state.storyHistory.grain_petition).toBeUndefined();
    store.chooseTheaterOption(0);
    expect(state.storyHistory.grain_petition.result).toBe('proof');
    store.chooseTheaterOption(0);
    expect(availableStories(state, 'emperor', 'audience').map((entry) => entry.id)).not.toContain('grain_hearing');
    state.month += 2;
    expect(availableStories(state, 'emperor', 'audience').map((entry) => entry.id)).toContain('grain_hearing');
    const loaded = createInitialGameState();
    restoreSnapshot(loaded, createSnapshot(state, '漕粮旧案'));
    expect(loaded.storyHistory.grain_petition).toEqual(state.storyHistory.grain_petition);
  });

  it('group stories require two real participants in location and keep the second choice', () => {
    const state = createInitialGameState();
    initCourt(state);
    const consort = state.npcs.find((npc) => npc.id === 'rom_concubine')!;
    const doctor = state.npcs.find((npc) => npc.id === 'wen')!;
    doctor.loc = 'loc_hospital';
    expect(groupStoryAt(state, 'loc_hospital', 1, () => 0)).toBeUndefined();
    state.court.schedule = [{
      id: 'present', actor: consort.id, target: 'pc', action: 'gift', turn: currentTurn(state),
      location: 'loc_hospital', sub: 1, ap: 1, status: 'done', known: false, witnessed: false
    }];
    expect(groupStoryAt(state, 'loc_hospital', 0, () => 0)).toBeUndefined();
    expect(groupStoryAt(state, 'loc_hospital', 1, () => 0)).toBe('clinic_patrol');
    state.court.actors[consort.id].status = 'exiled';
    expect(groupStoryAt(state, 'loc_hospital', 1, () => 0)).toBeUndefined();
  });

  it('major and supporting dialogue catalogs cover named rosters and gate gifts and bribes', () => {
    const state = createInitialGameState();
    for (const npc of state.npcs) {
      expect(new Set([...CHARACTER_LINES[npc.id], ...RELATIONSHIP_DIALOGUE[npc.id]]).size).toBeGreaterThanOrEqual(20);
    }
    for (const person of [...state.courtOfficials, ...state.palaceServants, ...state.otherHeirs,
      ...state.servants.filter((row) => row.id !== 's1'), ...state.subordinates, ...state.courtCandidates]) {
      expect(new Set(supportingDialogue(person.id)).size, person.name).toBeGreaterThanOrEqual(10);
    }
    const wen = state.npcs.find((npc) => npc.id === 'wen')!;
    wen.bond = 950;
    expect(giftBlock(state, wen)).not.toBe('');
    expect(socialMood(wen)).toBe('trusted');
    wen.hostility = 760;
    expect(socialMood(wen)).toBe('feud');
    expect(officialGiftBlock(state.courtOfficials.find((person) => person.id === 'off_xie')!)).not.toBe('');
    expect(servantBribeBlock(state, state.palaceServants.find((person) => person.id === 'ps_lidequan')!)).not.toBe('');
  });

  it('opening family follows emperor and preserves real age and family exclusions', () => {
    const state = createInitialGameState();
    state.emp.orientation = 'male';
    state.emp.age = 50;
    initCourt(state, false, 'older', true);
    const consort = state.npcs.find((npc) => npc.id.startsWith('court_consort_') && npc.gender === 'male')!;
    expect(consort).toBeTruthy();
    expect(state.court.actors[consort.id].profile.gender).toBe('male');
    expect(new Set(supportingDialogue(consort.id)).size).toBeGreaterThanOrEqual(20);
    expect(state.otherHeirs.length).toBeGreaterThan(0);
    expect(state.otherHeirs.every((heir) => heir.age <= state.emp.age - 17)).toBe(true);
    state.pc.age = 22;
    const heir = state.otherHeirs[0];
    heir.age = 17;
    heir.orientation = 'both';
    expect(royalCompanion(state, heir.id)).toBeUndefined();
    growChildrenOneYear(state, () => 0);
    expect(royalCompanion(state, heir.id)?.id).toBe(heir.id);
    state.court.adoptionClaims[heir.id] = 'pc';
    expect(royalCompanion(state, heir.id)).toBeUndefined();

    const younger = createInitialGameState();
    younger.emp.orientation = 'female';
    younger.emp.age = 18;
    initCourt(younger, false, 'younger', true);
    expect(younger.otherHeirs).toHaveLength(0);
    expect(younger.npcs.some((npc) => npc.gender === 'male')).toBe(false);
    const loaded = createInitialGameState();
    restoreSnapshot(loaded, createSnapshot(younger, '新皇'));
    expect(loaded.otherHeirs).toHaveLength(0);
  });

  it('an untreated attack can kill the protagonist, and prompt treatment prevents it', () => {
    const store = makeStore();
    const state = store.state;
    state.pc.maskCrack = 90;
    state.pc.health = 230;
    expect(startPlayerPoison(state, 'hua', () => 0.99)).toBe(true);
    const saved = createSnapshot(state, '病中');
    const loaded = createInitialGameState();
    restoreSnapshot(loaded, saved);
    expect(loaded.playerPoison?.culprit).toBe('hua');
    store.advanceXun();
    expect(state.terminal?.endId).toBe('end_murder');
    expect(state.vn?.event).toBe('ending');
    expect(state.vn?.beats.length).toBeGreaterThanOrEqual(3);

    const treated = makeStore();
    restoreSnapshot(treated.state, saved);
    treated.state.tab = 'room';
    treated.state.activeRoom = 'hospital';
    treated.treatPoisonAtHospital();
    expect(treated.state.playerPoison).toBeNull();
    treated.advanceXun();
    expect(treated.state.terminal).toBeNull();
  });

  it('hidden endings stay outside the handbook and require a lasting branch result', () => {
    const store = makeStore();
    const state = store.state;
    state.year = 4;
    Object.assign(state.pc, { suspicion: 200, popularity: 700, prestige: 750, silver: 700 });
    state.storyHistory.grain_petition = { result: 'proof', turn: 5 };
    expect(store.discoverHiddenEnding('loc_academy')).toBe(false);
    state.storyHistory.grain_hearing = { result: 'merit', turn: 18 };
    expect(store.discoverHiddenEnding('loc_garden')).toBe(false);
    expect(store.discoverHiddenEnding('loc_academy')).toBe(true);
    expect(ENDINGS.some((entry) => entry.id === state.lastEndingId)).toBe(false);
    expect(state.vn?.event).toBe('ending');
    expect(state.terminal).toBeNull();
  });

  it('rotates a complete dialogue pool around saves without truncating the repertoire', () => {
    const state = createInitialGameState();
    const pool = [...CHARACTER_LINES.rom_actor, ...RELATIONSHIP_DIALOGUE.rom_actor];
    const first = Array.from({ length: 12 }, () => drawDialogue(state, 'actor', pool, () => 0));
    const loaded = createInitialGameState();
    restoreSnapshot(loaded, createSnapshot(state, '听戏'));
    const remaining = Array.from({ length: pool.length - 12 }, () => drawDialogue(loaded, 'actor', pool, () => 0));
    expect(new Set([...first, ...remaining]).size).toBe(pool.length);
    expect(drawDialogue(loaded, 'actor', pool, () => 0)).not.toBe(remaining.at(-1));
  });

  it('a regular winter gathering remains playable after the protagonist takes the seal', () => {
    const store = makeStore();
    const state = store.state;
    state.year = 4;
    state.month = 11;
    state.xun = 0;
    state.queenState.holderNpcId = 'pc';
    state.pc.rankIdx = 7;
    expect(groupStoryAt(state, 'loc_concubines', 2, () => 0)).toBeUndefined();
    vi.spyOn(Math, 'random').mockReturnValue(0);
    expect(store.tryGroupEncounter('loc_concubines', 3)).toBe(true);
    expect(state.vn?.cast?.map((npc) => npc.sprite)).toEqual(['rom_concubine', 'hua']);
    store.chooseTheaterOption(1);
    store.chooseTheaterOption(0);
    expect(state.storyHistory.winter_accounts.result).toBe('shared');
    store.chooseTheaterOption(0);
    expect(store.tryGroupEncounter('loc_concubines', 3)).toBe(false);
  });

  it('different imperial offices have separate prerequisites and a rejected bribe costs no silver', () => {
    const store = makeStore();
    const state = store.state;
    state.pc.rankIdx = 1;
    state.pc.favor = 500;
    const silver = state.pc.silver;
    expect(imperialBribeBlock(state, 'tablet')).not.toBe('');
    store.bribeImperialOffice('audience');
    expect(state.consort.yangxinBribed).toBe(false);
    expect(state.pc.silver).toBe(silver);
    state.pc.rankIdx = 3;
    vi.spyOn(Math, 'random').mockReturnValue(0.99);
    store.bribeImperialOffice('audience');
    expect(state.consort.yangxinBribed).toBe(false);
    expect(state.pc.silver).toBe(silver);
    expect(state.pc.suspicion).toBeGreaterThan(24);
  });

  it('a saved terminal outcome restores its theater and a discovered ending can close the run', () => {
    const store = makeStore();
    store.state.terminal = { endId: 'end_murder', epilogue: '旧案无人作证。', dead: true, theaterSeen: false };
    const snapshot = createSnapshot(store.state, '灾讯');
    const loaded = makeStore();
    expect(loaded.importSaveJson(JSON.stringify(snapshot))).toBe(true);
    expect(loaded.state.vn?.ending?.endId).toBe('end_murder');
    loaded.state.vn!.beatIdx = loaded.state.vn!.beats.length - 1;
    loaded.chooseTheaterOption(0);
    expect(loaded.state.terminal?.theaterSeen).toBe(true);
    expect(loaded.activeSheet?.name).toBe('ending_settlement');
    for (const item of ENDINGS) {
      const theater = endingPresentation(loaded.state, item.id, '');
      expect(theater.title).toBe(item.name);
      expect(theater.beats.length).toBeGreaterThanOrEqual(3);
    }

    const hidden = makeStore();
    hidden.state.year = 4;
    Object.assign(hidden.state.pc, { suspicion: 200, popularity: 700, prestige: 750, silver: 700 });
    hidden.state.storyHistory.grain_petition = { result: 'proof', turn: 5 };
    hidden.state.storyHistory.grain_hearing = { result: 'merit', turn: 18 };
    expect(hidden.discoverHiddenEnding('loc_academy')).toBe(true);
    hidden.state.vn!.beatIdx = hidden.state.vn!.beats.length - 1;
    hidden.chooseTheaterOption(0);
    hidden.settleDiscoveredEnding();
    expect(hidden.state.terminal?.endId).toBe('end_open_granary');
  });

  it('a newborn and a prestige score cannot produce succession', () => {
    const state = createInitialGameState();
    state.pc.prestige = 1000;
    state.pc.rankIdx = 7;
    expect(evaluateQualifiedEndings(state).some((ending) => ending.id === 'end_dowager_peace')).toBe(false);
    state.year = 6;
    state.emp.age = 53;
    state.courtOfficials.slice(0, 2).forEach((row) => { row.bond = 800; row.clanRel = 'ally'; });
    Object.assign(state.children[0], { age: 16, virtue: 800, support: 900, titled: true });
    expect(evaluateQualifiedEndings(state).some((ending) => ending.id === 'end_dowager_peace')).toBe(true);
  });
});
