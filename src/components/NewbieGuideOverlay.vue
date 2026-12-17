<script setup lang="ts">
import { ref } from 'vue';
import { useGameStore } from '@/stores/gameStore';

const store = useGameStore();
const stepIdx = ref(0);

const steps = [
  {
    title: '一、每旬三点 · 掌控节奏',
    tag: '新手引导 1/4',
    body: '顶部 HUD 显示当前年号、位分、行动点（每旬 3 点）与私库银两。耗尽行动点后点击右上角「入中旬/入下月」推进时间；跨月发放俸银并触发晋升考核与年节大典！'
  },
  {
    title: '二、寝殿左列 · 核心枢纽',
    tag: '新手引导 2/4',
    body: '翠微宫左侧 7 枚图标按重要度排列：起居（自修/养宠/制药）、承恩（绿头牌侍寝与十月护胎）、行囊（60 道具）、凤印（位分考核/中宫立后大议/选秀）、假面（8重人设加成）、妆造与履历。'
  },
  {
    title: '三、全宫舆图 · 群芳百官',
    tag: '新手引导 3/4',
    body: '「舆图」覆盖紫禁城 10 殿与京城外城 4 坊（含 56 个二级子点），每旬人物动态移动，头像气泡直观可见。「群芳」可攻略 9 位知己、结交 16 位前朝重臣、收买 8 位他宫暗桩与抚育皇嗣。'
  },
  {
    title: '四、谋局暗庄 · 二十终局',
    tag: '新手引导 4/4',
    body: '「谋局」支持三槽做局嫁祸、密信流言、经营 5 大宫外暗庄（赌坊/画舫）及发动紫禁宫变。「宫志」随时总览暴君暴戾值、凤位与编年史。通关后可随时在设置中开启第 N+1 世二周目传承！'
  }
];

function nextStep() {
  store.sfx('click');
  if (stepIdx.value < steps.length - 1) {
    stepIdx.value++;
  } else {
    closeGuide();
  }
}

function closeGuide() {
  stepIdx.value = 0;
  store.guideOpen = false;
  store.showToast('新手引导完成，祝小主在深宫步步高升！');
}
</script>

<template>
  <div
    v-if="store.guideOpen"
    class="game-overlay absolute inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-[2px] overflow-hidden"
    style="--overlay-bottom-gap: 1rem"
  >
    <div class="w-full max-w-[420px] max-h-full overflow-y-auto thin-scroll parchment-sheet rounded-[24px] p-5 space-y-3.5 anim-sheet">
      <div class="flex items-center justify-between">
        <span class="px-2.5 py-0.5 rounded-full bg-[#1E423A] text-[#FBF4E4] text-[10.5px] font-bold">
          {{ steps[stepIdx].tag }}
        </span>
        <button class="text-xs sheet-muted hover:underline" @click="closeGuide">跳过引导</button>
      </div>
      <div class="font-serif-cn font-bold text-lg text-[#1D3832]">{{ steps[stepIdx].title }}</div>
      <p class="text-xs leading-6 text-[#3A352A]">{{ steps[stepIdx].body }}</p>
      <div class="flex items-center justify-between pt-2">
        <div class="flex gap-1.5">
          <span
            v-for="(_, i) in steps"
            :key="i"
            class="w-2 h-2 rounded-full transition"
            :class="i === stepIdx ? 'bg-[#1E423A] w-5' : 'bg-[#1E423A]/25'"
          />
        </div>
        <button
          class="px-5 py-2 rounded-full bg-[#1E423A] text-[#FBF4E4] text-xs font-bold"
          @click="nextStep"
        >
          {{ stepIdx < steps.length - 1 ? '下一步 →' : '开启深宫之旅' }}
        </button>
      </div>
    </div>
  </div>
</template>
