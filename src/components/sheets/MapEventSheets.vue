<script setup lang="ts">
import { computed, ref } from 'vue';
import { X } from 'lucide-vue-next';
import { getBgUrl, getHeadUrl, getSpriteUrl } from '@/data/assets';
import { MAP_LOCATIONS } from '@/data/map';
import { actionOnCooldown, isActiveConsort } from '@/engine/actionLimits';
import { imperialBribeBlock } from '@/engine/socialRules';
import { audienceBlock } from '@/engine/imperialAudience';
import { crisisActionBlock, crisisCaseSummary } from '@/engine/crisis';
import { empressSelectionBlock, hasCourtAlly } from '@/engine/palaceAccess';
import { useGameStore } from '@/stores/gameStore';
import type { CrisisActionKind } from '@/types/game';

const store = useGameStore();
const crisisActions: { id: CrisisActionKind; label: string }[] = [
  { id:'review_records',label:'核验原件与行止（为后续答辩建立依据）' },
  { id: 'debate', label: '当庭答辩（心计与才艺检定）' },
  { id: 'counter_dirt', label: '递呈告发者的未用材料（目证与旧私德效果不同）' },
  { id: 'bribe_note', label: '用串供暗条或 160 两疏通慎刑司' },
  { id: 'call_backer', label: '请人作保（消耗人情）' },
  { id: 'concede', label: '认下部分过失（罚银 100 两，损圣宠与威望）' }
];
const availableCrisisActions = computed(() => crisisActions.map((action) => ({
  ...action, block: crisisActionBlock(store.state, action.id)
})));
const sheet = computed(() => store.activeSheet!);
const crisisBrief = computed(()=>store.state.crisis.active?crisisCaseSummary(store.state):undefined);
const selectionBlock = computed(() => empressSelectionBlock(store.state));
const courtAlly = computed(() => hasCourtAlly(store.state));

const yangxinBlock = computed(() => audienceBlock(store.state));
const yangxinRate = computed(() => store.calcYangxinPassRate());
const access = computed(() => store.imperialAccessPanel());
const referral = computed(() => store.referralPanel());
const soupRate = computed(() => store.calcYangxinPassRate(14));
const courtRivals = computed(() => store.state.npcs.filter((npc) => isActiveConsort(store.state, npc)));
const accusationTarget = ref('');
const accusationCooling = computed(() => actionOnCooldown(store.state, 'imperial-accusation'));

const audienceBribeBlock = computed(() => imperialBribeBlock(store.state, 'audience'));

// --- 出宫门禁 ---
const routes = computed(() => store.outerRoutes());
const officialRoutes = computed(() => routes.value.filter(route => !route.covert && (!route.block || route.id === 'edict')));
const unavailableRoutes = computed(() => routes.value.filter(route => !route.covert && !!route.block && route.id !== 'edict'));
const covertRoutes = computed(() => routes.value.filter(route => route.covert));
// --- 京城外城四坊枢纽 ---
const outerLoc = computed(() => MAP_LOCATIONS.find((l) => l.id === sheet.value.props?.locId) || MAP_LOCATIONS[10]);

const outerActions = computed(() => {
  if (sheet.value.props?.action) return [sheet.value.props.action];
  return outerLoc.value.subs.flatMap((sub) => sub.action ? [sub.action] : []);
});
const pawnItem = computed(() => store.state.items.find((item) => item.cat === '礼品教具' && item.qty > 0));
const pawnValue = computed(() => pawnItem.value ? Math.floor(pawnItem.value.price * 0.5) : 0);

