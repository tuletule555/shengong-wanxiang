import type { CourtOfficial, GameState, NpcState, PalaceServant } from '@/types/game';
import { canSocializeWithNpc } from './actionLimits';

export function socialMood(npc: Pick<NpcState, 'bond' | 'hostility'>) {
  if (npc.hostility >= 720) return 'feud';
  if (npc.hostility >= 420) return 'guarded';
  if (npc.bond >= 680 && npc.hostility < 250) return 'trusted';
  return 'formal';
}

const refusesValuables = new Set(['wen', 'rom_minister', 'rom_master', 'concubine_shen']);
const needsIntroductions = new Set(['queen', 'dowager', 'rom_prince', 'lu']);

export function giftBlock(state: GameState, npc: NpcState) {
  if (!canSocializeWithNpc(state, npc)) return '此人眼下无法往来。';
  if (!state.court.identities?.[npc.id] && refusesValuables.has(npc.id)) return '此人有拒收厚礼的规矩。';
  const inner = state.life?.people[npc.id];
  if (inner && inner.stats.integrity >= 800 && inner.stats.greed < 400) return '对方看重清白，不愿收下私礼。';
  if (inner && inner.resentment >= 500) return '旧怨未了，对方不愿以礼物揭过。';
  if (npc.hostility >= 420) return '对方正在提防你，送重礼只会惹人疑心。';
  if (needsIntroductions.has(npc.id) && npc.bond < 400) return '尚未熟识，对方只肯按礼相见。';
  return '';
}

export function giftChance(npc: NpcState, state?: GameState) {
  const p = state?.life?.people[npc.id];
  const modifier = p ? (p.stats.greed - p.stats.integrity) / 90 - p.resentment / 100 : 0;
  return Math.max(22, Math.min(92, 66 + npc.bond * 0.028 - npc.hostility * 0.078 + modifier));
}

export function canOfferNpcFavor(state: GameState, npc: NpcState) {
  const p = state.life?.people[npc.id];
  if (p && (p.resentment >= 350 || p.stats.ambition >= 800 && state.pc.rankIdx < 3)) return false;
  return canSocializeWithNpc(state, npc) && socialMood(npc) === 'trusted' &&
    (state.relationships[npc.id]?.trust ?? 0) >= 2 && npc.hostility < 200;
}

export function officialGiftBlock(official: CourtOfficial, state?: GameState) {
  if (official.deceased) return '此人已经离世。';
  if (!state?.court.identities?.[official.id] && ['off_xie', 'off_shen', 'off_lin', 'off_jiang'].includes(official.id)) return '此人自有门规，私下厚礼会退回。';
  if (official.clanRel === 'feud') return '两族仍有宿仇，须先由母族斡旋。';
  const p = state?.life?.people[official.id];
  if (p && p.stats.integrity >= 800 && p.stats.greed < 400) return '此人珍惜羽毛，只肯通过公事往来。';
  return '';
}

export function servantBribeBlock(state: GameState, servant: PalaceServant) {
  if(servant.deceased)return '此人已经离世。';
  if (servant.bribe >= 100) return '此人已经尽力为你办事。';
  if (servant.greed <= 55) return '她更看重本宫主位的信任，银钱收买不动。';
  const p = state.life?.people[servant.id];
  if (p && p.stats.loyalty >= 800 && p.stats.greed < 550 && servant.bribe < 50) return '此人重旧主，不肯仅凭银钱转投。';
  if (servant.id === 'ps_lidequan' && (state.pc.rankIdx < 3 || state.pc.favor < 450)) return '李德全只肯和达到嫔位、且圣宠达到 450 的妃嫔谈这件事。';
  if (servant.id === 'ps_zhaogong' && state.pc.ruthless < 350 && state.pc.cunning < 550) return '须有足够的手腕，赵公公才肯冒险开口。';
  return '';
}

export function goodwillAction(npc: NpcState, state?: GameState) {
  if (npc.hostility >= 420 || npc.bond >= 680) return undefined;
  const remade=state?.court.identities?.[npc.id];
  if(remade){
    if(remade.approach==='learning')return {label:'带一卷书，当面请益',skill:'talent',min:480} as const;
    if(remade.approach==='service')return {label:'替对方核一份公事抄件',skill:'cunning',min:460} as const;
    if(remade.approach==='candor')return {label:'当面说清旧事与自己的来意',skill:'cunning',min:430} as const;
    return {label:'按约送回旧物，不急着再许诺',skill:'talent',min:420} as const;
  }
  if (npc.id === 'wen') return { label: '借抄医案送药房', skill: 'talent', min: 450 } as const;
  if (npc.id === 'rom_minister') return { label: '当面议一卷策论', skill: 'cunning', min: 480 } as const;
  if (npc.id === 'rom_master') return { label: '协助重抄旧历', skill: 'talent', min: 480 } as const;
  if (npc.id === 'concubine_shen') return { label: '相借未刊的诗稿', skill: 'talent', min: 420 } as const;
  return undefined;
}

export function imperialBribeBlock(state: GameState, office: 'audience' | 'tablet') {
  if (state.terminal || state.crisis.active || state.pc.rankIdx >= 8) return '眼下不宜打点内廷。';
  if (state.pc.suspicion >= 600) return '近日正在盘查内廷，没人肯收这笔银。';
  const attendant = state.palaceServants.find((person) => person.id ===
    (office === 'audience' ? 'ps_lidequan' : 'ps_zhanggong'));
  if (office === 'audience' && (state.pc.rankIdx < 3 || state.pc.favor < 450)) {
    return '御前总管只会为嫔位以上、圣宠达到 450 的人递话。';
  }
  if (office === 'tablet' && state.pc.rankIdx < 2 && (attendant?.bribe ?? 0) < 60) {
    return '敬事房须有暗桩引荐，或晋至贵人后再谈。';
  }
  return '';
}
