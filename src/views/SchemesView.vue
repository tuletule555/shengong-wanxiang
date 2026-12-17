<script setup lang="ts">
import { computed, ref } from 'vue';
import { afterEffect } from '@/engine/scores';
import { breakPact } from '@/engine/palaceLife';
import { getHeadUrl } from '@/data/assets';
import { MARKET_ASSETS } from '@/data/court';
import { FIXED_ANNUAL_EVENTS } from '@/data/events';
import { canSocializeWithNpc, isActiveConsort } from '@/engine/actionLimits';
import { isLiving } from '@/engine/vitals';
import { coupBlock } from '@/engine/palaceAccess';
import { useGameStore } from '@/stores/gameStore';
import type { SchemesSubTab } from '@/types/game';

const store = useGameStore();
const pc = computed(() => store.isPcMode);

const subTabs: { id: SchemesSubTab; label: string }[] = [
  { id: 'workshop', label: '三槽做局' },
  { id: 'letters', label: '密信流言' },
  { id: 'estate', label: '宫外暗庄' },
  { id: 'festival', label: '大典与宫变' }
];

// --- 三槽做局 ---
const schemeItems = computed(() =>
  store.state.items.filter((it) => (it.cat === '毒药秘药' || it.cat === '做局嫁祸') && it.qty > 0)
);
const scapegoatItems = computed(() =>
  store.state.items.filter((it) => it.cat === '做局嫁祸' && it.qty > 0)
);
const chosenItemId = computed({
  get: () => schemeItems.value.find((item) => item.id === store.state.scheme.itemId)?.id || '',
  set: (id: string) => { store.state.scheme.itemId = id; }
});
const chosenScapegoatId = computed({
  get: () => scapegoatItems.value.find((item) => item.id === store.state.scheme.scapegoatId)?.id || '',
  set: (id: string) => { store.state.scheme.scapegoatId = id; }
});
const rivalTargets = computed(() =>
  store.state.npcs.filter((npc) => isActiveConsort(store.state, npc))
);

const hiredBlade = computed(() =>
  store.HIRED_BLADES.find((b) => b.id === store.state.scheme.actorId)
);
const marketRumorAsset = ref(MARKET_ASSETS[0]?.id || 'silk');
const livingServants = computed(() =>
  store.state.servants.filter((s) => isLiving(store.state, s.id))
);

const schemeRates = computed(() => {
  const mm = store.getMaskMods();
  const blade = hiredBlade.value;
  const actor = store.state.servants.find((s) => s.id === store.state.scheme.actorId) || store.state.servants[0];
  const hasScapegoat = scapegoatItems.value.some((x) => x.id === store.state.scheme.scapegoatId && x.id !== store.state.scheme.itemId);
  const baseClever = blade ? 90 : (actor?.clever ?? 70);
  const succ = Math.max(
    18,
    Math.min(
      97,
      36 + Math.round(store.state.pc.cunning * 0.04) + Math.round(baseClever * 0.22) + mm.scSucc + (blade?.succBonus ?? 0)
    )
  );
  const exp = Math.max(
    3,
    Math.min(
      85,
      34 - Math.round(store.state.pc.cunning * 0.016) - (hasScapegoat ? 15 : 0) + mm.scExp + (blade?.expDelta ?? 0)
    )
  );
  return { succ, exp };
});

function executeScheme() {
  const item = store.state.items.find((x) => x.id === store.state.scheme.itemId);
  const target = store.state.npcs.find((n) => n.id === store.state.scheme.targetId);
  const blade = hiredBlade.value;
  if (!item || !schemeItems.value.includes(item)) return store.showToast('请先在内务府或鬼市备妥毒药或做局道具。');
  if (!target || !isActiveConsort(store.state, target)) return store.showToast('请选择仍在宫中的政敌。');
  if (blade && store.state.pc.silver < blade.cost) return store.showToast(`外聘「${blade.name}」须备银 ${blade.cost} 两。`);
  if (!store.startTimedAction(`scheme:${target.id}`, 3)) return;
  if (blade) store.state.pc.silver -= blade.cost;
  breakPact(store.state, target.id, '旧约期间仍向对方设局，无论成败都已失信。');

  const { succ, exp } = schemeRates.value;
  item.qty--;
  const scape = scapegoatItems.value.find((x) => x.id === store.state.scheme.scapegoatId);
  if (scape && scape.id !== item.id) scape.qty--;
  const hit = Math.random() * 100 < succ;
  const exposed = Math.random() * 100 < exp;

  if (hit) {
    target.hostility = Math.min(1000, (target.hostility ?? 300) + 180);
    const profile = store.state.court.actors[target.id]?.profile;
    if (profile) profile.favor = afterEffect('favor', profile.favor, -5);
    store.applyPcFx({ cunning: 2, ruthless: 3, prestige: 2 });
    store.addChronicle(`暗中动用「${item.name}」对「${target.name}」设局得手，令其失势于御前。`, '深宫做局得手');
    store.sfx('reward');
    store.showToast(`做局大成！「${target.name}」中招吃瘪（心计提升 · 威望提升）`);
  } else {
    store.applyPcFx({ ruthless: 1 });
    store.sfx('drama');
    store.showToast(`做局未竟全功，「${target.name}」似有防备`);
  }

  if (exposed) {
    store.applyPcFx({ suspicion: 12 });
    store.addMaskCrack(14, `动用${item.name}做局留痕`);
    store.showToast('警报！慎刑司查出些许蛛丝马迹（忌惮+120 · 假面破绽+14）');
  }
}

