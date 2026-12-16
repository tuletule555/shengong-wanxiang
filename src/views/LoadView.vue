<script setup lang="ts">
import { ArrowLeft, Download, Trash2, Upload } from 'lucide-vue-next';
import { useGameStore } from '@/stores/gameStore';
import type { SavesMap } from '@/types/game';

const store = useGameStore();

const slotDefs: { key: keyof SavesMap; title: string; badge: string }[] = [
  { key: 'auto', title: '年度自动存档', badge: 'AUTO' },
  { key: 'slot1', title: '手动存档位 1', badge: 'SLOT 1' },
  { key: 'slot2', title: '手动存档位 2', badge: 'SLOT 2' },
  { key: 'slot3', title: '手动存档位 3', badge: 'SLOT 3' }
];

function downloadJson() {
  const json = store.exportSaveJson();
  const blob = new Blob([json], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `shengong_${store.state.pc.name}_y${store.state.year}.json`;
  a.click();
  URL.revokeObjectURL(a.href);
  store.showToast('已导出 JSON 存档文件');
}
</script>

<template>
  <div class="flex-1 min-h-0 flex flex-col p-4 sm:p-6 overflow-y-auto thin-scroll">
    <div class="max-w-2xl w-full mx-auto space-y-4">
      <div class="flex items-center justify-between">
        <button
          class="px-3.5 py-1.5 rounded-full ink-card text-xs flex items-center gap-1.5"
          @click="store.setTab('title')"
        >
          <ArrowLeft class="w-3.5 h-3.5" />
          <span>返回封面</span>
        </button>
        <h2 class="font-serif-cn font-bold text-lg text-[#F5DC9F] tracking-widest">玉牒档册 · 读取存档</h2>
        <div class="flex gap-1.5">
          <button
            class="px-3 py-1.5 rounded-full ink-card text-xs flex items-center gap-1"
            @click="downloadJson"
          >
            <Download class="w-3.5 h-3.5" />
            <span>导出</span>
          </button>
          <button
            class="px-3 py-1.5 rounded-full cream-card text-xs font-bold flex items-center gap-1"
            @click="store.openSheet('import_json')"
          >
            <Upload class="w-3.5 h-3.5" />
            <span>导入</span>
          </button>
        </div>
      </div>

      <div class="space-y-2.5">
        <div
          v-for="s in slotDefs"
          :key="s.key"
          class="ink-card-strong rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div class="min-w-0 space-y-1">
            <div class="flex items-center gap-2">
              <span class="px-2 py-0.5 rounded-full bg-[#F5DC9F]/20 text-[#F5DC9F] text-[10px] font-bold">
                {{ s.badge }}
              </span>
              <span class="font-serif-cn font-bold text-sm text-[#FAF7F0]">{{ s.title }}</span>
              <span v-if="store.savesMap[s.key]" class="text-[11px] opacity-70">
                {{ store.savesMap[s.key]?.savedAt }}
              </span>
            </div>
            <div class="text-xs text-[#FAF7F0]/80 truncate">
              {{ store.savesMap[s.key]?.summary || '空槽位 · 尚未存录进度' }}
            </div>
          </div>

          <div class="flex items-center gap-2 shrink-0">
            <button
              v-if="store.savesMap[s.key]"
              class="px-4 py-1.5 rounded-full cream-card text-xs font-bold"
              @click="store.loadFromSlot(s.key)"
            >
              读取进入
            </button>
            <button
              class="px-3.5 py-1.5 rounded-full ink-card text-xs"
              @click="store.saveToSlot(s.key, s.title)"
            >
              覆盖保存
            </button>
            <button
              v-if="store.savesMap[s.key]"
              class="p-1.5 rounded-full bg-rose-900/50 text-rose-200 hover:bg-rose-800/70"
              title="删除存档"
              @click="store.deleteSlot(s.key)"
            >
              <Trash2 class="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
