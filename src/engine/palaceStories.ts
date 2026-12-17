import { imperialContact, imperialBreach, rememberImperial } from './emperorBond';
import { PALACE_STORIES } from '@/data/palaceStories';
import { worldText } from './worldIdentity';
import type { StoryResult } from '@/data/palaceStories';
import type { FxRecord, GameState, TheaterState } from '@/types/game';
import { actionOnCooldown, canSocializeWithNpc, currentTurn, isActiveConsort } from './actionLimits';
import { deepenTrust } from './relationships';

export const storyEffects: Record<StoryResult, FxRecord> = {
  proof: { cunning: 2, suspicion: -2 },
  ally: { mood: 4 },
  pressure: { suspicion: 5, ruthless: 2, favor: -2 },
  withdraw: { mood: 1 },
  secret: { maskCrack: -3, mood: 2 },
  favor: { favor: 3 },
  merit: { popularity: 3, prestige: 2 },
  shared: { prestige: 3, suspicion: -4 }
};

export function availableStories(state: GameState, id: string, kind: 'personal' | 'audience') {
  if (state.terminal || state.crisis.active || actionOnCooldown(state, 'stories')) return [];
  const person = state.npcs.find((npc) => npc.id === id);
  if (!person || kind === 'personal' && !canSocializeWithNpc(state, person)) return [];
  return Object.entries(PALACE_STORIES).filter(([key, story]) => {
    if (story.kind !== kind || story.cast[0] !== id || state.storyHistory[key]) return false;
    if (key.startsWith('promise_')) {
      const progress = state.relationships[id];
      if (!progress?.committed || currentTurn(state) - progress.lastChapterTurn < 9) return false;
    }
    if (story.requires && (state.storyHistory[story.requires[0]]?.result !== story.requires[1] ||
      currentTurn(state) - state.storyHistory[story.requires[0]].turn < 6)) return false;
    if (kind === 'audience') return state.pc.favor >= story.bond &&
      (key === 'night_questions' ? state.pc.suspicion >= 480 : state.pc.suspicion < (key === 'quiet_chamber' ? 320 : 550));
    return person.bond >= story.bond && person.hostility < 350 &&
      story.cast.every((npcId) => state.npcs.some((npc) => npc.id === npcId && npc.unlocked));
  }).map(([key, story]) => ({ id: key, label: worldText(state,story.label) }));
}

function present(state: GameState, id: string, location: string, sub?: number) {
  const npc = state.npcs.find((entry) => entry.id === id && entry.unlocked);
  if (!npc || !canSocializeWithNpc(state, npc)) return false;
  if (!state.court.actors[id]) return npc.loc === location;
  return isActiveConsort(state, npc) && state.court.schedule.some((intent) =>
    intent.actor === id && intent.location === location && (sub === undefined || intent.sub === sub) &&
    intent.turn === currentTurn(state) && intent.status !== 'stopped');
}

const gatherings: Record<string, { location: string; sub: number; xun: number; months?: number[] }> = {
  winter_accounts: { location: 'loc_concubines', sub: 3, xun: 0, months: [1, 2, 10, 11, 12] },
  clinic_patrol: { location: 'loc_hospital', sub: 1, xun: 1 },
  opera_notice: { location: 'loc_teahouse', sub: 1, xun: 2 },
  gate_and_fortune: { location: 'loc_observatory', sub: 0, xun: 1 }
};

function storyCast(state: GameState, id: string): string[] {
  if (id !== 'winter_accounts') return PALACE_STORIES[id].cast;
  const holder = state.queenState.holderNpcId;
  const representative = state.queenState.status === 'active' && holder !== 'pc' && holder !== 'hua'
    ? holder : 'rom_concubine';
  return [representative || 'rom_concubine', 'hua'];
}

function attendsGathering(state: GameState, id: string, location: string, sub?: number) {
  const gathering = gatherings[id];
  return gathering && gathering.location === location && (sub === undefined || gathering.sub === sub) &&
    gathering.xun === state.xun && (!gathering.months || gathering.months.includes(state.month)) &&
    storyCast(state, id).every((npcId) => state.npcs.some((npc) => npc.id === npcId && canSocializeWithNpc(state, npc)));
}

export function groupStoryAt(state: GameState, location: string, sub?: number, rng = Math.random) {
  if (state.terminal || state.crisis.active || actionOnCooldown(state, 'stories')) return undefined;
  const eligible = Object.entries(PALACE_STORIES).filter(([id, story]) => story.kind === 'group' && !state.storyHistory[id] &&
    (attendsGathering(state, id, location, sub) || storyCast(state, id).every((npcId) => present(state, npcId, location, sub))));
  if (!eligible.length || rng() >= 0.48) return undefined;
  return eligible[Math.floor(rng() * eligible.length)]?.[0];
}

export function makeStoryNode(state: GameState, id: string, key: string, audience = false): TheaterState {
  const story = PALACE_STORIES[id];
  const node = story.nodes[key];
  const cast = storyCast(state, id).flatMap((npcId) => {
    const npc = state.npcs.find((person) => person.id === npcId);
    return npc ? [{ name: npcId === 'emperor' ? state.emp.name : npc.name, sprite: npc.sprite }] : [];
  });
  const speaker = cast[node.speaker] ?? cast[0];
  return {
    bgKey: story.bg, location: story.title, beatIdx: 0, done: false, event: 'branch', cast,
    branch: { id, node: key, audience },
    beats: [{ speaker: speaker.name, sprite: speaker.sprite, text: node.text }],
    choices: node.choices.map((choice) => ({ label: choice.label, msg: '' }))
  };
}

export function recordStoryOutcome(state: GameState, id: string, result: StoryResult) {
  if (state.storyHistory[id]) return false;
  state.storyHistory[id] = { result, turn: currentTurn(state) };
  const story = PALACE_STORIES[id];
  for (const npcId of storyCast(state, id)) {
    const npc = state.npcs.find((person) => person.id === npcId);
    if (!npc) continue;
    if (npcId === 'emperor') {
      imperialContact(state, result !== 'pressure' && result !== 'withdraw');
      if (result === 'pressure') imperialBreach(state, '御前共议被借来谋取私利，留下旧疑。');
      else if (result !== 'withdraw') rememberImperial(state, 'story:' + id, result === 'secret' ? 'discretion' : result === 'proof' ? 'candor' : 'service');
    }
    if (result === 'ally' || result === 'shared' || result === 'secret') {
      if (npcId !== 'emperor') deepenTrust(state, npcId);
      if (npcId !== 'emperor') {
        npc.bond = Math.min(1000, npc.bond + 12);
        npc.hostility = Math.max(0, npc.hostility - 40);
      }
    }
    if (result === 'pressure' && npcId !== 'emperor') npc.hostility = Math.min(1000, npc.hostility + 80);
    if (result === 'proof' && isActiveConsort(state, npc) && story.kind === 'group') npc.dirtHeld = true;
  }
  return true;
}
