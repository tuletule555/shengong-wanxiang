<script setup lang="ts">
import { legacySteps } from '@/engine/legacies';
import { computed } from 'vue';
import { FIXED_ANNUAL_EVENTS } from '@/data/events';
import { XUN_NAMES } from '@/data/items';
import { useGameStore } from '@/stores/gameStore';

const store = useGameStore();
store.ensureImperialPolitics();
store.ensureWorldRosters();

const pc = computed(() => store.isPcMode);
const curTotalM = computed(() => (store.state.year - 1) * 12 + store.state.month);

const visits = computed(() => legacySteps(store.state));
const upcoming = computed(() =>
  FIXED_ANNUAL_EVENTS.filter(
    (ev) => !store.state.triggeredFixedEvents.includes(ev.id) && (ev.year - 1) * 12 + ev.month >= curTotalM.value
  )
    .sort((a, b) => (a.year - 1) * 12 + a.month - ((b.year - 1) * 12 + b.month))
    .slice(0, 3)
);

const ownedShopsCount = computed(() => (store.state.estate.shops || []).filter((s) => s.owned).length);
const openShopsCount = computed(
  () => (store.state.estate.shops || []).filter((s) => s.owned && s.status !== 'closed').length
);
const alliedCourtCount = computed(() => store.state.courtOfficials.filter((o) => o.bond >= 650 && o.clanRel !== 'feud').length);
const spyCount = computed(() => store.state.palaceServants.filter((s) => s.isSpy).length);
</script>

