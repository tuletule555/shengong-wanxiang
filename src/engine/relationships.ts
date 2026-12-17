import { ROMANCE_ROUTES } from '@/data/rosters';
import { ROMANCE_STAGE_CHAPTERS } from '@/data/romanceStories';
import type { GameState, NpcState } from '@/types/game';
import { actionOnCooldown, canSocializeWithNpc, currentTurn } from './actionLimits';
import { matchesEmperor } from './imperialAudience';

export const NPC_BUSINESSES: Record<string, { label: string; detail: string; bond?: number }> = {
  wen: { label: '请温太医诊脉', detail: '太医院平安脉与护胎' },
  lu: { label: '托陆统领安排宫门护送', detail: '交情达到 55 可申请本旬通行', bond: 55 },
  rom_concubine: { label: '与苏婉清交换宫中消息', detail: '可查探尚未掌握的六宫把柄', bond: 42 },
  rom_prince: { label: '请靖安王照看暗庄', detail: '有营业商号时可疏通查账', bond: 50 },
  rom_minister: { label: '请裴清晏引荐清流', detail: '为寒门出资，积累民望', bond: 45 },
  rom_hostage: { label: '向赫连烬问边关行情', detail: '可打听下一批行市风向', bond: 42 },
  rom_master: { label: '请国师观星祈福', detail: '拂去些许假面破绽', bond: 40 },
  rom_actor: { label: '向柳惊鸿学易容', detail: '花银习曲与易容', bond: 40 }
};

const stageBond = [60, 72, 84, 92];
const stageTrust = [2, 4, 6, 8];

export function deepenTrust(state: GameState, id: string) {
  const progress = state.relationships[id] ??= { trust: 0, stage: 0, lastChapterTurn: -999 };
  progress.trust = Math.min(12, progress.trust + 1);
}

export function nextRelationshipChapter(state: GameState, npc: NpcState) {
  const chapters = ROMANCE_STAGE_CHAPTERS[npc.id];
  if (!chapters || state.crisis.active) return undefined;
  const emperor = npc.id === 'emperor';
  if (emperor ? !matchesEmperor(state) || state.pc.rankIdx >= 8 : !canSocializeWithNpc(state, npc) || npc.hostility >= 35) return undefined;
  const progress = state.relationships[npc.id];
  const stage = progress?.stage ?? 0;
  if (stage >= chapters.length || (emperor ? state.pc.favor : npc.bond) < stageBond[stage] ||
    (progress?.trust ?? 0) < stageTrust[stage] || (progress && currentTurn(state) - progress.lastChapterTurn < 6) ||
    (!emperor && actionOnCooldown(state, `relationship:${npc.id}`))) return undefined;
  if (emperor && stage >= 2 && state.consort.lastEmpMonth !== state.year * 12 + state.month) return undefined;
  return chapters[stage];
}

export function relationshipEndings(state: GameState) {
  return Object.entries(state.relationships).flatMap(([npcId, progress]) => {
    const npc = state.npcs.find((entry) => entry.id === npcId);
    const route = ROMANCE_ROUTES[npcId];
    if (!npc || !route || !progress.committed || (npcId === 'emperor' ? !matchesEmperor(state) : !canSocializeWithNpc(state, npc))) return [];
    if (npcId === 'wen' && !state.items.some((item) => item.id === 'anti_fakedeath' && item.qty > 0)) return [];
    const foreignSeal = state.items.some((item) => item.id === 'rare_foreign_seal' && item.qty > 0);
    const id = npcId === 'rom_hostage' && foreignSeal ? 'end_steppe_queen' : route.endId;
    return [{ id, npcId, note: `你选择此时与${npc.name}践行当日的约定。` }];
  });
}
