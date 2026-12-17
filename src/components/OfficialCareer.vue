<script setup lang="ts">
import { computed } from 'vue';
import { useGameStore } from '@/stores/gameStore';
import { careerSupportBlock, ensureOfficialCareer, supportOfficialCareer, type CareerSupport } from '@/engine/courtPersonnel';
import { officialStatus } from '@/engine/officialStatus';
import type { CourtOfficial } from '@/types/game';
const props = defineProps<{ official: CourtOfficial }>();
const store = useGameStore();
const career = computed(() => ensureOfficialCareer(store.state,props.official));
const action = computed<CareerSupport>(() => career.value.status==='serving'?'recommend':'relief');
const block = computed(() => careerSupportBlock(store.state,props.official,action.value));
const restoreBlock = computed(() => careerSupportBlock(store.state,props.official,'rehabilitate'));
function act(a: CareerSupport) { store.showToast(supportOfficialCareer(store.state,props.official.id,a)); }
</script>
<template>
  <section class="parchment-subcard rounded-2xl p-3 space-y-2 leading-relaxed">
    <div class="flex justify-between gap-2"><b class="font-serif-cn sheet-jade">仕途 · {{ officialStatus(official) }}</b><span>实权 {{ official.power }}/100</span></div>
    <div class="grid grid-cols-2 gap-1"><span>才干 {{ career.ability }}/1000</span><span>清望 {{ career.reputation }}/1000</span><span>已记实绩 {{ career.merit }}/1000</span><span>提携旧谊 {{ career.patronage }}/400</span></div>
    <p class="sheet-muted">每季铨叙、实绩渐积；升迁也看清议与圣心。失势后私交保留，在朝助力会中断。新人不继承旧官私交。</p>
    <template v-if="!official.deceased">
      <button class="career-button" :disabled="!!block" @click="act(action)">{{ action==='recommend'?'转呈实绩荐书 · 100两 / 1 AP':'接济失势故交 · 60两 / 1 AP' }}</button>
      <p v-if="block" class="sheet-muted">{{ block }}</p>
      <template v-if="career.status==='dismissed'">
        <button class="career-button" :disabled="!!restoreBlock" @click="act('rehabilitate')">复核旧案求起复 · 180两 / 1 AP</button>
        <p class="sheet-muted">{{ restoreBlock || '证据与联署俱备，可低一阶起复，本人仅限一次。' }}</p>
      </template>
    </template>
    <ol v-if="career.history.length" class="space-y-1 border-t border-[var(--sheet-border)] pt-2"><li v-for="(h,i) in career.history" :key="i">{{ h.text }}</li></ol>
    <p v-else class="sheet-muted">暂无新的任免记录。</p>
  </section>
</template>
<style scoped>
.career-button { width:100%;padding:9px;border:1px solid var(--sheet-border);border-radius:10px;color:var(--sheet-text);font-weight:600; }.career-button:disabled { opacity:.5; }
</style>
