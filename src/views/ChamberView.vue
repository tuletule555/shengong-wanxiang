<script setup lang="ts">
import { computed } from 'vue';
import {
  Briefcase,
  Compass,
  Drama,
  Heart,
  ScrollText,
  Shirt,
  Sparkles,
  Stamp
} from 'lucide-vue-next';
import { getSpriteUrl } from '@/data/assets';
import { canUseHerbGarden } from '@/engine/palaceAccess';
import { getNextFixedEvent } from '@/engine/progression';
import { useGameStore } from '@/stores/gameStore';
import type { FxRecord } from '@/types/game';

const store = useGameStore();
const pc = computed(() => store.isPcMode);
const nextEvent = computed(() => getNextFixedEvent(store.state));
const seasonInfo = computed(() => store.getMonthSeason());
const herbGardenUnlocked = computed(() => canUseHerbGarden(store.state));

const dailyActions: { id: string; name: string; sub: string; fx: FxRecord }[] = [
  { id: 'mirror', name: '对镜习仪', sub: '容貌提升 · 降破绽', fx: { beauty: 3, maskCrack: -4 } },
  { id: 'study', name: '闭门研卷', sub: '心计提升 · 才艺提升', fx: { cunning: 3, talent: 2 } },
  { id: 'incense', name: '熏香调养', sub: '体质+40 · 心境+60', fx: { health: 4, mood: 6 } },
  { id: 'garden_herb', name: '药圃采药', sub: '休养生息 · 体质+20 银两+35', fx: { health: 2, silver: 35 } }
];

const consortLabel = computed(() => {
  if (store.state.pregnancy.active && store.state.pregnancy.discovered) return '护胎';
  if (store.state.consort.summoned) return store.state.consort.source.endsWith('留宿') ? '留宿' : '翻牌';
  if (store.state.consort.tabletId && store.state.consort.tabletId !== 'pc' && !store.state.consort.tabletReply) return '截宠';
  return '承恩';
});

function doDaily(a: { id: string; name: string; fx: FxRecord }) {
  store.performDailyAction(a.id, a.fx, a.name);
}

function quickGotoRoom(roomKey: string) {
  store.sfx('click');
  store.state.activeRoom = roomKey;
  store.state.tab = 'room';
  store.syncBgForTab('room');
}
</script>

