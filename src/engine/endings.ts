import type { GameState } from '@/types/game';
import { isLiving } from './vitals';
import { coupBlock } from './palaceAccess';
import { canBackCourt } from './officialStatus';

export function hasEndingItem(state: GameState, id: string) {
  return state.items.some((item) => item.id === id && item.qty > 0);
}

export function trustedOfficials(state: GameState, threshold = 720) {
  return state.courtOfficials.filter((official) => canBackCourt(official) && isLiving(state,official.id) && official.bond >= threshold).length;
}

export function hasSuccessionLead(state:GameState,support:number) {
  const rival=Math.max(60,...state.otherHeirs.filter(h=>isLiving(state,h.id)&&!h.adopted&&h.gender==='male').map(h=>h.support));
  return support>=rival+50 || support>=950&&support>=rival&&state.pc.prestige>=900&&trustedOfficials(state)>=3;
}

export function successionReady(state: GameState) {
  return !state.terminal && !state.crisis.active && state.pc.health>0 && !state.emp.deceased && !state.pc.courtesyTitle && state.pc.rankIdx<8 && state.year >= 5 && (state.emp.age >= 50 || state.emp.age >= 42 && state.coup.empWeakened) &&
    state.pc.rankIdx >= 6 && trustedOfficials(state) >= 2 &&
    state.children.some((heir) => isLiving(state,heir.id) && heir.gender === 'male' && heir.age >= 15 && heir.support >= 780 && hasSuccessionLead(state,heir.support) &&
      heir.virtue >= 700 && heir.health >= 500 && heir.titled);
}

export function canTakeThrone(state: GameState) {
  return !coupBlock(state) && state.pc.military >= 800 && state.pc.popularity >= 700 && trustedOfficials(state) >= 2 &&
    hasEndingItem(state, 'rare_edict_blank');
}

export function canHoldRegency(state: GameState) {
  const minister = state.relationships.rom_minister?.committed && state.storyHistory.minister_names;
  return !coupBlock(state) && state.pc.rankIdx >= 5 && state.pc.ruthless >= 650 && trustedOfficials(state) >= (minister ? 1 : 2) &&
    state.children.some((heir) => isLiving(state,heir.id) && heir.gender === 'male' && heir.age >= 6 && heir.age < 15 && heir.health>=500 && heir.virtue >= 600 && heir.support >= 700);
}

export function hiddenEndingAt(state: GameState, location: string) {
  if (state.year < 4 || state.crisis.active || state.pc.suspicion > 300) return undefined;
  const result = (id: string) => state.storyHistory[id]?.result;
  if (location === 'loc_academy' && result('grain_petition') === 'proof' && result('grain_hearing') === 'merit' &&
    state.pc.popularity >= 650 && state.pc.prestige >= 650 && state.pc.silver >= 450) return 'end_open_granary';
  if (location === 'loc_concubines' && result('winter_accounts') === 'shared' && result('old_stove') === 'shared' &&
    state.pc.rankIdx >= 4 && state.pc.mood >= 800) return 'end_winter_lanterns';
  if (location === 'loc_teahouse' && result('actor_understudy') === 'ally' && result('opera_notice') === 'shared' &&
    state.pc.talent >= 800 && (state.relationships.rom_actor?.trust ?? 0) >= 7 &&
    state.estate.shops.some((shop) => shop.id === 'teahouse' && shop.owned && shop.status === 'open')) return 'end_open_stage';
  return undefined;
}
