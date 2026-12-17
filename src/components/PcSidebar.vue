<script setup lang="ts">
import { computed } from 'vue';
import { BookOpen, Home, Map, Scale, Sparkles, Users } from 'lucide-vue-next';
import { useGameStore } from '@/stores/gameStore';
import type { MainTab } from '@/types/game';

const store = useGameStore();

const navTabs: { id: MainTab; label: string; icon: any }[] = [
  { id: 'chamber', label: '寝殿', icon: Home },
  { id: 'map', label: '舆图', icon: Map },
  { id: 'archive', label: '群芳', icon: Users },
  { id: 'schemes', label: '谋局', icon: Scale },
  { id: 'chronicle', label: '宫志', icon: BookOpen }
];

const activeId = computed(() => {
  if (store.state.tab === 'room') return 'map';
  if (store.state.tab === 'children') return 'archive';
  return store.state.tab;
});
</script>

<template>
  <aside
    v-if="store.isInGameChrome && store.isPcMode"
    id="pc-sidebar"
    class="w-[82px] shrink-0 py-3 px-2 flex flex-col items-center justify-between gap-2 overflow-y-auto thin-scroll border-r border-[var(--ink-border)] bg-black/28 backdrop-blur-xl z-20"
  >
    <div class="flex flex-col gap-2 w-full shrink-0">
      <button
        v-for="t in navTabs"
        :key="t.id"
        class="w-full py-2.5 rounded-xl flex flex-col items-center gap-1 text-[11px] transition"
        :class="activeId === t.id ? 'cream-card font-bold' : 'text-[#FAF7F0]/80 hover:bg-white/10'"
        @click="store.setTab(t.id)"
      >
        <component :is="t.icon" class="w-4 h-4" />
        <span>{{ t.label }}</span>
      </button>
    </div>

    <div class="flex flex-col gap-2 w-full items-center pt-2 border-t border-white/15 shrink-0">
      <button
        class="w-12 h-11 rounded-xl ink-card flex flex-col items-center justify-center gap-0.5 text-[10px] hover:bg-white/15 transition"
        @click="store.setTab('title')"
      >
        <Home class="w-4 h-4" />
        <span>首页</span>
      </button>
      <button
        class="w-12 h-11 rounded-xl ink-card flex flex-col items-center justify-center gap-0.5 text-[10px] hover:bg-white/15 transition"
        @click="store.startSetup()"
      >
        <Sparkles class="w-4 h-4" />
        <span>捏人</span>
      </button>
    </div>
  </aside>
</template>
