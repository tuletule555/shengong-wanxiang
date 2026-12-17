<script setup lang="ts">
import { computed } from 'vue';
import { ChevronLeft, Dices } from 'lucide-vue-next';
import { getHeadUrl, getSpriteUrl } from '@/data/assets';
import { DOWAGER_PERSONALITIES, EMP_PERSONALITIES, EMPEROR_LOOKS, LOOKS, ORIGINS, PC_PERSONALITIES, TRAITS } from '@/data/creation';
import { RANKS } from '@/data/items';
import { rollDowagerDestiny } from '@/engine/names';
import { useGameStore } from '@/stores/gameStore';
import type { Gender, Orientation } from '@/types/game';

const store = useGameStore();
const draft = computed(() => store.state.setupDraft);
const step = computed(() => store.state.setupStep);
const pc = computed(() => store.isPcMode);
const initialLooks = LOOKS.filter((look) => look.initial !== false);
const looks = computed(() => initialLooks.filter((look) => look.gender === draft.value.gender));
const currentLook = computed(() => looks.value.find((look) => look.id === draft.value.pcLookId) || looks.value[0]);
const currentEmpLook = computed(() => EMPEROR_LOOKS.find((look) => look.id === draft.value.empLookId) || EMPEROR_LOOKS[0]);
const genderOptions: { id: Gender; label: string }[] = [
  { id: 'female', label: '女子入宫' },
  { id: 'male', label: '男妃·不可生子' }
];
const orientationOptions: { id: Orientation; label: string }[] = [
  { id: 'female', label: '唯爱女子' },
  { id: 'male', label: '龙阳之好' },
  { id: 'both', label: '男女皆宜' }
];

const destiny = computed(() => {
  const d = draft.value;
  const origin = ORIGINS.find((entry) => entry.id === d.originId) || ORIGINS[0];
  const rank = RANKS[origin.rankIdx];
  const personality = PC_PERSONALITIES.find((entry) => entry.id === d.persId) || PC_PERSONALITIES[0];
  const emperor = EMP_PERSONALITIES.find((entry) => entry.id === d.empPersId) || EMP_PERSONALITIES[0];
  const dowager = DOWAGER_PERSONALITIES.find((entry) => entry.id === d.dowagerPersId) || DOWAGER_PERSONALITIES[0];
  const traits = TRAITS.filter((entry) => d.traitIds.includes(entry.id));
  return [
    { label: '随机出身家世', value: d.gender === 'male' ? origin.maleName : origin.name, detail: `势力 ${origin.family * 10} · ${origin.desc}` },
    { label: '初始位分 / 银两', value: `${rank.name} · ${origin.silver}两`, detail: `月例 ${rank.salary} 两`, tone: 'sheet-gold' },
    { label: '真实性格底色', value: personality.name, detail: personality.desc },
    { label: `皇帝性格 · ${d.empAge}岁`, value: emperor.name, detail: emperor.desc, tone: 'sheet-jade' },
    d.dowagerAlive === false ? { label:'慈宁天命 · 随机', value:'太后已故', detail:'本朝无在世太后，无请安、懿旨保举与太后作保。', tone:'sheet-jade' } :
      { label: `慈宁天命 · ${d.dowagerAge}岁`, value: '太后在世 · '+dowager.name, detail: dowager.desc, tone: 'sheet-jade' },
    { label: '天生词条（随机）', value: traits.map((entry) => entry.name).join(' · '), detail: traits.map((entry) => entry.desc).join('；') }
  ];
});

function setGender(gender: Gender) {
  if (draft.value.gender === gender) return;
  draft.value.gender = gender;
  draft.value.pcLookId = looks.value[0].id;
  store.randomizePcName();
}

function goBack() {
  if (step.value === 1) {
    store.setTab('title');
    return;
  }
  store.sfx('click');
  store.state.setupStep = step.value === 3 ? 2 : 1;
}

function goNext() {
  store.sfx('click');
  if(step.value===2&&draft.value.dowagerAlive===undefined)rollDowagerDestiny(draft.value);
  store.state.setupStep = step.value === 1 ? 2 : 3;
}
</script>

