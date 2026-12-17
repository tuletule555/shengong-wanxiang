<script setup lang="ts">
import { legacySteps } from '@/engine/legacies';
import { computed, ref } from 'vue';
import { ChevronLeft, Lock, Search, X } from 'lucide-vue-next';
import { getSpriteUrl } from '@/data/assets';
import { MAP_LOCATIONS } from '@/data/map';
import { canUseHerbGarden } from '@/engine/palaceAccess';
import { isActiveConsort } from '@/engine/actionLimits';
import { useGameStore } from '@/stores/gameStore';
import type { MapLocation, MapSubLocation } from '@/types/game';

const store = useGameStore();
const pc = computed(() => store.isPcMode);
const roomPortrait = computed(() => {
  if (store.state.activeRoom === 'hospital') return 'wen';
  if (store.state.activeRoom === 'cining') return store.dowagerAlive ? 'dowager' : 'maid_qingdai';
  return 'maid_qingdai';
});
const roomName = computed(() => {
  if (store.state.activeRoom === 'hospital') return '太医院 · 御药房';
  if (store.state.activeRoom === 'cining') return '慈宁宫 · 佛堂';
  return store.state.activeRoom === 'blackmarket' ? '京城鬼市 · 旧货铺' : '内务府 · 采办司';
});
const shopCatFilter = ref('全部');

const zoneLocs = computed(() => MAP_LOCATIONS.filter((l) => l.zone === store.state.mapZone));
const currentLoc = computed<MapLocation>(
  () => MAP_LOCATIONS.find((l) => l.id === store.state.selectedLocId) || zoneLocs.value[0] || MAP_LOCATIONS[0]
);
const outerPass = computed(() => store.hasSafeOuterPass());

const visits = computed(() => legacySteps(store.state).filter(step => step.due && step.place.id === currentLoc.value.id));
const selectedSubIdx = computed(() => store.state.selectedSubIdx);
const selectedSub = computed(() => selectedSubIdx.value === null ? null : currentLoc.value.subs[selectedSubIdx.value]);
const subActionLabels: Record<MapSubLocation['kind'], string> = {
  yangxin: '递牌求见（需通传）',
  outer_hub: '进入坊市交互',
  room: '进入专属场景',
  encounter: '前往探索偶遇（1点）'
};

function backToPrimary() {
  store.sfx('click');
  store.state.mapLevel = 1;
  store.state.selectedSubIdx = null;
}

function switchZone(zone: 'inner' | 'outer') {
  store.sfx('click');
  store.selectMapZone(zone);
}

function selectPrimaryLoc(loc: MapLocation) {
  store.sfx('click');
  if (loc.zone === 'outer' && !outerPass.value.ok) {
    store.openSheet('palace_exit', { targetLocId: loc.id, returnToMap: true });
    return;
  }
  store.state.selectedLocId = loc.id;
  store.state.selectedSubIdx = null;
  store.state.mapLevel = 2;
}

