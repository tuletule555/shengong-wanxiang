<script setup lang="ts">
import { computed } from 'vue';
import { ArrowLeft, Bookmark, Dices, FolderOpen, Sparkles } from 'lucide-vue-next';
import { getHeadUrl, getSpriteUrl } from '@/data/assets';
import {
  DOWAGER_PERSONALITIES,
  EMP_PERSONALITIES,
  LOOKS,
  ORIGINS,
  PC_PERSONALITIES,
  TRAITS
} from '@/data/creation';
import { RANKS } from '@/data/items';
import { useGameStore } from '@/stores/gameStore';
import type { Gender, Orientation } from '@/types/game';

const store = useGameStore();
const d = computed(() => store.state.setupDraft);
const pc = computed(() => store.isPcMode);

const initialLooks = computed(() => LOOKS.filter((l) => l.initial !== false));
const genderLooks = computed(() => initialLooks.value.filter((l) => l.gender === d.value.gender));
const selectedOrigin = computed(() => ORIGINS.find((o) => o.id === d.value.originId) || ORIGINS[0]);
const selectedPers = computed(
  () => PC_PERSONALITIES.find((p) => p.id === d.value.persId) || PC_PERSONALITIES[0]
);
const selectedEmpPers = computed(
  () => EMP_PERSONALITIES.find((p) => p.id === d.value.empPersId) || EMP_PERSONALITIES[0]
);
const selectedDowPers = computed(
  () => DOWAGER_PERSONALITIES.find((p) => p.id === d.value.dowagerPersId) || DOWAGER_PERSONALITIES[0]
);

function setGender(g: Gender) {
  store.sfx('click');
  d.value.gender = g;
  const first = LOOKS.find((l) => l.gender === g && l.initial !== false);
  if (first) d.value.pcLookId = first.id;
  store.randomizePcName();
}

function toggleTrait(id: string) {
  store.sfx('click');
  const idx = d.value.traitIds.indexOf(id);
  if (idx >= 0) {
    d.value.traitIds.splice(idx, 1);
  } else {
    if (d.value.traitIds.length >= 2) {
      d.value.traitIds.shift();
    }
    d.value.traitIds.push(id);
  }
}

function setEmpOrientation(ori: Orientation) {
  store.sfx('click');
  d.value.empOrientation = ori;
}
</script>

