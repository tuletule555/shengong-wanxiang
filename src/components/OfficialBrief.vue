<script setup lang="ts">
import { computed } from 'vue';
import { courtOptions, workWithOfficial, type CourtChoice } from '@/engine/courtCareers';
import { useGameStore } from '@/stores/gameStore';
import type { CourtOfficial } from '@/types/game';

const props = defineProps<{ official: CourtOfficial }>();
const store = useGameStore();
const a = computed(() => courtOptions(store.state, props.official));
function act(choice: CourtChoice) {
  store.showToast(workWithOfficial(store.state, props.official.id, choice));
}
</script>

<template>
  <section class="parchment-subcard rounded-2xl p-3 space-y-2 leading-relaxed">
    <div class="flex justify-between gap-2">
      <b class="sheet-jade font-serif-cn text-sm">{{ a.mine ? '待回话' : '当季公事' }} · {{ a.brief[0] }}</b>
      <span class="sheet-muted">每次 1 点</span>
    </div>
    <p>{{ a.brief[1] }}</p>
    <template v-if="a.mine">
      <p class="sheet-muted">{{ a.caseBlock || (a.active?.remaining ? '还剩 ' + a.active.remaining + ' 旬' : '本旬截止') }} · {{ official.clanRel === 'feud' ? '先解宿仇，本次不加交情' : '公议所得交情减半' }}</p>
      <button class="w-full bg-[#1E423A] text-[#FBF4E4]" :disabled="!!a.caseBlock" @click="act('private')">{{ a.brief[2] }} · {{ a.office.benefit }}</button>
      <button class="w-full parchment-subcard" :disabled="!!a.caseBlock" @click="act('public')">{{ a.brief[3] }} · 得民望威望，招忌惮</button>
    </template>
    <template v-else>
      <button class="w-full bg-[#1E423A] text-[#FBF4E4]" :disabled="!!a.caseBlock" @click="act('start')">{{ a.caseBlock || ('接下差事 · ' + (official.clanRel === 'feud' ? '可解宿仇' : '交情最多 +' + Math.min(a.gain,1000-official.bond))) }}</button>
      <p class="sheet-muted">每九旬接一案，下旬起六旬内回来定夺。</p>
    </template>
    <div class="grid grid-cols-2 gap-2">
      <button class="parchment-subcard" :disabled="!!a.letterBlock" @click="act('letter')">{{ a.office.letter }}<br />{{ a.letterBlock || '交情 +' + a.letterGain }}</button>
      <button class="parchment-subcard" :disabled="!!a.referralBlock" @click="act('introduce')">{{ a.friend?.name || '请故交' }}引荐<br />{{ a.referralBlock || ('耗交情 35 · ' + (official.clanRel === 'feud' ? '解宿仇' : '交情 +48')) }}</button>
    </div>
  </section>
</template>

<style scoped>
button { padding: 8px 5px; border-radius: 14px; }
button:disabled { opacity: .63; }
</style>
