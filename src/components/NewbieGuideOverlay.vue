<script setup lang="ts">
import { ref } from 'vue';
import { useGameStore } from '@/stores/gameStore';

const store = useGameStore();
const stepIdx = ref(0);

const steps = [
  {
    title: '一、每旬三点 · 掌控节奏',
    tag: '新手引导 1/5',
    body: '顶部显示当前年月旬、位分、行动点与私库银两。每月共9点，分三旬各3点；上旬和中旬行动用尽后，当前事务结束便自动换旬。下旬用尽会提示，点击右上角「下月」结算并进入新月，也可提前结束本月。'
  },
  {
    title: '二、寝殿左列 · 核心枢纽',
    tag: '新手引导 2/5',
    body: '翠微宫左侧 7 枚图标按重要度排列：起居（自修/养宠/制药）、承恩（绿头牌侍寝与十月护胎）、行囊（60 道具）、凤印（位分考核/中宫立后大议/选秀）、假面（8重人设加成）、妆造与履历。'
  },
  {
    title: '三、全宫舆图 · 群芳百官',
    tag: '新手引导 3/5',
    body: '「舆图」可访问内廷十处与外城四坊。到访特定地点可能遇见新面孔。「群芳」可拜会熟人、结交朝臣、收买暗桩和抚育皇嗣。'
  },
  {
    title: '四、谋局暗庄 · 二十终局',
    tag: '新手引导 4/5',
    body: '「谋局」支持三槽做局嫁祸、密信流言、经营 5 大宫外暗庄（赌坊/画舫）及发动紫禁宫变。「宫志」随时总览暴君暴戾值、凤位与编年史。通关后可随时在设置中开启第 N+1 世二周目传承！'
  },
  {
    title: '五、新人破冰见驾 · 亦或黄金发育',
    tag: '新手引导 5/5',
    body: '初入宫进不去养心殿？你有四条破冰路：①在「承恩/内务府」花 50 两或赠香囊胭脂把绿头牌挪到头排；②花 20 两打听陛下公域去向，换好假面妆造去御花园/佛堂/观星台蹲点偶遇；③刷太后好感≥550触发赐宠，或抱高位宠妃大腿蹭局（高心计可当场截胡）；④靠新秀三月红利期与五月端午/十月万寿献艺一鸣惊人。若不急着争宠，前半年零忌惮、无人盯梢更是攒银子、买眼线、刷属性的黄金发育期！'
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
