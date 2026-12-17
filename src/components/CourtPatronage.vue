<script setup lang="ts">
import { computed } from 'vue';
import { getHeadUrl } from '@/data/assets';
import { prospects, skillName } from '@/data/courtCareers';
import { pupilStatus, supportPupil, type PatronChoice } from '@/engine/courtCareers';
import { useGameStore } from '@/stores/gameStore';

const store = useGameStore();
const people = computed(() => prospects.map(p => ({ p, a: pupilStatus(store.state, p) })));
function choose(id: string, choice: PatronChoice) {
  store.showToast(supportPupil(store.state, id, choice));
}
</script>

<template>
  <div class="flex-1 min-h-0 overflow-y-auto thin-scroll space-y-3 text-xs">
    <p class="px-1 leading-relaxed text-[#F5DC9F]">每九旬可扶持一人一次。三道考验最快历时三年，功课未足可继续培养。亲授积攒情义，单靠银钱难得真心。</p>
    <article v-for="{p, a} in people" :key="p.id" class="rounded-2xl ink-card-strong p-3 space-y-2.5">
      <div class="flex items-center gap-3">
        <img :src="getHeadUrl(p.sprite)" alt="" class="w-12 h-12 rounded-full object-cover border border-[#DFC793]" />
        <div>
          <b class="font-serif-cn text-sm">{{ p.name }}</b> · {{ a.official?.title ?? p.start }}
          <div class="text-[#F5DC9F]">{{ p.steps.map(step => step[0]).join(' → ') }}</div>
        </div>
      </div>
      <button v-if="a.official" class="cream-card w-full" @click="store.openSheet('official_detail', { officialId:p.id })">
        已入仕 · 交情 {{ a.official.bond }} · 拜访
      </button>
      <template v-else>
        <div class="flex justify-between">
          <b>{{ a.next[0] }} · 功课 {{ a.training }}/{{ a.threshold }}</b>
          <span>情义 {{ a.trust }} · {{ a.ready ? '来信待复' : a.remaining ? '最早还需 ' + a.remaining + ' 旬' : '尚须用功' }}</span>
        </div>
        <div class="h-1 bg-white/15 rounded-full"><div class="bg-[#E5C999] rounded-full h-full" :style="{width: (a.training / a.threshold * 100) + '%'}"></div></div>
        <template v-if="a.ready">
          <p class="leading-relaxed">{{ a.next[1] }}</p>
          <button class="cream-card w-full" :disabled="!!a.examBlock" @click="choose(p.id,'honest')">{{ a.next[2] }} · 情义 +2</button>
          <button class="ink-card w-full" :disabled="!!a.examBlock" @click="choose(p.id,'shortcut')">{{ a.next[3] }} · 情义 −1，招忌惮{{ a.stage === 2 ? '，得' + p.returnLabel : '' }}</button>
          <p class="opacity-80">{{ a.examBlock || (a.stage < 2 ? '回信需 1 点。走捷径可为下一程多攒 2 点功课。' : '最后一封回信需 1 点，情义达到 12 可结为世交。') }}</p>
        </template>
        <template v-else-if="a.training < a.threshold">
          <button class="cream-card w-full" :disabled="!!a.teachBlock" @click="choose(p.id,'teach')">
            {{ p.lesson }} · 2 点 · 功课 +{{ Math.min(a.threshold - a.training, store.state.pc[a.skill] >= a.need ? 2 : 1) }} · 情义 +2
          </button>
          <div class="grid grid-cols-2 gap-2">
            <button class="ink-card" :disabled="!!a.fundBlock" :title="a.fundBlock" @click="choose(p.id,'fund')">资助 85 两 · 1 点<br />功课 +{{ Math.min(a.threshold - a.training, 2) }}</button>
            <button class="ink-card" :disabled="!!a.recommendBlock" @click="choose(p.id,'recommend')">
              {{ a.friend?.name ?? '同派' }}举荐 · 1 点<br />交情 −40 · 功课 +{{ Math.min(a.threshold - a.training, 3) }}
            </button>
          </div>
          <div class="text-[11px] opacity-85">{{ a.teachBlock || (skillName[a.skill] + '达 ' + a.need + ' 时亲授功课翻倍') }} · {{ a.friend ? '举荐另加情义 1' : p.faction + '交情 500 可举荐' }}</div>
        </template>
      </template>
    </article>
  </div>
</template>

<style scoped>
button { padding: 9px 6px; border-radius: 14px; }
button:disabled { opacity: .48; }
</style>
