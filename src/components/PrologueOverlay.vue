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

  const empHookMap: Record<string, string> = {
    emp_suspicious: '他摩挲着玉扳指，眼神深沉如渊，仿佛一眼就能看穿朝臣与秀女心底的盘算。',
    emp_tyrant: '殿中寒意森然，方才因礼官微失仪节便令百官屏息的铁血君主，却唯独在你抬眸时停住了朱笔。',
    emp_literary: '御案上摆着半卷墨迹未干的词稿，这位素好风雅的帝王端详你片刻，唇边忽生一丝清浅笑意。',
    emp_playboy: '他慵懒倚在紫檀龙椅上，桃花眼微微一挑，笑称满殿胭脂之中总算来了位绝色佳人。',
    emp_obsessive: '他的目光在你脸上停留得格外漫长，低沉嗓音落入殿中：“既进了紫禁城，往后便只许看着朕一人。”',
    emp_kind: '这位宽厚守成的帝王眉目温和，温声问了你几句家常书画，令紧张凝重的选秀大殿霎时松快不少。',
    emp_weak: store.dowagerAlive ? '龙椅上的天子偶有轻咳，眉宇间却藏着一丝不易察觉的隐忍，帘后慈宁宫的目光正审视全场。' : '龙椅上的天子偶有轻咳，眉宇间却藏着隐忍。慈宁宫主位已逝，今日的殿选由天子独断。',
    emp_disguised: '他笑得如春风般无害，似对朝争毫无兴致，唯有指腹间淡淡的剑茧泄露了几分深藏不露的锋芒。',
    emp_miser: '这位精于算计国帑的君王扫过你的素雅妆容，竟微不可察地点了点头，似极欣赏不事奢靡的节俭之风。'
  };

  const originHookMap: Record<string, string> = {
    origin_prime: '“你是宰辅名门之后，一举一动皆系前朝权衡。翊坤宫与凤仪宫皆已盯着你，切莫因门第显赫而生骄矜。”',
    origin_general: '“将门虎裔入宫，虽有边疆兵勋撑腰，却也最惹天子忌惮外戚握兵。今日赐居翠微宫，记住刚柔并济方能长久。”',
    origin_scholar: '“书香清流素为哀家所重，你既有才名诗画傍身，切记慎言敏行，莫叫风雅成了招忌的由头。”',
    origin_merchant: '“富贾之女虽出身寒微，但银钱通神、耳目灵通未尝不是筹码。进了这道朱门，光有银子还不够，得学会借势。”',
    origin_poor: '“寒门无依却也最无累赘，深宫里多少高位主位倒在母族牵连上。你能走到今日全凭自身，往后更要步步留心。”',
    origin_fall: '“罪臣之身能得一线生机入宫，已是天恩浩荡。忍常人所不能忍，方有雪冤翻盘之日，好自为之。”'
  };

  return [
    {
      bg: 'palace_hall',
      sprite: 'emperor',
      speaker: `${store.state.era}天子 · ${store.state.emp.name}`,
      tag: '序章 · 一 · 紫禁殿选',
      text: `${store.state.era}元年仲春，香雾漫过太和殿九重丹陛。你以「${originLabel}」之身应选入宫，高坐龙椅的「${store.state.emp.name}」（${empPers.name}）目光掠过丹墀。${empHookMap[store.state.emp.persId] || ''}朱笔一落，亲定留牌。`
    },
    store.dowagerAlive ? {
      bg: 'cining',
      sprite: 'dowager',
      speaker: '慈宁宫 · 周太后',
      tag: '序章 · 二 · 慈宁训诫',
      text: `${originHookMap[store.state.pc.originId] || '“紫禁城深似海，容貌才情皆可为刃，亦能成祸。”'}今日赐你位分「${rankName}」，居翠微宫，往后好自为之。`
    } : { bg:'cining', sprite:'maid_qingdai', speaker:'慈宁宫 · 留守宫人', tag:'序章 · 二 · 慈宁旧影',
      text:`慈宁宫帘后无人。太后已经故去，佛堂仍按旧例供着长明灯。掌事宫人奉上赐居名册，今日你受封「${rankName}」，居翠微宫。六宫往来须依帝后宫规，往后也不会再有慈宁宫懿旨替谁作保。` },
    {
      bg: 'chamber',
      sprite: store.state.pc.lookId,
      speaker: `${rankName} · ${store.state.pc.name}`,
      tag: '序章 · 三 · 翠微初启',
      text: `朱门在身后缓缓合拢，贴身大宫女青黛端来温热蒙顶茶，悄声递上六宫主位名录与本旬风声。红墙高瓦之下，你是独善其身、执子白首、母仪天下，还是掀翻棋盘登临九五——一切，自今日启程。`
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
    id="prologue-overlay"
    class="game-overlay absolute inset-0 z-40 flex flex-col overflow-hidden bg-black"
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
        {{ store.genesisStatus === 'pending' ? '后台拟定 · 先入宫 →' : '跳过序章 →' }}
      </button>
    </div>

    <!-- 立绘严格贴底定位 -->
    <div class="absolute inset-x-0 bottom-0 top-12 z-10 flex items-end justify-center pointer-events-none overflow-hidden">
      <img
        :key="store.resolveSprite(currentScene.sprite)"
        :src="getSpriteUrl(store.resolveSprite(currentScene.sprite))"
        alt=""
        class="object-contain object-bottom drop-shadow-[0_14px_30px_rgba(0,0,0,0.58)] anim-sprite-in"
        :class="store.isPcMode ? 'h-[94%] max-h-[760px]' : 'h-[88%] max-h-[680px]'"
      />
    </div>

    <div
      class="relative z-20 mt-auto min-h-0 overflow-y-auto thin-scroll space-y-2.5"
      :class="store.isPcMode ? 'max-w-3xl mx-auto w-full pb-6 px-4' : 'p-3 pb-5'"
    >
      <p v-if="store.state.court.aiEnabled" class="ink-card rounded-xl px-3 py-2 text-[11px] text-[#F5DC9F]" role="status">
        {{ store.genesisStatus === 'pending' ? 'AI 正在后台拟定人物与格局，可先读序章或直接入宫（首旬内拟定完成将自动生效）。' : store.genesisStatus === 'ready' ? '本局人物已由 AI 拟定，往后的姓名与性情随存档保留。' : '本局沿用随机/默认人物，年度推演仍按开局选择运行。' }}
      </p>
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
