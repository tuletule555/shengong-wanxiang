<script setup lang="ts">
import { computed } from 'vue';
import { MonitorSmartphone, Settings, Volume2, VolumeX } from 'lucide-vue-next';
import { getHeadUrl } from '@/data/assets';
import { useGameStore } from '@/stores/gameStore';

const store = useGameStore();
const pc = computed(() => store.isPcMode);
const avatarUrl = computed(() => getHeadUrl(store.state.pc.lookId));

function openSettings() {
  store.openSettings();
}
</script>

<template>
  <header
    v-if="store.isInGameChrome"
    id="top-hud"
    class="relative z-20 px-3 pt-2.5 pb-1.5 flex flex-col gap-1.5 shrink-0"
  >
    <div class="hud-row flex items-center justify-between gap-2 w-full">
      <div class="flex items-center gap-2 min-w-0">
        <button
          id="hud-avatar-btn"
          class="relative shrink-0"
          @click="store.sfx('click'); store.openSheet('protagonist')"
        >
          <img
            :src="avatarUrl"
            alt="主角头像"
            class="w-10 h-10 rounded-full object-cover border-2 border-[#DFC793] bg-[#FBF4E4] shadow"
          />
        </button>
        <div class="min-w-0">
          <div class="flex items-center gap-1.5">
            <span class="font-serif-cn font-bold text-sm truncate drop-shadow">
              {{ store.state.pc.name }}
            </span>
            <span
              class="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-[#FBF4E4] text-[#1E423A] border border-[#DFC793] shrink-0 leading-none whitespace-nowrap"
            >
              {{ store.currentRank.name }}
            </span>
            <span
              v-if="pc"
              class="hud-mask text-[11px] px-2 py-0.5 rounded-full ink-card text-[#E7D4A8] whitespace-nowrap"
            >
              假面：{{ store.currentMask.name }}（破绽 {{ store.state.pc.maskCrack }}%）
            </span>
          </div>
          <div class="flex items-center gap-1.5">
            <span class="text-[11px] text-[#FAF7F0]/90 whitespace-nowrap">
              {{ store.state.era }}{{ store.state.year }}年 · {{ store.state.month }}月 · {{ ['上旬','中旬','下旬'][store.state.xun] }}
            </span>
            <button v-if="store.state.playerPoison" class="text-[10px] px-2 py-0.5 rounded-full bg-red-900/90 text-white"
              @click="store.state.activeRoom = 'hospital'; store.setTab('room')">
              {{ store.state.playerPoison.diagnosed ? '暗毒未解' : '病势有异' }}
            </button>
            <button
              v-if="store.state.crisis.active"
              class="hud-crisis px-2 py-0.5 rounded-full bg-red-600/90 hover:bg-red-500 text-white text-[9.5px] font-bold whitespace-nowrap animate-pulse shadow cursor-pointer"
              @click="store.sfx('drama'); store.openSheet('crisis_battle')"
            >
              危机第{{ store.state.crisis.day }}/{{ store.state.crisis.maxDays }}日 <span class="hud-crisis-detail">· 压迫{{ store.state.crisis.pressure ?? 65 }}%</span>
            </button>
            <button
              v-if="store.state.imperialTour?.active && store.state.imperialTour.role !== 'pending'"
              class="px-2 py-0.5 rounded-full bg-[#DFC793] text-[#172824] text-[10px] font-bold whitespace-nowrap shadow hover:brightness-105 transition"
              @click="store.openTourActivity()"
            >
              {{ store.state.imperialTour.kind === 'hunt' ? '秋狝' : '避暑' }}·{{ store.state.imperialTour.role === 'accompany' ? (store.state.imperialTour.miniGameDone ? '行宫暗局' : '去射猎') : (store.state.imperialTour.miniGameDone ? '留守暗局' : '夜探偷家') }}
            </button>
            <button
              class="px-2 py-0.5 rounded-full text-[10px] whitespace-nowrap transition border"
              :class="store.isMaskTrendMatch ? 'bg-amber-400/20 text-[#F5DC9F] border-[#DFC793]/60 font-semibold' : 'bg-white/10 text-[#FAF7F0]/85 border-white/15 hover:bg-white/15'"
              :title="store.currentTrend.shortDesc"
              @click="store.state.schemesTab = 'letters'; store.setTab('schemes')"
            >
              风向·{{ store.currentTrend.name }}<span v-if="store.isMaskTrendMatch">✦</span>
            </button>
            <span
              v-if="store.clanOverheated"
              class="px-1.5 py-0.5 rounded-full bg-amber-600/80 text-white text-[9.5px] font-bold whitespace-nowrap"
              title="母族势力过高（≥650），随时可能触发帝王外戚试探"
            >
              外戚过盛
            </span>
          </div>
        </div>
      </div>

      <!-- PC 端宏观指标条 -->
      <div v-if="pc" class="hud-macro flex items-center gap-2 text-[11px] whitespace-nowrap">
        <span class="px-2.5 py-1 rounded-full ink-card">
          圣宠 <b class="text-[#F5D693]">{{ store.state.pc.favor }}</b>
        </span>
        <span class="px-2.5 py-1 rounded-full ink-card">
          忌惮 <b class="text-[#F39A9A]">{{ store.state.pc.suspicion }}</b>
        </span>
        <span class="px-2.5 py-1 rounded-full ink-card">
          势力 <b class="text-[#9EE0CF]">{{ store.state.pc.family }}</b>
        </span>
        <span class="px-2.5 py-1 rounded-full ink-card">
          兵权 <b class="text-[#D8C2F8]">{{ store.state.pc.military }}</b>
        </span>
        <span class="px-2.5 py-1 rounded-full ink-card">
          民望 <b class="text-[#9AD4F8]">{{ store.state.pc.popularity }}</b>
        </span>
      </div>

      <div class="flex items-center gap-1.5 shrink-0">
        <!-- PC 端资源与下月入口 -->
        <div v-if="pc" class="flex items-center gap-1.5">
          <div class="px-2.5 py-1 rounded-full ink-card flex items-center gap-1.5 text-[11px]">
            <div class="flex items-center gap-1">
              <span
                v-for="i in store.state.maxAp"
                :key="i"
                class="w-2.5 h-2.5 rotate-45 inline-block border"
                :class="
                  i - 1 < store.state.ap
                    ? 'bg-[#7CE3CC] border-[#DDFBF3] shadow-[0_0_6px_#7CE3CC]'
                    : 'bg-white/15 border-white/30'
                "
              />
            </div>
            <span class="opacity-40">|</span>
            <span class="font-semibold text-[#F4D99A]">{{ store.state.pc.silver }}两</span>
            <span class="text-[#DDFBF3]">本月余{{ store.monthActionsLeft }}点</span>
          </div>
          <button
            class="px-2.5 py-1 rounded-full cream-card text-[11px] font-bold whitespace-nowrap hover:brightness-95 transition disabled:opacity-45"
            :disabled="store.state.crisis.active" @click="store.requestNextMonth()"
          >
            下月
          </button>
        </div>

        <button
          title="音乐开关"
          class="w-8 h-8 rounded-full ink-card flex items-center justify-center"
          @click="store.toggleBgm()"
        >
          <Volume2 v-if="store.state.settings.bgmOn" class="w-3.5 h-3.5" />
          <VolumeX v-else class="w-3.5 h-3.5 opacity-60" />
        </button>
        <button
          v-if="store.windowWidth >= 768"
          title="切换PC/移动端样式"
          class="w-8 h-8 rounded-full ink-card flex items-center justify-center"
          @click="store.toggleLayoutMode()"
        >
          <MonitorSmartphone class="w-3.5 h-3.5" />
        </button>
        <button
          title="系统设置"
          class="w-8 h-8 rounded-full ink-card flex items-center justify-center"
          @click="openSettings"
        >
          <Settings class="w-3.5 h-3.5" />
        </button>
      </div>
    </div>

    <!-- 移动端第二行资源条（零重叠） -->
    <div v-if="!pc" class="flex items-center justify-between gap-2 w-full">
      <div class="px-2.5 py-1 rounded-full ink-card flex items-center gap-2 text-[11px]">
        <div class="flex items-center gap-1">
          <span
            v-for="i in store.state.maxAp"
            :key="i"
            class="w-2.5 h-2.5 rotate-45 inline-block border"
            :class="
              i - 1 < store.state.ap
                ? 'bg-[#7CE3CC] border-[#DDFBF3] shadow-[0_0_6px_#7CE3CC]'
                : 'bg-white/15 border-white/30'
            "
          />
        </div>
        <span class="opacity-35">|</span>
        <span class="font-semibold text-[#F4D99A]">{{ store.state.pc.silver }}两</span>
        <span class="text-[#DDFBF3]">余{{ store.monthActionsLeft }}点</span>
        <span class="opacity-35">|</span>
        <span class="text-[10.5px] opacity-90">
          圣宠 <b class="text-[#F5D693]">{{ store.state.pc.favor }}</b>
        </span>
      </div>
      <button
        class="px-3 py-1 rounded-full cream-card text-[11px] font-bold whitespace-nowrap shrink-0 disabled:opacity-45"
        :disabled="store.state.crisis.active" @click="store.requestNextMonth()"
      >
        下月
      </button>
    </div>
  </header>
</template>

<style scoped>
@container (max-width: 1080px) {
  .hud-mask { display: none; }
}
@container (min-width: 700px) and (max-width: 960px) {
  .hud-row { flex-wrap: wrap; }
  .hud-macro { order: 1; flex: 1 0 100%; }
}
@container (max-width: 365px) {
  .hud-crisis-detail { display: none; }
}
</style>
