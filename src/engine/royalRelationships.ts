import type { GameState, Gender } from '@/types/game';
import { extraRelationshipBlock } from './worldIdentity';
import { canSocializeWithNpc, currentTurn } from './actionLimits';
import { rollPalaceOrientation } from './palaceBirths';
import { rngFor } from './courtPlan';

const chapterInterval = 6;

function isRelatedToPlayer(state: GameState, id: string) {
  return state.children.some((child) => child.id === id || child.id === 'adopt_' + id) ||
    state.court.adoptionClaims[id] === 'pc';
}

export function royalCompanion(state: GameState, id: string) {
  if (state.pc.age < 18 || state.pc.rankIdx >= 8 || state.crisis.active) return undefined;
  const npc = state.npcs.find((entry) => entry.id === id && !entry.deceased && entry.id.startsWith('court_consort_') && entry.gender === 'male');
  const heir = state.otherHeirs.find((entry) => entry.id === id && !entry.deceased && entry.age >= 18 && !entry.spouse &&
    !entry.adopted && entry.motherNpcId !== 'pc' && entry.motherName !== state.pc.name && !isRelatedToPlayer(state, id));
  const person = npc ?? heir;
  if (!person || person.age < 18 || (npc && (!canSocializeWithNpc(state, npc) || npc.hostility >= 300))) return undefined;
  const gender: Gender = person.gender ?? 'male';
  const roll = rollPalaceOrientation(gender, rngFor(state.court.id + ':adult:' + id));
  const orientation = person.orientation && person.orientation !== 'unset' ? person.orientation : roll;
  return orientation === 'both' || orientation === state.pc.gender ? person : undefined;
}

export function royalInvitation(state: GameState, id: string) {
  const person = royalCompanion(state, id);
  const progress = state.relationships[id];
  if (!person || person.bond < 670 || progress?.committed) return undefined;
  const stage = progress?.stage ?? 0;
  if(extraRelationshipBlock(state,id,stage))return undefined;
  const elapsed = currentTurn(state) - (progress?.lastChapterTurn ?? -999);
  if (stage >= royalScenes.length || elapsed < chapterInterval || (progress?.trust ?? 0) < [2, 4, 6][stage] || person.bond < [670, 790, 910][stage]) return undefined;
  return { person, stage: stage + 1 };
}

export const royalScenes = [
  { title: '两页旧书签', line: '“这页写的是我从前想走的路。如今你看过，肯答应替我留在这里吗？”',
    labels: ['交换对未来的看法，约定下次再谈', '请为自己向宗室递话', '把书签原样还给对方'] },
  { title: '廊外来信', line: '“宫里瞒不住许多事。我只想知道，若有人追问，你打算如何对待这封信？”',
    labels: ['征得对方同意，将信交回', '借信中的人情先替自己铺路', '互留一份未署名的副笺'] },
  { title: '宫门前的两步远', line: '“现在仍能回头。若你愿陪我留下这一诺，就等到你也准备好再作打算。”',
    labels: ['彼此定下承诺，继续眼下的日子', '将这段交情说给宫中人听', '请让这件事再缓一缓'] }
];

export function royalVowEligible(state: GameState, id: string) {
  return state.year >= 5 && state.pc.suspicion < 300 && state.pc.silver >= 1200 &&
    !!state.relationships[id]?.committed && (royalCompanion(state, id)?.bond ?? 0) >= 930 &&
    state.items.some((item) => item.id === 'rare_map_escape' && item.qty > 0);
}
