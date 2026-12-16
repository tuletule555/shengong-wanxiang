<script setup lang="ts">
import { computed, onUnmounted, ref, watch } from 'vue';
import { getBgUrl, getSpriteUrl } from '@/data/assets';
import { EMP_PERSONALITIES, ORIGINS } from '@/data/creation';
import { RANKS } from '@/data/items';
import { useGameStore } from '@/stores/gameStore';

const store = useGameStore();
const frameIdx = ref(0);
const typedText = ref('');
let timer: ReturnType<typeof setInterval> | null = null;

const petals = Array.from({ length: 10 }, (_, i) => ({
  left: ((i * 11 + 5) % 92) + '%',
  size: 7 + (i % 4) * 3 + 'px',
  dur: 9 + (i % 5) * 2.1 + 's',
  delay: -(i * 1.4) + 's',
  gold: i % 2 === 0
}));

const scenes = computed(() => {
  const og = ORIGINS.find((o) => o.id === store.state.pc.originId) || ORIGINS[0];
  const rankName = RANKS[store.state.pc.rankIdx]?.name || '常在';
  const empPers = EMP_PERSONALITIES.find((p) => p.id === store.state.emp.persId) || EMP_PERSONALITIES[0];
  const isMale = store.state.pc.gender === 'male';
  const originLabel = isMale ? og.maleName || og.name : og.name;

  return [
    {
      bg: 'palace_hall',
      sprite: 'emperor',
      speaker: `${store.state.era}天子 · ${store.state.emp.name}`,
      tag: '序章 · 一 · 紫禁殿选',
      text: `${store.state.era}元年三月，春风拂过九重丹陛。你以「${originLabel}」之身应选入宫，大殿之上香雾缭绕，高坐龙椅的天子「${store.state.emp.name}」（${empPers.name}）目光掠过丹墀，朱笔一挥，亲定留牌。`
    },
    {
      bg: 'cining',
      sprite: 'dowager',
      speaker: '慈宁宫 · 周太后',
      tag: '序章 · 二 · 慈宁训诫',
      text: `“紫禁城深似海，容貌才情皆可为刃，亦能成祸。今日赐你位分「${rankName}」，居翠微宫，往后步步为营，莫负了家族与这身荣宠。”`
    },
    {
      bg: 'chamber',
      sprite: store.state.pc.lookId,
      speaker: `${rankName} · ${store.state.pc.name}`,
      tag: '序章 · 三 · 翠微初启',
      text: `朱门在身后缓缓合拢，贴身大宫女青黛端来热茶，轻声禀报六宫风向。红墙碧瓦之下，你是独善其身、宠冠六宫、母仪天下，还是掀翻棋盘登临绝顶——一切，自今日启程。`
    }
  ];
});

const currentScene = computed(() => scenes.value[frameIdx.value] || scenes.value[0]);

function startTypewriter(full: string) {
  if (timer) clearInterval(timer);
  typedText.value = '';
  const speed = store.state.settings.typeSpeed || 18;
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

function finishTypingOrNext() {
  if (typedText.value.length < currentScene.value.text.length) {
    if (timer) clearInterval(timer);
    timer = null;
    typedText.value = currentScene.value.text;
    return;
  }
  nextFrame();
}

function nextFrame() {
  store.sfx('click');
  if (frameIdx.value < scenes.value.length - 1) {
    frameIdx.value++;
  } else {
    finishPrologue();
  }
}

function finishPrologue() {
  if (timer) clearInterval(timer);
  timer = null;
  store.prologueOpen = false;
  const rankName = RANKS[store.state.pc.rankIdx]?.name || '常在';
  store.openEdict({
    title: `初入宫闱 · 封为${rankName}`,
    lines: [
      '奉天承运皇帝，诏曰：',
      `咨尔${store.state.pc.name}，秀外慧中，仪态端方。兹特赐封为【${rankName}】，赐居【翠微宫】，赏月例仪仗如制。钦此——`
    ],
    seal: '皇帝之宝',
    afterToast: `欢迎入宫！已赐居翠微宫，封为「${rankName}」`
  });
}

function skipPrologue() {
  if (timer) clearInterval(timer);
  timer = null;
  store.prologueOpen = false;
  store.guideOpen = true;
}

watch(
  () => [store.prologueOpen, frameIdx.value],
  ([open]) => {
    if (open) {
      startTypewriter(currentScene.value.text);
    } else if (timer) {
      clearInterval(timer);
      timer = null;
    }
  },
  { immediate: true }
);

watch(
  () => store.prologueOpen,
  (open) => {
    if (open) frameIdx.value = 0;
  }
);

onUnmounted(() => {
  if (timer) clearInterval(timer);
});
</script>

<template>
  <div
    v-if="store.prologueOpen"
    class="absolute inset-0 z-40 flex flex-col overflow-hidden bg-black"
  >
    <img
      :src="getBgUrl(currentScene.bg)"
      alt=""
      class="absolute inset-0 w-full h-full object-cover anim-kenburns"
    />
    <div
      class="absolute inset-0"
      style="background: linear-gradient(180deg, rgba(10,16,14,0.48) 0%, rgba(10,16,14,0.12) 48%, rgba(8,14,12,0.84) 100%);"
    />

    <!-- 飘落花瓣/金箔 -->
    <div class="absolute inset-0 overflow-hidden pointer-events-none z-10">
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

    <div class="relative z-20 p-3.5 flex items-center justify-between">
      <span class="px-3.5 py-1.5 rounded-full ink-card text-xs font-serif-cn tracking-wide text-[#F5DC9F]">
        {{ currentScene.tag }}
      </span>
      <button class="px-3 py-1.5 rounded-full ink-card text-xs" @click="skipPrologue">
        跳过序章 →
      </button>
    </div>

    <!-- 立绘严格贴底定位 -->
    <div class="absolute inset-x-0 bottom-0 top-12 z-10 flex items-end justify-center pointer-events-none overflow-hidden">
      <img
        :key="currentScene.sprite"
        :src="getSpriteUrl(currentScene.sprite)"
        alt=""
        class="object-contain object-bottom drop-shadow-[0_14px_30px_rgba(0,0,0,0.58)] anim-sprite-in"
        :class="store.isPcMode ? 'h-[94%] max-h-[760px]' : 'h-[88%] max-h-[680px]'"
      />
    </div>

    <div
      class="relative z-20 mt-auto space-y-2.5"
      :class="store.isPcMode ? 'max-w-3xl mx-auto w-full pb-6 px-4' : 'p-3 pb-5'"
    >
      <div class="ink-card-strong rounded-2xl p-4 space-y-2 cursor-pointer" @click="finishTypingOrNext">
        <div class="flex items-center justify-between">
          <span class="inline-block px-3 py-0.5 rounded-full cream-card text-xs font-bold font-serif-cn">
            {{ currentScene.speaker }}
          </span>
          <span class="text-[10.5px] opacity-70">{{ frameIdx + 1 }} / {{ scenes.length }}</span>
        </div>
        <p class="leading-relaxed text-[#FAF7F0] min-h-[3.2em]" style="font-size: var(--dialogue-size)">
          {{ typedText }}
        </p>
        <div class="flex justify-end">
          <button
            class="px-4 py-1.5 rounded-full cream-card text-xs font-bold"
            @click.stop="finishTypingOrNext"
          >
            {{ frameIdx < scenes.length - 1 ? '继续 →' : '接旨入宫 →' }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>