<template>
  <div class="setup-view flex-1 min-h-0 flex flex-col overflow-hidden">
    <header class="setup-steps flex items-center justify-between gap-1 shrink-0 z-20 relative">
      <button class="setup-step-action px-2.5 py-1.5 rounded-full ink-card text-[11px] flex items-center gap-0.5 whitespace-nowrap shrink-0" @click="goBack">
        <ChevronLeft class="w-3.5 h-3.5" />
        {{ step > 1 ? '上一步' : pc ? '返回首页' : '首页' }}
      </button>
      <ol class="setup-step-list flex items-center gap-1 text-[11px] shrink-0">
        <li
          v-for="(label, index) in (pc ? ['身世形象', '圣上设定', '天命定格'] : ['形象', '圣上', '天命'])"
          :key="label"
          class="setup-step-caption py-1 rounded-full whitespace-nowrap"
          :class="step === index + 1 ? 'cream-card font-bold' : 'ink-card opacity-80'"
          :aria-current="step === index + 1 ? 'step' : undefined"
        >
          {{ index + 1 }}.{{ label }}
        </li>
      </ol>
      <button class="setup-step-action px-2.5 py-1.5 rounded-full ink-card text-[11px] flex items-center gap-1 whitespace-nowrap shrink-0" @click="store.rollSetupDestiny()">
        <Dices class="w-3.5 h-3.5" />全随机
      </button>
    </header>

    <div v-if="step !== 3" class="setup-stage">
      <div class="setup-portrait">
        <img
          :src="getSpriteUrl(step === 1 ? currentLook.id : currentEmpLook.id)"
          :alt="step === 1 ? currentLook.name : currentEmpLook.name"
        />
        <div v-if="pc && step === 1" class="absolute bottom-3 left-3 ink-card rounded-2xl px-3.5 py-2 text-xs">
          <div class="font-serif-cn font-bold text-[#F5DC9F]">{{ currentLook.name }} · {{ currentLook.tag }}</div>
          <div class="text-[10.5px] opacity-80">入宫妙龄形象 · 局内「妆造」可解锁更多形象</div>
        </div>
        <div v-else-if="pc && step === 2" class="absolute bottom-3 left-3 ink-card rounded-2xl px-3.5 py-2 text-xs max-w-[260px]">
          <div class="font-serif-cn font-bold text-[#F5DC9F]">{{ currentEmpLook.name }} · {{ currentEmpLook.tag }}</div>
          <div class="text-[10.5px] opacity-80">{{ currentEmpLook.desc }}</div>
        </div>
      </div>

      <div v-if="step === 1" class="setup-controls ink-card-strong rounded-3xl">
        <div class="grid grid-cols-2 gap-2 shrink-0">
          <button
            v-for="option in genderOptions"
            :key="option.id"
            class="py-2 rounded-xl text-xs font-bold"
            :class="draft.gender === option.id ? 'cream-card' : 'bg-white/10'"
            :aria-pressed="draft.gender === option.id"
            @click="setGender(option.id)"
          >
            {{ option.label }}（{{ initialLooks.filter((look) => look.gender === option.id).length }}）
          </button>
        </div>
        <div class="flex items-center gap-2 shrink-0">
          <input v-model="draft.pcName" type="text" aria-label="主角名姓" placeholder="主角名姓" class="setup-input flex-1" />
          <button class="setup-dice" @click="store.randomizePcName()"><Dices class="w-3.5 h-3.5" />随机名</button>
        </div>
        <div class="flex items-center justify-between gap-1 text-[11px] text-[#F5DC9F] shrink-0">
          <span>选择初始形象（{{ looks.length }} 套）</span>
          <span class="font-semibold">{{ currentLook.name }}</span>
        </div>
        <div class="setup-looks thin-scroll">
          <button
            v-for="look in looks"
            :key="look.id"
            class="p-1 rounded-xl min-w-0 flex flex-col items-center gap-0.5 border transition"
            :class="currentLook.id === look.id ? 'border-[#F5DC9F] bg-[#FBF4E4]/25 ring-1 ring-[#F5DC9F]' : 'border-white/15 bg-black/25 hover:bg-white/10'"
            :aria-pressed="currentLook.id === look.id"
            @click="store.sfx('click'); draft.pcLookId = look.id"
          >
            <img :src="getHeadUrl(look.id)" alt="" class="setup-look-head rounded-full object-cover bg-[#FBF4E4]/95" />
            <span class="text-[10px] truncate w-full text-center">{{ look.name }}</span>
          </button>
        </div>
        <button class="setup-next" @click="goNext">下一步 · 设定圣上 →</button>
      </div>

      <div v-else class="setup-controls ink-card-strong rounded-3xl">
        <div class="setup-emperor-fields">
          <input v-model="draft.empName" type="text" aria-label="皇帝名讳" placeholder="皇帝名讳" class="setup-input" />
          <input v-model="draft.era" type="text" aria-label="年号" placeholder="年号" class="setup-input" />
          <button class="setup-dice justify-center" @click="store.randomizeEmpAndEra()"><Dices class="w-3.5 h-3.5" />随机</button>
        </div>
        <div class="space-y-1.5 min-h-0 flex flex-col">
          <div class="flex items-center justify-between gap-1 text-[11px] text-[#F5DC9F] shrink-0">
            <span>选择圣上御容（{{ EMPEROR_LOOKS.length }} 套）</span>
            <span class="font-semibold">{{ currentEmpLook.name }} · {{ currentEmpLook.tag }}</span>
          </div>
          <div class="grid grid-cols-3 @sm:grid-cols-6 gap-1.5">
            <button
              v-for="look in EMPEROR_LOOKS"
              :key="look.id"
              class="p-1.5 rounded-xl min-w-0 flex flex-col items-center gap-0.5 border transition"
              :class="currentEmpLook.id === look.id ? 'border-[#F5DC9F] bg-[#FBF4E4]/25 ring-1 ring-[#F5DC9F]' : 'border-white/15 bg-black/25 hover:bg-white/10'"
              :aria-pressed="currentEmpLook.id === look.id"
              @click="store.sfx('click'); draft.empLookId = look.id"
            >
              <img :src="getHeadUrl(look.id)" alt="" class="setup-look-head rounded-full object-cover bg-[#FBF4E4]/95" />
              <span class="text-[10px] truncate w-full text-center">{{ look.name }}</span>
            </button>
          </div>
          <p v-if="!pc" class="text-[10.5px] opacity-80">{{ currentEmpLook.desc }}</p>
        </div>
        <div class="space-y-1.5">
          <div class="text-[11px] text-[#F5DC9F]">皇帝性向设定</div>
          <div class="grid grid-cols-3 gap-1.5">
            <button
              v-for="option in orientationOptions"
              :key="option.id"
              class="py-2 rounded-xl text-xs font-semibold"
              :class="draft.empOrientation === option.id ? 'cream-card' : 'bg-white/10'"
              :aria-pressed="draft.empOrientation === option.id"
              @click="store.sfx('click'); draft.empOrientation = option.id"
            >
              {{ option.label }}
            </button>
          </div>
        </div>
        <p class="text-[11px] text-[#F5DC9F]/80">慈宁宫境况将于下一步随天命揭晓。</p>
        <button class="setup-next" @click="goNext">下一步 · 摇骰定天命 →</button>
      </div>
    </div>

    <div v-else class="setup-destiny">
      <div class="setup-destiny-card parchment-sheet rounded-3xl">
        <div class="setup-pair">
          <div class="setup-person">
            <img :src="getHeadUrl(currentLook.id)" alt="" />
            <div class="min-w-0">
              <div class="font-serif-cn font-bold text-base truncate">{{ draft.pcName || '沈清辞' }}</div>
              <div class="text-[11px] sheet-muted">{{ draft.gender === 'male' ? '男妃' : '女子入宫' }} · {{ draft.pcAge }}岁</div>
            </div>
          </div>
          <span class="font-serif-cn text-lg sheet-gold">×</span>
          <div class="setup-person">
            <img :src="getHeadUrl(currentEmpLook.id)" alt="" />
            <div class="min-w-0">
              <div class="font-serif-cn font-bold text-base truncate">{{ draft.empName || '萧景琰' }}</div>
              <div class="text-[11px] sheet-muted">{{ draft.era }}帝 · {{ draft.empAge }}岁</div>
            </div>
          </div>
        </div>
        <dl class="setup-destiny-grid thin-scroll">
          <div v-for="entry in destiny" :key="entry.label" class="parchment-subcard rounded-2xl p-2.5">
            <dt class="text-[10px] sheet-muted">{{ entry.label }}</dt>
            <dd class="font-bold mt-0.5" :class="entry.tone">{{ entry.value }}</dd>
            <dd class="text-[10px] sheet-muted mt-0.5">{{ entry.detail }}</dd>
          </div>
        </dl>
        <div class="flex flex-wrap items-center justify-between gap-1.5 pt-1 border-t border-[var(--sheet-border)]">
          <span class="text-[11px] sheet-muted">开局预设（{{ store.creationPresets.length }} 份）</span>
          <div class="flex gap-1.5">
            <button class="px-2.5 py-1 rounded-full parchment-subcard text-[11px] font-semibold" @click="store.saveCurrentPreset()">存为预设</button>
            <button class="px-2.5 py-1 rounded-full parchment-subcard text-[11px] font-semibold" @click="store.sfx('click'); store.openSheet('presets')">读取 / 导出预设</button>
          </div>
        </div>
        <label class="parchment-subcard px-3 py-2 rounded-xl text-xs flex items-center justify-between gap-2 cursor-pointer">
          <span>
            <strong>启用 AI 推演</strong>
            <span class="block text-[10px] sheet-muted">重拟朝臣与知己的姓名、性格和资质，推演年度图谋。入宫后锁定，失败沿用默认人物。</span>
          </span>
          <input v-model="store.setupAiEnabled" type="checkbox" class="w-4 h-4 shrink-0 accent-[#2B7A6C]" />
        </label>
        <div class="grid grid-cols-5 gap-2.5 pt-1">
          <button class="col-span-2 py-3 rounded-full parchment-subcard font-bold text-xs flex items-center justify-center gap-1" @click="store.rollSetupDestiny()">
            <Dices class="w-4 h-4" />重摇天命
          </button>
          <button class="col-span-3 py-3 rounded-full modern-btn-primary font-serif-cn font-bold text-sm tracking-wider" @click="store.enterPalaceFromSetup()">以此命格入宫</button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.setup-steps {
  padding: 10px 10px 6px;
}
.setup-step-list {
  list-style: none;
  margin: 0;
  padding: 0;
}
.setup-step-caption {
  padding-inline: 8px;
}
.setup-stage {
  flex: 1;
  min-height: 0;
  position: relative;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  padding: 0 12px 12px;
  overflow: hidden;
}
.setup-portrait {
  position: absolute;
  inset: 4px 0 0;
  display: flex;
  justify-content: center;
  pointer-events: none;
}
.setup-portrait img {
  width: 100%;
  height: 88%;
  max-height: 600px;
  object-fit: contain;
  object-position: top;
  filter: drop-shadow(0 14px 28px rgb(0 0 0 / 55%));
}
.setup-controls {
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  min-height: 0;
  gap: 10px;
  padding: 12px;
}
.setup-input,
.setup-dice {
  min-width: 0;
  border-radius: 12px;
  padding: 8px 10px;
  color: var(--ivory-text);
  font-size: 12px;
}
.setup-input {
  background: rgb(0 0 0 / 40%);
  border: 1px solid rgb(223 199 147 / 35%);
}
.setup-input:focus {
  outline: 1px solid var(--cream-border);
}
.setup-dice {
  display: flex;
  align-items: center;
  gap: 4px;
  background: rgb(255 255 255 / 15%);
  white-space: nowrap;
}
.setup-emperor-fields {
  display: grid;
  grid-template-columns: 5fr 4fr 3fr;
  gap: 8px;
}
.setup-looks {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 6px;
  max-height: min(156px, 22dvh);
  min-height: 0;
  overflow: auto;
  padding: 1px 4px 1px 1px;
}
.setup-look-head {
  width: min(44px, 100%);
  aspect-ratio: 1;
}
.setup-next {
  flex-shrink: 0;
  width: 100%;
  border-radius: 999px;
  padding: 10px 0;
  font: bold 14px / 20px var(--font-serif);
  background: var(--cream-bg);
  color: var(--cream-text);
  border: 1px solid var(--cream-border);
}
.setup-destiny {
  display: grid;
  place-items: center;
  flex: 1;
  min-height: 0;
  padding: 10px 14px 14px;
}
.setup-destiny-card {
  width: min(100%, 672px);
  max-height: 100%;
  min-height: 0;
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 16px;
}
.setup-destiny-card > :not(.setup-destiny-grid) {
  flex-shrink: 0;
}
.setup-pair {
  display: flex;
  align-items: center;
  justify-content: space-around;
  gap: 8px;
}
.setup-person {
  display: flex;
  align-items: center;
  min-width: 0;
  gap: 8px;
}
.setup-person img {
  flex: none;
  width: clamp(36px, 12cqi, 56px);
  aspect-ratio: 1;
  object-fit: cover;
  border-radius: 50%;
  border: 2px solid var(--cream-border);
  background: var(--cream-bg);
}
.setup-destiny-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
  min-height: 0;
  margin: 0;
  overflow: auto;
  font-size: 12px;
}
.setup-destiny-grid dd {
  margin-inline-start: 0;
}
body.is-pc .setup-steps {
  padding: 12px 20px 8px;
}
body.is-pc .setup-step-caption {
  padding-inline: 12px;
}
body.is-pc .setup-stage {
  display: grid;
  grid-template-columns: 5fr 7fr;
  gap: 16px;
  align-items: center;
  padding: 0 20px 16px;
}
body.is-pc .setup-portrait {
  position: relative;
  inset: auto;
  align-self: stretch;
  min-width: 0;
  min-height: 0;
  align-items: flex-end;
}
body.is-pc .setup-portrait img {
  max-height: 700px;
  height: 96%;
  object-position: bottom;
}
body.is-pc .setup-controls {
  max-height: 100%;
  gap: 12px;
  padding: 16px;
}
body.is-pc .setup-looks {
  grid-template-columns: repeat(6, minmax(0, 1fr));
  max-height: 290px;
}
body.is-pc .setup-look-head {
  width: min(48px, 100%);
}
body.is-pc .setup-destiny-grid {
  grid-template-columns: repeat(3, minmax(0, 1fr));
}
@container (max-width: 350px) {
  .setup-step-caption, .setup-step-action { padding-inline: 6px; }
  .setup-step-action svg { display: none; }
  .setup-destiny-card { padding: 12px; }
}
@media (max-height: 560px) {
  .setup-controls { gap: 6px; }
  .setup-destiny-card { gap: 6px; padding-block: 10px; }
}
</style>