// --- 密信与流言 ---
const letterTargetId = ref('rom_concubine');
const letterBody = ref('');
const rumorTarget = ref('华贵妃 · 林疏影');
const rumorContent = ref('');
const prTargetId = ref('hua');
const prUsedThisMonth = computed(
  () => store.state.capitalTrend?.usedMonthKey === `${store.state.year}_${store.state.month}`
);

function sendLetter() {
  const npc = store.state.npcs.find((n) => n.id === letterTargetId.value);
  if (!npc || !canSocializeWithNpc(store.state, npc)) return store.showToast('此人当前无法收取密信。');
  if (!letterBody.value.trim()) return store.showToast('请先写下密信内容');
  if (!store.startTimedAction(`relationship:${npc.id}`, 3, 1, '近三旬已与此人往来。')) return;
  const gain = Math.min(1000 - npc.bond, npc.bond >= 650 ? 8 : 20);
  npc.bond += gain;
  store.state.lettersLog.unshift({
    from: `致 · ${npc.name}`,
    date: `${store.state.era}${store.state.year}年·${store.state.month}月`,
    body: letterBody.value.trim()
  });
  letterBody.value = '';
  store.sfx('reward');
  store.showToast(`密信已悄然送达「${npc.name}」处（好感+${gain}）`);
}

function spreadRumor() {
  if (!rumorContent.value.trim()) return store.showToast('请输入要散播的六宫流言');
  if (!store.startTimedAction('spread-rumor', 1)) return;
  store.state.rumors.unshift({
    id: `r_${Date.now()}`,
    target: rumorTarget.value,
    content: rumorContent.value.trim(),
    spread: 38,
    cred: Math.min(92, 45 + Math.round(store.state.pc.cunning * 0.035))
  });
  rumorContent.value = '';
  store.addMaskCrack(6, '散播六宫流言');
  store.sfx('click');
  store.showToast('新流言已在东西六宫悄然传开！');
}

function boostRumor(id: string) {
  const r = store.state.rumors.find((x) => x.id === id);
  if (!r || r.spread >= 100) return store.showToast('这条流言已传遍六宫。');
  if (store.state.pc.silver < 40) return store.showToast('银两不足 40 两');
  if (!store.startTimedAction(`rumor:${id}`, 1, 0)) return;
  store.state.pc.silver -= 40;
  r.spread = Math.min(100, r.spread + 22);
  r.cred = Math.min(100, r.cred + 12);
  store.sfx('reward');
  store.showToast(`花银 40 两买通茶楼说书人，流言扩散至 ${r.spread}%！`);
}

// --- 暗庄经济 ---
const canCollectEstate = computed(
  () => store.state.estate.collectedMonth !== store.state.year * 12 + store.state.month
);
const openShops = computed(() => store.state.estate.shops.filter((s) => s.owned && s.status !== 'closed'));
const estMinSum = computed(() => openShops.value.reduce((a, b) => a + b.minY, 0));
const estMaxSum = computed(() => openShops.value.reduce((a, b) => a + b.maxY, 0));
const coupInfo = computed(() => store.calcCoupOdds());
const blockedCoup = computed(() => coupBlock(store.state));
</script>

