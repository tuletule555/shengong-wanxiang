<script setup lang="ts">
import { computed, onUnmounted, ref, watch } from 'vue';
import { getBgUrl, getSpriteUrl } from '@/data/assets';
import { useGameStore } from '@/stores/gameStore';

const store = useGameStore();
const typedText = ref('');
let timer: ReturnType<typeof setInterval> | null = null;

const vn = computed(() => store.state.vn);
const beat = computed(() => {
  if (!vn.value) return null;
  const b=vn.value.beats[Math.min(vn.value.beatIdx, vn.value.beats.length - 1)];
  return {...b,speaker:store.worldText(b.speaker),text:store.worldText(b.text)};
});
const isLast = computed(() => (vn.value ? vn.value.beatIdx >= vn.value.beats.length - 1 : false));

function runType(full: string) {
  if (timer) clearInterval(timer);
  typedText.value = '';
  const speed = store.state.settings.typeSpeed || 20;
  let i = 0;
  timer = setInterval(() => {
    i++;
    typedText.value = full.slice(0, i);
    if (i >= full.length && timer) {
      clearInterval(timer);
      timer = null;
    }
  }, speed);
}

function skipTyping() {
  if (!beat.value) return;
  if (timer) clearInterval(timer);
  timer = null;
  typedText.value = beat.value.text || '';
}

function nextBeat() {
  if (!vn.value) return;
  store.sfx('click');
  vn.value.beatIdx++;
}

function closeTheater() {
  if (timer) clearInterval(timer);
  timer = null;
  store.closeTheater();
}

watch(
  () => [store.state.theaterOpen, vn.value?.beatIdx, beat.value?.text],
  ([open]) => {
    if (open && beat.value) {
      runType(beat.value.text || '');
    } else if (timer) {
      clearInterval(timer);
      timer = null;
    }
  },
  { immediate: true }
);

onUnmounted(() => {
  if (timer) clearInterval(timer);
});
</script>

<template>
  <div
    v-if="store.state.theaterOpen && vn && beat"
    id="theater-overlay"
    class="game-overlay absolute inset-0 z-40 flex flex-col overflow-hidden bg-black"
  >
    <img :src="getBgUrl(vn.bgKey)" alt="" class="absolute inset-0 w-full h-full object-cover anim-kenburns" />
    <div v-if="vn.artKey" class="absolute inset-0 bg-[#0c1818]/50" />
    <div
      class="absolute inset-0"
      style="background: linear-gradient(180deg, rgba(12,18,16,0.45) 0%, rgba(12,18,16,0.12) 45%, rgba(10,16,14,0.82) 100%);"
    />

    <div class="relative z-10 p-3.5 flex items-center justify-between gap-2 shrink-0">
      <span class="px-3.5 py-1.5 rounded-full ink-card text-xs font-serif-cn tracking-wide">
        {{ store.worldText(vn.location) }}
      </span>
      <button v-if="vn.event && !isLast" class="px-3 py-1.5 rounded-full ink-card text-xs shrink-0"
        @click="vn.beatIdx = vn.beats.length - 1">跳到尾声</button>
      <button v-else-if="!vn.event" class="px-3 py-1.5 rounded-full ink-card text-xs" @click="closeTheater">
        收起剧场
      </button>
    </div>

    <!-- 严格按照 PRD 11.1 立绘贴底绝对定位 -->
    <div class="absolute inset-x-0 bottom-0 top-12 z-10 flex items-end justify-center pointer-events-none overflow-hidden">
      <img v-if="vn.cast && vn.cast.length > 1"
        :src="getSpriteUrl(store.resolveSprite((vn.cast.find((person) => person.sprite !== beat?.sprite) ?? vn.cast[1]).sprite))"
        alt="" class="absolute left-[2%] @sm:left-[16%] bottom-0 max-w-[48%] object-contain object-bottom h-[80%] opacity-75"
      />
      <img
        :key="store.resolveSprite(beat.sprite)"
        :src="getSpriteUrl(store.resolveSprite(beat.sprite))"
        alt=""
        class="object-contain object-bottom drop-shadow-[0_14px_30px_rgba(0,0,0,0.55)] anim-sprite-in"
        :class="vn.cast && vn.cast.length > 1 ? 'absolute right-[2%] @sm:right-[16%] bottom-0 h-[90%] max-w-[58%]' :
          store.isPcMode ? 'h-[94%] max-h-[760px]' : 'h-[88%] max-h-[680px]'"
      />
    </div>

    <div
      class="relative z-20 mt-auto min-h-0 overflow-y-auto thin-scroll space-y-2.5"
      :class="store.isPcMode ? 'max-w-3xl mx-auto w-full pb-6 px-4' : 'p-3 pb-5'"
    >
      <img v-if="vn.artKey" :src="'./assets/vignettes/' + vn.artKey + '.svg'" alt="灯下小景"
        class="w-32 h-20 @sm:w-48 @sm:h-28 object-cover rounded-xl ml-auto border border-[#DFC793]/35" />
      <div class="ink-card-strong rounded-2xl p-4 space-y-1.5">
        <div class="inline-block px-3 py-0.5 rounded-full cream-card text-xs font-bold font-serif-cn">
          {{ beat.speaker }}
        </div>
        <p
          class="leading-relaxed text-[#FAF7F0] min-h-[2.8em] cursor-pointer"
          style="font-size: var(--dialogue-size)"
          @click="skipTyping"
        >
          {{ typedText }}
        </p>
        <div v-if="!isLast" class="flex justify-end">
          <button
            class="px-3.5 py-1 rounded-full cream-card text-xs font-semibold"
            @click="nextBeat"
          >
            继续 →
          </button>
        </div>
      </div>

      <button v-if="isLast && !vn.choices.length"
        class="self-end px-3.5 py-1 rounded-full cream-card text-xs font-semibold" @click="closeTheater">离开</button>
      <template v-else-if="isLast">
        <div class="grid gap-2" :class="store.isPcMode ? 'grid-cols-3' : 'grid-cols-1'">
          <button
            v-for="(c, i) in vn.choices"
            :key="i"
            class="px-3.5 py-2.5 rounded-xl cream-card text-xs font-semibold text-left hover:brightness-95 transition"
            @click="store.chooseTheaterOption(i)"
          >
            {{ store.worldText(c.label) }}
          </button>
        </div>
      </template>
    </div>
  </div>
</template>
