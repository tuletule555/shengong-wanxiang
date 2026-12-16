<script setup lang="ts">
import { computed, ref } from 'vue';
import { ArrowLeft, Compass, Lock, MapPin, Sparkles, Unlock } from 'lucide-vue-next';
import { getBgUrl, getHeadUrl } from '@/data/assets';
import { MAP_LOCATIONS } from '@/data/map';
import { useGameStore } from '@/stores/gameStore';
import type { MapLocation, MapSubLocation } from '@/types/game';

const store = useGameStore();
const pc = computed(() => store.isPcMode);
const shopCatFilter = ref('全部');

const zoneLocs = computed(() => MAP_LOCATIONS.filter((l) => l.zone === store.state.mapZone));
const currentLoc = computed<MapLocation>(
  () => MAP_LOCATIONS.find((l) => l.id === store.state.selectedLocId) || zoneLocs.value[0] || MAP_LOCATIONS[0]
);
const outerPass = computed(() => store.hasSafeOuterPass());

function npcsAt(locId: string) {
  return store.state.npcs.filter((n) => n.loc === locId && n.id !== 'maid_qingdai');
}

function switchZone(zone: 'inner' | 'outer') {
  store.sfx('click');
  store.state.mapZone = zone;
  store.state.mapLevel = 1;
  store.state.selectedSubIdx = null;
  const first = MAP_LOCATIONS.find((l) => l.zone === zone);
  if (first) store.state.selectedLocId = first.id;
}

function selectPrimaryLoc(loc: MapLocation) {
  store.sfx('click');
  if (loc.zone === 'outer' && !outerPass.value.ok) {
    store.openSheet('palace_exit', { targetLocId: loc.id });
    return;
  }
  store.state.selectedLocId = loc.id;
  store.state.selectedSubIdx = null;
  store.state.mapLevel = 2;
}

function enterSubLocation(sub: MapSubLocation, idx: number) {
  store.state.selectedSubIdx = idx;
  const loc = currentLoc.value;
  if (sub.kind === 'yangxin') {
    store.sfx('click');
    store.openSheet('yangxin_gate');
    return;
  }
  if (sub.kind === 'outer_hub') {
    store.sfx('click');
    store.openOuterGateOrQuarter(loc.id);
    return;
  }
  if (sub.kind === 'room') {
    store.sfx('click');
    const rmKey = loc.room || (loc.id === 'loc_home' ? 'chamber' : loc.id.replace('loc_', ''));
    if (rmKey === 'chamber') {
      store.setTab('chamber');
      return;
    }
    store.state.activeRoom = rmKey;
    store.state.tab = 'room';
    store.syncBgForTab('room');
    return;
  }
  if (!store.consumeAp(1)) return;
  store.triggerDynamicLocEncounter(loc, sub);
}

const LOC_THEATER_POOLS: Record<string, string[]> = {
  loc_garden: ['garden_hua', 'moon_feast', 'snow_plum'],
  loc_dowager: ['cining_tea', 'garden_hua'],
  loc_hospital: ['hospital_rain'],
  loc_eunuch: ['eunuch_auction'],
  loc_emperor: ['emperor_tea', 'court_storm'],
  loc_queen: ['queen_audience', 'moon_feast'],
  loc_concubines: ['garden_hua', 'snow_plum'],
  loc_observatory: ['master_stars'],
  loc_prison: ['cold_palace'],
  loc_blackmarket: ['eunuch_auction', 'lantern_night'],
  loc_teahouse: ['actor_opera', 'lantern_night'],
  loc_academy: ['minister_meet'],
  loc_villa: ['prince_villa', 'autumn_hunt']
};

function blindExploreLoc() {
  const loc = currentLoc.value;
  if (loc.zone === 'outer' && !outerPass.value.ok) {
    store.openSheet('palace_exit', { targetLocId: loc.id });
    return;
  }
  if (!store.consumeAp(1)) return;
  const pool = LOC_THEATER_POOLS[loc.id] || (loc.theater ? [loc.theater] : []);
  if (pool.length && Math.random() < 0.5) {
    const pick = pool[Math.floor(Math.random() * pool.length)];
    store.triggerTheater(pick);
  } else {
    store.triggerDynamicLocEncounter(loc, null);
  }
}

