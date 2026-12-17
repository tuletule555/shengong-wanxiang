<script setup lang="ts">
import { useGameStore } from '@/stores/gameStore';

const store = useGameStore();
</script>

<template>
  <div
    v-if="store.activeEdict"
    class="game-overlay absolute inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm overflow-hidden"
    style="--overlay-bottom-gap: 1rem"
  >
    <div
      class="w-full max-w-[460px] max-h-full rounded-2xl border-2 border-[#D4AF37] bg-gradient-to-b from-[#FDF5D9] via-[#F7E6B4] to-[#EBD08A] text-[#3B260C] shadow-[0_24px_60px_rgba(0,0,0,0.65)] overflow-y-auto thin-scroll anim-edict relative"
    >
      <div class="h-3 bg-gradient-to-r from-[#8E2A2A] via-[#C89B3C] to-[#8E2A2A]" />
      <div class="p-6 space-y-4 text-center relative">
        <div class="text-[11px] tracking-[0.35em] text-[#8E2A2A] font-bold">奉天承运 · 皇帝诏曰</div>
        <div class="font-serif-cn font-bold text-xl text-[#2A1B08] tracking-wider">
          {{ store.activeEdict.title }}
        </div>
        <div class="w-16 h-0.5 bg-[#B68938]/60 mx-auto" />
        <div class="space-y-2.5 text-left font-serif-cn text-[14px] leading-7 text-[#3A2711] px-2">
          <p v-for="(line, i) in store.activeEdict.lines" :key="i">{{ line }}</p>
        </div>
        <div class="pt-2 flex items-center justify-between px-2">
          <span class="text-xs opacity-70 font-serif-cn">
            {{ store.state.era }}{{ store.state.year }}年 · {{ store.state.month }}月吉日
          </span>
          <div
            class="w-16 h-16 rounded-lg border-2 border-[#A62323] text-[#A62323] flex items-center justify-center font-serif-cn font-bold text-xs leading-tight p-1 bg-[#A62323]/10 anim-seal shadow-inner select-none"
          >
            {{ store.activeEdict.seal }}
          </div>
        </div>
        <div class="pt-2">
          <button
            class="w-full py-2.5 rounded-full bg-[#8E2A2A] text-[#FBF4E4] font-serif-cn font-bold tracking-widest shadow-lg hover:brightness-110 transition"
            @click="store.sfx('click'); store.closeEdict()"
          >
            臣妾领旨谢恩
          </button>
        </div>
      </div>
      <div class="h-3 bg-gradient-to-r from-[#8E2A2A] via-[#C89B3C] to-[#8E2A2A]" />
    </div>
  </div>
</template>
