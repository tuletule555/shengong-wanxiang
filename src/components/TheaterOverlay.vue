<script setup lang="ts">
import { computed, onUnmounted, ref, watch } from 'vue';
import { getBgUrl, getSpriteUrl } from '@/data/assets';
import { useGameStore } from '@/stores/gameStore';

const store = useGameStore();
const typedText = ref('');
const freeInput = ref('');
let timer: ReturnType<typeof setInterval> | null = null;

const vn = computed(() => store.state.vn);
const beat = computed(() => {
  if (!vn.value) return null;
  return vn.value.beats[Math.min(vn.value.beatIdx, vn.value.beats.length - 1)];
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
  store.state.theaterOpen = false;
  store.state.vn = null;
  freeInput.value = '';
}

async function onSendFree() {
  const txt = freeInput.value;
  await store.submitTheaterFreeTalk(txt);
  freeInput.value = '';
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
    class="absolute inset-0 z-40 flex flex-col overflow-hidden bg-black"
  >
    <img :src="getBgUrl(vn.bgKey)" alt="" class="absolute inset-0 w-full h-full object-cover anim-kenburns" />
    <div
      class="absolute inset-0"
      style="background: linear-gradient(180deg, rgba(12,18,16,0.45) 0%, rgba(12,18,16,0.12) 45%, rgba(10,16,14,0.82) 100%);"
    />

    <div class="relative z-10 p-3.5 flex items-center justify-between gap-2 shrink-0">
      <span class="px-3.5 py-1.5 rounded-full ink-card text-xs font-serif-cn tracking-wide">
        {{ vn.location }}
      </span>
      <button class="px-3 py-1.5 rounded-full ink-card text-xs" @click="closeTheater">
        收起剧场
      </button>
    </div>

    <!-- 严格按照 PRD 11.1 立绘贴底绝对定位 -->
    <div class="absolute inset-x-0 bottom-0 top-12 z-10 flex items-end justify-center pointer-events-none overflow-hidden">
      <img
        :key="beat.sprite"
        :src="getSpriteUrl(beat.sprite)"
        alt=""
        class="object-contain object-bottom drop-shadow-[0_14px_30px_rgba(0,0,0,0.55)] anim-sprite-in"
        :class="store.isPcMode ? 'h-[94%] max-h-[760px]' : 'h-[88%] max-h-[680px]'"
      />
    </div>

    <div
      class="relative z-20 mt-auto min-h-0 overflow-y-auto thin-scroll space-y-2.5"
      :class="store.isPcMode ? 'max-w-3xl mx-auto w-full pb-6 px-4' : 'p-3 pb-5'"
    >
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

      <template v-if="isLast">
        <div class="grid gap-2" :class="store.isPcMode ? 'grid-cols-3' : 'grid-cols-1'">
          <button
            v-for="(c, i) in vn.choices"
            :key="i"
            class="px-3.5 py-2.5 rounded-xl cream-card text-xs font-semibold text-left hover:brightness-95 transition"
            @click="store.chooseTheaterOption(i)"
          >
            {{ c.label }}
          </button>
        </div>
        <div class="flex gap-2 pt-0.5">
          <input
            v-model="freeInput"
            type="text"
            :disabled="store.aiBusy"
            placeholder="自由嘴炮：输入你的自定义台词或反击话术（AI 护栏演绎）..."
            class="flex-1 min-w-0 px-3.5 py-2 rounded-full bg-black/55 border border-[#DFC793]/45 text-xs text-[#FAF7F0] placeholder:text-white/50 focus:outline-none focus:border-[#F5DC9F]"
            @keyup.enter="onSendFree"
          />
          <button
            :disabled="store.aiBusy"
            class="px-4 py-2 rounded-full cream-card text-xs font-bold whitespace-nowrap shrink-0 disabled:opacity-50"
            @click="onSendFree"
          >
            {{ store.aiBusy ? '推演中...' : '开口应对' }}
          </button>
        </div>
      </template>
    </div>
  </div>
</template>
