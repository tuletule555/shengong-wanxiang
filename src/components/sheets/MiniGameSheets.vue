<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue';
import { getHeadUrl } from '@/data/assets';
import { isActiveConsort } from '@/engine/actionLimits';
import { useGameStore } from '@/stores/gameStore';

const store = useGameStore();
const sheet = computed(() => store.activeSheet);

// =========================
// 1. 木兰射猎 / 行宫投壶（时机准星小游戏）
// =========================
const isHunt = computed(() => store.state.imperialTour?.kind !== 'summer');
const hasHuntBonus = computed(
  () => store.state.pc.outfitId === 'outfit_hunt' || (store.state.pc.health ?? 0) >= 700
);
const goldHalfWidth = computed(() => (hasHuntBonus.value ? 10 : 7));
const silverHalfWidth = computed(() => (hasHuntBonus.value ? 22 : 17));

const cursorPos = ref(50);
const targetCenter = ref(50);
const windText = ref('微风拂面');
const shotsLeft = ref(3);
const totalScore = ref(0);
const bullseyes = ref(0);
const shotLogs = ref<{ idx: number; label: string; pts: number; hit: 'gold' | 'silver' | 'miss' }[]>([]);
const archeryFinished = ref(false);

let rafId: number | null = null;
let lastTs = 0;
let cursorDir = 1;
let targetDir = 1;

function randomizeRoundTarget() {
  targetCenter.value = 26 + Math.floor(Math.random() * 48);
  const winds = ['风平浪静', '微风东来', '林间阵风', '秋风掠靶'];
  windText.value = winds[Math.floor(Math.random() * winds.length)];
}

function tickArchery(ts: number) {
  if (!lastTs) lastTs = ts;
  const dt = Math.min(0.05, (ts - lastTs) / 1000);
  lastTs = ts;

  if (!archeryFinished.value) {
    const speed = hasHuntBonus.value ? 62 : 84;
    cursorPos.value += cursorDir * speed * dt;
    if (cursorPos.value >= 96) {
      cursorPos.value = 96;
      cursorDir = -1;
    } else if (cursorPos.value <= 4) {
      cursorPos.value = 4;
      cursorDir = 1;
    }

    const tSpeed = isHunt.value ? 20 : 12;
    targetCenter.value += targetDir * tSpeed * dt;
    if (targetCenter.value >= 76) {
      targetCenter.value = 76;
      targetDir = -1;
    } else if (targetCenter.value <= 24) {
      targetCenter.value = 24;
      targetDir = 1;
    }
  }
  rafId = requestAnimationFrame(tickArchery);
}

function releaseArrow() {
  if (archeryFinished.value || shotsLeft.value <= 0) return;
  const diff = Math.abs(cursorPos.value - targetCenter.value);
  const shotIdx = 4 - shotsLeft.value;
  let pts = 15;
  let label = isHunt.value ? '箭矢偏靶，惊走林鹿' : '箭杆擦口弹落';
  let hit: 'gold' | 'silver' | 'miss' = 'miss';

  if (diff <= goldHalfWidth.value) {
    pts = 100;
    bullseyes.value++;
    label = isHunt.value ? '正中红心！一箭贯靶' : '正中壶口！满座喝彩';
    hit = 'gold';
    store.sfx('reward');
  } else if (diff <= silverHalfWidth.value) {
    pts = 60;
    label = isHunt.value ? '命中内环，箭势稳健' : '投入耳孔，颇见准头';
    hit = 'silver';
    store.sfx('click');
  } else {
    store.sfx('warn');
  }

  totalScore.value += pts;
  shotLogs.value.push({ idx: shotIdx, label, pts, hit });
  shotsLeft.value--;

  if (shotsLeft.value <= 0) {
    archeryFinished.value = true;
  } else {
    randomizeRoundTarget();
  }
}

function submitArcheryResult() {
  store.finishArcheryMiniGame(totalScore.value, bullseyes.value);
}

// =========================
// 2. 夜探空宫 · 躲灯笼（潜行按住读条小游戏）
// =========================
const stealthTargets = computed(() => {
  const compIds = store.state.imperialTour?.companions || [];
  const compList = store.state.npcs.filter((n) => compIds.includes(n.id) && isActiveConsort(store.state, n));
  if (compList.length) return compList;
  return store.state.npcs.filter((n) => isActiveConsort(store.state, n));
});

