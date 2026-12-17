<script setup lang="ts">
import { computed } from 'vue';
import { Lock, X } from 'lucide-vue-next';
import { COURT_ACTIONS, MACRO_TEMPLATES, MARKET_ASSETS } from '@/data/court';
import { MAP_LOCATIONS } from '@/data/map';
import { courtTurn } from '@/engine/courtPlan';
import { useGameStore } from '@/stores/gameStore';

const store = useGameStore();
const sheet = computed(() => store.activeSheet!);
const world = computed(() => store.state.court);
const pass = computed(() => store.hasSafeOuterPass());
const intercepted = computed(() => world.value.current?.plots.filter((plot) => plot.intercepted && plot.status === 'active') || []);
const observedSchedule = computed(() => world.value.schedule.filter((intent) => intent.known && !intent.witnessed && intent.status === 'scheduled'));
const evidence = computed(() => world.value.facts.filter((fact) => world.value.playerEvidence.includes(fact.id)).slice(0, 12));
const tips = computed(() => world.value.current?.macro.flatMap((row) => {
  const macro = MACRO_TEMPLATES[row.template];
  const distance = ((store.state.year - 1) * 12 + row.month - 1) * 3 - courtTurn(store.state);
  if (!macro || distance <= 0 || distance > 2) return [];
  return store.state.courtOfficials.some((official) => !official.deceased && official.faction === macro.faction && official.bond >= 550)
    ? [{ name: macro.label, distance }] : [];
}) || []);

function name(id: string) {
  return id === 'pc' ? store.state.pc.name : store.state.npcs.find((npc) => npc.id === id)?.name || '涉事人';
}

function locationName(id: string, sub: number) {
  const location = MAP_LOCATIONS.find((point) => point.id === id);
  return location ? location.name.split(' · ')[0] + ' · ' + (location.subs[sub]?.name || '') : '';
}
</script>