<template>
  <div class="chamber-view">
    <div class="chamber-stage">
      <div class="chamber-tools">
        <button class="w-11 py-1.5 rounded-xl cream-card text-[10px] font-serif-cn flex flex-col items-center gap-0.5" @click="store.openPalaceAffairs()">
          <ScrollText class="w-3.5 h-3.5" />往来<span v-if="store.lifeCount">{{ store.lifeCount }} 待复</span>
        </button>
        <button
          class="w-11 py-1.5 rounded-xl ink-card text-[10px] font-serif-cn flex flex-col items-center gap-0.5"
          @click="store.sfx('click'); store.openSheet('chamber_daily')"
        >
          <Sparkles class="w-3.5 h-3.5 text-[#7CE3CC]" />起居
        </button>
        <button
          class="w-11 py-1.5 rounded-xl text-[10px] font-serif-cn flex flex-col items-center gap-0.5"
          :class="store.state.consort.summoned ? 'cream-card ring-2 ring-[#F5DC9F]' : 'ink-card'"
          @click="store.sfx('click'); store.openSheet('consort')"
        >
          <Heart class="w-3.5 h-3.5" :class="store.state.consort.summoned ? 'text-rose-600' : 'text-[#F39A9A]'" />
          {{ consortLabel }}
        </button>
        <button
          class="w-11 py-1.5 rounded-xl ink-card text-[10px] font-serif-cn flex flex-col items-center gap-0.5"
          @click="store.sfx('click'); store.openSheet('inventory')"
        >
          <Briefcase class="w-3.5 h-3.5 text-[#F5DC9F]" />行囊
        </button>
        <button
          class="w-11 py-1.5 rounded-xl ink-card text-[10px] font-serif-cn flex flex-col items-center gap-0.5"
          @click="store.sfx('click'); store.openSheet('phoenix', { tab: 'rank' })"
        >
          <Stamp class="w-3.5 h-3.5 text-[#F5DC9F]" />凤印
        </button>
        <button
          class="w-11 py-1.5 rounded-xl ink-card text-[10px] font-serif-cn flex flex-col items-center gap-0.5"
          @click="store.sfx('click'); store.openSheet('mask')"
        >
          <Drama class="w-3.5 h-3.5 text-[#F5DC9F]" />假面
        </button>
        <button
          class="w-11 py-1.5 rounded-xl ink-card text-[10px] font-serif-cn flex flex-col items-center gap-0.5"
          @click="store.sfx('click'); store.openSheet('wardrobe')"
        >
          <Shirt class="w-3.5 h-3.5 text-[#F5DC9F]" />妆造
        </button>
        <button
          class="w-11 py-1.5 rounded-xl ink-card text-[10px] font-serif-cn flex flex-col items-center gap-0.5"
          @click="store.sfx('click'); store.openSheet('protagonist')"
        >
          <ScrollText class="w-3.5 h-3.5 text-[#F5DC9F]" />履历
        </button>
      </div>

      <button v-if="store.state.homeVisit?.turn === store.currentTurn() && ['pending','offered'].includes(store.state.homeVisit.status)"
        class="absolute left-3 right-3 top-20 z-20 rounded-2xl cream-card p-3 text-xs font-bold" @click="store.welcomeHomeVisit()">
        青黛传话 · 圣上正候在偏殿，前去迎驾
      </button>
      <div class="chamber-portrait">
        <img :src="getSpriteUrl(store.state.pc.lookId)" alt="主角全身立绘" />
      </div>
      <div class="chamber-stats ink-card rounded-full">
        容貌 {{ store.state.pc.beauty }} · 心计 {{ store.state.pc.cunning }} · 才艺 {{ store.state.pc.talent }} · 体质
        {{ store.state.pc.health }} · 心境 {{ store.state.pc.mood }}
      </div>
    </div>
    <div v-if="pc" class="chamber-actions thin-scroll">
      <div class="ink-card-strong rounded-3xl p-4 space-y-2.5">
        <div class="flex items-center justify-between gap-2">
          <span class="font-serif-cn font-bold text-sm text-[#F5DC9F]">翠微宫起居 · 寝殿修习</span>
          <div class="flex gap-1.5">
            <button
              class="px-2.5 py-1 rounded-full bg-[#B68938]/30 border border-[#DFC793]/40 hover:bg-[#B68938]/50 text-[#FBF4E4] text-[10.5px] font-semibold"
              @click="store.sfx('click'); store.openSheet('poetry_quiz')"
            >
              飞花令
            </button>
            <button
              class="px-2.5 py-1 rounded-full bg-white/10 hover:bg-white/20 text-[10.5px]"
              @click="store.sfx('click'); store.openSheet('craft')"
            >
              制药
            </button>
            <button
              class="px-2.5 py-1 rounded-full bg-white/10 hover:bg-white/20 text-[10.5px]"
              @click="store.sfx('click'); store.openSheet('fast_forward')"
            >
              蛰伏
            </button>
          </div>
        </div>
        <div class="p-2.5 rounded-2xl bg-black/20 border border-[#DFC793]/20 text-[11px] space-y-0.5">
          <div class="flex items-center justify-between">
            <span class="font-serif-cn font-bold text-[#7CE3CC]">{{ seasonInfo.elegantName }} · {{ seasonInfo.seasonLabel }}</span>
            <span class="text-[10px] text-[#F5DC9F]">{{ seasonInfo.bonusHint }}</span>
          </div>
          <div class="opacity-80 leading-relaxed">{{ seasonInfo.atmosphere }}</div>
        </div>
        <div class="grid grid-cols-2 gap-2">
          <button
            v-for="a in dailyActions"
            :key="a.id"
            class="p-2.5 rounded-2xl bg-black/25 hover:bg-white/10 border border-[#DFC793]/25 text-left transition disabled:opacity-50"
            :disabled="a.id === 'garden_herb' && !herbGardenUnlocked"
            @click="doDaily(a)"
          >
            <div class="font-serif-cn font-bold text-xs text-[#FAF7F0]">{{ a.name }}</div>
            <div class="text-[10.5px] opacity-75 mt-0.5">{{ a.id === 'garden_herb' && !herbGardenUnlocked ? '贵人位解锁' : a.sub }}</div>
          </button>
        </div>

        <button
          class="w-full py-2.5 rounded-full cream-card font-serif-cn font-bold text-xs flex items-center justify-center gap-1.5"
          @click="store.setTab('map')"
        >
          <Compass class="w-4 h-4" />摆驾出宫 · 前往舆图
        </button>
      </div>

      <div class="ink-card-strong rounded-3xl p-4 space-y-2.5 text-xs">
        <div class="flex items-center justify-between">
          <span class="font-serif-cn font-bold text-[#F5DC9F]">本旬六宫风声</span>
          <span class="text-[10.5px] opacity-75">威望 {{ store.state.pc.prestige }} · 狠辣 {{ store.state.pc.ruthless }}</span>
        </div>
        <p class="leading-relaxed text-[#FAF7F0]/90">{{ store.state.xunRumor }}</p>
        <div v-if="nextEvent" class="p-2.5 rounded-xl bg-black/25 border border-[#DFC793]/25 text-[11px]">
          <span class="text-[#F5DC9F] font-bold">年节预告：</span>
          第{{ nextEvent.year }}年{{ nextEvent.month }}月 · {{ nextEvent.title }}
        </div>
        <div class="grid grid-cols-3 gap-2 pt-1">
          <button
            class="py-2 rounded-xl cream-card text-[11px] font-bold"
            @click="store.sfx('click'); store.openSheet('yangxin_gate')"
          >
            赴养心殿
          </button>
          <button
            class="py-2 rounded-xl ink-card text-[11px] font-semibold hover:bg-white/15"
            @click="quickGotoRoom('hospital')"
          >
            太医院诊脉
          </button>
          <button
            class="py-2 rounded-xl ink-card text-[11px] font-semibold hover:bg-white/15"
            @click="quickGotoRoom('eunuch')"
          >
            内务府采办
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.chamber-view {
  flex: 1;
  min-height: 0;
  display: flex;
  overflow: hidden;
}
.chamber-stage {
  flex: 1;
  position: relative;
  min-width: 0;
  min-height: 0;
  overflow: hidden;
}
.chamber-tools {
  position: absolute;
  left: 12px;
  top: 12px;
  z-index: 2;
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.chamber-portrait {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  pointer-events: none;
}
.chamber-portrait img {
  width: 100%;
  height: 92%;
  max-height: 640px;
  object-fit: contain;
  object-position: center top;
  filter: drop-shadow(0 14px 28px rgb(0 0 0 / 55%));
}
.chamber-stats {
  position: absolute;
  bottom: 8px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 2;
  width: max-content;
  max-width: calc(100% - 16px);
  padding: 4px 14px;
  text-align: center;
  font-size: 10.5px;
  color: #f5dc9f;
}
.chamber-actions {
  min-width: 0;
  min-height: 0;
  padding-right: 4px;
  display: flex;
  flex-direction: column;
  justify-content: safe center;
  gap: 12px;
  overflow: auto;
}
.chamber-actions > * { flex-shrink: 0; }
body.is-pc .chamber-view {
  display: grid;
  grid-template-columns: 7fr 5fr;
  gap: 16px;
  padding: 0 20px 16px;
}
body.is-pc .chamber-tools { left: 8px; }
body.is-pc .chamber-portrait { align-items: flex-end; }
body.is-pc .chamber-portrait img {
  height: 95%;
  max-height: 680px;
  object-position: center bottom;
  filter: drop-shadow(0 18px 36px rgb(0 0 0 / 55%));
}
body.is-pc .chamber-stats {
  font-size: 12px;
  padding: 6px 16px;
  bottom: 12px;
}
@media (max-height: 600px) {
  .chamber-tools { top: 4px; gap: 3px; }
  .chamber-tools button { padding-block: 3px; }
}
@media (max-height: 430px) {
  .chamber-tools { flex-wrap: wrap; max-height: calc(100% - 26px); }
}
</style>