// --- Room 子页面（太医院 4 太医 / 慈宁佛堂 / 内务府采办司） ---
const shopCategories = ['全部', '调香养颜', '医理子嗣', '毒药秘药', '解药急救', '礼品教具', '做局嫁祸', '情报出宫', '绝版终局'];
const filteredShopItems = computed(() =>
  store.state.items.filter((it) => shopCatFilter.value === '全部' || it.cat === shopCatFilter.value)
);

function hospitalAction(doctor: 'wen' | 'zhang' | 'lin' | 'chen') {
  if (doctor === 'wen') {
    store.sfx('click');
    store.openSheet('npc_detail', { npcId: 'wen' });
    return;
  }
  if (doctor === 'zhang') {
    if (!store.consumeAp(1)) return;
    if (store.state.pregnancy.active) {
      store.state.pregnancy.discovered = true;
      store.state.pregnancy.protected = true;
      store.applyPcFx({ health: 6 });
      store.sfx('reward');
      store.showToast('张院正权威诊脉并开具官方保胎医案，护胎稳固（体质+6）！');
    } else {
      store.applyPcFx({ health: 8, mood: 4 });
      store.sfx('reward');
      store.showToast('张院正为你调理平安脉并开具温补方（体质+8 · 心境+4）');
    }
    return;
  }
  if (doctor === 'lin') {
    if (store.state.pc.silver < 60) return store.showToast('银两不足（林太医伪造脉案需 60 两）');
    if (!store.consumeAp(1)) return;
    store.state.pc.silver -= 60;
    if (store.state.pregnancy.active && store.state.pregnancy.isAffair) {
      store.state.pregnancy.empCoverOk = true;
      store.state.affair.risk = Math.max(0, store.state.affair.risk - 25);
      store.sfx('reward');
      store.showToast('林太医收银 60 两，巧妙篡改了孕脉日期记录，私通暗孕月份破绽已遮掩！');
    } else {
      store.applyPcFx({ cunning: 3, suspicion: -6 });
      store.sfx('reward');
      store.showToast('林太医收银 60 两为你开具病假休养医案，顺利避过一轮风波（忌惮-6）');
    }
    return;
  }
  // chen
  if (store.state.pc.silver < 25) return store.showToast('银两不足（打探各宫抓药情报需 25 两）');
  if (!store.consumeAp(1)) return;
  store.state.pc.silver -= 25;
  const hidden = store.state.npcs.find((n) => n.group === 'harem' && n.unlocked && !n.dirtHeld);
  if (hidden && Math.random() < 0.6) {
    hidden.dirtHeld = true;
    store.applyPcFx({ cunning: 4 });
    store.sfx('reward');
    store.showToast(`陈药童悄声递来抓药单！你握住了「${hidden.name}」的隐秘把柄！`);
  } else {
    store.applyPcFx({ cunning: 4 });
    store.sfx('reward');
    store.showToast('陈药童告知了近日各宫暗抓暖宫药与安神散的动向（心计+4）');
  }
}

function ciningAction(kind: 'pray' | 'sutra' | 'dowager') {
  if (kind === 'dowager') {
    store.sfx('click');
    store.openSheet('npc_detail', { npcId: 'dowager' });
    return;
  }
  if (!store.consumeAp(1)) return;
  const dw = store.state.npcs.find((n) => n.id === 'dowager');
  if (kind === 'pray') {
    if (dw) dw.bond = Math.min(100, dw.bond + 6);
    store.applyPcFx({ mood: 8, maskCrack: -6, prestige: 3 });
    store.sfx('reward');
    store.showToast('在慈宁佛堂焚香祈福，周太后颇感欣慰（太后好感+6 · 破绽-6）');
  } else {
    const it = store.state.items.find((x) => x.id === 'gift_sutra');
    if (it) it.qty++;
    if (dw) dw.bond = Math.min(100, dw.bond + 4);
    store.applyPcFx({ talent: 3, mood: 5 });
    store.sfx('reward');
    store.showToast('静心抄完一卷「手抄佛经」（已收入行囊，太后好感+4）');
  }
}
</script>

