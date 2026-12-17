<script setup lang="ts">
import { computed, onMounted, onUnmounted, watch } from 'vue';
import { getBgUrl } from '@/data/assets';
import { MAP_LOCATIONS } from '@/data/map';
import { AudioEngine } from '@/services/audio';
import { useGameStore } from '@/stores/gameStore';
import BottomDock from './components/BottomDock.vue';
import ImperialEdictOverlay from './components/ImperialEdictOverlay.vue';
import NewbieGuideOverlay from './components/NewbieGuideOverlay.vue';
import PcSidebar from './components/PcSidebar.vue';
import PrologueOverlay from './components/PrologueOverlay.vue';
import SheetModal from './components/SheetModal.vue';
import TheaterOverlay from './components/TheaterOverlay.vue';
import ToastFloatLayer from './components/ToastFloatLayer.vue';
import TopHud from './components/TopHud.vue';
import ArchiveView from './views/ArchiveView.vue';
import ChamberView from './views/ChamberView.vue';
import ChronicleView from './views/ChronicleView.vue';
import LoadView from './views/LoadView.vue';
import MapView from './views/MapView.vue';
import SchemesView from './views/SchemesView.vue';
import SettingsView from './views/SettingsView.vue';
import SetupView from './views/SetupView.vue';
import TitleView from './views/TitleView.vue';

const store = useGameStore();
const bgSrc = computed(() => {
  const { tab, setupStep, mapLevel, mapZone, selectedLocId } = store.state;
  if (tab === 'setup') return getBgUrl(setupStep === 2 ? 'palace_hall' : 'chamber');
  if (tab === 'map') {
    const location = MAP_LOCATIONS.find((entry) => entry.id === selectedLocId);
    if (mapLevel === 2 && location) return getBgUrl(location.subBg || location.bg);
    return getBgUrl(mapZone === 'outer' ? 'submap_street' : 'map');
  }
  return getBgUrl(store.bgKey);
});
// WebKit may paint the home-indicator strip from the root canvas rather than
// an absolutely positioned image inside the game shell. Keep both in sync.
watch(() => [bgSrc.value,store.bgHidden,store.state.theaterOpen,store.state.vn?.bgKey] as const, () => {
  const source=store.state.theaterOpen&&store.state.vn?.bgKey?getBgUrl(store.state.vn.bgKey):bgSrc.value;
  document.documentElement.style.setProperty('--immersive-scene',store.bgHidden?'none':
    `linear-gradient(180deg,rgba(16,24,22,.2),rgba(14,22,20,.5)),url("${source}")`);
}, {immediate:true});

function onResize() {
  store.windowWidth = window.innerWidth;
  store.applyThemeAndLayoutDom();
}

function onFirstPointer() {
  if (store.state.settings.bgmOn) {
    AudioEngine.startBgm();
  }
  window.removeEventListener('pointerdown', onFirstPointer);
}

watch(
  () => [store.isPcMode, store.state.settings.theme, store.state.settings.fontSize],
  () => store.applyThemeAndLayoutDom(),
  { immediate: true }
);

onMounted(() => {
  store.applyThemeAndLayoutDom();
  store.syncBgForTab(store.state.tab);
  window.addEventListener('resize', onResize);
  window.addEventListener('pointerdown', onFirstPointer, { once: true });
});

onUnmounted(() => {
  window.removeEventListener('resize', onResize);
  window.removeEventListener('pointerdown', onFirstPointer);
});
</script>

<template>
  <div id="app-shell" class="app-shell" :class="{ 'is-settings': store.state.tab === 'settings' }">
    <!-- 全屏自适应背景层 -->
    <img
      v-if="!store.bgHidden"
      id="global-bg"
      :src="bgSrc"
      alt=""
      class="absolute inset-0 w-full h-full object-cover z-0 transition-opacity duration-500 pointer-events-none select-none"
    />
    <div
      v-if="!store.bgHidden"
      id="global-bg-scrim"
      class="absolute inset-0 pointer-events-none z-0 transition-opacity duration-300"
      style="background: linear-gradient(180deg, rgba(16,24,22,0.42) 0%, rgba(16,24,22,0.12) 45%, rgba(14,22,20,0.68) 100%);"
    />

    <!-- 顶部浮空 HUD -->
    <TopHud />

    <!-- 主体容器：PC 左侧导航 + 中央视图；移动端单列全屏 -->
    <div class="relative z-10 flex-1 min-h-0 flex overflow-hidden">
      <PcSidebar />
      <main id="view-root" class="flex-1 min-h-0 flex flex-col overflow-hidden relative">
        <TitleView v-if="store.state.tab === 'title'" />
        <LoadView v-else-if="store.state.tab === 'load'" />
        <SetupView v-else-if="store.state.tab === 'setup'" />
        <ChamberView v-else-if="store.state.tab === 'chamber'" />
        <MapView v-else-if="store.state.tab === 'map' || store.state.tab === 'room'" />
        <ArchiveView v-else-if="store.state.tab === 'archive' || store.state.tab === 'children'" />
        <SchemesView v-else-if="store.state.tab === 'schemes'" />
        <ChronicleView v-else-if="store.state.tab === 'chronicle'" />
        <SettingsView v-else-if="store.state.tab === 'settings'" />
      </main>
    </div>

    <!-- 移动端悬浮 5 项底栏 -->
    <BottomDock />

    <!-- 通用弹窗层（移动端抽屉 / PC 居中模态） -->
    <SheetModal />

    <!-- 剧情剧场全屏遮罩 -->
    <TheaterOverlay />

    <!-- 序章全屏遮罩 -->
    <PrologueOverlay />

    <!-- 圣旨宣读金卷遮罩 -->
    <ImperialEdictOverlay />

    <!-- 新手引导遮罩 -->
    <NewbieGuideOverlay />

    <ToastFloatLayer />
  </div>
</template>
