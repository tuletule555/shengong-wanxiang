<script setup lang="ts">
import { computed, ref } from 'vue';
import { X } from 'lucide-vue-next';
import { getBgUrl, getHeadUrl, getSpriteUrl } from '@/data/assets';
import { MAP_LOCATIONS } from '@/data/map';
import { empressSelectionBlock, hasCourtAlly } from '@/engine/palaceAccess';
import { useGameStore } from '@/stores/gameStore';

const store = useGameStore();
const sheet = computed(() => store.activeSheet!);
const selectionBlock = computed(() => empressSelectionBlock(store.state));
const courtAlly = computed(() => hasCourtAlly(store.state));

// --- 养心殿通传门禁 ---
const yangxinRate = computed(() => store.calcYangxinPassRate(0));
const soupRate = computed(() => store.calcYangxinPassRate(14));

function bribeYangxin() {
  if (store.state.consort.yangxinBribed) return store.showToast('本旬已打点过御前总管');
  if (store.state.pc.silver < 50) return store.showToast('打点御前总管需银 50 两');
  store.state.pc.silver -= 50;
  store.state.consort.yangxinBribed = true;
  store.sfx('click');
  store.showToast('已打点养心殿总管太监（本旬通传率 +30%）');
}

function tryEnterYangxin(withSoup = false) {
  if (withSoup && store.state.pc.silver < 35) return store.showToast('备御膳参汤需银 35 两');
  if (!store.consumeAp(1)) return;
  if (withSoup) store.state.pc.silver -= 35;
  const rate = withSoup ? soupRate.value : yangxinRate.value;
  if (Math.random() * 100 < rate) {
    store.closeSheet();
    store.triggerTheater('emperor_tea');
  } else {
    store.applyPcFx({ mood: -4 });
    store.sfx('warn');
    store.showToast(`养心殿前候驾未得通传（本次成功率 ${rate}%），只得先行回宫`);
  }
}

// --- 出宫门禁 ---
const dowagerNpc = computed(() => store.state.npcs.find((n) => n.id === 'dowager'));
const canAskEdict = computed(() => store.state.pc.rankIdx >= 4 || (dowagerNpc.value?.bond || 0) >= 65);
const sneakRate = computed(() => Math.min(88, 34 + Math.round(store.state.pc.cunning * 0.45)));

function requestOuterPass(method: 'edict' | 'bribe' | 'sneak') {
  const targetLocId = sheet.value.props?.targetLocId || 'loc_blackmarket';
  if (method === 'edict') {
    if (!canAskEdict.value) return store.showToast('须位分≥妃 或 太后好感≥65 方可请领省亲牌');
    store.state.outerPass = { grantedXunKey: store.getCurXunKey(), method: '奉慈宁/中宫省亲牌本旬合规出宫' };
    store.sfx('reward');
    store.showToast('已请得本旬省亲腰牌！');
    store.openSheet('outer_quarter', { locId: targetLocId, passReason: store.state.outerPass.method });
  } else if (method === 'bribe') {
    if (store.state.pc.silver < 50) return store.showToast('贿赂守门侍卫需银 50 两');
    store.state.pc.silver -= 50;
    store.state.outerPass = { grantedXunKey: store.getCurXunKey(), method: '贿赂西华门管事本旬私放' };
    store.sfx('click');
    store.showToast('花银 50 两买通西华门守卫，本旬可暗出外城！');
    store.openSheet('outer_quarter', { locId: targetLocId, passReason: store.state.outerPass.method });
  } else {
    if (!store.consumeAp(1)) return;
    if (Math.random() * 100 < sneakRate.value) {
      store.state.outerPass = { grantedXunKey: store.getCurXunKey(), method: '乔装偷溜出宫（切勿久留）' };
      store.sfx('reward');
      store.showToast('乔装混过宫门盘查，悄然溜出外城！');
      store.openSheet('outer_quarter', { locId: targetLocId, passReason: store.state.outerPass.method });
    } else {
      store.applyPcFx({ suspicion: 10 });
      store.addMaskCrack(10, '夜潜出宫险被巡防撞破');
      store.sfx('warn');
      store.showToast('潜出险遭侍卫撞破，匆忙折返（忌惮+10 · 破绽+10）');
    }
  }
}

// --- 京城外城四坊枢纽 ---
const outerLoc = computed(() => MAP_LOCATIONS.find((l) => l.id === sheet.value.props?.locId) || MAP_LOCATIONS[10]);