const selectedTargetId = ref(stealthTargets.value[0]?.id || 'hua');
const stealthMode = ref<'dirt' | 'plant'>('dirt');
const stealthPhase = ref<'setup' | 'playing' | 'done'>('setup');
const stealthProgress = ref(0);
const isHolding = ref(false);
const strikes = ref(0);
const stealthSuccess = ref(false);
const stealthAlertText = ref('巡逻太监尚在回廊远处，可按住翻找');
const lanternState = ref<'safe' | 'warn' | 'danger'>('safe');
const lanternTimer = ref(2.2);

function startStealthGame() {
  if (!selectedTargetId.value && stealthTargets.value[0]) {
    selectedTargetId.value = stealthTargets.value[0].id;
  }
  stealthPhase.value = 'playing';
  stealthProgress.value = 0;
  strikes.value = 0;
  isHolding.value = false;
  lanternState.value = 'safe';
  lanternTimer.value = 1.8 + Math.random() * 1.2;
  stealthAlertText.value = '夜色沉沉，按住下方按钮翻找密柜！';
  lastTs = 0;
  if (rafId) cancelAnimationFrame(rafId);
  rafId = requestAnimationFrame(tickStealth);
}

function tickStealth(ts: number) {
  if (!lastTs) lastTs = ts;
  const dt = Math.min(0.05, (ts - lastTs) / 1000);
  lastTs = ts;

  if (stealthPhase.value === 'playing') {
    lanternTimer.value -= dt;
    if (lanternTimer.value <= 0) {
      if (lanternState.value === 'safe') {
        lanternState.value = 'warn';
        lanternTimer.value = 0.85 + Math.random() * 0.35;
        stealthAlertText.value = '脚步声渐近！准备松手躲进阴影！';
      } else if (lanternState.value === 'warn') {
        lanternState.value = 'danger';
        lanternTimer.value = 1.15 + Math.random() * 0.5;
        stealthAlertText.value = '灯笼光扫过窗棂！立刻松手屏息！';
      } else {
        lanternState.value = 'safe';
        lanternTimer.value = 1.6 + Math.random() * 1.3;
        stealthAlertText.value = '巡逻太监走远了，抓紧继续！';
      }
    }

    if (isHolding.value) {
      if (lanternState.value === 'danger') {
        isHolding.value = false;
        strikes.value++;
        store.sfx('warn');
        if (strikes.value >= 2) {
          stealthPhase.value = 'done';
          stealthSuccess.value = false;
          stealthAlertText.value = '衣角被灯笼光扫个正着，只得急撒封口银撤离！';
        } else {
          stealthProgress.value = Math.max(0, stealthProgress.value - 15);
          lanternState.value = 'safe';
          lanternTimer.value = 1.6;
          stealthAlertText.value = '惊险一躲！险些惊动巡夜太监（再失手即暴露）！';
        }
      } else {
        stealthProgress.value = Math.min(100, stealthProgress.value + 29 * dt);
        if (stealthProgress.value >= 100) {
          isHolding.value = false;
          stealthPhase.value = 'done';
          stealthSuccess.value = true;
          store.sfx('reward');
          stealthAlertText.value =
            stealthMode.value === 'plant'
              ? '违禁巫蛊物已悄然缝进枕芯，神不知鬼不觉！'
              : '密信与私账尽数到手，悄然合柜撤离！';
        }
      }
    }
  }

  if (stealthPhase.value === 'playing') {
    rafId = requestAnimationFrame(tickStealth);
  }
}

function setHolding(v: boolean) {
  if (stealthPhase.value !== 'playing') return;
  isHolding.value = v;
}

function submitStealthResult() {
  store.finishStealthMiniGame(stealthMode.value, selectedTargetId.value, stealthSuccess.value);
}

// =========================
// 3. 炉火合香 · 控温炼药（按住扇风升温 / 松手降温）
// =========================
const alchemyRecipeId = computed(() => String(sheet.value?.props?.recipeId || ''));
const alchemyCost = computed(() => Number(sheet.value?.props?.cost || 0));
const alchemyItem = computed(() => store.state.items.find((x) => x.id === alchemyRecipeId.value));
const hasAlchemyBonus = computed(
  () => (store.state.pc.traitIds || []).includes('trait_herbal') || (store.state.pc.cunning ?? 0) >= 500
);
const alchemyZoneMin = computed(() => (hasAlchemyBonus.value ? 42 : 48));
const alchemyZoneMax = computed(() => (hasAlchemyBonus.value ? 78 : 72));

