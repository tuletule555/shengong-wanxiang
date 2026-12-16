<script setup lang="ts">
import { computed } from 'vue';
import { BookOpen, FolderOpen, MonitorSmartphone, Play, Settings, Sparkles } from 'lucide-vue-next';
import { ENDINGS } from '@/data/events';
import { useGameStore } from '@/stores/gameStore';

const store = useGameStore();

const latestSave = computed(() => {
  const s = store.savesMap;
  return s.auto || s.slot1 || s.slot2 || s.slot3 || null;
});

const petals = Array.from({ length: 12 }, (_, i) => ({
  left: ((i * 9 + 4) % 94) + '%',
  size: 7 + (i % 4) * 3 + 'px',
  dur: 10 + (i % 5) * 2 + 's',
  delay: -(i * 1.3) + 's',
  gold: i % 2 === 0
}));

function continueLatest() {
  const s = store.savesMap;
  const key = s.auto ? 'auto' : s.slot1 ? 'slot1' : s.slot2 ? 'slot2' : s.slot3 ? 'slot3' : null;
  if (key) {
    store.loadFromSlot(key);
  } else {
    store.setTab('chamber');
  }
}

function startSetup() {
  store.state.setupStep = 1;
  store.setTab('setup');
}

function openSettings() {
  store.openSettings();
}
</script>

<template>
  <div class="flex-1 min-h-0 flex flex-col justify-between p-6 relative overflow-hidden">
    <!-- 飘落金箔与桃花瓣 -->
    <div class="absolute inset-0 overflow-hidden pointer-events-none z-0">
      <span
        v-for="(p, idx) in petals"
        :key="idx"
        class="petal"
        :style="{
          left: p.left,
          width: p.size,
          height: p.size,
          animationDuration: p.dur,
          animationDelay: p.delay,
          background: p.gold
            ? 'radial-gradient(circle, rgba(245,220,159,0.9), rgba(212,175,55,0.2))'
            : 'radial-gradient(circle, rgba(255,212,218,0.85), rgba(240,150,170,0.18))'
        }"
      />
    </div>

    <div class="relative z-10 flex items-center justify-between">
      <div class="px-3 py-1 rounded-full ink-card text-[11px] text-[#F5DC9F] font-serif-cn tracking-widest">
        第 {{ store.state.generation || 1 }} 世 · {{ store.state.era }}朝 · 20 终局
      </div>
      <div class="flex items-center gap-1.5">
        <button
          class="px-3 py-1.5 rounded-full ink-card text-xs flex items-center gap-1"
          @click="store.toggleLayoutMode()"
        >
          <MonitorSmartphone class="w-3.5 h-3.5" />
          <span>{{ store.isPcMode ? '桌面端' : '移动端' }}</span>
        </button>
        <button
          class="px-3 py-1.5 rounded-full ink-card text-xs flex items-center gap-1"
          @click="openSettings"
        >
          <Settings class="w-3.5 h-3.5" />
          <span>设置</span>
        </button>
      </div>
    </div>

    <div
      class="relative z-10 my-auto text-center space-y-5"
      :class="store.isPcMode ? 'max-w-xl mx-auto' : ''"
    >
      <div class="space-y-2">
        <div class="text-xs tracking-[0.42em] text-[#F5DC9F]/90 uppercase">
          SHENGONG WANXIANG · V3.0
        </div>
        <h1 class="font-serif-cn font-bold text-5xl sm:text-6xl tracking-[0.22em] text-[#FAF7F0] drop-shadow-[0_6px_24px_rgba(0,0,0,0.75)]">
          深宫万象
        </h1>
        <p class="font-serif-cn text-sm text-[#F5DC9F]/95 tracking-widest">
          一入朱墙深似海 · 九重宫阙掌浮沉
        </p>
      </div>

      <div
        v-if="latestSave"
        class="ink-card rounded-2xl px-4 py-2.5 text-xs text-left max-w-md mx-auto flex items-center justify-between gap-2"
      >
        <div class="min-w-0">
          <div class="text-[10px] text-[#F5DC9F] font-bold">最近进度 · {{ latestSave.savedAt }}</div>
          <div class="truncate text-[#FAF7F0]/90">{{ latestSave.summary }}</div>
        </div>
        <button
          class="px-3.5 py-1.5 rounded-full cream-card text-xs font-bold shrink-0 flex items-center gap-1"
          @click="continueLatest"
        >
          <Play class="w-3.5 h-3.5" />
          <span>继续</span>
        </button>
      </div>

      <div class="flex flex-col sm:flex-row items-center justify-center gap-2.5 pt-2">
        <button
          class="w-full sm:w-auto px-8 py-3 rounded-full cream-card font-serif-cn font-bold text-sm tracking-widest shadow-xl hover:brightness-95 transition flex items-center justify-center gap-2"
          @click="startSetup"
        >
          <Sparkles class="w-4 h-4" />
          <span>全新入宫 · 自定义开局</span>
        </button>
        <button
          class="w-full sm:w-auto px-6 py-3 rounded-full ink-card-strong font-serif-cn font-semibold text-sm text-[#FAF7F0] hover:bg-white/15 transition flex items-center justify-center gap-2"
          @click="store.setTab('chamber')"
        >
          <Play class="w-4 h-4 text-[#7CE3CC]" />
          <span>快速进入翠微宫</span>
        </button>
      </div>

      <div class="flex items-center justify-center gap-2.5 pt-1 text-xs">
        <button
          class="px-4 py-2 rounded-full ink-card flex items-center gap-1.5 hover:bg-white/15 transition"
          @click="store.setTab('load')"
        >
          <FolderOpen class="w-3.5 h-3.5 text-[#F5DC9F]" />
          <span>读取存档</span>
        </button>
        <button
          class="px-4 py-2 rounded-full ink-card flex items-center gap-1.5 hover:bg-white/15 transition"
          @click="store.sfx('click'); store.openSheet('manual', { tab: 'endings' })"
        >
          <BookOpen class="w-3.5 h-3.5 text-[#F5DC9F]" />
          <span>手册与结局图鉴 ({{ store.state.unlockedEndings.length }}/{{ ENDINGS.length }})</span>
        </button>
      </div>
    </div>

    <div class="relative z-10 text-center text-[11px] text-[#FAF7F0]/70 font-serif-cn tracking-wider">
      全量 139 项古风音画资产 · 16 前朝百官 · 9 条专属攻略线 · 二周目真实王朝传承
    </div>
  </div>
</template>
