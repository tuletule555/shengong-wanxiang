<script setup lang="ts">
import { Bookmark, ChevronLeft, Download, Trash2, Upload } from 'lucide-vue-next';
import { getHeadUrl } from '@/data/assets';
import { useGameStore } from '@/stores/gameStore';
import type { SaveSnapshot, SavesMap } from '@/types/game';

const store = useGameStore();
const slots: { key: keyof SavesMap; title: string; empty: string; auto?: boolean }[] = [
  { key: 'auto', title: '月度自动存档', empty: '每月自动保存（不可手动覆盖）', auto: true },
  { key: 'slot1', title: '手动存档 1', empty: '空槽位' },
  { key: 'slot2', title: '手动存档 2', empty: '空槽位' },
  { key: 'slot3', title: '手动存档 3', empty: '空槽位' }
];

function savedHead(snapshot: SaveSnapshot | null) {
  const player = snapshot?.payload.pc;
  if (!player || typeof player !== 'object' || !('lookId' in player) || typeof player.lookId !== 'string') {
    return undefined;
  }
  return getHeadUrl(player.lookId);
}

function downloadJson() {
  const blob = new Blob([store.exportSaveJson()], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `shengong_${store.state.pc.name}_y${store.state.year}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 0);
  store.showToast('已导出 JSON 存档文件');
}
</script>

<template>
  <div class="flex-1 min-h-0 flex flex-col p-3.5 max-w-2xl mx-auto w-full gap-3">
    <header class="load-header shrink-0">
      <button class="justify-self-start px-2.5 py-1.5 rounded-full ink-card text-xs flex items-center gap-0.5 whitespace-nowrap" @click="store.setTab('title')">
        <ChevronLeft class="w-4 h-4" />返回
      </button>
      <h2 class="text-center font-serif-cn font-bold text-sm tracking-widest">读取存档</h2>
      <button class="justify-self-end px-2.5 py-1.5 rounded-full cream-card text-xs font-semibold flex items-center gap-1 whitespace-nowrap" @click="store.openSheet('import_json')">
        <Upload class="w-3.5 h-3.5" />导入 JSON
      </button>
    </header>

    <div class="min-h-0 grid gap-2.5 content-start overflow-y-auto thin-scroll" :class="store.isPcMode ? 'grid-cols-2' : 'grid-cols-1'">
      <article v-for="slot in slots" :key="slot.key" class="ink-card-strong rounded-2xl p-3.5 flex items-start gap-3 min-w-0">
        <img
          v-if="savedHead(store.savesMap[slot.key])"
          :src="savedHead(store.savesMap[slot.key])"
          alt=""
          class="w-12 h-12 rounded-full object-cover border-2 border-[#DFC793] bg-[#FBF4E4] shrink-0"
        />
        <div v-else class="w-12 h-12 rounded-full bg-white/10 flex items-center justify-center shrink-0">
          <Bookmark class="w-4 h-4 opacity-50" />
        </div>
        <div class="min-w-0 flex-1">
          <div class="flex flex-wrap items-center justify-between gap-1">
            <span class="font-bold text-xs flex items-center gap-1.5">
              <span>{{ slot.title }}</span>
              <span v-if="slot.auto" class="px-1.5 py-0.5 rounded-full bg-white/12 text-[9.5px] font-normal opacity-85">每月自动</span>
            </span>
            <span class="text-[10.5px] opacity-70">{{ store.savesMap[slot.key]?.savedAt || '未保存' }}</span>
          </div>
          <div class="text-[11px] opacity-80 truncate mt-0.5">{{ store.savesMap[slot.key]?.summary || slot.empty }}</div>
          <div class="mt-2 flex items-center gap-1.5 flex-wrap">
            <button v-if="store.savesMap[slot.key]" class="px-3 py-1 rounded-full cream-card text-[11px] font-bold" @click="store.loadFromSlot(slot.key)">读取此档</button>
            <button
              v-if="!slot.auto"
              class="px-2.5 py-1 rounded-full ink-card text-[11px]"
              @click="store.saveToSlot(slot.key, slot.title)"
            >
              {{ store.savesMap[slot.key] ? '覆盖保存' : '保存' }}
            </button>
            <span v-else-if="!store.savesMap[slot.key]" class="text-[10.5px] opacity-65">换月时自动写入</span>
            <button
              v-if="store.savesMap[slot.key]"
              class="p-1 rounded-full bg-rose-900/50 text-rose-200 hover:bg-rose-800/70"
              aria-label="删除存档"
              @click="store.deleteSlot(slot.key)"
            >
              <Trash2 class="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </article>
    </div>
    <button class="self-end px-3 py-1.5 rounded-full ink-card text-xs flex items-center gap-1 shrink-0" @click="downloadJson">
      <Download class="w-3.5 h-3.5" />导出 JSON
    </button>
  </div>
</template>

<style scoped>
.load-header {
  display: grid;
  grid-template-columns: 1fr auto 1fr;
  align-items: center;
  gap: 6px;
}
</style>
