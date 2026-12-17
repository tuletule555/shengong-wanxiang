<script setup lang="ts">
import { computed } from 'vue';
import { BookOpen, FolderOpen, MonitorSmartphone, Music, Settings, VolumeX } from 'lucide-vue-next';
import { XUN_NAMES } from '@/data/items';
import { useGameStore } from '@/stores/gameStore';

const store = useGameStore();
const latest = computed(() => store.savesMap.auto || store.savesMap.slot1 || store.savesMap.slot2 || store.savesMap.slot3);
const continueLabel = computed(() => latest.value?.summary || `${store.state.era}${store.state.year}年${store.state.month}月${XUN_NAMES[store.state.xun]}`);

function continueLatest() {
  const { auto, slot1, slot2, slot3 } = store.savesMap;
  const key = auto ? 'auto' : slot1 ? 'slot1' : slot2 ? 'slot2' : slot3 ? 'slot3' : null;
  if (key) store.loadFromSlot(key);
  else store.setTab('chamber');
}
</script>

<template>
  <div class="title-view flex-1 min-h-0 flex flex-col overflow-hidden relative">
    <span
      v-for="i in 10"
      :key="i"
      class="petal"
      :style="{ left: (i * 9 - 1) + '%', top: (-5 - (i % 3) * 8) + '%', animationDelay: (i * 0.7) + 's' }"
      aria-hidden="true"
    ></span>
    <header class="relative z-10 px-4 pt-3.5 flex items-center justify-between gap-2 shrink-0">
      <span class="px-3 py-1 rounded-full ink-card text-[11px] tracking-wide">{{ store.isPcMode ? 'PC 宽屏版' : '移动端竖屏' }}</span>
      <div class="flex items-center gap-1.5">
        <button v-if="store.windowWidth >= 768" class="px-3 py-1 rounded-full ink-card text-[11px] flex items-center gap-1" @click="store.toggleLayoutMode()">
          <MonitorSmartphone class="w-3.5 h-3.5" />{{ store.isPcMode ? '切移动端' : '切 PC 端' }}
        </button>
        <button class="px-3 py-1 rounded-full ink-card text-[11px] flex items-center gap-1" @click="store.toggleBgm()">
          <Music v-if="store.state.settings.bgmOn" class="w-3.5 h-3.5" />
          <VolumeX v-else class="w-3.5 h-3.5" />
          {{ store.state.settings.bgmOn ? '筝笛 · 开' : '乐声 · 关' }}
        </button>
      </div>
    </header>
    <div class="title-stage">
      <div class="title-copy">
        <span class="inline-block px-3.5 py-1 rounded-full ink-card text-[11px] text-[#F5DC9F] tracking-widest">宫廷养成 · 自由权谋</span>
        <h1 class="font-serif-cn font-bold text-[#FAF7F0]">深宫万象</h1>
        <p class="text-xs text-[#FAF7F0]/90 tracking-[0.18em] leading-relaxed">红墙深处 · 步步惊心 · 命由己定</p>
      </div>
      <div class="title-actions">
        <button class="title-action title-start cream-card font-serif-cn font-bold text-base tracking-widest" @click="store.startSetup()">
          {{ store.isPcMode ? '开启新局 · 选秀创世' : '开启新局' }}
        </button>
        <button class="title-action title-continue ink-card-strong text-xs font-medium" @click="continueLatest">
          继续游历（{{ continueLabel }}）
        </button>
        <div class="grid grid-cols-2 gap-2.5">
          <button class="title-action ink-card-strong flex items-center justify-center gap-1.5 text-xs" @click="store.setTab('load')">
            <FolderOpen class="w-3.5 h-3.5" />读取存档
          </button>
          <button class="title-action ink-card-strong flex items-center justify-center gap-1.5 text-xs" @click="store.openSettings()">
            <Settings class="w-3.5 h-3.5" />系统设置
          </button>
        </div>
        <div class="flex items-center justify-center flex-wrap gap-x-3 gap-y-1">
          <button v-if="latest" class="text-[11px] opacity-80" @click="store.setTab('chamber')">快速进入翠微宫</button>
          <button class="flex items-center gap-1 text-[11px] opacity-80" @click="store.sfx('click'); store.openSheet('manual', { tab: 'endings' })">
            <BookOpen class="w-3.5 h-3.5" />手册与结局图鉴
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.title-stage {
  position: relative;
  z-index: 1;
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: space-between;
  padding: clamp(12px, 5dvh, 40px) 24px;
  gap: 10px;
}
.title-copy {
  margin-top: clamp(4px, 5dvh, 48px);
  text-align: center;
  display: grid;
  justify-items: center;
  gap: 10px;
}
.title-copy h1 {
  font-size: clamp(34px, 12cqi, 48px);
  line-height: 1.12;
  letter-spacing: .2em;
  padding-inline-start: .2em;
  text-shadow: 0 4px 18px rgb(0 0 0 / 65%);
}
.title-actions {
  width: min(100%, 310px);
  display: grid;
  gap: 10px;
}
.title-action {
  min-width: 0;
  border-radius: 999px;
  padding: 10px 8px;
}
.title-action:hover {
  filter: brightness(1.06);
}
.title-start { padding-block: 13px; }
.title-continue {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  padding: 12px;
}
body.is-pc .title-stage {
  display: grid;
  grid-template-columns: 7fr 5fr;
  gap: 32px;
  padding-inline: clamp(24px, 4.2cqi, 56px);
}
body.is-pc .title-copy {
  margin: 0;
  text-align: left;
  justify-items: start;
}
body.is-pc .title-copy h1 {
  padding-inline-start: 0;
  font-size: clamp(48px, 5.4cqi, 72px);
}
body.is-pc .title-actions {
  width: min(100%, 330px);
  justify-self: end;
  padding: 20px;
  border-radius: 24px;
  background: var(--ink-glass-strong);
  border: 1px solid var(--ink-border);
  backdrop-filter: blur(20px);
}
body.is-pc .title-action { border-radius: 14px; }
@media (max-height: 460px) {
  .title-stage { padding-block: 7px; }
  .title-copy { margin-block: 0; gap: 5px; }
  .title-actions { gap: 5px; }
  .title-action { padding-block: 5px; }
}
</style>