const alchemyPhase = ref<'ready' | 'playing' | 'done'>('ready');
const alchemyTemp = ref(44);
const alchemyProgress = ref(0);
const alchemyTimeLeft = ref(10);
const isFanning = ref(false);
const alchemyGrade = ref<'perfect' | 'normal' | 'boom'>('normal');
const alchemyHint = ref('按住「扇风升温」，将炉温稳在绿色文火区即可双倍成丹！');

function startAlchemyGame() {
  alchemyPhase.value = 'playing';
  alchemyTemp.value = 44;
  alchemyProgress.value = 0;
  alchemyTimeLeft.value = 10;
  isFanning.value = false;
  alchemyGrade.value = 'normal';
  alchemyHint.value = '炭火已燃！按住扇风升温，松手降温，切勿超过 96° 炸炉！';
  lastTs = 0;
  if (rafId) cancelAnimationFrame(rafId);
  rafId = requestAnimationFrame(tickAlchemy);
}

function tickAlchemy(ts: number) {
  if (!lastTs) lastTs = ts;
  const dt = Math.min(0.05, (ts - lastTs) / 1000);
  lastTs = ts;

  if (alchemyPhase.value === 'playing') {
    alchemyTimeLeft.value = Math.max(0, alchemyTimeLeft.value - dt);
    const drift = Math.sin(ts / 420) * 6;
    const delta = (isFanning.value ? 54 : -34) + drift;
    alchemyTemp.value = Math.max(0, Math.min(100, alchemyTemp.value + delta * dt));

    if (alchemyTemp.value >= 96) {
      isFanning.value = false;
      alchemyPhase.value = 'done';
      alchemyGrade.value = 'boom';
      alchemyHint.value = '轰的一声炸炉了！紫烟弥漫满殿，幸好抢救出些许残料！';
      store.sfx('warn');
    } else {
      const inZone =
        alchemyTemp.value >= alchemyZoneMin.value && alchemyTemp.value <= alchemyZoneMax.value;
      if (inZone) {
        alchemyProgress.value = Math.min(100, alchemyProgress.value + 24 * dt);
        alchemyHint.value = '火候正佳！药香渐浓，继续稳在文火黄金区！';
      } else if (alchemyTemp.value > alchemyZoneMax.value) {
        alchemyHint.value = '火势过旺！快松手降温，小心 96° 炸炉！';
      } else {
        alchemyHint.value = '炭火偏弱，按住下方按钮扇风升温！';
      }

      if (alchemyProgress.value >= 100) {
        isFanning.value = false;
        alchemyPhase.value = 'done';
        alchemyGrade.value = 'perfect';
        alchemyHint.value = '满室异香！精准文火一炉双成，极品出炉！';
        store.sfx('reward');
      } else if (alchemyTimeLeft.value <= 0) {
        isFanning.value = false;
        alchemyPhase.value = 'done';
        if (alchemyProgress.value >= 55) {
          alchemyGrade.value = 'normal';
          alchemyHint.value = '时辰已到，火候尚可，稳稳炼成 1 份！';
          store.sfx('click');
        } else {
          alchemyGrade.value = 'boom';
          alchemyHint.value = '火候未足草草收炉，药泥结块化作一缕安神紫烟…';
          store.sfx('warn');
        }
      }
    }
  }

  if (alchemyPhase.value === 'playing') {
    rafId = requestAnimationFrame(tickAlchemy);
  }
}

function setFanning(v: boolean) {
  if (alchemyPhase.value !== 'playing') return;
  isFanning.value = v;
}

function submitAlchemyResult() {
  store.finishAlchemyMiniGame(alchemyRecipeId.value, alchemyCost.value, alchemyGrade.value);
}

function onKeyDown(e: KeyboardEvent) {
  if (sheet.value?.name === 'mini_archery' && e.code === 'Space') {
    e.preventDefault();
    releaseArrow();
  } else if (sheet.value?.name === 'mini_alchemy' && e.code === 'Space') {
    e.preventDefault();
    setFanning(true);
  }
}

