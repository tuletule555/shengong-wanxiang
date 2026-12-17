<script setup lang="ts">
import { computed } from 'vue';
import { useGameStore } from '@/stores/gameStore';
import CourtSheets from './sheets/CourtSheets.vue';
import ArchiveSheets from './sheets/ArchiveSheets.vue';
import ChamberSheets from './sheets/ChamberSheets.vue';
import EndgameSheets from './sheets/EndgameSheets.vue';
import MapEventSheets from './sheets/MapEventSheets.vue';
import MiniGameSheets from './sheets/MiniGameSheets.vue';
import PalaceAffairs from './PalaceAffairs.vue';
import GameplayTutorial from './GameplayTutorial.vue';

const store = useGameStore();
const sheet = computed(() => store.activeSheet);
const courtSet = new Set(['court_market', 'court_intel', 'court_event']);

const chamberSet = new Set([
  'chamber_daily',
  'poetry_quiz',
  'consort',
  'inventory',
  'phoenix',
  'mask',
  'wardrobe',
  'protagonist',
  'craft',
  'next_month',
  'fast_forward'
]);
const archiveSet = new Set([
  'npc_detail',
  'appease',
  'official_detail',
  'official_marriage',
  'palace_servant',
  'servants',
  'other_heir',
  'item_detail'
]);
const mapEventSet = new Set([
  'yangxin_gate',
  'imperial_audience',
  'palace_exit',
  'outer_quarter',
  'casino',
  'brothel',
  'miscarriage_frame',
  'tyrant_event',
  'crisis_battle',
  'crisis_verdict',
  'empress_selection',
  'fixed_event',
  'special_event',
  'encounter'
]);
const endgameSet = new Set([
  'coup_prep',
  'coup_battle',
  'ending_settlement',
  'manual_retire',
  'ng_plus',
  'manual',
  'presets',
  'import_json'
]);

const miniGameSet = new Set(['mini_archery', 'mini_stealth', 'mini_alchemy']);

function onBackdropClick(e: MouseEvent) {
  if (e.target === e.currentTarget) {
    // 重大必选事件与宫变决战不允许点遮罩跳过
    if (
      sheet.value &&
      ['fixed_event', 'special_event', 'tyrant_event', 'coup_battle', 'court_event', 'mini_stealth'].includes(sheet.value.name)
    ) {
      return;
    }
    store.closeSheet();
  }
}
</script>

<template>
  <div
    v-if="sheet"
    id="sheet-overlay"
    class="game-overlay absolute inset-0 z-50 bg-black/55 backdrop-blur-sm flex justify-center p-2.5"
    style="--overlay-bottom-gap: 0.625rem"
    :class="store.isPcMode ? 'items-center' : 'items-end'"
    @click="onBackdropClick"
  >
    <div
      id="sheet-box"
      class="w-full max-h-[86%] rounded-[26px] flex flex-col overflow-hidden anim-sheet"
      :style="sheet.name === 'gameplay_tutorial' ? { maxWidth: '960px', height: 'min(86dvh, 810px)' } : sheet.name==='palace_affairs' ? { maxWidth:'540px', height:'min(84dvh, 740px)' } : { maxWidth: '540px' }"
      :class="[sheet.modern ? 'modern-sheet shadow-2xl' : 'parchment-sheet',{'affairs-sheet':sheet.name==='palace_affairs'}]"
    >
      <GameplayTutorial v-if="sheet.name === 'gameplay_tutorial'" />
      <PalaceAffairs v-else-if="sheet.name === 'palace_affairs'" />
      <ChamberSheets v-else-if="chamberSet.has(sheet.name)" />
      <ArchiveSheets v-else-if="archiveSet.has(sheet.name)" />
      <MapEventSheets v-else-if="mapEventSet.has(sheet.name)" />
      <CourtSheets v-else-if="courtSet.has(sheet.name)" />
      <EndgameSheets v-else-if="endgameSet.has(sheet.name)" />
      <MiniGameSheets v-else-if="miniGameSet.has(sheet.name)" />
      <p v-if="store.state.ap === 0 && !store.state.crisis.active && !store.state.terminal" class="shrink-0 px-4 py-2 border-t border-[var(--sheet-border)] text-center text-[11px] sheet-muted">
        {{ store.state.xun < 2 ? '本旬行动已尽，完成当前事务后自动换旬。' : '本月行动已尽，收起窗口后可点击右上角「下月」。' }}
      </p>
    </div>
  </div>
</template>

<style scoped>
.affairs-sheet { container-type:inline-size;container-name:affairs; }
</style>
