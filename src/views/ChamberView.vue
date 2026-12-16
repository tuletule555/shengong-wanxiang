<script setup lang="ts">
import { computed } from 'vue';
import {
  Briefcase,
  Drama,
  Heart,
  ScrollText,
  Shirt,
  Sparkles,
  Stamp
} from 'lucide-vue-next';
import { getSpriteUrl } from '@/data/assets';
import { getNextFixedEvent } from '@/engine/progression';
import { useGameStore } from '@/stores/gameStore';
import type { FxRecord } from '@/types/game';

const store = useGameStore();
const pc = computed(() => store.isPcMode);
const nextEvent = computed(() => getNextFixedEvent(store.state));
const seasonInfo = computed(() => store.getMonthSeason());

const dailyActions: { id: string; name: string; sub: string; fx: FxRecord }[] = [
  { id: 'mirror', name: '对镜习仪', sub: '容貌+3 · 降破绽', fx: { beauty: 3, maskCrack: -4 } },
  { id: 'study', name: '闭门研卷', sub: '心计+3 · 才艺+2', fx: { cunning: 3, talent: 2 } },
  { id: 'incense', name: '熏香调养', sub: '体质+4 · 心境+6', fx: { health: 4, mood: 6 } },
  { id: 'garden_herb', name: '药圃采药', sub: '休养生息 · 体质+2 银两+35', fx: { health: 2, silver: 35 } }
];

const consortLabel = computed(() => {
  if (store.state.pregnancy.active && store.state.pregnancy.discovered) return '护胎';
  if (store.state.consort.summoned) return '翻牌!';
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
  <!-- PC 端双栏布局 -->
  <div
    v-if="pc"
    class="flex-1 min-h-0 grid grid-cols-12 gap-4 px-5 pb-4 overflow-hidden"
  >
    <div class="col-span-7 relative flex items-end justify-center overflow-hidden">
      <!-- 左侧单列 7 枚紧凑功能图标，严格按 PRD 11.1 顺序 -->
      <div class="absolute top-3 left-2 z-20 flex flex-col gap-1.5">
        <button
          class="w-11 py-1.5 rounded-xl ink-card text-[10px] font-serif-cn flex flex-col items-center gap-0.5 hover:bg-white/15"
          @click="store.sfx('click'); store.openSheet('chamber_daily')"
        >
          <Sparkles class="w-3.5 h-3.5 text-[#7CE3CC]" />起居
        </button>
        <button
          class="w-11 py-1.5 rounded-xl text-[10px] font-serif-cn flex flex-col items-center gap-0.5"
          :class="store.state.consort.summoned ? 'cream-card ring-2 ring-[#F5DC9F]' : 'ink-card hover:bg-white/15'"
          @click="store.sfx('click'); store.openSheet('consort')"
        >
          <Heart class="w-3.5 h-3.5" :class="store.state.consort.summoned ? 'text-rose-600' : 'text-[#F39A9A]'" />
          {{ consortLabel }}
        </button>
        <button
          class="w-11 py-1.5 rounded-xl ink-card text-[10px] font-serif-cn flex flex-col items-center gap-0.5 hover:bg-white/15"
          @click="store.sfx('click'); store.openSheet('inventory')"
        >
          <Briefcase class="w-3.5 h-3.5 text-[#F5DC9F]" />行囊
        </button>
        <button
          class="w-11 py-1.5 rounded-xl ink-card text-[10px] font-serif-cn flex flex-col items-center gap-0.5 hover:bg-white/15"
          @click="store.sfx('click'); store.openSheet('phoenix', { tab: 'rank' })"
        >
          <Stamp class="w-3.5 h-3.5 text-[#F5DC9F]" />凤印
        </button>
        <button
          class="w-11 py-1.5 rounded-xl ink-card text-[10px] font-serif-cn flex flex-col items-center gap-0.5 hover:bg-white/15"
          @click="store.sfx('click'); store.openSheet('mask')"
        >
          <Drama class="w-3.5 h-3.5 text-[#F5DC9F]" />假面
        </button>
        <button
          class="w-11 py-1.5 rounded-xl ink-card text-[10px] font-serif-cn flex flex-col items-center gap-0.5 hover:bg-white/15"
          @click="store.sfx('click'); store.openSheet('wardrobe')"
        >
          <Shirt class="w-3.5 h-3.5 text-[#F5DC9F]" />妆造
        </button>
        <button
          class="w-11 py-1.5 rounded-xl ink-card text-[10px] font-serif-cn flex flex-col items-center gap-0.5 hover:bg-white/15"
          @click="store.sfx('click'); store.openSheet('protagonist')"
        >
          <ScrollText class="w-3.5 h-3.5 text-[#F5DC9F]" />履历
        </button>
      </div>

      <img
        :src="getSpriteUrl(store.state.pc.lookId)"
        alt="主角全身立绘"
        class="h-[95%] max-h-[680px] object-contain drop-shadow-[0_18px_36px_rgba(0,0,0,0.55)]"
      />
      <div
        class="absolute bottom-3 left-1/2 -translate-x-1/2 ink-card rounded-full px-4 py-1.5 text-xs whitespace-nowrap"
      >
        容貌 {{ store.state.pc.beauty }} · 心计 {{ store.state.pc.cunning }} · 才艺 {{ store.state.pc.talent }} · 体质
        {{ store.state.pc.health }} · 心境 {{ store.state.pc.mood }}
      </div>
    </div>

    <div class="col-span-5 min-h-0 flex flex-col justify-center gap-3 overflow-y-auto thin-scroll pr-1">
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
            class="p-2.5 rounded-2xl bg-black/25 hover:bg-white/10 border border-[#DFC793]/25 text-left transition"
            @click="doDaily(a)"
          >
            <div class="font-serif-cn font-bold text-xs text-[#FAF7F0]">{{ a.name }}</div>
            <div class="text-[10.5px] opacity-75 mt-0.5">{{ a.sub }}</div>
          </button>
        </div>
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

  <!-- 移动端竖屏沉浸布局 -->
  <div v-else class="flex-1 min-h-0 relative flex items-end justify-center overflow-hidden px-3 pb-2">
    <div class="absolute top-2 left-2.5 z-20 flex flex-col gap-1.5">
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

    <img
      :src="getSpriteUrl(store.state.pc.lookId)"
      alt="主角全身立绘"
      class="h-[92%] max-h-[620px] object-contain object-bottom drop-shadow-[0_14px_30px_rgba(0,0,0,0.55)]"
    />

    <div
      class="absolute bottom-2 left-1/2 -translate-x-1/2 ink-card rounded-full px-3.5 py-1 text-[11px] whitespace-nowrap z-20"
    >
      容貌 {{ store.state.pc.beauty }} · 心计 {{ store.state.pc.cunning }} · 才艺 {{ store.state.pc.talent }} · 体质
      {{ store.state.pc.health }} · 心境 {{ store.state.pc.mood }}
    </div>
  </div>
</template>
