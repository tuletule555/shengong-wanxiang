<script setup lang="ts">
import { computed } from 'vue';
import { useGameStore } from '@/stores/gameStore';

const store = useGameStore();
const seal = computed(() => [...(store.activeEdict?.seal ?? '')]);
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
          <div class="imperial-seal anim-seal-stamp" role="img" :aria-label="store.activeEdict.seal">
            <div class="seal-script" aria-hidden="true">
              <span v-for="(glyph, index) in seal" :key="index">{{ glyph }}</span>
            </div>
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

<style scoped>
.imperial-seal {
  position: relative;
  display: grid;
  place-items: center;
  inline-size: clamp(3.9rem, 18vw, 5rem);
  aspect-ratio: 1;
  flex: none;
  color: #832d27;
  border: 3px solid currentColor;
  outline: 1px solid rgb(131 45 39 / 55%);
  outline-offset: 1px;
  background: repeating-linear-gradient(163deg, rgb(131 45 39 / 3%) 0 1px, transparent 1px 4px);
  box-shadow: inset 0 0 0 2px rgb(131 45 39 / 12%);
  transform: rotate(-6deg);
}
.imperial-seal::after {
  content: '';
  position: absolute;
  inset: 3px;
  border: 1px solid rgb(131 45 39 / 58%);
  pointer-events: none;
}
.seal-script {
  display: grid;
  grid-auto-flow: column;
  grid-template-rows: repeat(2, 1fr);
  grid-template-columns: repeat(2, 1fr);
  direction: rtl;
  padding: 5px;
  font-family: 'STKaiti', 'KaiTi', 'Kaiti SC', var(--font-serif);
  font-size: clamp(1.08rem, 4.6vw, 1.35rem);
  font-weight: 900;
  line-height: 1.02;
}
</style>