function onKeyUp(e: KeyboardEvent) {
  if (sheet.value?.name === 'mini_alchemy' && e.code === 'Space') {
    e.preventDefault();
    setFanning(false);
  }
}

onMounted(() => {
  if (sheet.value?.name === 'mini_archery') {
    randomizeRoundTarget();
    lastTs = 0;
    rafId = requestAnimationFrame(tickArchery);
  }
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
});

onUnmounted(() => {
  if (rafId) cancelAnimationFrame(rafId);
  window.removeEventListener('keydown', onKeyDown);
  window.removeEventListener('keyup', onKeyUp);
});
</script>

<template>
  <!-- 1. 木兰射猎 / 行宫投壶 -->
  <div v-if="sheet?.name === 'mini_archery'" class="p-4 sm:p-5 space-y-3.5 overflow-y-auto thin-scroll text-xs">
    <div class="flex items-start justify-between gap-2">
      <div>
        <div class="text-[11px] font-bold text-[#8E2A2A]">
          {{ isHunt ? '木兰秋狝 · 御前围猎' : '圆明园避暑 · 御前投壶' }}
        </div>
        <h2 class="font-serif-cn font-bold text-lg">
          {{ isHunt ? '弯弓射雕（3 箭定彩头）' : '玉壶投矢（3 矢定彩头）' }}
        </h2>
      </div>
      <button class="px-2.5 py-1 rounded-full bg-black/10 text-[11px] shrink-0" @click="store.closeSheet()">
        暂退
      </button>
    </div>

    <div class="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-2xl bg-black/5 border border-black/10">
      <span>当前风势：<b>{{ windText }}</b></span>
      <span>剩余箭矢：<b class="text-[#8E2A2A]">{{ shotsLeft }} / 3</b></span>
      <span>总分：<b class="text-[#1E423A]">{{ totalScore }}</b></span>
    </div>

    <div
      v-if="hasHuntBonus"
      class="px-3 py-1.5 rounded-xl bg-emerald-900/10 border border-emerald-800/20 text-[11px] text-emerald-950"
    >
      已生效加成（骑射胡服 / 体质充沛）：准星摆动放缓，红心判定区间加宽！
    </div>

    <!-- 交互准星轨道 -->
    <div class="p-4 rounded-2xl bg-[#162723] text-[#FAF7F0] space-y-3 border border-[#DFC793]/35 shadow-inner">
      <div class="flex justify-between text-[11px] opacity-85">
        <span>抓准金色红心区放箭</span>
        <span>红心 ×{{ bullseyes }}</span>
      </div>

      <div class="relative h-12 rounded-full bg-black/50 border border-white/15 overflow-hidden">
        <!-- 银色内环 -->
        <div
          class="absolute top-0 bottom-0 bg-emerald-400/25 border-x border-emerald-300/40"
          :style="{
            left: `${Math.max(0, targetCenter - silverHalfWidth)}%`,
            width: `${silverHalfWidth * 2}%`
          }"
        />
        <!-- 金色红心 -->
        <div
          class="absolute top-0 bottom-0 bg-[#E5B85C]/65 border-x-2 border-[#FFF3C4] shadow-[0_0_12px_#E5B85C]"
          :style="{
            left: `${Math.max(0, targetCenter - goldHalfWidth)}%`,
            width: `${goldHalfWidth * 2}%`
          }"
        />
        <!-- 移动准星指针 -->
        <div
          class="absolute top-1 bottom-1 w-2 -ml-1 rounded-full bg-white shadow-[0_0_10px_#fff]"
          :style="{ left: `${cursorPos}%` }"
        />
      </div>

      <button
        v-if="!archeryFinished"
        type="button"
        class="w-full py-3 rounded-full cream-card font-serif-cn font-bold text-sm tracking-wider active:scale-[0.98] transition"
        @click="releaseArrow"
      >
        {{ isHunt ? '拉弓放箭（空格/点击）' : '松手投矢（空格/点击）' }}
      </button>
      <button
        v-else
        type="button"
        class="w-full py-3 rounded-full bg-[#DFC793] text-[#172824] font-serif-cn font-bold text-sm tracking-wider hover:brightness-95 transition"
        @click="submitArcheryResult"
      >
        结算御前彩头（总分 {{ totalScore }}）
      </button>
    </div>

    <div v-if="shotLogs.length" class="space-y-1.5">
      <div
        v-for="lg in shotLogs"
        :key="lg.idx"
        class="px-3 py-2 rounded-xl flex items-center justify-between text-[11px]"
        :class="
          lg.hit === 'gold'
            ? 'bg-amber-500/15 border border-amber-600/30 font-semibold'
            : lg.hit === 'silver'
              ? 'bg-emerald-500/10 border border-emerald-600/20'
              : 'bg-black/5 border border-black/10 opacity-75'
        "
      >
        <span>第 {{ lg.idx }} 箭 · {{ lg.label }}</span>
        <b>+{{ lg.pts }} 分</b>
      </div>
    </div>
  </div>

  <!-- 2. 夜探空宫 · 躲灯笼（潜行按住读条） -->
  <div v-else-if="sheet?.name === 'mini_stealth'" class="p-4 sm:p-5 space-y-3.5 overflow-y-auto thin-scroll text-xs">
    <div class="flex items-start justify-between gap-2">
      <div>
        <div class="text-[11px] font-bold text-[#8E2A2A]">留守紫禁城 · 潜行偷家</div>
        <h2 class="font-serif-cn font-bold text-lg">夜探空宫 · 躲灯笼</h2>
      </div>
      <button
        v-if="stealthPhase !== 'playing'"
        class="px-2.5 py-1 rounded-full bg-black/10 text-[11px] shrink-0"
        @click="store.closeSheet()"
      >
        收起
      </button>
    </div>

    <!-- 准备阶段：选目标与任务 -->
    <template v-if="stealthPhase === 'setup'">
      <div class="space-y-1.5">
        <div class="font-bold text-[11px]">① 选择潜入哪位政敌的空寝殿</div>
        <div class="grid grid-cols-2 gap-1.5">
          <button
            v-for="t in stealthTargets"
            :key="t.id"
            type="button"
            class="p-2 rounded-xl border flex items-center gap-2 text-left transition"
            :class="selectedTargetId === t.id ? 'bg-[#1E423A] text-[#FAF7F0] border-[#DFC793]' : 'bg-black/5 border-black/10'"
            @click="selectedTargetId = t.id"
          >
            <img :src="getHeadUrl(t.sprite)" alt="" class="w-7 h-7 rounded-full object-cover shrink-0 bg-[#FBF4E4]" />
            <span class="min-w-0">
              <span class="block font-bold truncate">{{ t.name }}</span>
              <span class="block text-[10px] opacity-75">{{ t.dirtHeld ? '已握把柄' : '尚无把柄' }}</span>
            </span>
          </button>
        </div>
      </div>

      <div class="space-y-1.5">
        <div class="font-bold text-[11px]">② 选择夜探目标</div>
        <div class="grid grid-cols-2 gap-2">
          <button
            type="button"
            class="p-2.5 rounded-xl border text-left space-y-0.5 transition"
            :class="stealthMode === 'dirt' ? 'bg-[#1E423A] text-[#FAF7F0] border-[#DFC793]' : 'bg-black/5 border-black/10'"
            @click="stealthMode = 'dirt'"
          >
            <div class="font-bold">搜寻密信把柄</div>
            <div class="text-[10px] opacity-80">直取实锤把柄 + 顺走 60 两</div>
          </button>
          <button
            type="button"
            class="p-2.5 rounded-xl border text-left space-y-0.5 transition"
            :class="stealthMode === 'plant' ? 'bg-[#8E2A2A] text-[#FAF7F0] border-[#DFC793]' : 'bg-black/5 border-black/10'"
            @click="stealthMode = 'plant'"
          >
            <div class="font-bold">枕下埋违禁雷</div>
            <div class="text-[10px] opacity-80">下月回宫引爆「大搜查」</div>
          </button>
        </div>
      </div>

      <button
        type="button"
        class="w-full py-3 rounded-full bg-[#1E423A] text-[#FBF4E4] font-serif-cn font-bold text-sm tracking-wide hover:brightness-110 transition"
        @click="startStealthGame"
      >
        换上夜行衣 · 潜入寝殿
      </button>
    </template>

    <!-- 潜行进行中 / 结束 -->
    <template v-else>
      <div
        class="p-4 rounded-2xl border space-y-3 transition-colors duration-200 select-none"
        :class="
          lanternState === 'danger'
            ? 'bg-amber-950/90 border-amber-400 text-amber-50 shadow-[0_0_20px_rgba(245,158,11,0.45)]'
            : lanternState === 'warn'
              ? 'bg-[#2a2417] border-amber-500/50 text-[#FAF7F0]'
              : 'bg-[#121c1a] border-[#DFC793]/30 text-[#FAF7F0]'
        "
      >
        <div class="flex items-center justify-between text-[11px]">
          <span class="font-bold">
            {{
              lanternState === 'danger'
                ? '🔴 灯笼扫过！立刻松手！'
                : lanternState === 'warn'
                  ? '🟡 脚步声逼近…'
                  : '🟢 暗影掩护 · 安全'
            }}
          </span>
          <span>失手次数：<b>{{ strikes }} / 2</b></span>
        </div>

        <p class="text-xs leading-relaxed opacity-90 min-h-[2.4em]">{{ stealthAlertText }}</p>

        <div class="space-y-1">
          <div class="flex justify-between text-[11px]">
            <span>{{ stealthMode === 'plant' ? '埋雷进度' : '翻找密柜进度' }}</span>
            <b>{{ Math.round(stealthProgress) }}%</b>
          </div>
          <div class="h-3 rounded-full bg-white/15 overflow-hidden">
            <div
              class="h-full transition-all duration-75"
              :class="stealthMode === 'plant' ? 'bg-rose-400' : 'bg-[#7CE3CC]'"
              :style="{ width: `${stealthProgress}%` }"
            />
          </div>
        </div>

        <button
          v-if="stealthPhase === 'playing'"
          type="button"
          class="w-full py-3.5 rounded-full font-serif-cn font-bold text-sm tracking-wider transition select-none touch-none"
          :class="
            isHolding
              ? 'bg-[#7CE3CC] text-[#10221E] scale-[0.98]'
              : 'cream-card text-[#1E423A]'
          "
          @pointerdown.prevent="setHolding(true)"
          @pointerup="setHolding(false)"
          @pointerleave="setHolding(false)"
          @pointercancel="setHolding(false)"
        >
          {{ isHolding ? '正在翻找中…（灯笼来时速松手！）' : '按住不放 · 潜行行动' }}
        </button>

        <button
          v-else
          type="button"
          class="w-full py-3 rounded-full bg-[#DFC793] text-[#172824] font-serif-cn font-bold text-sm"
          @click="submitStealthResult"
        >
          {{ stealthSuccess ? '大功告成 · 悄然回宫' : '惊险撤退 · 结算结果' }}
        </button>
      </div>
    </template>
  </div>

  <!-- 3. 炉火合香 · 控温炼药 -->
  <div v-else-if="sheet?.name === 'mini_alchemy'" class="p-4 sm:p-5 space-y-3.5 overflow-y-auto thin-scroll text-xs">
    <div class="flex items-start justify-between gap-2">
      <div>
        <div class="text-[11px] font-bold text-[#8E2A2A]">寝宫工坊 · 控温开炉</div>
        <h2 class="font-serif-cn font-bold text-lg">
          炉火合香 · {{ alchemyItem?.name || '秘制药香' }}
        </h2>
      </div>
      <button
        v-if="alchemyPhase !== 'playing'"
        class="px-2.5 py-1 rounded-full bg-black/10 text-[11px] shrink-0"
        @click="store.closeSheet()"
      >
        收起
      </button>
    </div>

    <div class="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-2xl bg-black/5 border border-black/10">
      <span>消耗银两：<b>{{ alchemyCost }} 两</b></span>
      <span>剩余时间：<b class="text-[#8E2A2A]">{{ alchemyTimeLeft.toFixed(1) }}s</b></span>
      <span>当前炉温：<b :class="alchemyTemp >= 85 ? 'text-rose-700' : 'text-[#1E423A]'">{{ Math.round(alchemyTemp) }}°</b></span>
    </div>

    <div
      v-if="hasAlchemyBonus"
      class="px-3 py-1.5 rounded-xl bg-emerald-900/10 border border-emerald-800/20 text-[11px] text-emerald-950"
    >
      已生效加成（精研药理 / 心计深沉）：绿色文火黄金区大幅加宽（{{ alchemyZoneMin }}°–{{ alchemyZoneMax }}°）！
    </div>

    <div
      class="p-4 rounded-2xl border space-y-3.5 select-none transition-colors duration-200"
      :class="
        alchemyGrade === 'boom' && alchemyPhase === 'done'
          ? 'bg-purple-950/90 border-purple-400 text-purple-50'
          : alchemyTemp >= 85
            ? 'bg-[#321717] border-rose-400/70 text-[#FAF7F0]'
            : 'bg-[#162723] border-[#DFC793]/35 text-[#FAF7F0]'
      "
    >
      <p class="text-xs leading-relaxed opacity-95 min-h-[2.4em]">{{ alchemyHint }}</p>

      <!-- 炉温控温条 -->
      <div class="space-y-1">
        <div class="flex justify-between text-[11px] opacity-85">
          <span>文火黄金区：{{ alchemyZoneMin }}° – {{ alchemyZoneMax }}°</span>
          <span class="text-rose-300">≥96° 炸炉</span>
        </div>
        <div class="relative h-10 rounded-full bg-black/50 border border-white/15 overflow-hidden">
          <!-- 绿色文火区 -->
          <div
            class="absolute top-0 bottom-0 bg-emerald-400/35 border-x-2 border-emerald-300/80"
            :style="{
              left: `${alchemyZoneMin}%`,
              width: `${alchemyZoneMax - alchemyZoneMin}%`
            }"
          />
          <!-- 红色炸炉警戒区 -->
          <div class="absolute top-0 bottom-0 right-0 w-[4%] bg-rose-500/70" />
          <!-- 炉温火苗指针 -->
          <div
            class="absolute top-1 bottom-1 w-2.5 -ml-1.25 rounded-full transition-colors"
            :class="
              alchemyTemp >= 85
                ? 'bg-rose-400 shadow-[0_0_12px_#fb7185]'
                : alchemyTemp >= alchemyZoneMin && alchemyTemp <= alchemyZoneMax
                  ? 'bg-emerald-300 shadow-[0_0_12px_#6ee7b7]'
                  : 'bg-[#F3D99B] shadow-[0_0_10px_#F3D99B]'
            "
            :style="{ left: `${alchemyTemp}%` }"
          />
        </div>
      </div>

      <!-- 合香成丹进度条 -->
      <div class="space-y-1">
        <div class="flex justify-between text-[11px]">
          <span>合香进度（≥55% 稳成 · 100% 双倍极品）</span>
          <b>{{ Math.round(alchemyProgress) }}%</b>
        </div>
        <div class="relative h-3 rounded-full bg-white/15 overflow-hidden">
          <div class="absolute top-0 bottom-0 left-[55%] w-0.5 bg-white/50 z-10" />
          <div
            class="h-full transition-all duration-75"
            :class="alchemyProgress >= 100 ? 'bg-[#E5B85C]' : 'bg-[#7CE3CC]'"
            :style="{ width: `${alchemyProgress}%` }"
          />
        </div>
      </div>

      <button
        v-if="alchemyPhase === 'ready'"
        type="button"
        class="w-full py-3 rounded-full bg-[#DFC793] text-[#172824] font-serif-cn font-bold text-sm tracking-wide hover:brightness-95 transition"
        @click="startAlchemyGame"
      >
        点火开炉（10 秒控温 · 冲双倍极品）
      </button>

      <button
        v-else-if="alchemyPhase === 'playing'"
        type="button"
        class="w-full py-3.5 rounded-full font-serif-cn font-bold text-sm tracking-wider transition select-none touch-none"
        :class="
          isFanning
            ? 'bg-amber-400 text-[#231407] scale-[0.98]'
            : 'cream-card text-[#1E423A]'
        "
        @pointerdown.prevent="setFanning(true)"
        @pointerup="setFanning(false)"
        @pointerleave="setFanning(false)"
        @pointercancel="setFanning(false)"
      >
        {{ isFanning ? '🔥 正在扇风升温…（松手即降温）' : '按住扇风升温（空格 / 长按）' }}
      </button>

      <button
        v-else
        type="button"
        class="w-full py-3 rounded-full bg-[#DFC793] text-[#172824] font-serif-cn font-bold text-sm"
        @click="submitAlchemyResult"
      >
        {{ alchemyGrade === 'perfect' ? '极品双成 · 收炉领双倍' : alchemyGrade === 'normal' ? '文火稳成 · 收炉入囊' : '噗嗤炸炉 · 抢救残料' }}
      </button>
    </div>
  </div>
</template>