<template>
  <!-- 专属室内房间视图（太医院 / 慈宁佛堂 / 内务府采办司） -->
  <div
    v-if="store.state.tab === 'room'"
    class="flex-1 min-h-0 flex flex-col gap-3 overflow-y-auto thin-scroll"
    :class="pc ? 'px-5 pb-4' : 'px-3 pb-2'"
  >
    <div class="flex items-center justify-between">
      <button
        class="px-3.5 py-1.5 rounded-full ink-card text-xs flex items-center gap-1"
        @click="store.setTab('map')"
      >
        <ArrowLeft class="w-3.5 h-3.5" />
        <span>返回全宫舆图</span>
      </button>
      <span class="px-3 py-1 rounded-full cream-card text-xs font-serif-cn font-bold">
        {{
          store.state.activeRoom === 'hospital'
            ? '太医院 · 御药房（四位医官）'
            : store.state.activeRoom === 'cining'
              ? '慈宁宫 · 礼佛祈福堂'
              : '内务府 · 珍宝采办司（60 件道具）'
        }}
      </span>
    </div>

    <!-- 太医院四位医官 -->
    <div v-if="store.state.activeRoom === 'hospital'" class="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
      <div class="ink-card-strong rounded-2xl p-4 space-y-2.5">
        <div class="flex items-center gap-3">
          <img :src="getHeadUrl('wen')" class="w-12 h-12 rounded-xl object-cover border border-[#DFC793]" />
          <div>
            <div class="font-serif-cn font-bold text-sm text-[#F5DC9F]">温叙白 · 太医院院判（可攻略）</div>
            <div class="text-[11px] opacity-80">把脉护胎、私授医理、高好感每月赠补药</div>
          </div>
        </div>
        <button class="w-full py-2 rounded-full cream-card font-bold" @click="hospitalAction('wen')">
          拜会温叙白（查看攻略线/互动）
        </button>
      </div>

      <div class="ink-card-strong rounded-2xl p-4 space-y-2.5">
        <div class="font-serif-cn font-bold text-sm text-[#F5DC9F]">张院正 · 太医院首脑</div>
        <div class="text-[11px] opacity-80">权威诊脉、开具官方保胎/重病休养医案，稳固胎象与体质。</div>
        <button class="w-full py-2 rounded-full cream-card font-bold" @click="hospitalAction('zhang')">
          请张院正权威诊脉 (-1 AP)
        </button>
      </div>

      <div class="ink-card-strong rounded-2xl p-4 space-y-2.5">
        <div class="font-serif-cn font-bold text-sm text-[#F5DC9F]">林太医 · 圆滑医官</div>
        <div class="text-[11px] opacity-80">耗银 60 两可伪造孕脉日期，专用于遮掩私通暗孕月份破绽或开具病假医案。</div>
        <button class="w-full py-2 rounded-full cream-card font-bold" @click="hospitalAction('lin')">
          密托林太医做局改脉案 (-1 AP · 60两)
        </button>
      </div>

      <div class="ink-card-strong rounded-2xl p-4 space-y-2.5">
        <div class="font-serif-cn font-bold text-sm text-[#F5DC9F]">陈药童 · 抓药暗线</div>
        <div class="text-[11px] opacity-80">耗银 25 两可打探各宫近日暗抓药方情报，提前发现政敌有喜或购毒把柄。</div>
        <button class="w-full py-2 rounded-full cream-card font-bold" @click="hospitalAction('chen')">
          打点陈药童探查药单 (-1 AP · 25两)
        </button>
      </div>
    </div>

    <!-- 慈宁佛堂 -->
    <div v-else-if="store.state.activeRoom === 'cining'" class="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
      <div class="ink-card-strong rounded-2xl p-4 space-y-2.5">
        <div class="font-serif-cn font-bold text-sm text-[#F5DC9F]">向周太后请安</div>
        <div class="text-[11px] opacity-80">打开慈宁宫太后详情，敬献檀香佛经、拉拢懿旨或试探动向。</div>
        <button class="w-full py-2 rounded-full cream-card font-bold" @click="ciningAction('dowager')">
          拜见周太后
        </button>
      </div>
      <div class="ink-card-strong rounded-2xl p-4 space-y-2.5">
        <div class="font-serif-cn font-bold text-sm text-[#F5DC9F]">焚香礼佛祈福</div>
        <div class="text-[11px] opacity-80">心境+8、破绽-6、威望+3、太后好感+6，最适合修复人设破绽。</div>
        <button class="w-full py-2 rounded-full cream-card font-bold" @click="ciningAction('pray')">
          焚香祈福 (-1 AP)
        </button>
      </div>
      <div class="ink-card-strong rounded-2xl p-4 space-y-2.5">
        <div class="font-serif-cn font-bold text-sm text-[#F5DC9F]">静心手抄佛经</div>
        <div class="text-[11px] opacity-80">免费制得「手抄佛经」×1，并提升才艺与太后好感。</div>
        <button class="w-full py-2 rounded-full cream-card font-bold" @click="ciningAction('sutra')">
          抄经留卷 (-1 AP)
        </button>
      </div>
    </div>

    <!-- 内务府采办司（全 60 件写实道具商店） -->
    <div v-else class="ink-card-strong rounded-2xl p-3.5 space-y-3 text-xs flex-1 flex flex-col min-h-0">
      <div class="flex flex-wrap gap-1.5">
        <button
          v-for="cat in shopCategories"
          :key="cat"
          class="px-2.5 py-1 rounded-full text-[11px] transition"
          :class="shopCatFilter === cat ? 'cream-card font-bold' : 'bg-white/10 hover:bg-white/15'"
          @click="store.sfx('click'); shopCatFilter = cat"
        >
          {{ cat }}
        </button>
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 overflow-y-auto thin-scroll pr-1">
        <div
          v-for="it in filteredShopItems"
          :key="it.id"
          class="p-2.5 rounded-xl bg-black/25 border border-[#DFC793]/20 flex flex-col justify-between gap-2"
        >
          <div>
            <div class="flex items-center justify-between gap-1">
              <span class="font-bold text-[#FAF7F0]">{{ it.name }}</span>
              <span class="text-[10px] text-[#7CE3CC]">持有 ×{{ it.qty }}</span>
            </div>
            <div class="text-[10.5px] opacity-75 mt-0.5">{{ it.desc }}</div>
          </div>
          <div class="flex items-center justify-between pt-1">
            <span class="text-[#F4D99A] font-bold">{{ it.price }} 两</span>
            <div class="flex gap-1.5">
              <button
                v-if="it.qty > 0"
                class="px-2.5 py-1 rounded-full bg-white/15 text-[10.5px]"
                @click="store.useOrBuyItem(it.id, false)"
              >
                使用
              </button>
              <button
                class="px-3 py-1 rounded-full cream-card text-[10.5px] font-bold"
                @click="store.useOrBuyItem(it.id, true)"
              >
                采买
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>

  <!-- 一级 / 二级舆图主视图 -->
  <div
    v-else
    class="flex-1 min-h-0 flex flex-col gap-2.5 overflow-hidden"
    :class="pc ? 'px-5 pb-4' : 'px-3 pb-2'"
  >
    <!-- 顶栏切换：紫禁城宫内(10) vs 京城外城四坊(4) -->
    <div class="flex items-center justify-between gap-2 shrink-0">
      <div class="flex items-center gap-1.5">
        <button
          v-if="store.state.mapLevel === 2"
          class="px-3 py-1.5 rounded-full ink-card text-xs flex items-center gap-1"
          @click="store.sfx('click'); store.state.mapLevel = 1; store.state.selectedSubIdx = null"
        >
          <ArrowLeft class="w-3.5 h-3.5" />
          <span>总图</span>
        </button>
        <button
          class="px-3.5 py-1.5 rounded-full text-xs font-serif-cn transition"
          :class="store.state.mapZone === 'inner' ? 'cream-card font-bold' : 'ink-card'"
          @click="switchZone('inner')"
        >
          紫禁城宫内 (10)
        </button>
        <button
          class="px-3.5 py-1.5 rounded-full text-xs font-serif-cn transition flex items-center gap-1"
          :class="store.state.mapZone === 'outer' ? 'cream-card font-bold' : 'ink-card'"
          @click="switchZone('outer')"
        >
          <Unlock v-if="outerPass.ok" class="w-3 h-3 text-emerald-500" />
          <Lock v-else class="w-3 h-3 text-amber-400" />
          <span>京城外城四坊 (4)</span>
        </button>
      </div>

      <span class="text-[11px] ink-card px-2.5 py-1 rounded-full hidden sm:inline-block truncate max-w-[320px]">
        {{ outerPass.ok ? outerPass.reason : '外城需腰牌/易容/陆沉舟放行或省亲牌' }}
      </span>
    </div>

    <!-- 一级大舆图 -->
    <div
      v-if="store.state.mapLevel === 1"
      class="flex-1 min-h-0 grid gap-3 overflow-hidden"
      :class="pc ? 'grid-cols-12' : 'grid-cols-1'"
    >
      <div
        class="relative rounded-3xl overflow-hidden border border-[#DFC793]/40 shadow-2xl min-h-[260px]"
        :class="pc ? 'col-span-8' : 'flex-1'"
      >
        <img
          :src="getBgUrl(store.state.mapZone === 'outer' ? 'submap_street' : 'map')"
          alt="全宫舆图"
          class="absolute inset-0 w-full h-full object-cover"
        />
        <div class="absolute inset-0 bg-black/25" />

        <button
          v-for="loc in zoneLocs"
          :key="loc.id"
          class="absolute -translate-x-1/2 -translate-y-1/2 group flex flex-col items-center gap-0.5 z-10"
          :style="{ left: loc.x + '%', top: loc.y + '%' }"
          @click="selectPrimaryLoc(loc)"
        >
          <div class="flex -space-x-1.5 mb-0.5">
            <img
              v-for="n in npcsAt(loc.id).slice(0, 3)"
              :key="n.id"
              :src="getHeadUrl(n.sprite)"
              :title="n.name"
              class="w-6 h-6 rounded-full object-cover border border-[#F5DC9F] bg-[#1D3832] shadow"
            />
          </div>
          <span
            class="px-2.5 py-1 rounded-full text-[11px] font-serif-cn font-bold whitespace-nowrap shadow-lg transition group-hover:scale-105"
            :class="store.state.selectedLocId === loc.id ? 'cream-card ring-2 ring-[#F5DC9F]' : 'ink-card-strong text-[#FAF7F0]'"
          >
            {{ loc.name.split(' · ')[0] }}
          </span>
        </button>
      </div>

      <!-- 地点列表侧栏（PC 常显 / Mobile 底部快捷列表） -->
      <div
        class="ink-card-strong rounded-3xl p-3 space-y-2 overflow-y-auto thin-scroll"
        :class="pc ? 'col-span-4' : 'max-h-[38%]'"
      >
        <div class="font-serif-cn font-bold text-xs text-[#F5DC9F] px-1">
          点击任意宫殿/坊市进入二级坐标子点（共 56 处）
        </div>
        <button
          v-for="loc in zoneLocs"
          :key="loc.id"
          class="w-full p-2.5 rounded-2xl bg-black/25 hover:bg-white/10 border border-[#DFC793]/20 text-left flex items-center justify-between gap-2 transition"
          @click="selectPrimaryLoc(loc)"
        >
          <div class="min-w-0">
            <div class="font-bold text-xs text-[#FAF7F0] flex items-center gap-1.5">
              <MapPin class="w-3.5 h-3.5 text-[#F5DC9F] shrink-0" />
              <span class="truncate">{{ loc.name }}</span>
            </div>
            <div class="text-[10.5px] opacity-75 truncate mt-0.5">{{ loc.rumor || loc.tag }}</div>
          </div>
          <span class="text-[10px] px-2 py-0.5 rounded-full bg-white/10 shrink-0">
            {{ npcsAt(loc.id).length }}人在场
          </span>
        </button>
      </div>
    </div>

    <!-- 二级殿宇子点视图 -->
    <div
      v-else
      class="flex-1 min-h-0 grid gap-3 overflow-hidden"
      :class="pc ? 'grid-cols-12' : 'grid-cols-1'"
    >
      <div
        class="relative rounded-3xl overflow-hidden border border-[#DFC793]/40 shadow-2xl min-h-[240px]"
        :class="pc ? 'col-span-7' : 'flex-1'"
      >
        <img
          :src="getBgUrl(currentLoc.subBg || currentLoc.bg)"
          :alt="currentLoc.name"
          class="absolute inset-0 w-full h-full object-cover"
        />
        <div class="absolute inset-0 bg-black/30" />

        <div class="absolute top-3 left-3 z-10 px-3 py-1 rounded-full cream-card text-xs font-serif-cn font-bold">
          {{ currentLoc.name }} · 二级坐标子点
        </div>

        <button
          v-for="(sub, idx) in currentLoc.subs"
          :key="sub.name"
          class="absolute -translate-x-1/2 -translate-y-1/2 px-3 py-1.5 rounded-full text-xs font-serif-cn font-bold shadow-xl transition hover:scale-105 z-10"
          :class="store.state.selectedSubIdx === idx ? 'cream-card ring-2 ring-[#F5DC9F]' : 'ink-card-strong text-[#FAF7F0]'"
          :style="{ left: sub.x + '%', top: sub.y + '%' }"
          @click="enterSubLocation(sub, idx)"
        >
          {{ sub.name }}
        </button>
      </div>

      <div
        class="ink-card-strong rounded-3xl p-3.5 space-y-2.5 overflow-y-auto thin-scroll text-xs"
        :class="pc ? 'col-span-5' : 'max-h-[46%]'"
      >
        <div class="flex items-center justify-between gap-2">
          <div>
            <div class="font-serif-cn font-bold text-sm text-[#F5DC9F]">{{ currentLoc.name }}</div>
            <div class="text-[10.5px] opacity-80">{{ currentLoc.rumor }}</div>
          </div>
          <button
            class="px-3 py-1.5 rounded-full cream-card text-[11px] font-bold shrink-0 flex items-center gap-1"
            @click="blindExploreLoc"
          >
            <Compass class="w-3.5 h-3.5" />
            <span>盲探 (-1 AP)</span>
          </button>
        </div>

        <!-- 当前在场人物 -->
        <div v-if="npcsAt(currentLoc.id).length" class="space-y-1">
          <div class="text-[10.5px] text-[#7CE3CC] font-bold">本旬在此处的人物（点击查看）：</div>
          <div class="flex flex-wrap gap-1.5">
            <button
              v-for="n in npcsAt(currentLoc.id)"
              :key="n.id"
              class="px-2 py-1 rounded-full bg-black/30 border border-[#DFC793]/30 flex items-center gap-1.5 hover:bg-white/15"
              @click="store.sfx('click'); store.openSheet('npc_detail', { npcId: n.id })"
            >
              <img :src="getHeadUrl(n.sprite)" class="w-5 h-5 rounded-full object-cover" />
              <span>{{ n.name }}</span>
            </button>
          </div>
        </div>

        <!-- 二级子点列表 -->
        <div class="space-y-1.5">
          <button
            v-for="(sub, idx) in currentLoc.subs"
            :key="sub.name"
            class="w-full p-2.5 rounded-2xl bg-black/25 hover:bg-white/10 border border-[#DFC793]/20 text-left flex items-center justify-between gap-2 transition"
            @click="enterSubLocation(sub, idx)"
          >
            <div class="min-w-0">
              <div class="font-bold text-[#FAF7F0] flex items-center gap-1.5">
                <Sparkles class="w-3.5 h-3.5 text-[#F5DC9F] shrink-0" />
                <span>{{ sub.name }}</span>
              </div>
              <div class="text-[10.5px] opacity-75 mt-0.5">{{ sub.desc }}</div>
            </div>
            <span class="px-2 py-0.5 rounded-full bg-[#F5DC9F]/15 text-[#F5DC9F] text-[10px] shrink-0">
              {{ sub.fxHint }}
            </span>
          </button>
        </div>
      </div>
    </div>
  </div>
</template>
