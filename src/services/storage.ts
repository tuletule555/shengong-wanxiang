import type {
  CreationPreset,
  DynastyHistoryRecord,
  GameSettings,
  GameState,
  SavesMap
} from '@/types/game';
import { createSnapshot } from '@/engine/stateFactory';
import { computeRunAchievements } from '@/engine/progression';
import { RANKS } from '@/data/items';

export const STORE_SETTINGS = 'sgwx_v2_settings';
export const STORE_SAVES = 'sgwx_v2_saves';
export const STORE_PRESETS = 'sgwx_v2_presets';
export const STORE_HISTORY = 'sgwx_dynasty_history_v1';

export function safeGet<T>(key: string, fallback: T): T {
  try {
    if (typeof localStorage === 'undefined') return fallback;
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function safeSet(key: string, value: unknown): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore quota errors
  }
}

export function loadPersistedSettings(): Partial<GameSettings> | null {
  return safeGet<Partial<GameSettings> | null>(STORE_SETTINGS, null);
}

export function savePersistedSettings(settings: GameSettings): void {
  safeSet(STORE_SETTINGS, settings);
}

export function loadPresets(): CreationPreset[] {
  return safeGet<CreationPreset[]>(STORE_PRESETS, []);
}

export function savePresets(presets: CreationPreset[]): void {
  safeSet(STORE_PRESETS, presets);
}

export function loadSavesMap(stateForSeed?: GameState): SavesMap {
  const m = safeGet<SavesMap | null>(STORE_SAVES, null);
  if (m && typeof m === 'object') return m;
  const seeded: SavesMap = {
    auto: stateForSeed ? createSnapshot(stateForSeed, '初始年度自动存档') : null,
    slot1: null,
    slot2: null,
    slot3: null
  };
  safeSet(STORE_SAVES, seeded);
  return seeded;
}

export function persistSavesMap(map: SavesMap): void {
  safeSet(STORE_SAVES, map);
}

export function loadDynastyHistory(): DynastyHistoryRecord[] {
  return safeGet<DynastyHistoryRecord[]>(STORE_HISTORY, []);
}

export function recordDynastyHistory(
  state: GameState,
  endId: string,
  endName: string
): DynastyHistoryRecord {
  const list = loadDynastyHistory();
  const now = new Date();
  const rec: DynastyHistoryRecord = {
    id: `hist_${Date.now()}`,
    generation: state.generation || 1,
    era: state.era || '乾元',
    years: state.year || 1,
    pcName: state.pc.name,
    pcAge: state.pc.age || 17,
    rankName: RANKS[state.pc.rankIdx]?.name || '常在',
    endingId: endId || 'custom',
    endingName: endName || '平淡终老',
    silver: state.pc.silver || 0,
    childrenCount: (state.children || []).length,
    achievements: computeRunAchievements(state, endId),
    recordedAt: `${now.getMonth() + 1}/${now.getDate()} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
  };
  list.unshift(rec);
  safeSet(STORE_HISTORY, list.slice(0, 30));
  return rec;
}