function outerHubAction(kind: string) {
  if (!store.hasSafeOuterPass().ok) return store.openSheet('palace_exit', { targetLocId: outerLoc.value.id });
  if (kind === 'casino') return store.openSheet('casino');
  if (kind === 'brothel') return store.openSheet('brothel');
  if (kind === 'shop_rare') {
    store.closeSheet();
    store.state.activeRoom = 'eunuch';
    store.state.tab = 'room';
    store.syncBgForTab('room');
    return;
  }
  if (!store.consumeAp(1)) return;
  if (kind === 'pawn') {
    store.applyPcFx({ silver: 160, prestige: -2 });
    store.sfx('reward');
    store.showToast('在匿名当铺典当旧藏，急筹现银 +160 两！');
  } else if (kind === 'actor') {
    const a = store.state.npcs.find((n) => n.id === 'rom_actor');
    if (a) { a.unlocked = true; a.bond = Math.min(100, a.bond + 10); }
    store.applyPcFx({ cunning: 4, mood: 5 });
    store.sfx('reward');
    store.showToast('拜访梨园魁首柳惊鸿，习易容妙术（柳惊鸿羁绊+10 · 心计+4）');
  } else if (kind === 'sponsor_scholars') {
    if (store.state.pc.silver < 80) {
      store.state.ap = Math.min(store.state.maxAp, store.state.ap + 1);
      return store.showToast('资助寒门学子需银 80 两');
    }
    store.state.pc.silver -= 80;
    const m = store.state.npcs.find((n) => n.id === 'rom_minister');
    if (m) { m.unlocked = true; m.bond = Math.min(100, m.bond + 12); }
    store.applyPcFx({ popularity: 12, prestige: 6 });
    store.sfx('reward');
    store.showToast('匿名资助青云书院寒门举子，民望+12、裴清晏羁绊+12！');
  } else if (kind === 'villa_audit') {
    store.state.estate.auditRisk = Math.max(0, store.state.estate.auditRisk - 22);
    store.applyPcFx({ silver: 90, cunning: 4 });
    store.sfx('reward');
    store.showToast('亲赴城郊别院抹平暗账痕印（查账风险-22% · 提现 90两）');
  } else if (kind === 'villa_prince') {
    store.closeSheet();
    store.triggerTheater('prince_villa');
  }
}

// --- 醉月画舫 ---
const brothelRivals = computed(() => store.state.npcs.filter((n) => n.group === 'harem' && n.unlocked));
function brothelAction(act: 'dirt' | 'wash' | 'rumor', rivalId?: string) {
  if (!store.hasSafeOuterPass().ok) return store.openSheet('palace_exit', { targetLocId: 'loc_blackmarket' });
  if (act === 'dirt') {
    if (store.state.pc.silver < 90) return store.showToast('套取实锤把柄需银 90 两');
    store.state.pc.silver -= 90;
    const target = store.state.npcs.find((n) => n.id === rivalId) || brothelRivals.value.find((n) => !n.dirtHeld);
    if (target) {
      target.dirtHeld = true;
      store.applyPcFx({ cunning: 5 });
      store.sfx('reward');
      store.showToast(`在醉月画舫重金买到「${target.name}」的实锤把柄！`);
    } else {
      store.applyPcFx({ cunning: 6 });
      store.sfx('reward');
      store.showToast('听得诸多前朝秘辛，心计+6');
    }
  } else if (act === 'wash') {
    if (store.state.pc.silver < 110) return store.showToast('花银洗白疑心需 110 两');
    store.state.pc.silver -= 110;
    store.applyPcFx({ suspicion: -14, maskCrack: -10 });
    store.sfx('reward');
    store.showToast('买通三教九流平息不利传言，忌惮-14、破绽-10！');
  } else {
    if (store.state.pc.silver < 70) return store.showToast('编排政敌风流谣言需银 70 两');
    store.state.pc.silver -= 70;
    const foe = brothelRivals.value[0];
    store.state.rumors.unshift({
      id: `r_${Date.now()}`,
      target: foe?.name || '政敌',
      content: '画舫暗传其母族私占盐引、苛待下人',
      spread: 66,
      cred: 70
    });
    store.applyPcFx({ prestige: 4, cunning: 4 });
    store.sfx('reward');
    store.showToast('画舫流言迅速发酵，政敌声誉受损！');
  }
}

// --- 滑胎栽赃定罪 ---
const frameTargetId = ref('hua');
const frameSuspects = computed(() => store.state.npcs.filter((n) => n.group === 'harem' && n.unlocked));
const frameProp = computed(() => store.state.items.find((it) => it.cat === '做局嫁祸' && it.qty > 0));
const frameRate = computed(() => store.calcFrameRate(frameProp.value?.id));