<template>
  <div
    class="flex-1 min-h-0 flex flex-col gap-2.5 overflow-hidden"
    :class="pc ? 'px-5 pb-4' : 'px-3 pb-2'"
  >
    <div class="flex flex-wrap gap-1.5 shrink-0">
      <button
        v-for="t in subTabs"
        :key="t.id"
        class="px-2.5 py-1.5 rounded-full text-xs font-serif-cn whitespace-nowrap transition"
        :class="store.state.schemesTab === t.id ? 'cream-card font-bold' : 'ink-card'"
        @click="store.sfx('click'); store.state.schemesTab = t.id"
      >
        {{ t.label }}
      </button>
      <button class="px-2.5 py-1.5 rounded-full ink-card text-xs font-serif-cn" @click="store.openSheet('court_market', { proxy: true })">京城行市</button>
    </div>

    <!-- 1. 三槽做局工坊 -->
    <div
      v-if="store.state.schemesTab === 'workshop'"
      class="flex-1 min-h-0 overflow-y-auto thin-scroll pr-1 grid gap-3 items-start content-start text-xs"
      :class="pc ? 'grid-cols-2' : 'grid-cols-1'"
    >
      <div class="ink-card-strong rounded-3xl p-4 space-y-3 min-w-0">
        <h2 class="font-serif-cn font-bold text-sm text-[#F5DC9F]">三槽连环做局</h2>
        <fieldset class="space-y-1.5 min-w-0">
          <legend class="text-[11px] font-bold text-[#F5DC9F]">锁定算计目标</legend>
          <div class="grid grid-cols-2 gap-1.5">
            <button
              v-for="target in rivalTargets"
              :key="target.id"
              class="p-2 rounded-xl text-left text-[11px] border flex items-center gap-2 transition min-w-0"
              :class="store.state.scheme.targetId === target.id ? 'cream-card font-bold' : 'bg-black/30 border-white/15 hover:bg-white/10'"
              :aria-pressed="store.state.scheme.targetId === target.id"
              @click="store.state.scheme.targetId = target.id"
            >
              <img :src="getHeadUrl(target.sprite)" alt="" class="w-7 h-7 rounded-full object-cover bg-[#FBF4E4] shrink-0" />
              <span class="min-w-0">
                <span class="block truncate">{{ target.name }}</span>
                <span class="block text-[9.5px] opacity-75">敌意 {{ target.hostility }}</span>
              </span>
            </button>
          </div>
        </fieldset>

        <fieldset class="space-y-1.5 min-w-0 p-2.5 rounded-2xl bg-black/25 border border-white/10">
          <legend class="px-0.5 font-bold text-[11px] text-[#F5DC9F]">槽位 ① 下手手段</legend>
          <div v-if="schemeItems.length" class="grid grid-cols-2 gap-1.5">
            <button
              v-for="item in schemeItems"
              :key="item.id"
              type="button"
              class="p-2 rounded-xl text-left text-[11px] border transition min-w-0 space-y-0.5"
              :class="chosenItemId === item.id ? 'cream-card font-bold' : 'bg-black/35 border-white/15 hover:bg-white/10'"
              :aria-pressed="chosenItemId === item.id"
              @click="chosenItemId = item.id"
            >
              <div class="flex items-center justify-between gap-1">
                <span class="truncate font-semibold">{{ item.name }}</span>
                <span class="text-[9.5px] opacity-80 shrink-0">×{{ item.qty }}</span>
              </div>
              <div class="text-[9.5px] opacity-75 truncate">{{ item.cat }} · {{ item.desc }}</div>
            </button>
          </div>
          <div v-else class="p-2.5 rounded-xl bg-black/30 border border-dashed border-white/15 text-[11px] opacity-75">
            暂无做局或秘药道具，可前往「舆图 → 内务府」或「京城鬼市」采办。
          </div>
        </fieldset>

        <fieldset class="space-y-1.5 min-w-0 p-2.5 rounded-2xl bg-black/25 border border-white/10">
          <legend class="px-0.5 font-bold text-[11px] text-[#F5DC9F]">槽位 ② 执行心腹宫人 / 外聘鬼市高手</legend>
          <div class="grid grid-cols-2 gap-1.5">
            <button
              v-for="servant in store.state.servants"
              :key="servant.id"
              type="button"
              class="p-2 rounded-xl text-left text-[11px] border flex items-center gap-2 transition min-w-0"
              :class="store.state.scheme.actorId === servant.id ? 'cream-card font-bold' : 'bg-black/35 border-white/15 hover:bg-white/10'"
              :aria-pressed="store.state.scheme.actorId === servant.id"
              @click="store.state.scheme.actorId = servant.id"
            >
              <img :src="getHeadUrl(servant.sprite)" alt="" class="w-7 h-7 rounded-full object-cover bg-[#FBF4E4] shrink-0" />
              <span class="min-w-0">
                <span class="block truncate">{{ servant.name }}</span>
                <span class="block text-[9.5px] opacity-75 truncate">机敏 {{ servant.clever }} · 忠 {{ servant.loyalty }}</span>
              </span>
            </button>
          </div>
          <div class="pt-1 border-t border-white/10 space-y-1">
            <div class="text-[10px] text-[#F5DC9F] font-semibold">重金外聘（高胜率 · 极低暴露 · 不留宫内痕迹）</div>
            <div class="grid grid-cols-1 @sm:grid-cols-3 gap-1.5">
              <button
                v-for="blade in store.HIRED_BLADES"
                :key="blade.id"
                type="button"
                class="p-2 rounded-xl text-left text-[10.5px] border transition min-w-0 space-y-0.5"
                :class="store.state.scheme.actorId === blade.id ? 'cream-card font-bold' : 'bg-amber-950/35 border-[#DFC793]/30 hover:bg-white/10'"
                @click="store.state.scheme.actorId = blade.id"
              >
                <div class="flex justify-between gap-1"><span class="font-bold truncate">{{ blade.name }}</span><span class="text-[#F5DC9F] shrink-0">{{ blade.cost }}两</span></div>
                <div class="text-[9.5px] opacity-80 truncate">胜率+{{ blade.succBonus }}% · 暴露{{ blade.expDelta }}%</div>
              </button>
            </div>
          </div>
        </fieldset>

        <fieldset class="space-y-1.5 min-w-0 p-2.5 rounded-2xl bg-black/25 border border-white/10">
          <legend class="px-0.5 font-bold text-[11px] text-[#F5DC9F]">槽位 ③ 嫁祸掩护</legend>
          <div class="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              class="p-2 rounded-xl text-left text-[11px] border transition min-w-0 space-y-0.5"
              :class="!chosenScapegoatId ? 'cream-card font-bold' : 'bg-black/35 border-white/15 hover:bg-white/10'"
              :aria-pressed="!chosenScapegoatId"
              @click="chosenScapegoatId = ''"
            >
              <div class="truncate font-semibold">不设嫁祸掩护</div>
              <div class="text-[9.5px] opacity-75 truncate">不额外消耗道具</div>
            </button>
            <button
              v-for="item in scapegoatItems"
              :key="item.id"
              type="button"
              class="p-2 rounded-xl text-left text-[11px] border transition min-w-0 space-y-0.5"
              :class="chosenScapegoatId === item.id ? 'cream-card font-bold' : 'bg-black/35 border-white/15 hover:bg-white/10'"
              :aria-pressed="chosenScapegoatId === item.id"
              @click="chosenScapegoatId = item.id"
            >
              <div class="flex items-center justify-between gap-1">
                <span class="truncate font-semibold">{{ item.name }}</span>
                <span class="text-[9.5px] opacity-80 shrink-0">×{{ item.qty }}</span>
              </div>
              <div class="text-[9.5px] opacity-75 truncate">暴露风险 -15%</div>
            </button>
          </div>
        </fieldset>

        <div class="p-2.5 rounded-2xl bg-black/35 border border-[#DFC793]/30 grid grid-cols-2 gap-2.5">
          <div class="space-y-1">
            <div class="flex justify-between gap-1 text-[10.5px]"><span>得手成功率</span><b class="text-[#7CE3CC]">{{ schemeRates.succ }}%</b></div>
            <div class="h-1.5 rounded-full bg-white/15 overflow-hidden"><div class="h-full bg-[#7CE3CC]" :style="{ width: schemeRates.succ + '%' }" /></div>
          </div>
          <div class="space-y-1">
            <div class="flex justify-between gap-1 text-[10.5px]"><span>暴露反噬风险</span><b class="text-[#F39A9A]">{{ schemeRates.exp }}%</b></div>
            <div class="h-1.5 rounded-full bg-white/15 overflow-hidden"><div class="h-full bg-[#F39A9A]" :style="{ width: schemeRates.exp + '%' }" /></div>
          </div>
        </div>
        <button class="w-full py-2.5 rounded-full cream-card font-serif-cn font-bold text-xs" @click="executeScheme">
          {{ hiredBlade ? `外聘${hiredBlade.name}布暗局（${hiredBlade.cost}两 · 1 AP）` : '落子布暗局（消耗 1 行动点）' }}
        </button>
      </div>
      <div class="space-y-3 min-w-0">
        <div class="ink-card-strong rounded-3xl p-4 space-y-2.5">
          <h2 class="font-serif-cn font-bold text-sm text-[#F5DC9F]">商市风声 · 操纵京城行市</h2>
          <p class="text-[11px] opacity-80">耗银 60 两 + 1 AP，向指定行市标的注入未来 2 旬的 ±15%~25% 涨跌风声，可配合行市拉高出货或做空获利。</p>
          <select v-model="marketRumorAsset" class="scheme-select text-xs">
            <option v-for="a in MARKET_ASSETS" :key="a.id" :value="a.id">{{ a.name }}（现价 {{ store.state.court.market.prices[a.id] }}两）</option>
          </select>
          <div class="grid grid-cols-2 gap-2">
            <button class="py-2 rounded-full bg-emerald-700/80 text-[#FBF4E4] font-bold" @click="store.handleInjectMarketRumor(marketRumorAsset, 'bull')">散布利好拉盘 (60两)</button>
            <button class="py-2 rounded-full bg-[#8E2A2A] text-[#FBF4E4] font-bold" @click="store.handleInjectMarketRumor(marketRumorAsset, 'bear')">散布利空砸盘 (60两)</button>
          </div>
        </div>
        <div class="ink-card-strong rounded-3xl p-4 space-y-2.5">
          <h2 class="font-serif-cn font-bold text-sm text-[#F5DC9F]">六宫流言</h2>
          <div v-for="rumor in store.state.rumors.slice(0, 3)" :key="rumor.id" class="p-2.5 rounded-2xl bg-black/25 border border-white/10 space-y-1">
            <p class="font-bold">{{ rumor.target }}</p>
            <p class="text-[11px] opacity-80">{{ rumor.content }}</p>
            <p class="text-[10.5px] text-[#F5DC9F]">传播 {{ rumor.spread }}% · 可信 {{ rumor.cred }}%</p>
          </div>
          <button class="w-full py-2 rounded-full bg-white/15 hover:bg-white/20 font-semibold" @click="store.sfx('click'); store.state.schemesTab = 'letters'">前往密信流言</button>
        </div>
      </div>
    </div>


    <!-- 2. 密信与流言 -->
    <div
      v-else-if="store.state.schemesTab === 'letters'"
      class="flex-1 min-h-0 overflow-y-auto thin-scroll pr-1 grid grid-cols-1 @md:grid-cols-2 gap-3 text-xs"
    >
      <div class="ink-card-strong rounded-2xl p-4 space-y-2.5">
        <div class="font-serif-cn font-bold text-sm text-[#F5DC9F]">密信传书</div>
        <div class="grid grid-cols-2 gap-1.5 max-h-44 overflow-y-auto thin-scroll pr-0.5">
          <button
            v-for="n in store.state.npcs.filter((npc) => canSocializeWithNpc(store.state, npc))"
            :key="n.id"
            type="button"
            class="p-2 rounded-xl text-left text-[11px] border flex items-center gap-2 transition min-w-0"
            :class="letterTargetId === n.id ? 'cream-card font-bold' : 'bg-black/30 border-white/15 hover:bg-white/10'"
            @click="letterTargetId = n.id"
          >
            <img :src="getHeadUrl(n.sprite)" alt="" class="w-7 h-7 rounded-full object-cover object-top bg-[#FBF4E4] shrink-0" />
            <span class="min-w-0">
              <span class="block truncate">{{ n.name }}</span>
              <span class="block text-[9.5px] opacity-75 truncate">{{ n.title }} · 好感 {{ n.bond }}</span>
            </span>
          </button>
        </div>
        <div class="flex gap-2">
          <input
            v-model="letterBody"
            type="text"
            placeholder="写下密信内容..."
            class="flex-1 min-w-0 px-3 py-2 rounded-xl bg-black/35 border border-[#DFC793]/35 text-[#FAF7F0]"
          />
          <button class="px-4 py-2 rounded-xl cream-card font-bold shrink-0" @click="sendLetter">寄出 (-1 AP)</button>
        </div>
        <div class="space-y-1.5 max-h-[240px] overflow-y-auto thin-scroll">
          <div v-for="(l, i) in store.state.lettersLog" :key="i" class="p-2.5 rounded-xl bg-black/25 space-y-0.5">
            <div class="flex justify-between text-[10.5px] text-[#F5DC9F]">
              <b>{{ l.from }}</b><span>{{ l.date }}</span>
            </div>
            <div class="opacity-85">{{ l.body }}</div>
          </div>
        </div>
      </div>

      <div class="ink-card-strong rounded-2xl p-4 space-y-3">
        <!-- 京华秘闻录 · 舆情操盘 -->
        <div class="p-3 rounded-2xl bg-black/35 border border-[#DFC793]/35 space-y-2.5">
          <div class="flex items-center justify-between gap-2">
            <div class="font-serif-cn font-bold text-sm text-[#F5DC9F]">
              京华秘闻录 · 当月风向「{{ store.currentTrend.name }}」
            </div>
            <span
              v-if="store.isMaskTrendMatch"
              class="px-2 py-0.5 rounded-full bg-amber-400/20 text-[#F5DC9F] text-[10px] font-bold shrink-0"
            >
              假面契合✦
            </span>
          </div>
          <div class="text-[11px] opacity-85">
            {{ store.currentTrend.shortDesc }}（契合假面：{{ store.currentTrend.matchMaskLabels }} · {{ store.currentTrend.bonusLabel }}）
          </div>
          <div v-if="store.state.capitalTrend?.lastGossip" class="p-2 rounded-xl bg-white/5 border border-white/10 text-[11px] space-y-0.5">
            <div class="font-semibold text-[#F5DC9F]">{{ store.state.capitalTrend.lastGossip.headline }}</div>
            <div class="opacity-75 text-[10.5px]">{{ store.state.capitalTrend.lastGossip.sub }}</div>
          </div>
          <div class="flex flex-wrap gap-1.5">
            <button
              v-for="t in rivalTargets"
              :key="t.id"
              type="button"
              class="px-2.5 py-1 rounded-full text-[10.5px] border transition"
              :class="prTargetId === t.id ? 'cream-card font-bold' : 'bg-black/30 border-white/15 hover:bg-white/10'"
              @click="prTargetId = t.id"
            >
              {{ t.name }}
              <span v-if="store.state.capitalTrend?.rivalHeat?.[t.id]" class="text-rose-400 ml-0.5">
                🔥{{ store.state.capitalTrend.rivalHeat[t.id] }}%
              </span>
            </button>
          </div>
          <div class="grid grid-cols-1 @sm:grid-cols-3 gap-1.5">
            <button
              type="button"
              class="py-2 px-2.5 rounded-xl cream-card font-bold text-[11px] disabled:opacity-45"
              :disabled="prUsedThisMonth"
              @click="store.runSmear(prTargetId)"
            >
              茶楼买热搜泼脏水 ({{ store.getSmearCost() }}两)
            </button>
            <button
              type="button"
              class="py-2 px-2.5 rounded-xl bg-white/15 hover:bg-white/20 font-semibold text-[11px] disabled:opacity-45"
              :disabled="prUsedThisMonth"
              @click="store.runPraise('heir')"
            >
              画舫童谣造瑞兆 ({{ store.getPraiseCost() }}两)
            </button>
            <button
              type="button"
              class="py-2 px-2.5 rounded-xl bg-white/15 hover:bg-white/20 font-semibold text-[11px] disabled:opacity-45"
              :disabled="prUsedThisMonth"
              @click="store.runPraise('wash')"
            >
              反串黑离谱洗白 ({{ store.getPraiseCost() }}两)
            </button>
          </div>
          <div v-if="prUsedThisMonth" class="text-[10px] opacity-70">本月已运作过京城舆情，下月换风向后可再出手。</div>
        </div>

        <div class="font-serif-cn font-bold text-sm text-[#F5DC9F]">六宫流言操控</div>
        <div class="grid grid-cols-2 gap-2">
          <input
            v-model="rumorTarget"
            type="text"
            placeholder="针对目标"
            class="px-3 py-2 rounded-xl bg-black/35 border border-[#DFC793]/35 text-[#FAF7F0]"
          />
          <input
            v-model="rumorContent"
            type="text"
            placeholder="流言内容"
            class="px-3 py-2 rounded-xl bg-black/35 border border-[#DFC793]/35 text-[#FAF7F0]"
          />
        </div>
        <button class="w-full py-2 rounded-full cream-card font-bold" @click="spreadRumor">
          暗中散播流言 (-1 AP)
        </button>
        <div class="space-y-1.5 max-h-[240px] overflow-y-auto thin-scroll">
          <div
            v-for="r in store.state.rumors"
            :key="r.id"
            class="p-2.5 rounded-xl bg-black/25 flex items-center justify-between gap-2"
          >
            <div class="min-w-0">
              <div class="font-bold text-[#F5DC9F] truncate">{{ r.target }}</div>
              <div class="opacity-85 text-[11px]">{{ r.content }}</div>
              <div class="text-[10px] text-[#7CE3CC]">扩散 {{ r.spread }}% · 可信 {{ r.cred }}%</div>
            </div>
            <button class="px-2.5 py-1 rounded-full bg-white/15 text-[10.5px] shrink-0" @click="boostRumor(r.id)">
              助推 40两
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- 3. 宫外暗庄（5大商铺 + 赌坊 + 画舫） -->
    <div
      v-else-if="store.state.schemesTab === 'estate'"
      class="flex-1 min-h-0 overflow-y-auto thin-scroll pr-1 space-y-3 text-xs"
    >
      <div class="ink-card-strong rounded-2xl p-4 space-y-3">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div class="font-serif-cn font-bold text-sm text-[#F5DC9F]">京城暗庄产业（5 大商号）</div>
            <div class="text-[11px] opacity-80">
              查账风险 {{ store.state.estate.auditRisk }}% · 印子钱欠款 {{ store.state.estate.debt || 0 }} 两 · 预计月浮
              {{ estMinSum }}~{{ estMaxSum }} 两
            </div>
          </div>
          <div class="flex gap-1.5">
            <button class="px-3 py-1.5 rounded-full ink-card font-bold" @click="store.openSheet('casino')">
              聚宝暗赌坊
            </button>
            <button class="px-3 py-1.5 rounded-full ink-card font-bold" @click="store.openSheet('brothel')">
              醉月画舫
            </button>
          </div>
        </div>

        <div class="grid grid-cols-3 gap-1.5">
          <button
            v-for="m in ([
              { id: 'safe', label: '明账稳健' },
              { id: 'smuggle', label: '暗渠暴利 (×1.55)' },
              { id: 'treasury', label: '义捐国库' }
            ] as const)"
            :key="m.id"
            class="py-1.5 rounded-xl border text-[11px] font-semibold"
            :class="store.state.estate.mode === m.id ? 'cream-card border-[#F5DC9F]' : 'bg-black/30 border-white/20 text-[#FAF7F0]/90 hover:bg-white/10'"
            @click="store.sfx('click'); store.state.estate.mode = m.id"
          >
            {{ m.label }}
          </button>
        </div>

        <div class="text-[11px] text-[#7CE3CC]">当月京城风潮「{{ store.currentTrend.name }}」直接影响各商号行情乘数；升至 Lv.3「皇商总号」可解锁强力被动。</div>
        <div class="grid grid-cols-1 @sm:grid-cols-2 @lg:grid-cols-3 gap-2">
          <div
            v-for="sh in store.state.estate.shops"
            :key="sh.id"
            class="p-3 rounded-2xl bg-black/25 border border-[#DFC793]/20 flex flex-col justify-between gap-2"
          >
            <div class="space-y-1">
              <div class="flex items-center justify-between gap-1">
                <span class="font-bold text-[#FAF7F0] truncate">{{ sh.name }}</span>
                <span
                  class="text-[10px] px-1.5 py-0.5 rounded-full shrink-0"
                  :class="!sh.owned ? 'bg-white/10' : sh.status === 'closed' ? 'bg-rose-600/35 text-rose-200' : 'bg-emerald-500/25 text-emerald-200'"
                >
                  {{ !sh.owned ? '未盘下' : sh.status === 'closed' ? '已被查封' : `Lv.${sh.level || 1} ${store.SHOP_TIER_NAMES[sh.level || 1]}` }}
                </span>
              </div>
              <div class="text-[10px] text-[#F5DC9F]">
                基础月浮 {{ sh.minY }}~{{ sh.maxY }}两 · 风险 {{ sh.riskRate }}%
              </div>
              <div class="text-[10px] opacity-75">{{ sh.perk }}</div>
              <div class="text-[10px] text-[#7CE3CC]/90">Lv.3被动：{{ store.SHOP_LV3_PASSIVES[sh.id] }}</div>
            </div>
            <div class="space-y-1.5">
              <button
                v-if="!sh.owned || sh.status === 'closed'"
                class="w-full py-1.5 rounded-full cream-card font-bold text-[11px]"
                @click="store.handleBuyOrReopenShop(sh.id)"
              >
                {{ sh.owned ? `重开盘活 (${Math.round(sh.cost * 0.4)}两)` : `盘下产业 (${sh.cost}两)` }}
              </button>
              <template v-else>
                <button
                  v-if="(sh.level || 1) < 3"
                  class="w-full py-1.5 rounded-full bg-amber-600/35 border border-[#DFC793]/45 text-[#FAF7F0] font-bold text-[11px]"
                  @click="store.handleUpgradeShop(sh.id)"
                >
                  升阶至 Lv.{{ (sh.level || 1) + 1 }}（{{ store.shopUpgradeCost(sh) }}两）
                </button>
                <select
                  class="scheme-select text-[10.5px]"
                  :value="sh.managerId || ''"
                  @change="store.handleAssignShopManager(sh.id, ($event.target as HTMLSelectElement).value)"
                >
                  <option value="">掌柜：无（自行打理）</option>
                  <option v-for="sv in livingServants" :key="sv.id" :value="sv.id">
                    掌柜：{{ sv.name }}（机敏{{ sv.clever }} · 忠{{ sv.loyalty }}）
                  </option>
                </select>
              </template>
            </div>
          </div>
        </div>
        <p v-if="store.state.estate.mode === 'treasury'" class="text-[11px] opacity-80">捐净利降忌惮，每隔三个月可再记功。净利满 75 两赏格加重，亏损自负。</p>

        <div class="flex flex-wrap gap-2">
          <button class="flex-1 py-2.5 rounded-full cream-card font-bold" @click="store.settleEstate()">
            {{
              canCollectEstate
                ? store.state.estate.mode === 'treasury'
                  ? '本月献银充国库'
                  : `月度结账（预计 ${estMinSum}~${estMaxSum} 两）`
                : '本月账目已结清'
            }}
          </button>
          <button
            v-if="(store.state.estate.debt || 0) > 0"
            class="px-4 py-2.5 rounded-full bg-rose-800/80 text-[#FBF4E4] font-bold"
            @click="store.handleRepayDebt()"
          >
            清偿欠款 ({{ store.state.estate.debt }}两)
          </button>
        </div>

        <div v-if="store.state.estate.ledger.length" class="space-y-1 max-h-[140px] overflow-y-auto thin-scroll">
          <div v-for="(lg, idx) in store.state.estate.ledger.slice(0, 8)" :key="idx" class="text-[10.5px] opacity-80">
            · [{{ lg.date }}] {{ lg.text }}
          </div>
        </div>
      </div>

      <div class="ink-card-strong rounded-2xl p-4 space-y-2.5">
        <div class="flex items-center justify-between gap-2">
          <div class="font-serif-cn font-bold text-sm text-[#F5DC9F]">私家暗桩网 &amp; 江湖客卿（每季初自动扣饷）</div>
          <span class="text-[10.5px] opacity-75">断供超两季将倒戈泄密</span>
        </div>
        <div class="grid grid-cols-1 @sm:grid-cols-2 gap-2">
          <div
            v-for="ret in store.RETAINER_DEFS"
            :key="ret.id"
            class="p-3 rounded-2xl bg-black/25 border border-[#DFC793]/20 flex flex-col justify-between gap-2"
          >
            <div>
              <div class="flex items-center justify-between gap-1">
                <span class="font-bold text-[#FAF7F0]">{{ ret.name }}</span>
                <span
                  class="text-[10px] px-1.5 py-0.5 rounded-full"
                  :class="store.state.estate.retainers?.[ret.id]?.active ? 'bg-emerald-500/25 text-emerald-200' : 'bg-white/10 opacity-75'"
                >
                  {{ store.state.estate.retainers?.[ret.id]?.active ? `供养中 · ${ret.cost}两/季` : `${ret.cost}两/季` }}
                </span>
              </div>
              <div class="text-[10.5px] opacity-80 mt-0.5">{{ ret.desc }}</div>
            </div>
            <button
              class="w-full py-1.5 rounded-full text-[11px] font-bold"
              :class="store.state.estate.retainers?.[ret.id]?.active ? 'bg-rose-800/75 text-[#FBF4E4]' : 'cream-card'"
              @click="store.handleToggleRetainer(ret.id)"
            >
              {{ store.state.estate.retainers?.[ret.id]?.active ? '裁撤遣散' : `重金包养（首季 ${ret.cost}两）` }}
            </button>
          </div>
        </div>
      </div>

      <div class="ink-card-strong rounded-2xl p-4 space-y-3">
        <div class="font-serif-cn font-bold text-sm text-[#F5DC9F]">散财立名 · 赈济修堤 / 功德祈福 / 重金保命</div>
        <div class="space-y-1.5">
          <div class="text-[11px] opacity-85">开粥棚 · 修河堤 · 助军饷（大幅刷民望威望，清零查账风险，重捐可获破格恩赏）</div>
          <div class="grid grid-cols-2 @sm:grid-cols-4 gap-1.5">
            <button
              v-for="tier in ([500, 2000, 5000, 10000] as const)"
              :key="tier"
              class="py-2 px-2 rounded-xl cream-card font-bold text-[11px] disabled:opacity-45"
              :disabled="store.state.pc.silver < tier"
              @click="store.handleDonateDisasterRelief(tier)"
            >
              义捐 {{ tier }} 两
            </button>
          </div>
        </div>
        <div class="grid grid-cols-1 @sm:grid-cols-2 gap-2">
          <button class="py-2 px-3 rounded-xl bg-white/15 hover:bg-white/20 font-semibold text-[11px] disabled:opacity-45" :disabled="store.state.pc.silver < 300" @click="store.handleBuildMeritHall('sutra')">
            印佛经捐长明灯 · 300两（皇室好感 · 贤德）
          </button>
          <button class="py-2 px-3 rounded-xl bg-white/15 hover:bg-white/20 font-semibold text-[11px] disabled:opacity-45" :disabled="store.state.pc.silver < 1200" @click="store.handleBuildMeritHall('temple')">
            建功德堂祈福 · 1200两（大幅拉太后/帝王好感）
          </button>
          <button class="py-2 px-3 rounded-xl bg-emerald-800/60 hover:bg-emerald-700/70 font-semibold text-[11px] disabled:opacity-45" :disabled="store.state.pc.silver < 680" @click="store.handleHireFolkDoctor()">
            重金延请民间神医 · 680两（治疑难重病 · 续命）
          </button>
          <button class="py-2 px-3 rounded-xl bg-amber-800/60 hover:bg-amber-700/70 font-semibold text-[11px] disabled:opacity-45" :disabled="store.state.pc.silver < 2400" @click="store.handleBuyAmnestyPass()">
            暗购免罪铁券（免死金牌）· 2400两
          </button>
        </div>
      </div>
    </div>

    <!-- 4. 年节大典与紫禁宫变 -->
    <div v-else class="flex-1 min-h-0 overflow-y-auto thin-scroll pr-1 space-y-3 text-xs">
      <div class="ink-card-strong rounded-2xl p-4 space-y-2.5">
        <div class="flex items-center justify-between">
          <div>
            <div class="font-serif-cn font-bold text-sm text-[#F5DC9F]">紫禁宫变 · 铁血逼宫终局线</div>
            <div class="text-[11px] opacity-80">当前综合推演胜率：{{ coupInfo.odds }}%（兵权 {{ store.state.pc.military }} · 民望 {{ store.state.pc.popularity }}）</div>
          </div>
          <button
            class="px-4 py-2 rounded-full bg-[#8E2A2A] text-[#FBF4E4] font-bold disabled:opacity-50"
            :disabled="!!blockedCoup"
            @click="store.sfx('drama'); store.openSheet('coup_prep')"
          >
            筹备与起兵逼宫
          </button>
        </div>
        <p v-if="blockedCoup" class="text-[11px] text-[#F5DC9F]">{{ blockedCoup }}</p>
        <div v-if="coupInfo.notes.length" class="flex flex-wrap gap-1.5">
          <span v-for="n in coupInfo.notes" :key="n" class="px-2 py-0.5 rounded-full bg-white/10 text-[10.5px]">
            {{ n }}
          </span>
        </div>
      </div>

      <div class="ink-card-strong rounded-2xl p-4 space-y-2">
        <div class="font-serif-cn font-bold text-sm text-[#F5DC9F]">11 项固定年节大典时间轴</div>
        <div class="grid grid-cols-1 @sm:grid-cols-2 gap-2">
          <div
            v-for="ev in FIXED_ANNUAL_EVENTS"
            :key="ev.id"
            class="p-2.5 rounded-xl bg-black/25 border border-[#DFC793]/20 flex items-center justify-between gap-2"
          >
            <div class="min-w-0">
              <div class="font-bold text-[#FAF7F0] truncate">{{ ev.title }}</div>
              <div class="text-[10.5px] opacity-75">第{{ ev.year }}年 {{ ev.month }}月</div>
            </div>
            <span
              class="px-2 py-0.5 rounded-full text-[10px] shrink-0"
              :class="
                store.state.triggeredFixedEvents.includes(ev.id)
                  ? 'bg-emerald-500/25 text-emerald-200'
                  : 'bg-white/10 opacity-75'
              "
            >
              {{ store.state.triggeredFixedEvents.includes(ev.id) ? '已历经' : '待触发' }}
            </span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.scheme-select {
  width: 100%;
  min-width: 0;
  padding: 8px 10px;
  border-radius: 12px;
  border: 1px solid rgb(255 255 255 / 20%);
  background: rgb(0 0 0 / 55%);
  color: var(--ivory-text);
  color-scheme: dark;
}
</style>