<template>
  <div class="flex-1 min-h-0 flex flex-col p-3.5 sm:p-5 overflow-hidden">
    <!-- 顶部步骤栏 -->
    <div class="flex items-center justify-between gap-2 pb-3 shrink-0 max-w-5xl w-full mx-auto">
      <button
        class="px-3 py-1.5 rounded-full ink-card text-xs flex items-center gap-1"
        @click="store.state.setupStep > 1 ? (store.state.setupStep = (store.state.setupStep - 1) as 1 | 2 | 3) : store.setTab('title')"
      >
        <ArrowLeft class="w-3.5 h-3.5" />
        <span>{{ store.state.setupStep > 1 ? '上一步' : '封面' }}</span>
      </button>

      <div class="flex items-center gap-1.5 text-[11px]">
        <button
          v-for="s in [1, 2, 3]"
          :key="s"
          class="px-3 py-1 rounded-full transition font-serif-cn"
          :class="store.state.setupStep === s ? 'cream-card font-bold' : 'ink-card opacity-75'"
          @click="store.sfx('click'); store.state.setupStep = s as 1 | 2 | 3"
        >
          {{ s === 1 ? '① 容貌身世' : s === 2 ? '② 帝后格局' : '③ 出身天赋' }}
        </button>
      </div>

      <button
        class="px-3 py-1.5 rounded-full ink-card text-xs flex items-center gap-1"
        @click="store.rollSetupDestiny()"
      >
        <Dices class="w-3.5 h-3.5 text-[#F5DC9F]" />
        <span>随机</span>
      </button>
    </div>

    <!-- Step 1: 主角捏人 -->
    <div
      v-if="store.state.setupStep === 1"
      class="flex-1 min-h-0 max-w-5xl w-full mx-auto grid gap-4 overflow-hidden"
      :class="pc ? 'grid-cols-12' : 'grid-cols-1 overflow-y-auto thin-scroll'"
    >
      <div
        class="relative rounded-3xl ink-card overflow-hidden flex flex-col items-center justify-end p-4"
        :class="pc ? 'col-span-5' : 'min-h-[260px]'"
      >
        <img
          :src="getSpriteUrl(d.pcLookId)"
          alt="主角立绘"
          class="h-[88%] max-h-[540px] object-contain object-bottom drop-shadow-[0_14px_30px_rgba(0,0,0,0.55)]"
        />
        <div class="absolute top-3 left-3 px-3 py-1 rounded-full cream-card text-xs font-serif-cn font-bold">
          {{ d.pcName || '未命名' }} · {{ d.pcAge }}岁
        </div>
      </div>

      <div
        class="ink-card-strong rounded-3xl p-4 flex flex-col gap-3 min-h-0"
        :class="pc ? 'col-span-7 overflow-y-auto thin-scroll' : ''"
      >
        <div class="grid grid-cols-2 gap-2">
          <button
            class="py-2 rounded-xl text-xs font-bold border transition"
            :class="d.gender === 'female' ? 'cream-card border-[#F5DC9F]' : 'bg-black/25 border-white/15'"
            @click="setGender('female')"
          >
            秀女入宫（24 套立绘）
          </button>
          <button
            class="py-2 rounded-xl text-xs font-bold border transition"
            :class="d.gender === 'male' ? 'cream-card border-[#F5DC9F]' : 'bg-black/25 border-white/15'"
            @click="setGender('male')"
          >
            男宠/世子线（20 套立绘）
          </button>
        </div>

        <div class="grid grid-cols-12 gap-2 items-center">
          <div class="col-span-7 flex gap-1.5">
            <input
              v-model="d.pcName"
              type="text"
              placeholder="输入闺名/表字"
              class="flex-1 min-w-0 px-3 py-2 rounded-xl bg-black/35 border border-[#DFC793]/40 text-xs text-[#FAF7F0] focus:outline-none"
            />
            <button
              class="px-3 py-2 rounded-xl cream-card text-xs font-bold shrink-0"
              @click="store.randomizePcName()"
            >
              随机名
            </button>
          </div>
          <div class="col-span-5 flex items-center gap-2 text-xs px-2">
            <span class="opacity-80 whitespace-nowrap">芳龄 {{ d.pcAge }}</span>
            <input v-model.number="d.pcAge" type="range" min="15" max="24" class="flex-1 accent-[#DFC793]" />
          </div>
        </div>

        <div class="text-xs text-[#F5DC9F] font-serif-cn font-bold">选择开局立绘形象（{{ genderLooks.length }} 套）</div>
        <div class="grid grid-cols-4 sm:grid-cols-6 gap-2 max-h-[280px] overflow-y-auto thin-scroll pr-1">
          <button
            v-for="lk in genderLooks"
            :key="lk.id"
            class="p-1 rounded-xl flex flex-col items-center gap-0.5 border transition"
            :class="
              d.pcLookId === lk.id
                ? 'border-[#F5DC9F] bg-[#FBF4E4]/25 ring-1 ring-[#F5DC9F]'
                : 'border-white/15 bg-black/25 hover:bg-white/10'
            "
            @click="store.sfx('click'); d.pcLookId = lk.id"
          >
            <img :src="getHeadUrl(lk.id)" :alt="lk.name" class="w-11 h-11 rounded-lg object-cover" />
            <span class="text-[10px] truncate w-full text-center">{{ lk.name }}</span>
          </button>
        </div>

        <div class="pt-1 mt-auto flex justify-end">
          <button
            class="px-6 py-2.5 rounded-full cream-card text-xs font-bold"
            @click="store.sfx('click'); store.state.setupStep = 2"
          >
            下一步：定制帝后与年号 →
          </button>
        </div>
      </div>
    </div>

    <!-- Step 2: 帝王与太后设定 -->
    <div
      v-else-if="store.state.setupStep === 2"
      class="flex-1 min-h-0 max-w-4xl w-full mx-auto ink-card-strong rounded-3xl p-4 sm:p-5 overflow-y-auto thin-scroll space-y-4"
    >
      <div class="flex items-center justify-between gap-2">
        <div class="font-serif-cn font-bold text-base text-[#F5DC9F]">当朝天子与年号设定</div>
        <button class="px-3 py-1.5 rounded-full cream-card text-xs font-bold" @click="store.randomizeEmpAndEra()">
          随机帝名与年号
        </button>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
        <label class="space-y-1">
          <span class="opacity-80">天子御讳</span>
          <input
            v-model="d.empName"
            type="text"
            class="w-full px-3 py-2 rounded-xl bg-black/35 border border-[#DFC793]/40 text-[#FAF7F0]"
          />
        </label>
        <label class="space-y-1">
          <span class="opacity-80">王朝年号</span>
          <input
            v-model="d.era"
            type="text"
            class="w-full px-3 py-2 rounded-xl bg-black/35 border border-[#DFC793]/40 text-[#FAF7F0]"
          />
        </label>
        <div class="space-y-1">
          <span class="opacity-80">圣寿 {{ d.empAge }} 岁</span>
          <input v-model.number="d.empAge" type="range" min="18" max="42" class="w-full accent-[#DFC793] mt-2" />
        </div>
      </div>

      <div class="space-y-1.5">
        <div class="text-xs opacity-85">帝王取向</div>
        <div class="grid grid-cols-3 gap-2 text-xs">
          <button
            v-for="o in ([
              { id: 'both', label: '男女皆纳（全路线）' },
              { id: 'female', label: '偏爱佳丽（女线）' },
              { id: 'male', label: '偏爱俊彦（男线）' }
            ] as const)"
            :key="o.id"
            class="py-2 rounded-xl border font-semibold transition"
            :class="d.empOrientation === o.id ? 'cream-card border-[#F5DC9F]' : 'bg-black/25 border-white/15'"
            @click="setEmpOrientation(o.id)"
          >
            {{ o.label }}
          </button>
        </div>
      </div>

      <div class="space-y-2">
        <div class="flex items-center justify-between text-xs">
          <span class="font-serif-cn font-bold text-[#F5DC9F]">帝王性格（12 种 · 决定暴君机制）</span>
          <span class="opacity-80">{{ selectedEmpPers.name }}</span>
        </div>
        <div class="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
          <button
            v-for="ep in EMP_PERSONALITIES"
            :key="ep.id"
            class="p-2.5 rounded-xl border text-left transition"
            :class="d.empPersId === ep.id ? 'cream-card border-[#F5DC9F]' : 'bg-black/25 border-white/15 hover:bg-white/10'"
            @click="store.sfx('click'); d.empPersId = ep.id"
          >
            <div class="font-bold">{{ ep.name }}</div>
            <div class="text-[10px] opacity-80 mt-0.5 line-clamp-2">{{ ep.desc }}</div>
          </button>
        </div>
      </div>

      <div class="space-y-2">
        <div class="flex items-center justify-between text-xs">
          <span class="font-serif-cn font-bold text-[#F5DC9F]">慈宁宫太后性格（8 种 · {{ d.dowagerAge }}岁）</span>
          <span class="opacity-80">{{ selectedDowPers.name }}</span>
        </div>
        <div class="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
          <button
            v-for="dp in DOWAGER_PERSONALITIES"
            :key="dp.id"
            class="p-2.5 rounded-xl border text-left transition"
            :class="d.dowagerPersId === dp.id ? 'cream-card border-[#F5DC9F]' : 'bg-black/25 border-white/15 hover:bg-white/10'"
            @click="store.sfx('click'); d.dowagerPersId = dp.id"
          >
            <div class="font-bold">{{ dp.name }}</div>
            <div class="text-[10px] opacity-80 mt-0.5 line-clamp-2">{{ dp.desc }}</div>
          </button>
        </div>
      </div>

      <div class="flex justify-end pt-2">
        <button
          class="px-6 py-2.5 rounded-full cream-card text-xs font-bold"
          @click="store.sfx('click'); store.state.setupStep = 3"
        >
          下一步：家世出身与天赋词条 →
        </button>
      </div>
    </div>

    <!-- Step 3: 出身、性格与词条 -->
    <div
      v-else
      class="flex-1 min-h-0 max-w-5xl w-full mx-auto ink-card-strong rounded-3xl p-4 sm:p-5 overflow-y-auto thin-scroll space-y-4"
    >
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div class="font-serif-cn font-bold text-base text-[#F5DC9F]">六大出身 · 八种性格 · 十二天赋（选 2 项）</div>
          <div class="text-[11px] opacity-80">
            预览：{{ d.pcName }} · {{ d.gender === 'male' ? selectedOrigin.maleName : selectedOrigin.name }}（初封
            {{ RANKS[selectedOrigin.rankIdx]?.name }} · 私银 {{ selectedOrigin.silver }} 两）· {{ selectedPers.name }}
          </div>
        </div>
        <div class="flex gap-1.5 text-xs">
          <button
            class="px-3 py-1.5 rounded-full ink-card flex items-center gap-1"
            @click="store.saveCurrentPreset()"
          >
            <Bookmark class="w-3.5 h-3.5 text-[#F5DC9F]" />
            <span>存为预设</span>
          </button>
          <button
            class="px-3 py-1.5 rounded-full ink-card flex items-center gap-1"
            @click="store.sfx('click'); store.openSheet('presets')"
          >
            <FolderOpen class="w-3.5 h-3.5 text-[#F5DC9F]" />
            <span>预设库 ({{ store.creationPresets.length }})</span>
          </button>
        </div>
      </div>

      <!-- 六大出身 -->
      <div class="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
        <button
          v-for="og in ORIGINS"
          :key="og.id"
          class="p-3 rounded-2xl border text-left transition"
          :class="d.originId === og.id ? 'cream-card border-[#F5DC9F]' : 'bg-black/25 border-white/15 hover:bg-white/10'"
          @click="store.sfx('click'); d.originId = og.id"
        >
          <div class="flex items-center justify-between">
            <span class="font-bold">{{ d.gender === 'male' ? og.maleName : og.name }}</span>
            <span class="text-[10px] opacity-80">{{ RANKS[og.rankIdx]?.name }} · {{ og.silver }}两</span>
          </div>
          <div class="text-[10.5px] opacity-80 mt-1">{{ og.desc }}</div>
        </button>
      </div>

      <!-- 八种主角性格 -->
      <div class="space-y-1.5">
        <div class="text-xs font-serif-cn font-bold text-[#F5DC9F]">主角性格</div>
        <div class="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
          <button
            v-for="ps in PC_PERSONALITIES"
            :key="ps.id"
            class="p-2.5 rounded-xl border text-left transition"
            :class="d.persId === ps.id ? 'cream-card border-[#F5DC9F]' : 'bg-black/25 border-white/15 hover:bg-white/10'"
            @click="store.sfx('click'); d.persId = ps.id"
          >
            <div class="font-bold">{{ ps.name }}</div>
            <div class="text-[10px] opacity-80 mt-0.5">{{ ps.desc }}</div>
          </button>
        </div>
      </div>

      <!-- 十二天赋词条 -->
      <div class="space-y-1.5">
        <div class="text-xs font-serif-cn font-bold text-[#F5DC9F]">
          开局天赋词条（已选 {{ d.traitIds.length }}/2）
        </div>
        <div class="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
          <button
            v-for="tr in TRAITS"
            :key="tr.id"
            class="p-2.5 rounded-xl border text-left transition"
            :class="d.traitIds.includes(tr.id) ? 'cream-card border-[#F5DC9F]' : 'bg-black/25 border-white/15 hover:bg-white/10'"
            @click="toggleTrait(tr.id)"
          >
            <div class="font-bold">{{ tr.name }}</div>
            <div class="text-[10px] opacity-80 mt-0.5">{{ tr.desc }}</div>
          </button>
        </div>
      </div>

      <div class="flex items-center justify-between pt-2">
        <button
          class="px-4 py-2 rounded-full ink-card text-xs flex items-center gap-1"
          @click="store.rollSetupDestiny()"
        >
          <Dices class="w-3.5 h-3.5" />
          <span>一键重掷天命</span>
        </button>
        <button
          class="px-7 py-3 rounded-full cream-card font-serif-cn font-bold text-sm tracking-widest shadow-xl hover:brightness-95 transition flex items-center gap-2"
          @click="store.enterPalaceFromSetup()"
        >
          <Sparkles class="w-4 h-4" />
          <span>领旨入宫 · 开启序章</span>
        </button>
      </div>
    </div>
  </div>
</template>
