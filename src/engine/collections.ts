import { ENDINGS } from '@/data/events';
import { extraEndings } from '@/data/endingScenes';
import { ROMANCE_ROUTES } from '@/data/rosters';
import type { GameState, SavesMap } from '@/types/game';

export const hiddenEndings = Object.entries(extraEndings).filter(([id]) => !ENDINGS.some(e => e.id === id));
export const endingCount = ENDINGS.length + hiddenEndings.length;
const routes = [...Object.keys(ROMANCE_ROUTES), 'court_consort', 'other_heir', 'concubine_shen', 'concubine_liu', 'court_official'];
export interface Collection {
  endings: string[];
  bonds: Record<string, string>;
  achievements: string[];
}

export function mergeCollection(previous: Collection, state: Partial<GameState>, achievements: string[] = []): Collection {
  const bonds = { ...previous.bonds };
  for (const [id, p] of Object.entries(state.relationships ?? {})) {
    if (!p?.committed) continue;
    const npc = state.npcs?.find(n => n.id === id);
    const heir = state.otherHeirs?.find(h => h.id === id && h.age >= 18);
    const official = state.courtOfficials?.find(o=>o.id===id);
    const key = official ? 'court_official' : heir ? 'other_heir' : id.startsWith('court_consort_') ? 'court_consort' : id;
    const name = npc?.name ?? heir?.name ?? official?.name;
    if (name && routes.includes(key)) bonds[key] = name;
  }
  const ids = new Set([...(previous.endings ?? []), ...(state.unlockedEndings ?? [])]);
  return {
    endings: [...ids].filter(id => ENDINGS.some(e => e.id === id) || hiddenEndings.some(([key]) => key === id)),
    bonds, achievements: [...new Set([...(previous.achievements ?? []), ...achievements])]
  };
}

export function collectSaves(previous: Collection, saves: SavesMap) {
  return Object.values(saves).reduce<Collection>((book, save) => save?.payload ?
    mergeCollection(book, save.payload as Partial<GameState>) : book, previous);
}

export function secretPages(book: Collection) {
  return hiddenEndings.map(([id, entry]) => book.endings.includes(id) ?
    { title: entry.name, text: entry.chronicle } : null);
}

export function bondPages(book: Collection) {
  return routes.map(id => book.bonds[id] || null);
}