function outerHubAction(kind: string) {
  if (!store.hasSafeOuterPass().ok) return store.openSheet('palace_exit', { targetLocId: outerLoc.value.id });
  if (kind === 'casino') return store.openSheet('casino');
  if (kind === 'brothel') return store.openSheet('brothel');
  if (kind === 'tea_rumor') {
    const rumor = store.state.rumors.find((entry) => entry.spread < 100);
    if (!rumor) return store.showToast('眼下没有可托说书人传开的流言。');
    if (store.state.pc.silver < 40) return store.showToast('须备润口银 40 两。');
    if (!store.startTimedAction('tea-storyteller', 3)) return;
    store.state.pc.silver -= 40;
    rumor.spread = Math.min(100, rumor.spread + 25);
    return store.showToast('说书人已将这桩流言编入今夜的话本。');
  }
  if (kind === 'shop_rare') {
    store.closeSheet();
    store.state.activeRoom = 'blackmarket';
    store.state.tab = 'room';
    store.syncBgForTab('room');
    return;
  }
  if (kind === 'pawn' && !pawnItem.value) return store.showToast('当铺只收行囊里可典当的礼品教具。');
  if (kind === 'sponsor_scholars' && store.state.pc.silver < 80) return store.showToast('资助寒门学子需银 80 两。');
  if (kind === 'villa_audit' && !store.state.estate.shops.some((shop) => shop.owned && shop.status !== 'closed')) {
    return store.showToast('须有营业中的暗庄才能整理账册。');
  }
  if (kind === 'villa_audit' && store.state.estate.auditRisk <= 0) return store.showToast('账目清晰，无须登门理账。');
  if (!store.startTimedAction(`outing:${kind}`, kind === 'sponsor_scholars' ? 6 : 3)) return;
  if (kind === 'pawn') {
    const item = pawnItem.value!;
    const value = pawnValue.value;
    item.qty--;
    store.applyPcFx({ silver: value });
    store.sfx('reward');
    store.showToast(`典当「${item.name}」一件，得银 ${value} 两。`);
  } else if (kind === 'actor') {
    const actor = store.state.npcs.find((npc) => npc.id === 'rom_actor');
    if (actor) {
      actor.unlocked = true;
      actor.bond = Math.min(1000, actor.bond + 20);
    }
    store.applyPcFx({ cunning: 2, mood: 3 });
    store.sfx('reward');
    store.showToast('拜访梨园魁首柳惊鸿，习得几分易容妙术。');
  } else if (kind === 'sponsor_scholars') {
    store.state.pc.silver -= 80;
    const minister = store.state.npcs.find((npc) => npc.id === 'rom_minister');
    if (minister) {
      minister.unlocked = true;
      minister.bond = Math.min(1000, minister.bond + 20);
    }
    store.applyPcFx({ popularity: 5, prestige: 2 });
    store.sfx('reward');
    store.showToast('匿名资助寒门举子，善名渐渐传开。');
  } else if (kind === 'villa_audit') {
    store.state.estate.auditRisk = Math.max(0, store.state.estate.auditRisk - 12);
    store.sfx('reward');
    store.showToast(`城郊别院账册已整清，查账风险降至 ${store.state.estate.auditRisk}%。`);
  }
}