function enterSubLocation(sub: MapSubLocation, idx: number) {
  store.state.selectedSubIdx = idx;
  const loc = currentLoc.value;
  if (loc.zone === 'outer' && !outerPass.value.ok) {
    store.openSheet('palace_exit', { targetLocId: loc.id, returnToMap: true, subIndex: idx });
    return;
  }
  if (sub.kind !== 'encounter' && (store.tryGroupEncounter(loc.id, idx) || store.exploreCourt(loc.id, idx))) return;
  if (sub.kind === 'yangxin') {
    store.sfx('click');
    store.openSheet('yangxin_gate');
    return;
  }
  if (sub.kind === 'outer_hub') {
    store.sfx('click');
    store.openOuterGateOrQuarter(loc.id, sub.name, sub.action);
    return;
  }
  if (sub.kind === 'room') {
    store.sfx('click');
    if (sub.roomKey === 'wardrobe' || sub.roomKey === 'servants') return store.openSheet(sub.roomKey);
    if (sub.roomKey === 'herbs') {
      if (!canUseHerbGarden(store.state)) return store.showToast('晋升贵人后可在寝宫药圃采药。');
      return store.performDailyAction('garden_herb', { health: 2, silver: 35 }, '药圃采药');
    }
    const rmKey = sub.roomKey || loc.room || (loc.id === 'loc_home' ? 'chamber' : loc.id.replace('loc_', ''));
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
  store.triggerDynamicLocEncounter(loc, sub, sub.visitor);
}

const LOC_THEATER_POOLS: Record<string, string[]> = {
  loc_garden: ['garden_hua', 'moon_feast', 'snow_plum'],
  loc_dowager: ['cining_tea'],
  loc_hospital: ['hospital_rain'],
  loc_eunuch: ['eunuch_auction'],
  loc_queen: ['queen_audience'],
  loc_concubines: ['garden_hua', 'snow_plum'],
  loc_observatory: ['master_stars'],
  loc_prison: ['cold_palace'],
  loc_blackmarket: ['eunuch_auction', 'lantern_night'],
  loc_teahouse: ['actor_opera', 'lantern_night'],
  loc_academy: ['minister_meet'],
  loc_villa: ['prince_villa']
};

function blindExploreLoc() {
  const loc = currentLoc.value;
  if (loc.zone === 'outer' && !outerPass.value.ok) {
    store.openSheet('palace_exit', { targetLocId: loc.id, returnToMap: true });
    return;
  }
  if (loc.id === 'loc_emperor') return store.openSheet('yangxin_gate');
  if (!store.consumeAp(1)) return;
  if (store.discoverHiddenEnding(loc.id) || store.tryGroupEncounter(loc.id, undefined, true) || store.exploreCourt(loc.id)) return;
  const rawPool = LOC_THEATER_POOLS[loc.id] || (loc.theater ? [loc.theater] : []);
  const pool = rawPool.filter((key) => store.canTriggerTheater(key));
  if (pool.length && Math.random() < 0.5) {
    const pick = pool[Math.floor(Math.random() * pool.length)];
    store.triggerTheater(pick);
  } else {
    store.triggerDynamicLocEncounter(loc, null, undefined, true);
  }
}

// --- Room 子页面（太医院 4 太医 / 慈宁佛堂 / 内务府采办司） ---
const shopCategories = ['全部', '调香养颜', '医理子嗣', '毒药秘药', '解药急救', '礼品教具', '做局嫁祸', '情报出宫', '绝版终局'];
const filteredShopItems = computed(() =>
  store.state.items.filter((it) => (shopCatFilter.value === '全部' || it.cat === shopCatFilter.value) &&
    (store.state.activeRoom === 'blackmarket' || it.cat !== '绝版终局'))
);

function hospitalAction(doctor: 'wen' | 'zhang' | 'lin' | 'chen') {
  if (doctor === 'wen') {
    store.sfx('click');
    store.openSheet('npc_detail', { npcId: 'wen' });
    return;
  }
  if (doctor === 'zhang') {
    if (!store.startTimedAction('imperial-physician', 1)) return;
    if (store.state.pregnancy.active && store.state.pregnancy.isAffair && !store.state.pregnancy.empCoverOk) {
      store.applyPcFx({ health: 4 });
      return store.showToast('张院正暂开一剂温养方。脉案日期仍需你自行料理。');
    }
    if (store.state.pregnancy.active) {
      store.state.pregnancy.discovered = true;
      store.state.pregnancy.protected = true;
      store.applyPcFx({ health: 6 });
      store.sfx('reward');
      store.showToast('张院正权威诊脉并开具官方保胎医案，护胎稳固（体质+60）！');
    } else {
      store.applyPcFx({ health: 8, mood: 4 });
      store.sfx('reward');
      store.showToast('张院正为你调理平安脉并开具温补方（体质+80 · 心境+40）');
    }
    return;
  }
  if (doctor === 'lin') {
    if (store.state.pc.cunning < 450 || store.state.pc.suspicion >= 700) {
      return store.showToast('林太医不肯担这桩风险。须有 450 心计，且御前忌惮低于 700。');
    }
    if (store.state.pc.silver < 60) return store.showToast('银两不足（林太医伪造脉案需 60 两）');
    if (store.state.pregnancy.active && store.state.pregnancy.isAffair && store.state.pregnancy.empCoverOk) {
      return store.showToast('此胎的脉案已遮掩。');
    }
    if (!store.startTimedAction('lin-physician', 3)) return;
    store.state.pc.silver -= 60;
    if (store.state.pregnancy.active && store.state.pregnancy.isAffair) {
      store.state.pregnancy.empCoverOk = true;
      store.state.affair.risk = Math.max(0, store.state.affair.risk - 25);
      store.sfx('reward');
      store.showToast('林太医收银 60 两，巧妙篡改了孕脉日期记录，私通暗孕月份破绽已遮掩！');
    } else {
      store.applyPcFx({ cunning: 3, suspicion: -6 });
      store.sfx('reward');
      store.showToast('林太医收银 60 两为你开具病假休养医案，顺利避过一轮风波（忌惮-60）');
    }
    return;
  }
  // chen
  if (store.state.pc.suspicion >= 650) return store.showToast('近来有人盯着药房，陈药童不肯收银。');
  if (store.state.pc.silver < 25) return store.showToast('银两不足（打探各宫抓药情报需 25 两）');
  const hidden = store.state.npcs.find((npc) => isActiveConsort(store.state, npc) && !npc.dirtHeld);
  if (!store.startTimedAction('medical-intel', 3)) return;
  store.state.pc.silver -= 25;
  for (const n of store.state.npcs) {
    if (n.id === 'emperor' || isActiveConsort(store.state, n)) {
      store.state.storyHistory['pulse-' + n.id] = { turn: store.currentTurn(), result: 'checked' };
    }
  }
  store.addChronicle('陈药童递来脉案摘记。今旬可在群芳对照气色与脉象。', '太医院抄档');
  if (hidden && Math.random() < 0.6) {
    hidden.dirtHeld = true;
    store.applyPcFx({ cunning: 2 });
    store.sfx('reward');
    store.showToast(`陈药童悄声递来抓药单！你握住了「${hidden.name}」的隐秘把柄！`);
  } else {
    store.showToast('未得新把柄。今旬可在群芳对照脉象与气色。');
  }
}

function ciningAction(kind: 'pray' | 'sutra' | 'dowager') {
  if (kind === 'dowager') {
    if(!store.dowagerAlive)return store.showToast('慈宁宫已无主位，今日只开佛堂供奉。');
    store.sfx('click');
    store.openSheet('npc_detail', { npcId: 'dowager' });
    return;
  }
  if (!store.startTimedAction(kind === 'pray' ? 'cining-pray' : 'cining-sutra', 3)) return;
  const dw = store.dowagerAlive ? store.state.npcs.find((n) => n.id === 'dowager') : undefined;
  if (kind === 'pray') {
    if (dw) dw.bond = Math.min(1000, dw.bond + 12);
    if (store.state.month >= 10 && dw && dw.bond >= 650) {
      store.state.storyHistory[`cining-vow-${store.state.year}`] = { result: 'prayer', turn: store.currentTurn() };
    }
    store.applyPcFx({ mood: 5, maskCrack: -3, prestige: 1 });
    store.sfx('reward');
    store.showToast(dw ? '在慈宁佛堂焚香祈福，太后颇感欣慰（太后好感提升 · 破绽-3）' : '佛堂无人召见。你静坐焚香，心绪稍宁（心境提升 · 破绽-3）。');
  } else {
    const it = store.state.items.find((x) => x.id === 'gift_sutra');
    if (it) it.qty++;
    if (dw) dw.bond = Math.min(1000, dw.bond + 8);
    store.applyPcFx({ talent: 3, mood: 5 });
    store.sfx('reward');
    store.showToast('静心抄完一卷「手抄佛经」（已收入行囊' + (dw ? '，太后好感提升' : '') + '）');
  }
}
</script>

<template>
  <div v-if="store.state.tab === 'room'" class="room-view">
    <header class="room-heading shrink-0">
      <button class="map-control justify-self-start" @click="store.setTab('map')">
        <ChevronLeft class="w-4 h-4" />返回舆图
      </button>
      <h2 class="font-serif-cn font-bold text-sm text-center">{{ roomName }}</h2>
    </header>
    <div class="room-stage">
      <div class="room-portrait">
        <img :src="getSpriteUrl(roomPortrait)" alt="" />
      </div>
      <div class="room-actions ink-card-strong rounded-3xl p-3.5 thin-scroll">
    <section v-if="store.state.activeRoom === 'hospital' && store.patients().length" class="mb-3 rounded-2xl ink-card-strong p-3 space-y-2 text-xs">
      <div class="font-bold text-[#F5DC9F]">太医院 · 病讯与复诊</div>
      <button v-for="patient in store.patients()" :key="patient.id" class="w-full rounded-full cream-card py-2"
        @click="store.treatIllness(patient.id)">{{ patient.name }} · {{ patient.condition }} · 诊治（1 AP · 40两）</button>
    </section>
    <section v-if="store.state.activeRoom === 'hospital' && store.state.lifeCycle?.plot?.status === 'active'" class="mb-3 rounded-2xl ink-card-strong p-3 space-y-2 text-xs">
      <button class="w-full py-2 rounded-full cream-card" @click="store.answerMortalPlot('record')">保全原始脉案（1 AP）</button>
    </section>
    <!-- 太医院四位医官 -->
    <div v-if="store.state.activeRoom === 'hospital' && store.state.playerPoison" class="p-2 mb-2 rounded-xl ink-card-strong text-xs">
      <button class="w-full py-1.5 rounded-full cream-card font-bold" @click="store.treatPoisonAtHospital()">请太医院验看突发病症</button>
    </div>
    <div v-if="store.state.activeRoom === 'hospital'" class="grid grid-cols-1 @sm:grid-cols-2 gap-2 text-xs">
      <div class="rounded-2xl bg-white/10 border border-white/15 p-3 space-y-2">
        <div class="flex items-center gap-3">
          <div>
            <div class="font-serif-cn font-bold text-sm text-[#F5DC9F]">{{ store.worldText('温叙白 · 太医院院判') }}</div>
            <div class="text-[11px] opacity-80">把脉护胎、私授医理、高好感每月赠补药</div>
          </div>
        </div>
        <button class="w-full py-2 rounded-full cream-card font-bold" @click="hospitalAction('wen')">
          {{ store.worldText('拜会温叙白') }}
        </button>
      </div>

      <div class="rounded-2xl bg-white/10 border border-white/15 p-3 space-y-2">
        <div class="font-serif-cn font-bold text-sm text-[#F5DC9F]">张院正 · 太医院首脑</div>
        <div class="text-[11px] opacity-80">权威诊脉、开具官方保胎/重病休养医案，稳固胎象与体质。</div>
        <button class="w-full py-2 rounded-full cream-card font-bold" @click="hospitalAction('zhang')">
          请张院正权威诊脉 (-1 AP)
        </button>
        <button class="text-[11px] underline underline-offset-2" @click="store.speakWithSupportingCharacter('doctor_zhang')">请其回话</button>
        <button v-if="store.lifeEpisode('doctor_zhang')" class="ml-3 text-[11px] underline underline-offset-2" @click="store.openLifeEpisode('doctor_zhang')">{{ store.lifeEpisode('doctor_zhang') }}（1 AP）</button>
      </div>

      <div class="rounded-2xl bg-white/10 border border-white/15 p-3 space-y-2">
        <div class="font-serif-cn font-bold text-sm text-[#F5DC9F]">林太医 · 圆滑医官</div>
        <div class="text-[11px] opacity-80">耗银 60 两可伪造孕脉日期，专用于遮掩私通暗孕月份破绽或开具病假医案。</div>
        <button class="w-full py-2 rounded-full cream-card font-bold" @click="hospitalAction('lin')">
          密托林太医做局改脉案 (-1 AP · 60两)
        </button>
        <button class="text-[11px] underline underline-offset-2" @click="store.speakWithSupportingCharacter('doctor_lin')">请其回话</button>
        <button v-if="store.lifeEpisode('doctor_lin')" class="ml-3 text-[11px] underline underline-offset-2" @click="store.openLifeEpisode('doctor_lin')">{{ store.lifeEpisode('doctor_lin') }}（1 AP）</button>
      </div>

      <div class="rounded-2xl bg-white/10 border border-white/15 p-3 space-y-2">
        <div class="font-serif-cn font-bold text-sm text-[#F5DC9F]">陈药童 · 抓药暗线</div>
        <div class="text-[11px] opacity-80">可查今旬帝妃脉象，回群芳与气色对照。另有机会查到把柄。</div>
        <button class="w-full py-2 rounded-full cream-card font-bold" @click="hospitalAction('chen')">
          打点陈药童探查药单 (-1 AP · 25两)
        </button>
        <button class="text-[11px] underline underline-offset-2" @click="store.speakWithSupportingCharacter('doctor_chen')">请其回话</button>
        <button v-if="store.lifeEpisode('doctor_chen')" class="ml-3 text-[11px] underline underline-offset-2" @click="store.openLifeEpisode('doctor_chen')">{{ store.lifeEpisode('doctor_chen') }}（1 AP）</button>
      </div>
    </div>

    <!-- 慈宁佛堂 -->
    <div v-else-if="store.state.activeRoom === 'cining'" class="grid grid-cols-1 @sm:grid-cols-2 gap-2 text-xs">
      <div v-if="store.dowagerAlive" class="rounded-2xl bg-white/10 border border-white/15 p-3 space-y-2">
        <div class="font-serif-cn font-bold text-sm text-[#F5DC9F]">向周太后请安</div>
        <div class="text-[11px] opacity-80">打开慈宁宫太后详情，敬献檀香佛经、拉拢懿旨或试探动向。</div>
        <button class="w-full py-2 rounded-full cream-card font-bold" @click="ciningAction('dowager')">
          拜见周太后
        </button>
      </div>
      <div v-if="store.dowagerAlive" class="rounded-2xl bg-[#B68938]/20 border border-[#F5DC9F]/35 p-3 space-y-2">
        <div class="font-serif-cn font-bold text-sm text-[#F5DC9F]">太后举荐 · 赐宠破冰</div>
        <div class="text-[11px] opacity-85">{{ store.dowagerRecommendBlock() || '太后好感已达 550，可顺势请太后在御前美言，直接无视养心殿门禁触发「太后赐宠」！' }}</div>
        <button
          class="w-full py-2 rounded-full cream-card font-bold disabled:opacity-45"
          :disabled="!!store.dowagerRecommendBlock() || store.state.ap < 1"
          @click="store.requestDowagerFavor()"
        >
          叩请太后美言赐宠 (-1 AP)
        </button>
      </div>
      <div class="rounded-2xl bg-white/10 border border-white/15 p-3 space-y-2">
        <div class="font-serif-cn font-bold text-sm text-[#F5DC9F]">焚香礼佛祈福</div>
        <div class="text-[11px] opacity-80">静坐焚香，修养心绪，降低破绽。{{ store.dowagerAlive ? '太后在世时也会记下这份虔敬。' : '太后已故，佛堂由留守宫人照管，无人召见。' }}</div>
        <button class="w-full py-2 rounded-full cream-card font-bold" @click="ciningAction('pray')">
          焚香祈福 (-1 AP)
        </button>
      </div>
      <div class="rounded-2xl bg-white/10 border border-white/15 p-3 space-y-2">
        <div class="font-serif-cn font-bold text-sm text-[#F5DC9F]">静心手抄佛经</div>
        <div class="text-[11px] opacity-80">免费制得「手抄佛经」×1，并提升才艺。{{ store.dowagerAlive ? '太后略增好感。' : '' }}</div>
        <button class="w-full py-2 rounded-full cream-card font-bold" @click="ciningAction('sutra')">
          抄经留卷 (-1 AP)
        </button>
      </div>
    </div>

    <!-- 内务府采办司（全 60 件写实道具商店） -->
    <div v-else class="space-y-3 text-xs">
      <div v-if="store.state.activeRoom !== 'blackmarket'" class="rounded-2xl bg-[#B68938]/20 border border-[#F5DC9F]/35 p-3 space-y-2">
        <div class="flex items-center justify-between gap-2">
          <span class="font-serif-cn font-bold text-sm text-[#F5DC9F]">打点敬事房 · 挪绿头牌</span>
          <span v-if="store.state.consort.frontRowTablet || store.state.consort.bribed" class="text-[10.5px] text-[#7CE3CC] font-bold">本旬已打点</span>
          <span v-else class="text-[10px] px-2 py-0.5 rounded-full bg-white/15 text-[#F5DC9F]">
            {{ store.isFirstConsortPending() ? '新人破冰 · 50 两' : '高位/暗桩专属 · 80 两' }}
          </span>
        </div>
        <div class="text-[11px] opacity-85">
          {{ store.frontRowTabletBlock() || (store.isFirstConsortPending()
            ? '首次承宠前花 50 两银子或赠 1 件亲绣香囊 / 江南胭脂匣，可将绿头牌挪到头排，下旬翻牌机会大涨。'
            : '首次承宠后须晋至贵人及以上或有暗桩引荐，耗银 80 两打点总管递牌在前。') }}
        </div>
        <div v-if="store.isFirstConsortPending()" class="grid grid-cols-3 gap-1.5">
          <button class="py-1.5 rounded-full cream-card font-bold text-[11px] disabled:opacity-45" :disabled="!!store.frontRowTabletBlock() || store.state.pc.silver < 50" @click="store.moveTabletFrontRow('silver')">50 两挪牌</button>
          <button class="py-1.5 rounded-full bg-white/15 font-bold text-[11px] disabled:opacity-45" :disabled="!!store.frontRowTabletBlock() || !(store.state.items.find((i) => i.id === 'gift_sachet')?.qty)" @click="store.moveTabletFrontRow('gift_sachet')">赠亲绣香囊</button>
          <button class="py-1.5 rounded-full bg-white/15 font-bold text-[11px] disabled:opacity-45" :disabled="!!store.frontRowTabletBlock() || !(store.state.items.find((i) => i.id === 'beauty_rouge_box')?.qty)" @click="store.moveTabletFrontRow('beauty_rouge_box')">赠胭脂匣</button>
        </div>
        <button
          v-else
          class="w-full py-1.5 rounded-full cream-card font-bold text-[11px] disabled:opacity-45"
          :disabled="!!store.frontRowTabletBlock() || store.state.pc.silver < 80"
          @click="store.moveTabletFrontRow('silver')"
        >
          {{ store.state.consort.bribed ? '已递牌待下旬' : '打点敬事房（80 两）' }}
        </button>
      </div>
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
      <div class="grid grid-cols-1 @sm:grid-cols-2 gap-2">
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
    </div>
  </div>

  <div v-else-if="store.state.mapLevel === 1" class="map-view">
    <header class="map-heading flex items-center justify-between gap-2 shrink-0">
      <div class="flex flex-wrap items-center gap-1.5">
        <button
          class="map-zone"
          :class="store.state.mapZone === 'inner' ? 'cream-card' : 'ink-card-strong'"
          :aria-pressed="store.state.mapZone === 'inner'"
          @click="switchZone('inner')"
        >
          皇城内廷（10处）
        </button>
        <button
          class="map-zone flex items-center gap-1"
          :class="store.state.mapZone === 'outer' ? 'cream-card' : 'ink-card-strong'"
          :aria-pressed="store.state.mapZone === 'outer'"
          @click="switchZone('outer')"
        >
          <Lock v-if="!outerPass.ok" class="w-3 h-3 text-[#DFC793]" />
          京城外城四坊（4处）
        </button>
      </div>
      <span v-if="pc" class="min-w-0 truncate px-3 py-1 rounded-full ink-card text-[11px] text-[#F5DC9F]">
        风声：{{ store.state.xunRumor || '点击宫殿或坊市，进入二级舆图' }}
      </span>
    </header>
    <div class="map-pins">
      <button
        v-for="loc in zoneLocs"
        :key="loc.id"
        class="map-pin group"
        :style="{ '--pin-x': loc.x + '%', top: loc.y + '%' }"
        @click="selectPrimaryLoc(loc)"
      >
        <span class="map-pin-label ink-card-strong group-hover:bg-[#FBF4E4] group-hover:text-[#1E423A]">
          {{ loc.name.split(' · ')[0] }}
          <span v-if="store.isEmperorPublicHintActive() && store.state.consort.emperorPublicLoc === loc.id" class="ml-1 px-1.5 py-0.5 rounded-full bg-[#F5DC9F] text-[#1E423A] text-[10px] font-bold">御驾</span>
        </span>
        <span class="map-pin-dot" aria-hidden="true"></span>
      </button>
    </div>
  </div>

  <div v-else class="map-view map-view--secondary">
    <header class="map-heading flex items-center justify-between gap-1.5 shrink-0">
      <button class="map-control" @click="backToPrimary">
        <ChevronLeft class="w-4 h-4" />返回大舆图
      </button>
      <h2 class="min-w-0 text-center truncate px-2.5 py-1 rounded-full ink-card-strong font-serif-cn text-xs font-bold text-[#F5DC9F]">
        {{ currentLoc.name }} · 二级舆图
      </h2>
      <button class="map-control" @click="blindExploreLoc">
        <Search class="w-3.5 h-3.5 text-[#7CE3CC]" />盲探
      </button>
    </header>

    <button
      v-if="store.isEmperorPublicHintActive() && store.state.consort.emperorPublicLoc === currentLoc.id && !store.publicEncounterBlock(currentLoc.id)"
      class="mx-auto px-4 py-2 rounded-full bg-[#F5DC9F] text-[#1E423A] font-bold text-xs shrink-0 relative z-10 shadow-md"
      @click="store.attemptPublicEncounter(currentLoc.id)"
    >
      ✨ 蹲点偶遇破冰 · {{ store.getEmperorPublicSpot().scene }}（1 AP · 胜算 {{ store.calcPublicEncounterRate(currentLoc.id) }}%{{ store.findPublicEncounterRival(currentLoc.id) ? ' · 遇新人抢镜' : '' }}）
    </button>
    <button v-for="visit in visits" :key="visit.key" class="mx-auto px-4 py-2 rounded-full cream-card font-bold text-xs shrink-0 relative z-10"
      @click="store.visitLegacy(visit.key)">赴约 · {{ visit.chapter.title }}（1点）</button>
    <div class="map-pins">
      <button
        v-for="(sub, index) in currentLoc.subs"
        :key="sub.name"
        class="map-pin map-pin--secondary"
        :aria-label="sub.name"
        :style="{ '--pin-x': sub.x + '%', top: sub.y + '%' }"
        :aria-pressed="store.state.selectedSubIdx === index"
        @click="store.sfx('click'); store.state.selectedSubIdx = index"
      >
        <span class="map-pin-label map-pin-label--secondary" :class="store.state.selectedSubIdx === index ? 'cream-card font-bold' : 'ink-card-strong'">
          {{ sub.name }}
        </span>
        <span class="map-pin-dot" :class="{ 'map-pin-dot--active': store.state.selectedSubIdx === index }" aria-hidden="true"></span>
      </button>
    </div>

    <div v-if="selectedSub && selectedSubIdx !== null" class="map-detail anim-sheet">
      <div class="ink-card-strong rounded-3xl p-3.5 space-y-2.5">
        <div class="flex items-start justify-between gap-2">
          <div class="min-w-0">
            <div class="text-[10.5px] text-[#F5DC9F]">{{ currentLoc.name }}</div>
            <h3 class="font-serif-cn font-bold text-base mt-0.5">{{ selectedSub.name }}</h3>
            <p class="text-xs opacity-85 mt-0.5">{{ selectedSub.desc }}</p>
          </div>
          <button
            class="w-7 h-7 rounded-full bg-white/15 flex items-center justify-center shrink-0"
            aria-label="关闭地点详情"
            @click="store.sfx('click'); store.state.selectedSubIdx = null"
          >
            <X class="w-3.5 h-3.5" />
          </button>
        </div>
        <div class="grid grid-cols-2 gap-2">
          <button class="py-2.5 rounded-full bg-white/15 hover:bg-white/20 text-xs font-semibold" @click="blindExploreLoc">暗格盲探（1点）</button>
          <button class="py-2.5 rounded-full cream-card text-xs font-bold" @click="enterSubLocation(selectedSub, selectedSubIdx)">
            {{ subActionLabels[selectedSub.kind] }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.room-view {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  width: min(100%, 1024px);
  margin-inline: auto;
  padding: 0 14px 12px;
}
.room-heading {
  display: grid;
  grid-template-columns: 1fr auto 1fr;
  align-items: center;
  gap: 6px;
  padding: 8px 0;
}
.room-stage {
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  flex: 1;
  min-height: 0;
  position: relative;
  overflow: hidden;
}
.room-portrait {
  position: absolute;
  inset: 0;
  display: flex;
  justify-content: center;
  pointer-events: none;
}
.room-portrait img {
  width: 100%;
  height: 88%;
  max-height: 580px;
  object-fit: contain;
  object-position: top;
  filter: drop-shadow(0 14px 28px rgb(0 0 0 / 55%));
}
.room-actions {
  position: relative;
  max-height: 56%;
  overflow: auto;
}
body.is-pc .room-stage {
  display: grid;
  grid-template-columns: 5fr 7fr;
  align-items: center;
  gap: 20px;
}
body.is-pc .room-portrait {
  position: relative;
  align-self: stretch;
  min-width: 0;
  min-height: 0;
  align-items: flex-end;
}
body.is-pc .room-portrait img {
  height: 96%;
  max-height: 680px;
  object-position: bottom;
}
body.is-pc .room-actions { max-height: 100%; }
.map-view {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  position: relative;
}
.map-heading {
  padding: 10px 14px 6px;
  position: relative;
  z-index: 2;
}
.map-zone {
  padding: 6px 12px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 700;
  white-space: nowrap;
}
.map-control {
  display: flex;
  align-items: center;
  gap: 4px;
  flex: none;
  padding: 6px 10px;
  border-radius: 999px;
  background: var(--ink-glass-strong);
  border: 1px solid var(--ink-border);
  backdrop-filter: blur(16px);
  font-size: 12px;
  white-space: nowrap;
}
.map-pins {
  flex: 1;
  min-height: 0;
  position: relative;
}
.map-pin {
  position: absolute;
  left: clamp(32px, var(--pin-x), calc(100% - 32px));
  transform: translate(-50%, -50%);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  white-space: nowrap;
  transition: scale 150ms ease;
}
.map-view--secondary .map-detail {
  position: absolute;
  bottom: 0;
  inset-inline: 0;
}
.map-pin--secondary {
  transform: translate(-50%, calc(-100% + 5px));
}
.map-pin:hover, .map-pin:focus-visible {
  scale: 1.06;
  z-index: 1;
}
.map-pin-label {
  padding: 4px 12px;
  border-radius: 999px;
  font: 12px / 18px var(--font-serif);
  box-shadow: 0 4px 14px rgb(0 0 0 / 24%);
}
.map-pin-label--secondary {
  padding-block: 6px;
}
.map-pin-dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: #7ce3cc;
  box-shadow: 0 0 0 4px rgb(124 227 204 / 25%);
  pointer-events: none;
}
.map-pin-dot--active {
  background: #f5dc9f;
  box-shadow: 0 0 0 4px rgb(245 220 159 / 25%);
}
.map-detail {
  width: min(100%, 512px);
  padding: 0 14px 12px;
  margin-inline: auto;
  position: relative;
  z-index: 2;
}
@container (max-width: 420px) {
  .map-pin-label { padding-inline: 8px; font-size: 11px; }
}
@media (max-height: 560px) {
  .map-pin { gap: 2px; }
  .map-pin-label { padding-block: 1px; }
  .map-pin--secondary { transform: translate(-50%, calc(-100% + 3px)); }
  .map-pin-dot { width: 6px; height: 6px; box-shadow: 0 0 0 3px rgb(124 227 204 / 25%); }
  .map-detail { padding-bottom: 4px; }
}
</style>