<template>
  <div
    class="flex-1 min-h-0 flex flex-col gap-3 overflow-y-auto thin-scroll"
    :class="pc ? 'px-5 pb-4' : 'px-3 pb-2'"
  >
    <div class="ink-card-strong rounded-2xl p-3.5 space-y-2.5 text-xs">
      <div class="flex flex-wrap items-center justify-between gap-1.5">
        <span class="text-[11px] opacity-85">本局 {{ store.state.court.aiEnabled ? 'AI 推演已启用' : '使用本地推演' }}</span>
        <button class="px-3 py-1 rounded-full cream-card text-[11px] font-bold" @click="store.openSheet('court_intel')">六宫暗流与线索</button>
      </div>
      <p v-if="store.state.court.aiEnabled && store.state.court.current" class="text-[10.5px] opacity-75">
        本年图谋来源 · {{ store.state.court.current.source === 'remote' ? '年度 AI 推演' : '本地推演' }}
      </p>
      <div class="flex items-center justify-between">
        <span class="font-serif-cn font-bold text-sm text-[#F5DC9F]">紫禁政局与风向总览</span>
        <span class="px-2 py-0.5 rounded-full bg-white/15 text-[10.5px]">
          {{ store.state.era }}{{ store.state.year }}年 {{ store.state.month }}月 · {{ XUN_NAMES[store.state.xun] }}
        </span>
      </div>

      <div class="grid grid-cols-2 gap-2" :class="pc ? '@md:grid-cols-4' : ''">
        <div class="p-2.5 rounded-xl bg-black/25 border border-[#DFC793]/20">
          <div class="text-[10px] opacity-75">帝王暴戾指数</div>
          <div class="font-bold text-sm mt-0.5" :class="store.state.emp.tyranny >= 55 ? 'text-rose-300' : 'text-[#7CE3CC]'">
            {{ store.state.emp.tyranny }} / 100
          </div>
          <div class="text-[10px] opacity-70">
            {{ store.state.emp.tyranny >= 55 ? '暴君机制激活中' : '政局相对平稳' }}
          </div>
        </div>

        <div class="p-2.5 rounded-xl bg-black/25 border border-[#DFC793]/20">
          <div class="text-[10px] opacity-75">中宫凤位</div>
          <div class="font-bold text-sm mt-0.5 truncate text-[#F5DC9F]">
            {{ store.state.queenState.status === 'vacant' ? '中宫空悬！' : store.state.queenState.holderName }}
          </div>
          <button
            class="text-[10px] underline text-[#7CE3CC] mt-0.5"
            @click="store.sfx('click'); store.openSheet('phoenix', { tab: 'queen' })"
          >
            前往凤印管理 →
          </button>
        </div>

        <div class="p-2.5 rounded-xl bg-black/25 border border-[#DFC793]/20">
          <div class="text-[10px] opacity-75">前朝暗盟 / 内廷暗桩</div>
          <div class="font-bold text-sm mt-0.5 text-[#9EE0CF]">
            {{ alliedCourtCount }} 臣 · {{ spyCount }} 桩
          </div>
          <div class="text-[10px] opacity-70">
            假面：{{ store.currentMask.name }}（破绽{{ store.state.pc.maskCrack }}%）
          </div>
        </div>

        <div class="p-2.5 rounded-xl bg-black/25 border border-[#DFC793]/20">
          <div class="text-[10px] opacity-75">宫外产业月息 / 欠债</div>
          <div class="font-bold text-sm mt-0.5 text-[#F4D99A]">
            ~{{ store.estimatedMonthlyIncome }} 两/月
          </div>
          <div class="text-[10px]" :class="(store.state.estate.debt || 0) > 0 ? 'text-rose-300' : 'opacity-70'">
            营业 {{ openShopsCount }}/{{ ownedShopsCount }} · 欠款 {{ store.state.estate.debt || 0 }} 两
          </div>
        </div>
      </div>

      <div class="p-2.5 rounded-xl bg-black/25 border border-[#DFC793]/20 text-[11px] flex flex-wrap items-center justify-between gap-1.5">
        <p><span class="text-[#F5DC9F] font-bold">本旬六宫风声：</span>{{ store.state.xunRumor }}</p>
        <span class="px-2 py-0.5 rounded-full bg-white/15 shrink-0">假面 {{ store.currentMask.name }}</span>
      </div>
    </div>

    <section v-if="visits.length" class="ink-card-strong rounded-2xl p-3.5 space-y-2 text-xs">
      <h3 class="font-serif-cn font-bold text-sm text-[#F5DC9F]">旧约来信</h3>
      <p class="opacity-80">到期可在对应舆图赴约，若错过，来年同月再会。</p>
      <article v-for="step in visits" :key="step.key" class="rounded-xl bg-black/25 p-2.5 space-y-1">
        <b>{{ step.name }} · {{ step.chapter.title }}</b>
        <p :class="{ 'text-[#7CE3CC]': step.due }">{{ step.due ? '本月' : '第' + step.nextYear + '年' + step.chapter.month + '月' }} · {{ step.place.name }}</p>
        <p v-if="step.block" class="text-[#F5DC9F]">{{ step.block }}</p>
      </article>
    </section>

    <!-- 近期固定年节大典预告 -->
    <div v-if="upcoming.length" class="ink-card-strong rounded-2xl p-3.5 space-y-2 text-xs">
      <div class="font-serif-cn font-bold text-sm text-[#F5DC9F]">近期年节大典预告</div>
      <div class="grid grid-cols-1 gap-2" :class="pc ? '@md:grid-cols-3' : ''">
        <article
          v-for="ev in upcoming"
          :key="ev.id"
          class="p-2.5 rounded-xl bg-black/25 border border-[#DFC793]/20 flex items-center justify-between gap-1"
        >
          <div class="min-w-0">
            <div class="font-bold text-[#FAF7F0]">{{ ev.title }}</div>
            <div class="text-[10px] opacity-70">{{ ev.tag.split(' · ')[0] }}</div>
          </div>
          <span class="px-2 py-0.5 rounded-full bg-[#F5DC9F]/15 text-[#F5DC9F] text-[10.5px] shrink-0">第{{ ev.year }}年{{ ev.month }}月</span>
        </article>
      </div>
    </div>

    <!-- 紫禁编年史 -->
    <div class="ink-card-strong rounded-2xl p-3.5 space-y-2 text-xs">
      <div class="flex items-center justify-between">
        <span class="font-serif-cn font-bold text-sm text-[#F5DC9F]">深宫编年史（{{ store.state.chronicles.length }} 条）</span>
        <span v-if="store.state.dynastyNote" class="text-[10.5px] text-[#7CE3CC]">{{ store.state.dynastyNote }}</span>
      </div>
      <div class="space-y-1.5">
        <div
          v-for="(c, idx) in store.state.chronicles"
          :key="idx"
          class="p-2.5 rounded-xl bg-black/25 border border-white/10 space-y-0.5"
        >
          <div class="flex items-center justify-between text-[10.5px]">
            <span class="font-bold text-[#F5DC9F]">{{ store.worldText(c.title) }}</span>
            <span class="opacity-70">{{ c.date }}</span>
          </div>
          <div class="text-[#FAF7F0]/85 leading-relaxed">{{ store.worldText(c.detail) }}</div>
        </div>
      </div>
    </div>
  </div>
</template>