<template>
  <header class="p-4 border-b border-[var(--sheet-border)] flex items-center justify-between gap-2 shrink-0">
    <h2 class="font-serif-cn font-bold text-base">
      {{ sheet.name === 'court_market' ? '京城行市' : sheet.name === 'court_intel' ? '六宫暗流' : sheet.props.title }}
    </h2>
    <button v-if="sheet.name !== 'court_event'" class="p-1 rounded-full parchment-subcard" aria-label="关闭" @click="store.closeSheet()"><X class="w-4 h-4" /></button>
  </header>

  <div v-if="sheet.name === 'court_market'" class="p-4 min-h-0 overflow-y-auto thin-scroll space-y-3 text-xs">
    <div class="parchment-subcard p-3 rounded-2xl">
      <div class="font-semibold">私房 {{ store.state.pc.silver }} 两 · 成交契税 3% · 每笔 1 行动点</div>
      <div v-if="!pass.ok" class="sheet-muted flex items-center gap-1 mt-1"><Lock class="w-3.5 h-3.5" />办理当月通行后可交易</div>
      <button v-if="!pass.ok" class="mt-2 px-3 py-1.5 rounded-full parchment-subcard" @click="store.openSheet('court_market')">赴宫门验放</button>
      <div v-if="world.market.playerMargin" class="sheet-muted mt-1">一笔漕粮合约持仓中</div>
    </div>
    <div v-for="tip in tips" :key="tip.name" class="parchment-subcard p-2.5 rounded-xl sheet-jade">{{ tip.distance }} 旬后可能传来「{{ tip.name }}」的消息。</div>
    <article v-for="asset in MARKET_ASSETS" :key="asset.id" class="parchment-subcard p-3 rounded-2xl space-y-2">
      <div class="flex items-center justify-between gap-1">
        <strong>{{ asset.name }}</strong>
        <span class="sheet-gold font-bold">{{ world.market.prices[asset.id] }} 两</span>
      </div>
      <div class="sheet-muted break-words">
        近六旬 {{ world.market.history[asset.id]?.join(' → ') }} · 持仓 {{ world.market.playerHoldings[asset.id] || 0 }}
      </div>
      <div class="flex flex-wrap gap-1.5">
        <button class="px-3 py-1.5 rounded-full modern-btn-primary disabled:opacity-45" :disabled="!pass.ok" @click="store.courtTrade(asset.id, 'buy')">买入</button>
        <button class="px-3 py-1.5 rounded-full parchment-subcard disabled:opacity-45" :disabled="!pass.ok || !world.market.playerHoldings[asset.id]" @click="store.courtTrade(asset.id, 'sell')">卖出</button>
        <button v-if="asset.id === 'grain'" class="px-3 py-1.5 rounded-full parchment-subcard disabled:opacity-45" :disabled="!pass.ok || world.market.playerMargin > 0" @click="store.courtTrade(asset.id, 'margin')">保证金开仓</button>
      </div>
    </article>
  </div>

  <div v-else-if="sheet.name === 'court_intel'" class="p-4 min-h-0 overflow-y-auto thin-scroll space-y-3 text-xs">
    <p v-if="!observedSchedule.length && !intercepted.length && !evidence.length && !world.notes.length" class="sheet-muted">本旬还没有掌握可靠线索。可以到宫中查探，或收买眼线。</p>
    <div v-if="observedSchedule.length" class="parchment-subcard p-3 rounded-2xl space-y-1">
      <div class="font-bold sheet-gold">眼线预告</div>
      <p v-for="intent in observedSchedule" :key="intent.id">{{ locationName(intent.location, intent.sub) }} · {{ name(intent.actor) }}可能{{ COURT_ACTIONS[intent.action].label }}</p>
    </div>
    <article v-for="plot in intercepted" :key="plot.id" class="parchment-subcard p-3 rounded-2xl space-y-2">
      <div class="font-bold">{{ name(plot.actor) }}的三阶段图谋 · 矛头指向{{ name(plot.target) }}</div>
      <div class="sheet-muted">{{ plot.steps.map((action) => COURT_ACTIONS[action].label).join(' → ') }}</div>
      <div class="flex flex-wrap gap-1.5">
        <button class="px-3 py-1.5 rounded-full modern-btn-primary" @click="store.resolveCourtCounter(plot.id, 'stop')">拆弹 · 1 点</button>
        <button class="px-3 py-1.5 rounded-full parchment-subcard" @click="store.resolveCourtCounter(plot.id, 'redirect')">换靶 · 1 点</button>
        <button class="px-3 py-1.5 rounded-full parchment-subcard" @click="store.resolveCourtCounter(plot.id, 'abet')">递刀 · 1 点</button>
      </div>
    </article>
    <div v-if="evidence.length" class="parchment-subcard p-3 rounded-2xl space-y-1">
      <div class="font-bold sheet-gold">已掌握的证据</div>
      <div v-for="fact in evidence" :key="fact.id" class="border-b border-[var(--sheet-border)] py-2 space-y-1">
        <p>{{ fact.detail }}</p>
        <p v-if="world.usedEvidence.includes(fact.id)" class="sheet-muted">已使用</p>
        <div v-else class="flex flex-wrap gap-1.5">
          <button class="px-2.5 py-1 rounded-full parchment-subcard" @click="store.useEvidence(fact.id, 'confront')">私下对质 · 1 点</button>
          <button class="px-2.5 py-1 rounded-full parchment-subcard" @click="store.useEvidence(fact.id, 'report')">递交慎刑司 · 1 点</button>
        </div>
      </div>
    </div>
    <div v-if="world.notes.length" class="parchment-subcard p-3 rounded-2xl space-y-1">
      <div class="font-bold sheet-gold">近期风声</div>
      <p v-for="(note, index) in world.notes" :key="index">{{ note }}</p>
    </div>
  </div>

  <div v-else class="p-4 min-h-0 overflow-y-auto thin-scroll space-y-3 text-xs">
    <p v-if="sheet.props.narrative" class="leading-relaxed">{{ sheet.props.narrative }}</p>
    <p class="p-3 rounded-2xl parchment-subcard">
      {{ sheet.props.clue ? '这件事牵连到你已知的一条风声 · ' + sheet.props.clue : '事情忽然传开，现有线索还不足以查明原委。' }}
    </p>
    <p v-if="sheet.props.major" class="sheet-muted">各宫会分别承担这次事件的余波。</p>
    <button class="w-full py-2.5 rounded-full modern-btn-primary font-bold disabled:opacity-45"
      :disabled="store.state.pc.silver < sheet.props.cost" @click="store.respondCourtEvent(sheet.props.eventId, true)">{{ sheet.props.choice }}</button>
    <button class="w-full py-2.5 rounded-full parchment-subcard" @click="store.respondCourtEvent(sheet.props.eventId, false)">暂且旁观</button>
  </div>
</template>