function confirmMiscarriageFrame() {
  const target = store.state.npcs.find((n) => n.id === frameTargetId.value);
  if (!target) return store.closeSheet();
  if (frameProp.value && frameProp.value.qty > 0) frameProp.value.qty--;
  const pois = sheet.value.props?.poison;
  const hitReal = pois && pois.culpritId === target.id;
  const win = hitReal || Math.random() * 100 < frameRate.value;
  store.closeSheet();
  if (win) {
    target.hostility = 100;
    target.bond = 0;
    store.applyPcFx({ favor: 14, prestige: 12, suspicion: -8 });
    store.addChronicle(`滑胎惨案御前定罪，天子震怒重惩「${target.name}」并下旨慰藉翠微宫！`, '御前定罪');
    store.sfx('reward');
    store.showToast(`御前定罪成功！天子严惩「${target.name}」，对你愧疚加倍（圣宠+14 · 威望+12）`);
  } else {
    store.applyPcFx({ suspicion: 14, prestige: -6 });
    store.sfx('warn');
    store.showToast('证物尚缺说服力，反令御前生疑（忌惮+14）');
  }
}

// --- 立后大议 ---
const empressRace = computed(() => {
  const r = store.calcEmpressRace();
  const extra = sheet.value.props?.extraPts || 0;
  return {
    ...r,
    candidates: r.candidates
      .map((c) => (c.id === 'pc' ? { ...c, score: c.score + extra } : c))
      .sort((a, b) => b.score - a.score)
  };
});

// --- 固定年节大典 & 特殊奇遇视觉元数据 ---
const fixedEv = computed(() => store.activeFixedEvent);
const fixedVisual = computed(() =>
  fixedEv.value ? store.getEventVisualMeta(fixedEv.value.id, fixedEv.value.title, fixedEv.value.tag) : null
);
const specialEv = computed(() => store.activeSpecialEvent);
const specialVisual = computed(() =>
  specialEv.value ? store.getEventVisualMeta(specialEv.value.id, specialEv.value.title, specialEv.value.tag) : null
);
const enc = computed(() => store.activeEncounter);
const encNpc = computed(() => (enc.value ? store.state.npcs.find((n) => n.id === enc.value!.npcId) : null));
</script>