// --- 醉月画舫 ---
const brothelRivals = computed(() => store.state.npcs.filter((npc) => isActiveConsort(store.state, npc)));
function brothelAction(act: 'dirt' | 'wash' | 'rumor', rivalId?: string) {
  if (!store.hasSafeOuterPass().ok) return store.openSheet('palace_exit', { targetLocId: 'loc_blackmarket' });
  if (act === 'dirt') {
    const target = brothelRivals.value.find((npc) => npc.id === rivalId && !npc.dirtHeld)
      ?? (rivalId ? undefined : brothelRivals.value.find((npc) => !npc.dirtHeld));
    if (!target) return store.showToast('这次没有新的实锤可以买。');
    if (store.state.pc.silver < 90) return store.showToast('套取实锤把柄需银 90 两');
    if (!store.startTimedAction('brothel-dirt', 3)) return;
    store.state.pc.silver -= 90;
    target.dirtHeld = true;
    store.applyPcFx({ cunning: 2 });
    store.sfx('reward');
    store.showToast(`在醉月画舫重金买到「${target.name}」的实锤把柄！`);
  } else if (act === 'wash') {
    if (store.state.pc.silver < 110) return store.showToast('花银洗白疑心需 110 两');
    if (!store.startTimedAction('brothel-wash', 3)) return;
    store.state.pc.silver -= 110;
    store.applyPcFx({ suspicion: -14, maskCrack: -10 });
    store.sfx('reward');
    store.showToast('买通三教九流平息不利传言，忌惮-140、破绽-10！');
  } else {
    if (store.state.pc.silver < 70) return store.showToast('编排政敌风流谣言需银 70 两');
    const foe = brothelRivals.value[0];
    if (!foe) return store.showToast('当前没有可作为流言对象的妃嫔。');
    if (!store.startTimedAction('brothel-rumor', 3)) return;
    store.state.pc.silver -= 70;
    store.state.rumors.unshift({
      id: `r_${Date.now()}`,
      target: foe?.name || '政敌',
      content: '画舫暗传其母族私占盐引、苛待下人',
      spread: 66,
      cred: 70
    });
    store.applyPcFx({ cunning: 1, suspicion: 2 });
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
    target.hostility = 1000;
    target.bond = 0;
    store.applyPcFx({ favor: 14, prestige: 12, suspicion: -8 });
    store.addChronicle(`滑胎惨案御前定罪，天子震怒重惩「${target.name}」并下旨慰藉翠微宫！`, '御前定罪');
    store.sfx('reward');
    store.showToast(`御前定罪成功！天子严惩「${target.name}」，对你愧疚加倍（圣宠提升 · 威望提升）`);
  } else {
    store.applyPcFx({ suspicion: 14, prestige: -6 });
    store.sfx('warn');
    store.showToast('证物尚缺说服力，反令御前生疑（忌惮+140）');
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
  fixedEv.value ? visualMeta(fixedEv.value.id, fixedEv.value.title, fixedEv.value.tag) : null
);
const specialEv = computed(() => store.activeSpecialEvent);
const specialVisual = computed(() =>
  specialEv.value ? visualMeta(specialEv.value.id, specialEv.value.title, specialEv.value.tag) : null
);
function visualMeta(id:string,title:string,tag:string){
  const v=store.getEventVisualMeta(id,title,tag);
  return !store.dowagerAlive && v.sprite==='dowager' ? {...v,sprite:'maid_qingdai',speaker:'掌礼宫人'} : v;
}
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
    <div class="p-4 space-y-3 text-xs overflow-y-auto thin-scroll">
      <section class="parchment-subcard rounded-2xl p-3 space-y-2" aria-label="御前门路">
        <div class="font-bold sheet-jade">循礼得见 · 低位也有门路</div>
        <p>{{ access.status }}</p>
        <p v-if="access.feedback" role="status" class="sheet-muted">{{ access.feedback }}</p>
        <p v-if="access.block" class="sheet-muted">{{ access.block }}</p>
        <button v-if="access.appointment" class="w-full py-2 rounded-full bg-[#1E423A] text-[#FBF4E4]" :disabled="!!access.claimBlock" @click="store.runImperialAccess('claim')">依安排赴见（1 AP）</button>
        <p v-if="access.appointment && access.claimBlock" class="sheet-muted">{{ access.claimBlock }}</p>
        <button v-if="!store.state.emp.access?.met && !store.state.emp.access?.introductoryUsed" class="w-full py-2 rounded-full parchment-subcard disabled:opacity-50" :disabled="!!access.introBlock" @click="store.runImperialAccess('intro')">向礼房报新人例见（1 AP）</button>
        <p v-if="!store.state.emp.access?.met && access.introBlock" class="sheet-muted">{{ access.introBlock }}</p>
        <template v-if="access.job">
          <button class="w-full py-2 rounded-full parchment-subcard disabled:opacity-50" :disabled="!!access.workBlock" @click="store.runImperialAccess('work')">核办手头差事（1 AP · 须分旬）</button>
          <p v-if="access.workBlock" class="sheet-muted">{{ access.workBlock }}</p>
          <button class="w-full py-2 rounded-full parchment-subcard" @click="store.runImperialAccess('cancel')">如实交还差事</button>
        </template>
        <details><summary class="cursor-pointer font-bold">办差争取回话 · 领差1 AP，分两旬各办1 AP</summary>
          <div v-for="job in access.jobs" :key="job.id" class="mt-2 border-t border-[var(--sheet-border)] pt-2 space-y-1">
            <button class="w-full py-2 rounded-full parchment-subcard disabled:opacity-50" :disabled="!!job.block" @click="store.runImperialAccess('job', job.id)">{{ job.label }} · {{ job.need }}</button>
            <p class="sheet-muted">{{ job.description }} {{ job.block }}</p>
          </div>
        </details>
        <details><summary class="cursor-pointer font-bold">递呈新作 · 1 AP与15两，三旬后听批复</summary>
          <div v-for="work in access.submissions" :key="work.id" class="mt-2">
            <button class="w-full py-2 rounded-full parchment-subcard disabled:opacity-50" :disabled="!!work.block" @click="store.runImperialAccess('submit', work.id)">{{ work.label }}</button>
            <p class="sheet-muted">{{ work.block }}</p>
          </div>
        </details>
        <details><summary class="cursor-pointer font-bold">请可靠旧交代递姓名 · 1 AP，耗用少量情面</summary>
          <p class="sheet-muted">需交情500、共事信任与合适身份。转呈不保证召见。</p>
          <p v-if="!access.sponsors.length" class="sheet-muted">尚无愿意为你代递姓名的旧交，先结识、共事与履约。</p>
          <div v-for="sponsor in access.sponsors" :key="sponsor.id">
            <button class="w-full py-2 rounded-full parchment-subcard disabled:opacity-50" :disabled="!!sponsor.block" @click="store.runImperialAccess('sponsor', sponsor.id)">请{{ sponsor.name }}代递</button>
            <p class="sheet-muted">{{ sponsor.block }}</p>
          </div>
        </details>
        <button class="w-full py-2 rounded-full parchment-subcard disabled:opacity-50" :disabled="!!access.listenBlock" @click="store.runImperialAccess('listen')">听公开活动的惯例（1 AP）</button>
        <p v-if="access.lead" class="sheet-muted">{{ access.lead }}</p>
      </section>
      <section v-if="referral.current" class="parchment-subcard rounded-xl p-3 space-y-2" aria-label="荐见进展">
        <b>荐见 · {{ referral.current.name }} · {{ referral.current.purpose }}</b>
        <p>{{ referral.current.message }}</p>
        <button v-if="referral.canPrepare" class="w-full py-2 rounded-full parchment-subcard" @click="store.manageReferral('prepare')">核明展示与回话安排（1 AP · 20两）</button>
        <button v-if="referral.current.phase !== 'closed'" class="w-full py-2 rounded-full parchment-subcard" @click="store.manageReferral('withdraw')">说明缘由，暂缓此荐</button>
      </section>
      <button class="w-full py-2 rounded-full parchment-subcard font-bold" @click="store.encounterOfficial()">廊下候客，听朝臣奏事后闲谈（1 AP）</button>
      <p v-if="yangxinBlock" role="status" class="sheet-muted">{{ yangxinBlock }}</p>
      <fieldset :disabled="!!yangxinBlock" class="contents">
      <div class="parchment-subcard rounded-2xl p-3 space-y-1">
        <div class="font-bold">当前位分：{{ store.currentRank.name }} · 圣宠 {{ store.state.pc.favor }} · 忌惮 {{ store.state.pc.suspicion }}</div>
        <div class="sheet-muted">
          直接递牌通传成功率：<b class="sheet-jade">{{ yangxinRate }}%</b> ｜ 携参汤求见：<b class="sheet-gold">{{ soupRate }}%</b>
        </div>
      </div>
      <button class="w-full py-2.5 rounded-full bg-[#1E423A] text-[#FBF4E4] font-bold" @click="store.tryImperialAudience()">
        递牌求见圣驾（通传率 {{ yangxinRate }}% · -1 AP）
      </button>
      <button class="w-full py-2.5 rounded-full bg-amber-700 text-white font-bold" @click="store.tryImperialAudience(true)">
        亲捧御膳参汤候驾（35两 · 通传率 {{ soupRate }}% · -1 AP）
      </button>
      <button
        class="w-full py-2.5 rounded-full border border-[#1E423A]/35 font-bold"
        :class="store.state.consort.yangxinBribed ? 'opacity-50' : ''"
        :disabled="!!audienceBribeBlock || store.state.consort.yangxinBribed"
        @click="store.bribeImperialOffice('audience')"
      >
        {{ store.state.consort.yangxinBribed ? '本旬已打点总管' : '暗中打点御前总管（50 两）' }}
      </button>
      <p v-if="audienceBribeBlock" class="sheet-muted">{{ audienceBribeBlock }}</p>
      </fieldset>
    </div>
  </template>

  <template v-else-if="sheet.name === 'imperial_audience'">
    <div class="p-4 border-b border-[var(--sheet-border)] flex items-center justify-between shrink-0">
      <span class="font-serif-cn font-bold text-base">养心殿 · 御前奏对</span>
      <button class="p-1" aria-label="告退" @click="store.closeSheet()"><X class="w-4 h-4" /></button>
    </div>
    <div class="p-4 space-y-3 overflow-y-auto thin-scroll text-xs">
      <p class="sheet-muted whitespace-pre-line">{{ store.audienceDialogue }}</p>
      <div class="parchment-subcard rounded-xl p-3 space-y-2" aria-label="御前风声">
        <p>{{ store.imperialContext().clue }}</p>
        <p class="sheet-muted">{{ store.emperorBondHint() }}</p>
      </div>
      <button v-if="store.lifeEpisode('emperor')" class="w-full py-2 rounded-full parchment-subcard font-bold" @click="store.openLifeEpisode('emperor')">{{ store.lifeEpisode('emperor') }} · 御前听事（1 AP）</button>
      <button class="w-full py-2 rounded-full parchment-subcard font-bold" @click="store.replyToEmperor('tea')">奉茶问安</button>
      <button class="w-full py-2 rounded-full parchment-subcard font-bold" @click="store.replyToEmperor('counsel')">借奏对为圣上分忧</button>
      <button class="w-full py-2 rounded-full parchment-subcard font-bold" @click="store.replyToEmperor('poetry')">论诗对弈 · 说自己的见解</button>
      <button class="w-full py-2 rounded-full parchment-subcard font-bold" @click="store.replyToEmperor('care')">先问医嘱，再陪伴侍疾</button>
      <button class="w-full py-2 rounded-full parchment-subcard font-bold" @click="store.replyToEmperor('review')">呈明往来副卷 · 核清疑处（20两）</button>
      <button class="w-full py-2 rounded-full parchment-subcard font-bold" @click="store.replyToEmperor('remonstrate')">据事劝谏 · 提出不同意见</button>
      <button class="w-full py-2 rounded-full parchment-subcard font-bold" @click="store.replyToEmperor('family')">替母族请托 · 可能耗用情面</button>
      <button v-for="option in store.imperialSceneOptions()" :key="option.id"
        class="w-full py-2 rounded-full parchment-subcard font-bold" @click="store.openEmperorScene(option.id)">{{ option.label }}</button>
      <button v-if="store.emperorChapterAvailable()" class="w-full py-2 rounded-full parchment-subcard font-bold"
        @click="store.romanceDate('emperor')">与圣上叙话</button>
      <button v-for="story in store.availableStories('emperor', 'audience')" :key="story.id"
        class="w-full py-2 rounded-full parchment-subcard font-bold" @click="store.openPalaceStory(story.id)">{{ story.label }}</button>
      <section v-if="referral.current && referral.current.phase === 'consented'" class="parchment-subcard rounded-xl p-3 space-y-2">
        <p>{{ referral.current.message }}</p>
        <button class="w-full py-2 rounded-full parchment-subcard disabled:opacity-50" :disabled="!!referral.sendBlock" @click="store.submitReferral()">按原意向御前递荐 · 不担保获召</button>
        <p class="sheet-muted">{{ referral.sendBlock }}</p>
      </section>
      <div v-if="courtRivals.length" class="parchment-subcard rounded-2xl p-3 space-y-2">
        <label for="imperial-rival" class="font-bold">给其他妃嫔上眼药</label>
        <select id="imperial-rival" v-model="accusationTarget" :disabled="accusationCooling"
          class="block w-full parchment-subcard border border-[var(--sheet-border)] rounded-lg px-2 py-1.5">
          <option disabled value="">选择妃嫔</option>
          <option v-for="npc in courtRivals" :key="npc.id" :value="npc.id">
            {{ npc.name }}{{ npc.dirtHeld && !store.state.consort.reportedDirt.includes(npc.id) ? ' · 手中有把柄' : '' }}
          </option>
        </select>
        <button :disabled="!accusationTarget || accusationCooling"
          class="w-full py-2 rounded-full bg-[#8E2A2A] text-[#FBF4E4] font-bold disabled:opacity-45"
          @click="store.reportConsortToEmperor(accusationTarget)">
          {{ accusationCooling ? '近三旬已在御前递过话' : '向圣上进言' }}
        </button>
        <p class="sheet-muted">言之无据容易招来忌惮。有实证时，御前更可能采信。</p>
      </div>
    </div>
  </template>

  <!-- 2. 宫门出宫门禁 -->
  <template v-else-if="sheet.name === 'palace_exit'">
    <div class="p-4 border-b border-[var(--sheet-border)] flex items-center justify-between">
      <span class="font-serif-cn font-bold text-base">西华门宫禁 · 申请出宫通行</span>
      <button class="p-1" @click="store.closeSheet()"><X class="w-4 h-4" /></button>
    </div>
    <div class="p-4 space-y-2.5 text-xs min-h-0 overflow-y-auto thin-scroll">
      <div class="parchment-subcard rounded-2xl p-3 sheet-muted">
        出宫办法与通行许可分开办理。先在宫门验放，再进入外城；当月各处通用，不重复收费。上中下三旬均可持续游历，进入下月才回内廷重新验放。腰牌不消耗，易容匣与密道图不等于通行许可。
      </div>
      <div v-if="store.hasSafeOuterPass().ok" class="parchment-subcard rounded-xl p-3 space-y-2">
        <p class="sheet-jade">{{ store.hasSafeOuterPass().reason }}</p>
        <button class="w-full py-2 rounded-full bg-[#1E423A] text-[#FBF4E4] font-bold"
          @click="store.completeOuterPass(store.state.outerPass.route || 'badge')">沿本月许可出宫（不重复消耗）</button>
      </div>
      <p v-if="!store.hasSafeOuterPass().ok" class="font-bold sheet-jade">循规验放</p>
      <div v-for="route in store.hasSafeOuterPass().ok ? [] : officialRoutes" :key="route.id" class="parchment-subcard rounded-xl p-3 space-y-1.5">
        <button class="w-full py-2 rounded-full bg-[#1E423A] text-[#FBF4E4] font-bold disabled:opacity-45"
          :disabled="!!route.block || store.state.ap < route.ap" @click="store.completeOuterPass(route.id)">
          {{ route.label }} · {{ route.ap }} AP
        </button>
        <p class="sheet-muted">{{ route.block || route.detail }}</p>
      </div>
      <details v-if="!store.hasSafeOuterPass().ok && unavailableRoutes.length" class="space-y-1 sheet-muted">
        <summary class="cursor-pointer">其他验放资格</summary>
        <p v-for="route in unavailableRoutes" :key="route.id">{{ route.label }} · {{ route.block }}</p>
      </details>
      <details v-if="!store.hasSafeOuterPass().ok" class="space-y-2">
        <summary class="cursor-pointer font-bold text-[#8E2A2A]">冒险潜出</summary>
        <div v-for="route in covertRoutes" :key="route.id" class="parchment-subcard rounded-xl p-3 mt-2 space-y-1.5">
          <button class="w-full py-2 rounded-full bg-[#8E2A2A] text-[#FBF4E4] font-bold disabled:opacity-45"
            :disabled="!!route.block || store.state.ap < route.ap || store.state.pc.silver < route.silver"
            @click="store.completeOuterPass(route.id)">
            {{ route.label }} · {{ route.ap }} AP{{ route.silver ? ' · ' + route.silver + '两' : '' }} · 胜算 {{ route.chance.toFixed(0) }}%
          </button>
          <p class="sheet-muted">{{ route.block || route.detail }}</p>
        </div>
      </details>
    </div>
  </template>

  <!-- 3. 京城外城四坊枢纽 -->
  <template v-else-if="sheet.name === 'outer_quarter'">
    <div class="p-4 border-b border-[var(--sheet-border)] flex items-center justify-between">
      <span class="font-serif-cn font-bold text-base">{{ sheet.props?.subName || outerLoc.name }}</span>
      <button class="p-1" @click="store.closeSheet()"><X class="w-4 h-4" /></button>
    </div>
    <div class="p-4 space-y-2.5 overflow-y-auto thin-scroll text-xs">
      <div class="parchment-subcard rounded-2xl p-3">
        <div class="font-bold sheet-jade">{{ sheet.props?.passReason || '已安然出宫' }}</div>
        <div class="sheet-muted mt-0.5">{{ outerLoc.rumor }}</div>
      </div>
      <div class="grid grid-cols-1 @sm:grid-cols-2 gap-2">
        <button class="py-2.5 px-3 rounded-2xl bg-[#1E423A] text-[#FBF4E4] font-bold" v-if="outerActions.includes('shop_rare')" @click="outerHubAction('shop_rare')">
          绝版黑市孤品采买（虎符/圣旨/密道）
        </button>
        <button class="py-2.5 px-3 rounded-2xl bg-[#8E2A2A] text-[#FBF4E4] font-bold" v-if="outerActions.includes('casino')" @click="outerHubAction('casino')">
          前往聚宝暗赌坊 / 借印子钱
        </button>
        <button class="py-2.5 px-3 rounded-2xl bg-amber-700 text-white font-bold" v-if="outerActions.includes('brothel')" @click="outerHubAction('brothel')">
          夜访醉月画舫（买把柄 / 洗白疑心）
        </button>
        <button v-if="outerActions.includes('tea_rumor')" class="py-2.5 px-3 rounded-2xl parchment-subcard font-bold"
          @click="outerHubAction('tea_rumor')">托说书人散布流言（40 两）</button>
        <button class="py-2.5 px-3 rounded-2xl parchment-subcard font-bold" v-if="outerActions.includes('pawn')" @click="outerHubAction('pawn')">
          {{ pawnItem ? `典当${pawnItem.name}，得银 ${pawnValue} 两` : '匿名当铺 · 暂无可典当物品' }}
        </button>
        <button class="py-2.5 px-3 rounded-2xl parchment-subcard font-bold" v-if="outerActions.includes('actor')" @click="outerHubAction('actor')">
          {{ store.worldText('梨园后台访名伶柳惊鸿 (-1AP)') }}
        </button>
        <button class="py-2.5 px-3 rounded-2xl parchment-subcard font-bold" v-if="outerActions.includes('sponsor_scholars')" @click="outerHubAction('sponsor_scholars')">
          青云书院资助寒门（80 两）
        </button>
        <button class="py-2.5 px-3 rounded-2xl parchment-subcard font-bold" v-if="outerActions.includes('villa_audit')" @click="outerHubAction('villa_audit')">
          城郊别院整理暗庄账目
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
        <div class="text-[10.5px] sheet-muted mt-0.5">欠款按月加息一成，未收账也计息。换月欠款 ≥ 850 两且查账风险 ≥ 90% 将触发「债台高筑 · 抄没入狱」结局！</div>
      </div>
      <div class="grid grid-cols-2 gap-2">
        <button class="py-2.5 rounded-full bg-[#1E423A] text-[#FBF4E4] font-bold" @click="store.handleCasinoPlay('big', 50)">押大 50 两（非围骰 11 点起）</button>
        <button class="py-2.5 rounded-full bg-[#1E423A] text-[#FBF4E4] font-bold" @click="store.handleCasinoPlay('big', 120)">押大 120 两</button>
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
        耗银 110 两疏通舆论洗白疑心（忌惮-140 · 破绽-10）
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
          {{ store.worldText(c.label) }}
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
          {{ !courtAlly ? '需朝臣交情 ≥ 650' : sheet.props.usedBoosts?.includes('court') ? '前朝保举已用' : '前朝暗盟保举 -100两 (+16筹)' }}
        </button>
        <button v-if="store.dowagerAlive" class="py-2 rounded-full parchment-subcard font-bold disabled:opacity-50"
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
        <div class="font-serif-cn font-bold text-base">{{ store.worldText(fixedEv.title) }}</div>
      </div>
    </div>
    <div class="p-4 space-y-3 overflow-y-auto thin-scroll text-xs">
      <div class="parchment-subcard rounded-2xl p-3 leading-relaxed">{{ store.worldText(fixedEv.desc) }}</div>
      <div class="space-y-2">
        <button
          v-for="(c, idx) in fixedEv.choices"
          :key="idx"
          class="w-full py-2.5 px-3.5 rounded-2xl bg-[#1E423A] text-[#FBF4E4] font-bold text-left hover:brightness-110"
          @click="store.resolveFixedEventChoice(idx)"
        >
          {{ store.worldText(c.label) }}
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
        <div class="font-serif-cn font-bold text-base">{{ store.worldText(specialEv.title) }}</div>
      </div>
    </div>
    <div class="p-4 space-y-3 overflow-y-auto thin-scroll text-xs">
      <div class="parchment-subcard rounded-2xl p-3 leading-relaxed">{{ store.worldText(specialEv.desc) }}</div>
      <div class="space-y-2">
        <button
          v-for="(c, idx) in specialEv.choices"
          :key="idx"
          :disabled="!store.dowagerAlive && c.npcBond?.id === 'dowager'"
          class="w-full py-2.5 px-3.5 rounded-2xl bg-[#1E423A] text-[#FBF4E4] font-bold text-left hover:brightness-110 disabled:opacity-40"
          @click="store.resolveSpecialEventChoice(idx)"
        >
          {{ store.worldText(c.label) }}
        </button>
      </div>
    </div>
  </template>

  <!-- 11. 舆图地点动态偶遇 -->
  <template v-else-if="sheet.name === 'encounter' && enc && encNpc">
    <div class="p-4 border-b border-[var(--sheet-border)] flex items-center justify-between">
      <span class="font-serif-cn font-bold text-base">{{ enc.subName }} · {{ encNpc.name }}</span>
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
      <div class="parchment-subcard rounded-2xl p-3.5 font-serif-cn leading-relaxed whitespace-pre-line text-[13px]">
        {{ store.worldText(enc.spoken) }}
      </div>
      <div class="space-y-2">
        <button
          v-for="(c, idx) in enc.choices"
          :key="idx"
          class="w-full py-2.5 px-3.5 rounded-2xl bg-[#1E423A] text-[#FBF4E4] font-bold text-left"
          @click="store.resolveEncounterChoice(idx)"
        >
          {{ store.worldText(c.label) }}
        </button>
      </div>
      <button v-if="!enc.choices.length" class="w-full py-2 rounded-full parchment-subcard font-bold" @click="store.closeSheet()">告辞</button>
    </div>
  </template>

  <!-- 12. 三日危机 · 御前生死博弈 -->
  <template v-else-if="sheet.name==='crisis_verdict'">
    <header class="p-4 border-b border-[var(--sheet-border)] flex items-center justify-between"><h2 class="font-serif-cn font-bold text-base">御前结案</h2><button aria-label="关闭裁决" @click="store.closeSheet()"><X class="w-4 h-4" /></button></header>
    <div class="p-4 space-y-3 overflow-y-auto thin-scroll text-xs">
      <div class="parchment-subcard rounded-2xl p-4 space-y-2"><p class="sheet-muted">{{ store.state.crisis.title }}</p><h3 class="font-serif-cn text-xl sheet-jade">{{ store.state.crisis.dossier?.verdict }}</h3><p>原案与三日应对已收入《宫志》。私交、责任与御前记下的疑心，仍随往后的日子延续。</p></div>
      <p v-for="entry in store.state.crisis.dossier?.entries" :key="entry.day" class="parchment-subcard rounded-xl p-3"><b>第{{ entry.day }}日</b> · {{ entry.text }}</p>
      <button class="w-full py-3 rounded-full bg-[#1E423A] text-[#FBF4E4] font-bold" @click="store.closeSheet()">收好案卷，回宫</button>
    </div>
  </template>
  <template v-else-if="sheet.name === 'crisis_battle'">
    <div class="p-4 border-b border-[var(--sheet-border)] flex items-center justify-between bg-[#8E2A2A]/10">
      <span class="font-serif-cn font-bold text-base text-[#8E2A2A]">
        三日危机 · 第 {{ store.state.crisis.day }}/{{ store.state.crisis.maxDays }} 日御前博弈
      </span>
      <button class="p-1" @click="store.closeSheet()"><X class="w-4 h-4" /></button>
    </div>
    <div class="p-4 space-y-3 overflow-y-auto thin-scroll text-xs">
      <div class="parchment-subcard rounded-2xl p-3.5 space-y-2 border border-[#8E2A2A]/40">
        <p class="sheet-muted">{{ crisisBrief?.day }}</p>
        <div class="flex items-center justify-between gap-2">
          <span class="font-serif-cn font-bold text-sm text-[#8E2A2A]">{{ store.state.crisis.title || '御前构陷风波' }}</span>
          <span class="px-2 py-0.5 rounded-full bg-[#8E2A2A] text-white text-[10.5px] font-bold">
            {{ store.state.crisis.actedDay === store.state.crisis.day ? '今日已应对' : '今日尚可应对' }}
          </span>
        </div>
        <p>{{ crisisBrief?.allegation }}</p>
        <p class="sheet-jade">{{ crisisBrief?.proof }}</p>
        <div class="space-y-1">
          <div class="flex justify-between text-[11px] font-semibold">
            <span>当前案情压迫</span>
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
            每日一策、全案不可重复。先核验再答辩可回应薄弱指控；认过、作保与打点只能争取从轻，不能抹去已核实的记录。三日暂停旬历，结案返还原有日常行动点。
          </div>
        </div>
      </div>
      <p class="parchment-subcard rounded-xl p-3 sheet-muted">案卷近记：{{ crisisBrief?.record }}</p>

      <div class="space-y-2">
        <button v-for="action in availableCrisisActions" :key="action.id" :disabled="!!action.block"
          class="w-full py-2.5 px-3.5 rounded-2xl parchment-subcard text-left font-bold disabled:opacity-55"
          @click="store.runCrisisAction(action.id)">
          <span class="block">{{ action.label }}</span>
          <span v-if="action.block" class="block sheet-muted text-[10px]">{{ action.block }}</span>
        </button>
        <button class="w-full rounded-full py-2 bg-[#8E2A2A] text-white font-bold" @click="store.advanceCrisisDay()">
          {{ store.state.crisis.day === store.state.crisis.maxDays ? '听宣裁决' : '等候次日开审' }}
        </button>
      </div>

    </div>
  </template>
</template>
