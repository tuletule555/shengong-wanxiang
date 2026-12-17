<script setup lang="ts">
import { computed, ref } from 'vue';
import { Lock, X } from 'lucide-vue-next';
import { COURT_ACTIONS, MACRO_TEMPLATES, MARKET_ASSETS } from '@/data/court';
import { MAP_LOCATIONS } from '@/data/map';
import { courtTurn } from '@/engine/courtPlan';
import { useGameStore } from '@/stores/gameStore';

const store = useGameStore();
const sheet = computed(() => store.activeSheet!);
const world = computed(() => store.state.court);
const pass = computed(() => store.hasSafeOuterPass());
const bankLv3 = computed(() => store.hasBankLv3());
const currentTurn = computed(() => courtTurn(store.state));
const shortUnlocked = computed(() => store.canShortMarket().ok);
const tradeQtyMode = ref<'1' | '5' | 'half' | 'all'>('1');
const proxyTaxPct = computed(() => (pass.value.ok || bankLv3.value ? 3 : 6));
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

function resolveOrderQty(assetId: string, side: 'buy' | 'sell'): number {
  const price = world.value.market.prices[assetId] || 100;
  const held = world.value.market.playerHoldings[assetId] || 0;
  if (tradeQtyMode.value === '1') return 1;
  if (tradeQtyMode.value === '5') return side === 'sell' ? Math.min(5, Math.max(1, held)) : 5;
  if (side === 'sell') {
    if (held <= 0) return 1;
    return tradeQtyMode.value === 'half' ? Math.max(1, Math.floor(held / 2)) : held;
  }
  const taxRate = proxyTaxPct.value / 100;
  const maxBuy = Math.floor(store.state.pc.silver / Math.max(1, Math.ceil(price * (1 + taxRate))));
  if (maxBuy <= 0) return 1;
  return tradeQtyMode.value === 'half' ? Math.max(1, Math.floor(maxBuy / 2)) : maxBuy;
}

function holdingPnl(assetId: string) {
  const qty = world.value.market.playerHoldings[assetId] || 0;
  const avg = world.value.market.playerAvgCost?.[assetId] || 0;
  const cur = world.value.market.prices[assetId] || 0;
  if (qty <= 0 || avg <= 0) return null;
  const diff = (cur - avg) * qty;
  const pct = Math.round(((cur - avg) / avg) * 100);
  return { avg: Math.round(avg), diff: Math.round(diff), pct };
}