<template>
  <!-- 1. 养心殿通传门禁 -->
  <template v-if="sheet.name === 'yangxin_gate'">
    <div class="p-4 border-b border-[var(--sheet-border)] flex items-center justify-between">
      <span class="font-serif-cn font-bold text-base">养心殿前 · 御前通传门禁</span>
      <button class="p-1" @click="store.closeSheet()"><X class="w-4 h-4" /></button>
    </div>
    <div class="p-4 space-y-3 text-xs">
      <div class="parchment-subcard rounded-2xl p-3 space-y-1">
        <div class="font-bold">当前位分：{{ store.currentRank.name }} · 圣宠 {{ store.state.pc.favor }} · 忌惮 {{ store.state.pc.suspicion }}</div>
        <div class="sheet-muted">
          直接递牌通传成功率：<b class="sheet-jade">{{ yangxinRate }}%</b> ｜ 携参汤求见：<b class="sheet-gold">{{ soupRate }}%</b>
        </div>
      </div>
      <button class="w-full py-2.5 rounded-full bg-[#1E423A] text-[#FBF4E4] font-bold" @click="tryEnterYangxin(false)">
        递牌求见圣驾（通传率 {{ yangxinRate }}% · -1 AP）
      </button>
      <button class="w-full py-2.5 rounded-full bg-amber-700 text-white font-bold" @click="tryEnterYangxin(true)">
        亲捧御膳参汤候驾（35两 · 通传率 {{ soupRate }}% · -1 AP）
      </button>
      <button
        class="w-full py-2.5 rounded-full border border-[#1E423A]/35 font-bold"
        :class="store.state.consort.yangxinBribed ? 'opacity-50' : ''"
        @click="bribeYangxin"
      >
        {{ store.state.consort.yangxinBribed ? '本旬已打点总管 (+30%生效中)' : '暗中打点御前总管 50两（本旬通传 +30%）' }}
      </button>
    </div>
  </template>

  <!-- 2. 宫门出宫门禁 -->
  <template v-else-if="sheet.name === 'palace_exit'">
    <div class="p-4 border-b border-[var(--sheet-border)] flex items-center justify-between">
      <span class="font-serif-cn font-bold text-base">西华门宫禁 · 申请出宫通行</span>
      <button class="p-1" @click="store.closeSheet()"><X class="w-4 h-4" /></button>
    </div>
    <div class="p-4 space-y-2.5 text-xs">
      <div class="parchment-subcard rounded-2xl p-3 sheet-muted">
        紫禁宫禁森严，未持「出宫腰牌 / 梨园易容匣 / 皇城密道图」、非皇贵妃以上且未得陆沉舟放行时，须通过以下途径获准本旬出宫：
      </div>
      <button class="w-full py-2.5 rounded-full bg-[#1E423A] text-[#FBF4E4] font-bold" @click="requestOuterPass('edict')">
        请领省亲腰牌（需位分≥妃 或 太后好感≥65）
      </button>
      <button class="w-full py-2.5 rounded-full bg-amber-700 text-white font-bold" @click="requestOuterPass('bribe')">
        重银 50 两贿赂西华门管事私放
      </button>
      <button class="w-full py-2.5 rounded-full parchment-subcard font-bold" @click="requestOuterPass('sneak')">
        乔装宫人潜出西华门（心计检定 {{ sneakRate }}% · -1 AP）
      </button>
    </div>
  </template>

  <!-- 3. 京城外城四坊枢纽 -->
  <template v-else-if="sheet.name === 'outer_quarter'">
    <div class="p-4 border-b border-[var(--sheet-border)] flex items-center justify-between">
      <span class="font-serif-cn font-bold text-base">{{ outerLoc.name }} · 外城暗线枢纽</span>
      <button class="p-1" @click="store.closeSheet()"><X class="w-4 h-4" /></button>
    </div>
    <div class="p-4 space-y-2.5 overflow-y-auto thin-scroll text-xs">
      <div class="parchment-subcard rounded-2xl p-3">
        <div class="font-bold sheet-jade">{{ sheet.props?.passReason || '已安然出宫' }}</div>
        <div class="sheet-muted mt-0.5">{{ outerLoc.rumor }}</div>
      </div>
      <div class="grid grid-cols-1 @sm:grid-cols-2 gap-2">
        <button class="py-2.5 px-3 rounded-2xl bg-[#1E423A] text-[#FBF4E4] font-bold" @click="outerHubAction('shop_rare')">
          绝版黑市孤品采买（虎符/圣旨/密道）
        </button>
        <button class="py-2.5 px-3 rounded-2xl bg-[#8E2A2A] text-[#FBF4E4] font-bold" @click="outerHubAction('casino')">
          前往聚宝暗赌坊 / 借印子钱
        </button>
        <button class="py-2.5 px-3 rounded-2xl bg-amber-700 text-white font-bold" @click="outerHubAction('brothel')">
          夜访醉月画舫（买把柄 / 洗白疑心）
        </button>
        <button class="py-2.5 px-3 rounded-2xl parchment-subcard font-bold" @click="outerHubAction('pawn')">
          匿名当铺典当急筹 (+160两 · -1AP)
        </button>
        <button class="py-2.5 px-3 rounded-2xl parchment-subcard font-bold" @click="outerHubAction('actor')">
          梨园后台访名伶柳惊鸿 (-1AP)
        </button>
        <button class="py-2.5 px-3 rounded-2xl parchment-subcard font-bold" @click="outerHubAction('sponsor_scholars')">
          青云书院资助寒门 (80两 · 民望+12)
        </button>
        <button class="py-2.5 px-3 rounded-2xl parchment-subcard font-bold" @click="outerHubAction('villa_audit')">
          城郊别院现场平账 (风险-22% · +90两)
        </button>
        <button class="py-2.5 px-3 rounded-2xl parchment-subcard font-bold" @click="outerHubAction('villa_prince')">
          别院密室会靖安王 & 赫连烬
        </button>
      </div>
    </div>
  </template>

  <!-- 4. 聚宝暗赌坊 -->
  <template v-else-if="sheet.name === 'casino'">
    <div class="p-4 border-b border-[var(--sheet-border)] flex items-center justify-between">
      <span class="font-serif-cn font-bold text-base">京城地下 · 聚宝暗赌坊</span>
      <button class="p-1" @click="store.closeSheet()"><X class="w-4 h-4" /></button>
    </div>
    <div class="p-4 space-y-3 text-xs">
      <div class="parchment-subcard rounded-2xl p-3">
        <div class="font-bold">现银 {{ store.state.pc.silver }} 两 · 印子钱欠款 {{ store.state.estate.debt || 0 }} 两 · 查账风险 {{ store.state.estate.auditRisk }}%</div>
        <div class="text-[10.5px] sheet-muted mt-0.5">欠款 ≥ 800 两且查账风险爆表将触发「债台高筑 · 抄没入狱」结局！</div>
      </div>
      <div class="grid grid-cols-2 gap-2">
        <button class="py-2.5 rounded-full bg-[#1E423A] text-[#FBF4E4] font-bold" @click="store.handleCasinoPlay('big', 50)">押大小 50两 (1:1)</button>
        <button class="py-2.5 rounded-full bg-[#1E423A] text-[#FBF4E4] font-bold" @click="store.handleCasinoPlay('big', 120)">豪赌押大小 120两</button>
        <button class="py-2.5 rounded-full bg-amber-700 text-white font-bold" @click="store.handleCasinoPlay('triple', 80)">押豹子围骰 80两 (1:6)</button>
        <button class="py-2.5 rounded-full bg-[#8E2A2A] text-[#FBF4E4] font-bold" @click="store.handleCasinoPlay('cheat', 100)">听骰出老千 100两 (心计检定)</button>
      </div>
      <div class="grid grid-cols-2 gap-2 pt-1">
        <button class="py-2 rounded-full border border-[#8E2A2A]/45 text-[#8E2A2A] font-bold" @click="store.handleBorrowLoan()">
          急借 300 两印子钱（记账380两）
        </button>
        <button class="py-2 rounded-full parchment-subcard font-bold" @click="store.handleRepayDebt()">
          一次清偿欠款 ({{ store.state.estate.debt || 0 }}两)
        </button>
      </div>
    </div>
  </template>

  <!-- 5. 醉月画舫 -->
  <template v-else-if="sheet.name === 'brothel'">
    <div class="p-4 border-b border-[var(--sheet-border)] flex items-center justify-between">
      <span class="font-serif-cn font-bold text-base">京城销金窟 · 醉月画舫</span>
      <button class="p-1" @click="store.closeSheet()"><X class="w-4 h-4" /></button>
    </div>
    <div class="p-4 space-y-2.5 text-xs">
      <div class="parchment-subcard rounded-2xl p-3 sheet-muted">
        三教九流汇聚之地，只认白银不认人——可在此买实锤把柄、洗白疑心、编排政敌风流谣言。
      </div>
      <button class="w-full py-2.5 rounded-full bg-[#1E423A] text-[#FBF4E4] font-bold" @click="brothelAction('dirt')">
        重金 90 两套取六宫政敌实锤把柄
      </button>
      <button class="w-full py-2.5 rounded-full bg-amber-700 text-white font-bold" @click="brothelAction('wash')">
        耗银 110 两疏通舆论洗白疑心（忌惮-14 · 破绽-10）
      </button>
      <button class="w-full py-2.5 rounded-full parchment-subcard font-bold" @click="brothelAction('rumor')">
        耗银 70 两编排政敌风流流言传遍京城
      </button>
    </div>
  </template>

  <!-- 6. 滑胎栽赃定罪 -->
  <template v-else-if="sheet.name === 'miscarriage_frame'">
    <div class="p-4 border-b border-[var(--sheet-border)] flex items-center justify-between">
      <span class="font-serif-cn font-bold text-base text-rose-800">龙裔骤失 · 御前指认栽赃</span>
      <button class="p-1" @click="store.closeSheet()"><X class="w-4 h-4" /></button>
    </div>
    <div class="p-4 space-y-3 text-xs">
      <div class="parchment-subcard rounded-2xl p-3">
        太医查验出残毒端倪（预计御前定罪成功率 <b>{{ frameRate }}%</b>{{ frameProp ? `，自动动用「${frameProp.name}」` : '' }}）。选择要御前泣血指认的嫌疑人：
      </div>
      <select v-model="frameTargetId" class="w-full px-3 py-2 rounded-xl parchment-subcard border border-[#B68938]/50">
        <option v-for="rv in frameSuspects" :key="rv.id" :value="rv.id">{{ rv.name }} · {{ rv.title }}</option>
      </select>
      <div class="grid grid-cols-2 gap-2">
        <button class="py-2.5 rounded-full bg-[#8E2A2A] text-[#FBF4E4] font-bold" @click="confirmMiscarriageFrame">
          泣血御前指认定罪
        </button>
        <button class="py-2.5 rounded-full parchment-subcard font-bold" @click="store.closeSheet()">
          隐忍咽下另谋后手
        </button>
      </div>
    </div>
  </template>

  <!-- 7. 暴君事件 -->
  <template v-else-if="sheet.name === 'tyrant_event' && store.activeTyrantEvent">
    <div class="relative h-28 overflow-hidden shrink-0">
      <img :src="getBgUrl('palace_hall')" class="w-full h-full object-cover anim-kenburns" />
      <div class="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
      <div class="absolute bottom-2.5 left-4 right-4 text-[#FAF7F0]">
        <div class="text-[10.5px] text-rose-300 font-bold">{{ store.activeTyrantEvent.tag }}</div>
        <div class="font-serif-cn font-bold text-base">{{ store.activeTyrantEvent.title }}</div>
      </div>
    </div>
    <div class="p-4 space-y-3 overflow-y-auto thin-scroll text-xs">
      <div class="parchment-subcard rounded-2xl p-3 leading-relaxed">{{ store.activeTyrantEvent.desc }}</div>
      <div class="space-y-2">
        <button
          v-for="(c, idx) in store.activeTyrantEvent.choices"
          :key="idx"
          class="w-full py-2.5 px-3.5 rounded-2xl bg-[#1E423A] text-[#FBF4E4] font-bold text-left hover:brightness-110"
          @click="store.resolveTyrantChoice(idx)"
        >
          {{ c.label }}
        </button>
      </div>
    </div>
  </template>

  <!-- 8. 立后大议 5 维筹码竞赛 -->
  <template v-else-if="sheet.name === 'empress_selection'">
    <div class="p-4 border-b border-[var(--sheet-border)] flex items-center justify-between">
      <span class="font-serif-cn font-bold text-base">中宫空悬 · 朝堂立后大议</span>
      <button class="p-1" @click="store.closeSheet()"><X class="w-4 h-4" /></button>
    </div>
    <div class="p-4 space-y-3 overflow-y-auto thin-scroll text-xs">
      <div v-if="sheet.props?.bonusNote" class="p-2.5 rounded-xl bg-emerald-700/15 text-emerald-900 font-bold">
        ✨ {{ sheet.props.bonusNote }}
      </div>
      <div class="space-y-2">
        <div
          v-for="(cand, idx) in empressRace.candidates"
          :key="cand.id"
          class="parchment-subcard rounded-2xl p-3 flex items-center justify-between gap-2"
          :class="idx === 0 ? 'ring-2 ring-[#B68938]' : ''"
        >
          <div>
            <div class="font-bold">{{ idx + 1 }}. {{ cand.name }}</div>
            <div class="text-[10.5px] sheet-muted">{{ cand.detail }}</div>
          </div>
          <span class="font-serif-cn font-bold text-base sheet-gold shrink-0">{{ cand.score }} 筹</span>
        </div>
      </div>
      <div class="grid grid-cols-2 gap-2">
        <button class="py-2 rounded-full parchment-subcard font-bold disabled:opacity-50"
          :disabled="!!selectionBlock || !courtAlly || sheet.props.usedBoosts?.includes('court')" @click="store.handleEmpressBoost('court')">
          {{ !courtAlly ? '需朝臣交情 ≥ 65' : sheet.props.usedBoosts?.includes('court') ? '前朝保举已用' : '前朝暗盟保举 -100两 (+16筹)' }}
        </button>
        <button class="py-2 rounded-full parchment-subcard font-bold disabled:opacity-50"
          :disabled="!!selectionBlock || sheet.props.usedBoosts?.includes('dowager')" @click="store.handleEmpressBoost('dowager')">
          {{ sheet.props.usedBoosts?.includes('dowager') ? '太后保举已用' : '重礼叩请太后 -120两 (+18筹)' }}
        </button>
      </div>
      <button
        class="w-full py-2.5 rounded-full bg-[#8E2A2A] text-[#FBF4E4] font-bold disabled:opacity-50"
        :disabled="!!selectionBlock"
        @click="store.handleSettleEmpress()"
      >
        {{ selectionBlock || '呈递御前 · 宣诏揭晓新任中宫皇后！' }}
      </button>
    </div>
  </template>

  <!-- 9. 固定年节大典弹窗 -->
  <template v-else-if="sheet.name === 'fixed_event' && fixedEv && fixedVisual">
    <div class="relative h-32 overflow-hidden shrink-0">
      <img :src="getBgUrl(fixedVisual.bg)" class="w-full h-full object-cover anim-kenburns" />
      <div class="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent" />
      <img :src="getSpriteUrl(fixedVisual.sprite)" class="absolute right-2 bottom-0 h-[92%] object-contain object-bottom opacity-95" />
      <div class="absolute bottom-2.5 left-4 right-28 text-[#FAF7F0]">
        <div class="text-[10.5px] text-[#F5DC9F] font-bold">{{ fixedEv.tag }}</div>
        <div class="font-serif-cn font-bold text-base">{{ fixedEv.title }}</div>
      </div>
    </div>
    <div class="p-4 space-y-3 overflow-y-auto thin-scroll text-xs">
      <div class="parchment-subcard rounded-2xl p-3 leading-relaxed">{{ fixedEv.desc }}</div>
      <div class="space-y-2">
        <button
          v-for="(c, idx) in fixedEv.choices"
          :key="idx"
          class="w-full py-2.5 px-3.5 rounded-2xl bg-[#1E423A] text-[#FBF4E4] font-bold text-left hover:brightness-110"
          @click="store.resolveFixedEventChoice(idx)"
        >
          {{ c.label }}
        </button>
      </div>
    </div>
  </template>

  <!-- 10. 随机宫廷奇遇弹窗 -->
  <template v-else-if="sheet.name === 'special_event' && specialEv && specialVisual">
    <div class="relative h-28 overflow-hidden shrink-0">
      <img :src="getBgUrl(specialVisual.bg)" class="w-full h-full object-cover anim-kenburns" />
      <div class="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent" />
      <img :src="getSpriteUrl(specialVisual.sprite)" class="absolute right-2 bottom-0 h-[92%] object-contain object-bottom opacity-95" />
      <div class="absolute bottom-2.5 left-4 right-28 text-[#FAF7F0]">
        <div class="text-[10.5px] text-[#7CE3CC] font-bold">{{ specialEv.tag }}</div>
        <div class="font-serif-cn font-bold text-base">{{ specialEv.title }}</div>
      </div>
    </div>
    <div class="p-4 space-y-3 overflow-y-auto thin-scroll text-xs">
      <div class="parchment-subcard rounded-2xl p-3 leading-relaxed">{{ specialEv.desc }}</div>
      <div class="space-y-2">
        <button
          v-for="(c, idx) in specialEv.choices"
          :key="idx"
          class="w-full py-2.5 px-3.5 rounded-2xl bg-[#1E423A] text-[#FBF4E4] font-bold text-left hover:brightness-110"
          @click="store.resolveSpecialEventChoice(idx)"
        >
          {{ c.label }}
        </button>
      </div>
    </div>
  </template>

  <!-- 11. 舆图地点动态偶遇 -->
  <template v-else-if="sheet.name === 'encounter' && enc && encNpc">
    <div class="p-4 border-b border-[var(--sheet-border)] flex items-center justify-between">
      <span class="font-serif-cn font-bold text-base">{{ enc.subName }} · 偶遇{{ encNpc.name }}</span>
      <button class="p-1" @click="store.closeSheet()"><X class="w-4 h-4" /></button>
    </div>
    <div class="p-4 space-y-3 overflow-y-auto thin-scroll text-xs">
      <div class="parchment-subcard rounded-2xl p-3 flex items-center gap-3">
        <img :src="getHeadUrl(encNpc.sprite)" class="w-13 h-13 rounded-2xl object-cover border border-[#DFC793]" />
        <div class="space-y-0.5">
          <div class="font-bold">
            {{ encNpc.name }} · {{ encNpc.title }}
            <span v-if="enc.wasLocked" class="sheet-jade">（新解锁人物！）</span>
          </div>
          <div class="text-[10.5px] sheet-muted">此刻正「{{ enc.activity }}」</div>
        </div>
      </div>
      <div class="parchment-subcard rounded-2xl p-3.5 font-serif-cn leading-relaxed text-[13px]">
        {{ enc.spoken }}
      </div>
      <div class="space-y-2">
        <button
          v-for="(c, idx) in enc.choices"
          :key="idx"
          class="w-full py-2.5 px-3.5 rounded-2xl bg-[#1E423A] text-[#FBF4E4] font-bold text-left"
          @click="store.resolveEncounterChoice(idx)"
        >
          {{ c.label }}
        </button>
      </div>
    </div>
  </template>

  <!-- 12. 三日危机 · 御前生死博弈 -->
  <template v-else-if="sheet.name === 'crisis_battle'">
    <div class="p-4 border-b border-[var(--sheet-border)] flex items-center justify-between bg-[#8E2A2A]/10">
      <span class="font-serif-cn font-bold text-base text-[#8E2A2A]">
        三日危机 · 第 {{ store.state.crisis.day }}/{{ store.state.crisis.maxDays }} 日御前博弈
      </span>
      <button class="p-1" @click="store.closeSheet()"><X class="w-4 h-4" /></button>
    </div>
    <div class="p-4 space-y-3 overflow-y-auto thin-scroll text-xs">
      <div class="parchment-subcard rounded-2xl p-3.5 space-y-2 border border-[#8E2A2A]/40">
        <div class="flex items-center justify-between gap-2">
          <span class="font-serif-cn font-bold text-sm text-[#8E2A2A]">{{ store.state.crisis.title || '御前构陷风波' }}</span>
          <span class="px-2 py-0.5 rounded-full bg-[#8E2A2A] text-white text-[10.5px] font-bold">
            剩余 AP：{{ store.state.ap }}/{{ store.state.maxAp }}
          </span>
        </div>
        <div class="space-y-1">
          <div class="flex justify-between text-[11px] font-semibold">
            <span>当前危机压迫度（降至 0% 立即反杀化解）</span>
            <span :class="(store.state.crisis.pressure ?? 65) >= 75 ? 'text-[#8E2A2A] font-bold' : 'sheet-gold'">
              {{ store.state.crisis.pressure ?? 65 }}%
            </span>
          </div>
          <div class="h-2.5 rounded-full bg-black/15 overflow-hidden">
            <div
              class="h-full transition-all duration-300"
              :class="(store.state.crisis.pressure ?? 65) >= 75 ? 'bg-red-700' : 'bg-[#B68938]'"
              :style="{ width: Math.min(100, Math.max(0, store.state.crisis.pressure ?? 65)) + '%' }"
            />
          </div>
          <div class="text-[10.5px] sheet-muted leading-relaxed">
            第 3 日结算时若压迫度仍 ≥ 75%，将触发御前降位惩戒（低位且压迫 ≥ 85% 恐贬入冷宫；持有「御赐免死金牌」可抵免一次！）。
          </div>
        </div>
      </div>

      <div class="space-y-2">
        <button
          class="w-full py-2.5 px-3.5 rounded-2xl bg-[#1E423A] text-[#FBF4E4] font-bold text-left flex justify-between items-center"
          @click="store.runCrisisAction('debate')"
        >
          <span>① 御前舌辩自证清白（心计/才艺检定 · 压迫-34%）</span>
          <span class="text-[10px] opacity-85">-1 AP</span>
        </button>
        <button
          class="w-full py-2.5 px-3.5 rounded-2xl bg-[#8E2A2A] text-[#FBF4E4] font-bold text-left flex justify-between items-center"
          @click="store.runCrisisAction('counter_dirt')"
        >
          <span>② 抛出后宫政敌实锤把柄反杀（需握有把柄 · 压迫-58%）</span>
          <span class="text-[10px] opacity-85">-1 AP</span>
        </button>
        <button
          class="w-full py-2.5 px-3.5 rounded-2xl parchment-subcard font-bold text-left flex justify-between items-center"
          @click="store.runCrisisAction('bribe_note')"
        >
          <span>③ 递「串供暗条」或 120两疏通慎刑司（压迫-42%）</span>
          <span class="text-[10px] sheet-muted">-1 AP</span>
        </button>
        <button
          class="w-full py-2.5 px-3.5 rounded-2xl parchment-subcard font-bold text-left flex justify-between items-center"
          @click="store.runCrisisAction('call_backer')"
        >
          <span>④ 叩请高好感靠山保驾（太后/皇后/陆沉舟/暗盟 · 压迫-48%）</span>
          <span class="text-[10px] sheet-muted">-1 AP</span>
        </button>
        <button
          class="w-full py-2.5 px-3.5 rounded-2xl border border-[#8E2A2A]/35 text-[#8E2A2A] font-bold text-left flex justify-between items-center"
          @click="store.runCrisisAction('concede')"
        >
          <span>⑤ 弃车保帅主动请罪散银稳局（至多80两 · 压迫-38%）</span>
          <span class="text-[10px]">-1 AP</span>
        </button>
      </div>

      <button
        v-if="store.state.ap <= 0"
        class="w-full py-2.5 rounded-full bg-[#B68938] text-[#1D3832] font-serif-cn font-bold"
        @click="store.closeSheet(); store.advanceXun()"
      >
        本日行动点已尽 · 推进至危机下一日
      </button>
    </div>
  </template>
</template>
