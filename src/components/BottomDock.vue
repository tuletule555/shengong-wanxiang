<script setup lang="ts">
import { computed } from 'vue';
import { BookOpen, Home, Map, Scale, Users } from 'lucide-vue-next';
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
  <nav
    v-if="store.isInGameChrome && !store.isPcMode"
    id="bottom-dock"
    class="bottom-dock relative z-20 px-3 pb-2.5 pt-1 shrink-0"
  >
    <div class="ink-card-strong rounded-full px-2 py-1.5 flex items-center justify-around">
      <button
        v-for="t in navTabs"
        :key="t.id"
        class="flex-1 py-1.5 rounded-full flex flex-col items-center gap-0.5 text-[10.5px] transition"
        :class="activeId === t.id ? 'cream-card font-bold' : 'text-[#FAF7F0]/80'"
        @click="store.setTab(t.id)"
      >
        <component :is="t.icon" class="w-4 h-4" />
        <span>{{ t.label }}</span>
      </button>
    </div>
  </nav>
</template>

<style scoped>
.bottom-dock {
  padding-bottom: max(10px, env(safe-area-inset-bottom));
}
</style>