function assetName(assetId: string) {
  return MARKET_ASSETS.find((a) => a.id === assetId)?.name || assetId;
}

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
      {{ sheet.name === 'court_market' ? '京城行市 · 权谋交易所' : sheet.name === 'court_intel' ? '六宫暗流' : sheet.props.title }}
    </h2>
    <button v-if="sheet.name !== 'court_event'" class="p-1 rounded-full parchment-subcard" aria-label="关闭" @click="store.closeSheet()"><X class="w-4 h-4" /></button>
  </header>

  <div v-if="sheet.name === 'court_market'" class="p-4 min-h-0 overflow-y-auto thin-scroll space-y-3 text-xs">
    <div class="parchment-subcard p-3 rounded-2xl space-y-2">
      <div class="font-semibold">
        私房 {{ store.state.pc.silver }} 两 · 契税 {{ proxyTaxPct }}% · 每笔 1 行动点 · 当月风潮「{{ store.currentTrend.name }}」
      </div>
      <div v-if="!pass.ok" class="flex flex-wrap items-center justify-between gap-2 text-[11px]">
        <span class="sheet-muted flex items-center gap-1">
          <Lock class="w-3.5 h-3.5" />
          未出宫：已启用「宫内暗桩代持」（契税 {{ proxyTaxPct }}%{{ bankLv3 ? ' · 皇商钱庄免加税' : ' · 升级钱庄Lv.3降回3%' }}）
        </span>
        <button class="px-2.5 py-1 rounded-full parchment-subcard" @click="store.openSheet('palace_exit', { targetLocId: 'loc_blackmarket', resumeSheet: 'court_market' })">赴宫门验放</button>
      </div>
      <div class="flex flex-wrap items-center gap-1.5">
        <span class="sheet-muted text-[11px]">下单手数：</span>
        <button
          v-for="m in ([{ id: '1', label: '1手' }, { id: '5', label: '5手' }, { id: 'half', label: '半仓' }, { id: 'all', label: '全仓' }] as const)"
          :key="m.id"
          class="px-2.5 py-1 rounded-full text-[11px] font-semibold"
          :class="tradeQtyMode === m.id ? 'modern-btn-primary' : 'parchment-subcard'"
          @click="tradeQtyMode = m.id"
        >
          {{ m.label }}
        </button>
      </div>
      <div v-if="world.market.playerMargin" class="sheet-muted">一笔漕粮保证金多单持仓中</div>
      <div v-if="world.market.playerShorts?.length" class="space-y-1 pt-1 border-t border-[var(--sheet-border)]">
        <div class="font-bold sheet-gold">活跃「压价对赌契」（做空合约 {{ world.market.playerShorts.length }}/2）</div>
        <div v-for="(sh, idx) in world.market.playerShorts" :key="sh.id || idx" class="flex flex-wrap items-center justify-between gap-1 text-[11px]">
          <span>{{ assetName(sh.assetId) }} ×{{ sh.qty }} · 开仓 {{ sh.entryPrice }}两 → 现价 {{ world.market.prices[sh.assetId] }}两（余{{ Math.max(1, sh.dueTurn - currentTurn) }}旬）</span>
          <b :class="(sh.entryPrice - (world.market.prices[sh.assetId] || sh.entryPrice)) >= 0 ? 'sheet-jade' : 'text-[#8E2A2A]'">
            {{ (sh.entryPrice - (world.market.prices[sh.assetId] || sh.entryPrice)) >= 0 ? '+' : '' }}{{ Math.round((sh.entryPrice - (world.market.prices[sh.assetId] || sh.entryPrice)) * sh.qty) }}两
          </b>
        </div>
      </div>
    </div>
    <div v-for="tip in tips" :key="tip.name" class="parchment-subcard p-2.5 rounded-xl sheet-jade">{{ tip.distance }} 旬后可能传来「{{ tip.name }}」的消息。</div>
    <article v-for="asset in MARKET_ASSETS" :key="asset.id" class="parchment-subcard p-3 rounded-2xl space-y-2">
      <div class="flex items-center justify-between gap-1">
        <div class="flex items-center gap-1.5 min-w-0">
          <strong>{{ asset.name }}</strong>
          <span
            v-if="world.market.rumorBias?.[asset.id] && world.market.rumorBias[asset.id].untilTurn >= currentTurn"
            class="px-1.5 py-0.5 rounded-full text-[10px] font-bold"
            :class="world.market.rumorBias[asset.id].delta > 0 ? 'bg-emerald-600/20 text-emerald-800' : 'bg-rose-600/20 text-rose-800'"
          >
            {{ world.market.rumorBias[asset.id].delta > 0 ? '利好风声' : '利空风声' }}·余{{ Math.max(1, world.market.rumorBias[asset.id].untilTurn - currentTurn) }}旬
          </span>
        </div>
        <span class="sheet-gold font-bold shrink-0">{{ world.market.prices[asset.id] }} 两</span>
      </div>
      <div class="sheet-muted break-words">
        近六旬 {{ world.market.history[asset.id]?.join(' → ') }} · 持仓 {{ world.market.playerHoldings[asset.id] || 0 }}
        <template v-if="holdingPnl(asset.id)">
          · 均价 {{ holdingPnl(asset.id)!.avg }}两
          <b :class="holdingPnl(asset.id)!.diff >= 0 ? 'sheet-jade' : 'text-[#8E2A2A]'">
            ({{ holdingPnl(asset.id)!.diff >= 0 ? '+' : '' }}{{ holdingPnl(asset.id)!.pct }}% / {{ holdingPnl(asset.id)!.diff >= 0 ? '+' : '' }}{{ holdingPnl(asset.id)!.diff }}两)
          </b>
        </template>
      </div>
      <div class="flex flex-wrap gap-1.5">
        <button
          class="px-3 py-1.5 rounded-full modern-btn-primary disabled:opacity-45"
          @click="store.courtTrade(asset.id, 'buy', { qty: resolveOrderQty(asset.id, 'buy'), proxy: !pass.ok })"
        >
          {{ !pass.ok ? '暗桩买入' : '买入' }}({{ resolveOrderQty(asset.id, 'buy') }}手)
        </button>
        <button
          class="px-3 py-1.5 rounded-full parchment-subcard disabled:opacity-45"
          :disabled="!world.market.playerHoldings[asset.id]"
          @click="store.courtTrade(asset.id, 'sell', { qty: resolveOrderQty(asset.id, 'sell'), proxy: !pass.ok })"
        >
          {{ !pass.ok ? '暗桩卖出' : '卖出' }}({{ resolveOrderQty(asset.id, 'sell') }}手)
        </button>
        <button
          v-if="asset.id === 'grain'"
          class="px-3 py-1.5 rounded-full parchment-subcard disabled:opacity-45"
          :disabled="world.market.playerMargin > 0"
          @click="store.courtTrade(asset.id, 'margin', { proxy: !pass.ok })"
        >
          保证金做多
        </button>
        <button
          v-if="shortUnlocked"
          class="px-3 py-1.5 rounded-full border border-[#8E2A2A]/40 text-[#8E2A2A] font-semibold disabled:opacity-45"
          :disabled="(world.market.playerShorts?.length || 0) >= 2"
          @click="store.courtTrade(asset.id, 'short', { qty: Math.min(5, resolveOrderQty(asset.id, 'buy')), proxy: !pass.ok })"
        >
          压价对赌契(做空)
        </button>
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
