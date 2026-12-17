import { ROMANCE_ROUTES } from '@/data/rosters';
import { ROMANCE_STAGE_CHAPTERS } from '@/data/romanceStories';
import type { GameState, NpcState } from '@/types/game';
import { actionOnCooldown, canSocializeWithNpc, currentTurn } from './actionLimits';
import { hasEndingItem, trustedOfficials } from './endings';
import { royalVowEligible } from './royalRelationships';
import { secretEnding } from './secretBonds';
import { matchesEmperor } from './imperialAudience';
import { relationshipNeeds } from './worldIdentity';

export const NPC_BUSINESSES: Record<string, { label: string; detail: string; bond?: number }> = {
  wen: { label: '请温太医诊脉', detail: '太医院平安脉与护胎' },
  lu: { label: '托陆统领安排宫门护送', detail: '交情达到600且敌意低于300，可申请当月通行', bond: 600 },
  rom_concubine: { label: '与苏婉清交换宫中消息', detail: '可查探尚未掌握的六宫把柄', bond: 420 },
  rom_prince: { label: '请靖安王照看暗庄', detail: '有营业商号时可疏通查账', bond: 500 },
  rom_minister: { label: '请裴清晏引荐清流', detail: '为寒门出资，积累民望', bond: 450 },
  rom_hostage: { label: '向赫连烬问边关行情', detail: '可打听下一批行市风向', bond: 420 },
  rom_master: { label: '请国师观星祈福', detail: '拂去些许假面破绽', bond: 400 },
  rom_actor: { label: '向柳惊鸿学易容', detail: '花银习曲与易容', bond: 400 }
};

const stageBond = [600, 720, 840, 920];
const stageTrust = [2, 4, 6, 8];

export function deepenTrust(state: GameState, id: string) {
  const progress = state.relationships[id] ??= { trust: 0, stage: 0, lastChapterTurn: -999 };
  progress.trust = Math.min(12, progress.trust + 1);
}

export function nextRelationshipChapter(state: GameState, npc: NpcState) {
  const chapters = ROMANCE_STAGE_CHAPTERS[npc.id];
  if (!chapters || state.crisis.active || state.pc.age < 18 || npc.age < 18 || npc.deceased) return undefined;
  const emperor = npc.id === 'emperor';
  if (emperor ? !matchesEmperor(state) || state.pc.rankIdx >= 8 : !canSocializeWithNpc(state, npc) || npc.hostility >= 350) return undefined;
  const progress = state.relationships[npc.id];
  const stage = progress?.stage ?? 0;
  const needs = relationshipNeeds(state,npc.id,stage);
  if (stage >= chapters.length || needs.block || npc.age < 18 || (emperor ? state.pc.favor : npc.bond) < needs.bond ||
    (progress?.trust ?? 0) < needs.trust || (progress && currentTurn(state) - progress.lastChapterTurn < needs.interval) ||
    (!emperor && actionOnCooldown(state, `relationship:${npc.id}`))) return undefined;
  if (emperor && stage >= 2 && state.consort.lastEmpMonth !== state.year * 12 + state.month) return undefined;
  return chapters[stage];
}

export function promiseHint(state: GameState, id: string) {
  const progress = state.relationships[id];
  if (!progress?.committed || !ROMANCE_ROUTES[id]) return '';
  if (id === 'rom_minister' || id === 'rom_prince') return '彼此已有约定，办妥旧事后，宫变时可相助。';
  const elapsed = currentTurn(state) - progress.lastChapterTurn;
  if (state.storyHistory['promise_' + id] || elapsed >= 36) return '约定经得起岁月。临行前，仍要了却旧事，留意御前风声。';
  return '当日之约仍在。' + (elapsed < 9 ? '相约三个月后' : '此时可') +
    (id === 'emperor' ? '在御前' : '私下') + '再叙，也可等满一年。';
}

export function relationshipEndings(state: GameState) {
  return Object.entries(state.relationships).flatMap(([npcId, progress]) => {
    if (royalVowEligible(state, npcId)) {
      const name = state.npcs.find((entry) => entry.id === npcId)?.name ?? state.otherHeirs.find((entry) => entry.id === npcId)?.name;
      return [{ id: 'end_royal_vow', npcId, note: `你与${name}完成出宫的准备，决定结伴同游。` }];
    }
    const npc = state.npcs.find((entry) => entry.id === npcId);
    const special = npc && secretEnding(state, npc);
    if (special) return [special];
    const route = ROMANCE_ROUTES[npcId];
    if (!npc || !route || !progress.committed || (npcId === 'emperor' ? !matchesEmperor(state) : !canSocializeWithNpc(state, npc))) return [];
    if (progress.trust < 8 || state.pc.suspicion >= 450 || state.crisis.active || state.pc.rankIdx >= 8 ||
      (npcId !== 'emperor' && (npc.bond < 900 || npc.hostility >= 200))) return [];
    const promise = state.storyHistory['promise_' + npcId];
    if (!promise && currentTurn(state) - progress.lastChapterTurn < 36) return [];
    const item = (id: string) => hasEndingItem(state, id);
    if (npcId === 'emperor' && (state.pc.favor < 950 || state.pc.suspicion > 250 || !state.storyHistory.quiet_chamber)) return [];
    if (npcId === 'wen' && (!item('anti_fakedeath') || state.pc.silver < 550 || !state.storyHistory.wen_records)) return [];
    if (npcId === 'lu' && (!item('rare_map_escape') || state.pc.silver < 650 || !state.storyHistory.lu_gate)) return [];
    if (npcId === 'rom_concubine' && (state.queenState.holderNpcId !== 'pc' || !npc.allied ||
      trustedOfficials(state) < 2 || !state.storyHistory.su_winter)) return [];
    if (npcId === 'rom_hostage' && (!item('rare_foreign_seal') || !state.storyHistory.hostage_trade || state.pc.silver < 850)) return [];
    if (npcId === 'rom_master' && (!state.storyHistory.master_clock || state.pc.mood < 850 || !item('rare_map_escape'))) return [];
    if (npcId === 'rom_actor' && (!state.storyHistory.actor_understudy || state.pc.talent < 750 || !item('rare_map_escape'))) return [];
    // The prince and minister provide support. The actual court transition is decided at the palace coup.
    if (npcId === 'rom_prince' || npcId === 'rom_minister') return [];
    const id = npcId === 'rom_hostage' ? 'end_steppe_queen' : route.endId;
    const memory = promise?.result === 'shared' ? '那一日你们并肩应下的事，如今已有了回音。' :
      promise ? '从前只说给彼此听的话，终于可以兑现。' : '一年又一年，彼此都守住了那句诺言。';
    return [{ id, npcId, note: memory + '你选择此时与' + npc.name + '践行当日的约定。' }];
  });
}
