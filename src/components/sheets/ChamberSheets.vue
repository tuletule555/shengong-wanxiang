<script setup lang="ts">
import { maskWait, maskTrade, changeMask } from '@/engine/appearances';
import { answerTablet, tabletRival } from '@/engine/imperialAudience';
import { monthlyAllowance } from '@/engine/economy';
import { promotionRequirements, seniorRankSupport } from '@/engine/palaceAccess';
import { computed, ref, watch } from 'vue';
import { X } from 'lucide-vue-next';
import { getHeadUrl } from '@/data/assets';
import { EMP_PERSONALITIES, LOOKS, ORIGINS, PC_PERSONALITIES, TRAITS } from '@/data/creation';
import { currentQuestion } from '@/engine/poetryContest';
import { MASKS, MASK_EFFECTS, RANKS } from '@/data/items';
import { actionOnCooldown } from '@/engine/actionLimits';
import { calcGreenTabletRate, consortBlock } from '@/engine/imperialAudience';
import {
  canManagePalace, canUseHerbGarden, courtDraftBlock, courtDraftVerdictBlock,
  deposeQueenBlock, empressSelectionBlock, judgeCourtCandidate
} from '@/engine/palaceAccess';
import { useGameStore } from '@/stores/gameStore';
import type { FxRecord } from '@/types/game';

const store = useGameStore();
const sheet = computed(() => store.activeSheet!);
const seasonInfo = computed(() => store.getMonthSeason());

const invCat = ref('全部');
const phoenixTab = ref<string>(sheet.value.props?.tab || 'rank');
const palaceUnlocked = computed(() => canManagePalace(store.state));
const herbGardenUnlocked = computed(() => canUseHerbGarden(store.state));
const draftBlock = computed(() => courtDraftBlock(store.state));
const verdictBlock = computed(() => courtDraftVerdictBlock(store.state));
const deposeBlock = computed(() => deposeQueenBlock(store.state));
const selectionBlock = computed(() => empressSelectionBlock(store.state));
const wardrobeSub = ref<'looks' | 'outfits'>('looks');
const pendingMaskId = ref('');
const pendingMask = computed(() => MASKS.find(m=>m.id===pendingMaskId.value));
watch(() => sheet.value?.name, () => { pendingMaskId.value=''; });

const invCats = ['全部', '调香养颜', '医理子嗣', '毒药秘药', '解药急救', '礼品教具', '做局嫁祸', '情报出宫', '绝版终局'];
const ownedItems = computed(() => store.state.items.filter((it) => it.qty > 0));
const filteredInvItems = computed(() =>
  ownedItems.value.filter((it) => invCat.value === '全部' || it.cat === invCat.value)
);

const pcOrigin = computed(() => ORIGINS.find((o) => o.id === store.state.pc.originId) || ORIGINS[0]);
const pcPers = computed(() => PC_PERSONALITIES.find((p) => p.id === store.state.pc.persId) || PC_PERSONALITIES[0]);
const empPers = computed(() => EMP_PERSONALITIES.find((p) => p.id === store.state.emp.persId) || EMP_PERSONALITIES[0]);
const pcTraits = computed(() => TRAITS.filter((t) => store.state.pc.traitIds.includes(t.id)));

const greenTabletRate = computed(() => calcGreenTabletRate(store.state, 1));
const stayBlock = computed(() => consortBlock(store.state));
const stayOffered = computed(() => store.state.consort.source.endsWith('留宿'));
const newbieGrace = computed(() => store.isNewbieGracePeriod());
const firstConsortPending = computed(() => store.isFirstConsortPending());
const tabletCost = computed(() => store.tabletBribeCost());
const tabletBribedThisTurn = computed(() => Boolean(store.state.consort.frontRowTablet || store.state.consort.bribed));
const frontRowBlock = computed(() => store.frontRowTabletBlock());
const sachetQty = computed(() => store.state.items.find((it) => it.id === 'gift_sachet')?.qty ?? 0);
const rougeQty = computed(() => store.state.items.find((it) => it.id === 'beauty_rouge_box')?.qty ?? 0);
const publicHintActive = computed(() => store.isEmperorPublicHintActive());
const publicSpot = computed(() => store.getEmperorPublicSpot());
const publicRate = computed(() => store.calcPublicEncounterRate(publicSpot.value.locId));

function jumpToPublicSpot() {
  store.sfx('click');
  store.closeSheet();
  store.state.mapZone = 'inner';
  store.state.selectedLocId = publicSpot.value.locId;
  store.state.selectedSubIdx = null;
  store.state.mapLevel = 2;
  store.state.tab = 'map';
  store.syncBgForTab('map');
}
const poetryCooling = computed(() => actionOnCooldown(store.state, 'poetry'));
const availableLooks = computed(() =>
  LOOKS.filter((l) => l.gender === store.state.pc.gender)
);

// 修复 off-by-one：rankIdx < 6 才显示下一常规考核（6=皇贵妃封顶，7=皇后须走立后大议）
const nextPromoRule = computed(() => promotionRequirements(store.state));
const nextRankLabel = computed(() =>
  store.state.pc.rankIdx < 6
    ? RANKS[store.state.pc.rankIdx + 1].name
    : store.state.pc.rankIdx === 6
      ? '中宫皇后（须经立后大议）'
      : '已居极位'
);

const dailyList: { id: string; name: string; sub: string; fx: FxRecord }[] = [
  { id: 'mirror', name: '对镜习仪', sub: '容貌提升 · 降破绽', fx: { beauty: 3, maskCrack: -4 } },
  { id: 'study', name: '闭门研卷', sub: '心计提升 · 才艺提升', fx: { cunning: 3, talent: 2 } },
  { id: 'incense', name: '熏香调养', sub: '体质+40 · 心境+60', fx: { health: 4, mood: 6 } },
  { id: 'garden_herb', name: '药圃采药', sub: '休养生息 · 体质+20 银两+35', fx: { health: 2, silver: 35 } }
];

function doDaily(a: { id: string; name: string; fx: FxRecord }) {
  store.performDailyAction(a.id, a.fx, a.name);
}

const writtenVerse = ref('');
const contest = computed(() => store.state.poetryContest);
const question = computed(() => currentQuestion(store.state));
const quizActive = computed(() => !!contest.value);
const quizFinished = computed(() => !!contest.value?.finished);
const quizScore = computed(() => contest.value?.score ?? 0);
const quizLastFeedback = computed(() => contest.value?.feedback ?? '');

function interactPet(petId: string) {
  const pet = store.state.pets.find((p) => p.id === petId);
  if (!pet) return;
  if (!pet.owned) {
    if (store.state.pc.rankIdx < 2) return store.showToast('须晋升至「贵人」及以上方可领养御宠');
    if (store.state.pc.silver < 120) return store.showToast('领养御宠需备银 120 两');
    store.state.pc.silver -= 120;
    pet.owned = true;
    store.sfx('reward');
    store.showToast(`已迎回御宠「${pet.name}」！`);
    return;
  }
  if (!store.startTimedAction('pet-play', 1, 1, '本旬已陪过御宠。')) return;
  store.applyPcFx({ mood: 6, talent: pet.id === 'pet_thrush' ? 3 : 0, cunning: pet.id === 'pet_fox' ? 2 : 0 });
  store.sfx('reward');
  store.showToast(`与「${pet.name}」嬉戏互动，心境大好！`);
}


function protectPregnancy() {
  if (!store.state.pregnancy.active || store.state.pregnancy.protected) return store.showToast('当前无须再设安胎防护。');
  const tonic = store.state.items.find((x) => x.id === 'med_fetal_tonic');
  if (tonic && tonic.qty > 0) {
    tonic.qty--;
    store.state.pregnancy.protected = true;
    store.sfx('reward');
    store.showToast('服下「固本安胎散」，十月护胎防护已稳固！');
  } else if (store.state.pc.silver >= 100) {
    store.state.pc.silver -= 100;
    store.state.pregnancy.protected = true;
    store.sfx('reward');
    store.showToast('耗银 100 两延请太医日夜煎药安胎，护胎防护已设！');
  } else {
    store.showToast('行囊无固本安胎散且现银不足 100 两');
  }
}

function curePregnancyPoison() {
  const anti = store.state.items.find((x) => x.cat === '解药急救' && x.qty > 0);
  if (!anti) return store.showToast('行囊中暂无解药，请速赴太医院或内务府采买！');
  anti.qty--;
  const pType = store.state.pregnancy.poisoned?.type || '暗毒';
  store.state.pregnancy.poisoned = null;
  store.applyPcFx({ health: 6 });
  store.sfx('reward');
  store.showToast(`急服「${anti.name}」，化解体内的「${pType}」威胁！`);
}

function equipMask(id: string) {
  if(store.state.crisis.active||maskWait(store.state)||store.state.pc.maskId===id)return;
  pendingMaskId.value=id;
  store.sfx('click');
}
function confirmMask() {
  const id=pendingMaskId.value;
  pendingMaskId.value='';
  if (!changeMask(store.state, id)) return;
  store.sfx('click');
  store.showToast(`已切换社交假面为「${MASKS.find((m) => m.id === id)?.name}」`);
}

function repairMask() {
  if (store.state.pc.maskCrack <= 0) return store.showToast('当前假面天衣无缝，无需修复');
  if (!store.consumeAp(1)) return;
  store.state.pc.maskCrack = Math.max(0, store.state.pc.maskCrack - 26);
  store.applyPcFx({ mood: 4 });
  store.sfx('reward');
  store.showToast(`静心打磨言行，人设破绽降至 ${store.state.pc.maskCrack}%！`);
}

function pickOutfit(id: string) {
  const o = store.state.outfits.find((x) => x.id === id);
  if (!o) return;
  if (!o.owned) {
    const cost = 180;
    if (store.state.pc.silver < cost) return store.showToast(`尚衣局定制此华服需银 ${cost} 两`);
    store.state.pc.silver -= cost;
    o.owned = true;
    store.showToast(`已耗银 ${cost} 两定制并换上「${o.name}」！`);
  } else {
    store.showToast(`已换上华服「${o.name}」（${o.bonus}）`);
  }
  store.state.pc.outfitId = o.id;
  store.sfx('reward');
}

function buyDecor(id: string) {
  if (!palaceUnlocked.value) return store.showToast('晋升至嫔后方可装潢本宫。');
  const dc = store.state.palaceDecors.find((d) => d.id === id);
  if (!dc || store.state.palaceDecorId === id) return;
  if (!dc.owned) {
    if (store.state.pc.silver < dc.cost) return store.showToast(`装潢需银 ${dc.cost} 两`);
    store.state.pc.silver -= dc.cost;
    dc.owned = true;
    store.applyPcFx({ prestige: 4, mood: 4 });
  }
  store.state.palaceDecorId = dc.id;
  store.sfx('reward');
  store.showToast(`翠微宫已焕新装潢为「${dc.name}」！`);
}

function manageSubordinate(id: string, kind: 'reward' | 'scold') {
  if (!palaceUnlocked.value) return store.showToast('晋升至嫔后方可管辖同宫小主。');
  const sb = store.state.subordinates.find((x) => x.id === id);
  if (!sb) return;
  const person=store.state.npcs.find(n=>n.name===sb.name);
  if(person?.deceased)return store.showToast('故人已逝，不能再赏罚。');
  if (kind === 'reward') {
    if (store.state.pc.silver < 30) return store.showToast('赏赐需银 30 两');
    const proven=person&&person.bond>=700&&person.hostility<250&&store.state.year>=3&&
      ((store.state.relationships[person.id]?.trust??0)>=4||store.state.life.pacts.some(p=>p.person===person.id&&p.status==='active'));
    if(sb.loyalty>=78&&!proven)return store.showToast('还须相处至第三年、交情700、敌意低于250，并有信任4或履行中的盟约，才肯效忠。');
    if(sb.vassal)return store.showToast('对方已应下效忠，不必反复赏银。');
    if(!store.startTimedAction('subordinate-reward:'+id,6))return;
    store.state.pc.silver -= 30;
    sb.loyalty = Math.min(proven?90:78, sb.loyalty + 5);
    if(proven&&sb.loyalty>=80)sb.vassal=true;
    store.sfx('reward');
    store.showToast(`赏赐「${sb.name}」，忠诚升至 ${sb.loyalty}${sb.vassal ? '（已收为死忠附庸！）' : ''}`);
  } else {
    if (sb.fear >= 100 || !store.consumeAp(1)) return;
    sb.fear = Math.min(100, sb.fear + 18);
    store.applyPcFx({ prestige: 3, ruthless: 2 });
    store.sfx('click');
    store.showToast(`敲打立威，「${sb.name}」敬畏升至 ${sb.fear}`);
  }
}

function judgeCandidate(id: string, status: '留牌子' | '撂牌子') {
  const result = judgeCourtCandidate(store.state, id, status);
  store.sfx(result.ok ? 'reward' : 'warn');
  store.showToast(result.message);
}
</script>

<template>
  <!-- 1. 起居与御宠 -->
  <template v-if="sheet.name === 'chamber_daily'">
    <div class="p-4 border-b border-[var(--sheet-border)] flex items-center justify-between">
      <span class="font-serif-cn font-bold text-base">翠微宫起居 · 修习与御宠</span>
      <button class="p-1" @click="store.closeSheet()"><X class="w-4 h-4" /></button>
    </div>
    <div class="p-4 space-y-3 overflow-y-auto thin-scroll text-xs">
      <div class="parchment-subcard rounded-2xl p-2.5 space-y-0.5 border border-[#B68938]/35">
        <div class="flex items-center justify-between gap-2">
          <span class="font-serif-cn font-bold sheet-gold">{{ seasonInfo.elegantName }} · {{ seasonInfo.seasonLabel }}</span>
          <span class="text-[10.5px] sheet-jade font-semibold">{{ seasonInfo.bonusHint }}</span>
        </div>
        <div class="text-[11px] sheet-muted leading-relaxed">{{ seasonInfo.atmosphere }}</div>
      </div>
      <div class="grid grid-cols-2 gap-2">
        <button
          v-for="a in dailyList"
          :key="a.id"
          class="parchment-subcard rounded-2xl p-3 text-left hover:brightness-95 disabled:opacity-50"
          :disabled="a.id === 'garden_herb' && !herbGardenUnlocked"
          @click="doDaily(a)"
        >
          <div class="font-bold">{{ a.name }}</div>
          <div class="text-[10.5px] sheet-muted mt-0.5">{{ a.id === 'garden_herb' && !herbGardenUnlocked ? '贵人位解锁' : a.sub + ' (-1 AP)' }}</div>
        </button>
      </div>
      <div class="grid grid-cols-3 gap-2">
        <button class="py-2 rounded-full bg-[#B68938] text-[#1D3832] font-bold" @click="store.openSheet('poetry_quiz')">
          曲水飞花令
        </button>
        <button class="py-2 rounded-full bg-[#1E423A] text-[#FBF4E4] font-bold" @click="store.openSheet('craft')">
          制香制药
        </button>
        <button class="py-2 rounded-full parchment-subcard font-bold" @click="store.openSheet('fast_forward')">
          闭门蛰伏
        </button>
      </div>
      <section v-if="store.state.lifeCycle?.plot?.status === 'active'" class="parchment-subcard rounded-2xl p-3 space-y-2">
        <div class="font-bold sheet-gold">{{ store.state.lifeCycle.plot.kind === 'separate' ? '移养与赐药风声' : '御药案暗流' }} · 第{{ store.state.lifeCycle.plot.stage + 1 }}段</div>
        <p class="sheet-muted">每次应对至少隔三旬。可赴太医院保全脉案，联络旧交作保；谋划中的案件也可主动收手。</p>
        <button v-if="store.state.lifeCycle.plot.kind === 'separate'" class="w-full py-2 rounded-full parchment-subcard" @click="store.answerMortalPlot('escape')">赴外城暂避（须先验放、可靠落脚处及300两）</button>
        <button class="w-full py-2 rounded-full parchment-subcard" @click="store.answerMortalPlot('backer')">联络朝臣具保结（1 AP）</button>
        <button v-if="store.state.lifeCycle.plot.kind === 'regicide'" class="w-full py-2 rounded-full parchment-subcard" @click="store.answerMortalPlot('advance')">筹备下一段（1 AP · 200两 · 可能失败）</button>
        <button v-if="store.state.lifeCycle.plot.kind === 'regicide'" class="w-full py-2 rounded-full parchment-subcard" @click="store.answerMortalPlot('abandon')">收手，留下已发生的旧事</button>
      </section>
      <details v-if="!store.mortalPlanBlock()" class="parchment-subcard rounded-2xl p-3 text-xs">
        <summary class="cursor-pointer">禁中险局</summary>
        <p class="sheet-muted my-2">此案会留下不可轻易抹去的往来。准备不足会熔断，败露会引来追查。</p>
        <button class="w-full py-2 rounded-full bg-[#8E2A2A] text-[#FBF4E4]" @click="store.beginMortalPlan()">筹划御药案（2 AP）</button>
      </details>
      <div class="space-y-1.5 pt-1">
        <div class="font-bold sheet-gold">寝宫御宠（贵人及以上解锁领养 · 120两）</div>
        <div
          v-for="pet in store.state.pets"
          :key="pet.id"
          class="parchment-subcard rounded-2xl p-2.5 flex items-center justify-between gap-2"
        >
          <div class="min-w-0">
            <div class="font-bold">{{ pet.name }}</div>
            <div class="text-[10.5px] sheet-muted">{{ pet.desc }}</div>
          </div>
          <button
            class="px-3 py-1 rounded-full font-bold shrink-0 text-[11px] disabled:opacity-50"
            :class="pet.owned ? 'bg-[#1E423A] text-[#FBF4E4]' : 'border border-[#1E423A]/40'"
            :disabled="!pet.owned && !herbGardenUnlocked"
            @click="interactPet(pet.id)"
          >
            {{ pet.owned ? '抚育 (-1AP)' : '领养 120两' }}
          </button>
        </div>
      </div>
    </div>
  </template>

  <!-- 2. 承恩与十月护胎 -->
  <template v-else-if="sheet.name === 'consort'">
    <div class="p-4 border-b border-[var(--sheet-border)] flex items-center justify-between">
      <span class="font-serif-cn font-bold text-base">承恩侍寝 · 绿头牌与十月护胎</span>
      <button class="p-1" @click="store.closeSheet()"><X class="w-4 h-4" /></button>
    </div>
    <div class="p-4 space-y-3 overflow-y-auto thin-scroll text-xs">
      <div class="parchment-subcard rounded-2xl p-3 space-y-1.5">
        <div class="flex justify-between font-bold">
          <span>今旬承恩</span>
          <span :class="store.state.consort.summoned ? 'text-rose-700' : 'sheet-muted'">
            {{ stayBlock && store.state.consort.summoned ? stayBlock :
              store.state.consort.summoned ? (stayOffered ? '奉旨留宿' : '已翻绿头牌') :
              store.state.consort.attendedTurn === store.currentTurn() ? '本旬已承恩' :
              `未得召幸 · 下旬翻牌约 ${greenTabletRate.toFixed(1)}%` }}
          </span>
        </div>
        <section v-if="store.state.consort.tabletHistory?.length" class="rounded-xl bg-[#996625]/10 p-3 space-y-2">
          <div class="font-bold sheet-jade">敬事房 · {{ store.state.consort.tabletHistory[0] }}</div>
          <template v-if="tabletRival(store.state)">
            <p class="sheet-muted">御辇尚未到殿。截驾会添破绽，若被察觉还会结怨。每次需 1 行动点，也可静观其变。</p>
            <div class="flex flex-wrap gap-2">
              <button v-for="(label, key) in { music: '隔水献曲', petition: '急呈宫务', cover: '替人遮掩' }" :key="key"
                class="rounded-full px-3 py-2 bg-[#1E423A] text-[#FBF4E4] disabled:opacity-50" :disabled="store.state.ap < 1"
                @click="store.showToast(answerTablet(store.state, key))">{{ label }}</button>
            </div>
          </template>
          <details v-if="store.state.consort.tabletHistory.length > 1" class="sheet-muted text-[11px]">
            <summary class="cursor-pointer">翻阅近旬起居注</summary>
            <div v-for="(line, i) in store.state.consort.tabletHistory.slice(1)" :key="i" class="mt-1">{{ line }}</div>
          </details>
        </section>
        <div class="text-[10.5px] sheet-muted">
          圣宠 {{ store.state.pc.favor }} · 忌惮 {{ store.state.pc.suspicion }} · 避子汤状态：{{
            store.state.consort.avoidConceive ? '已服（本月避孕）' : '未服'
          }}
        </div>
        <div v-if="newbieGrace" class="rounded-xl bg-emerald-700/10 border border-emerald-700/25 px-2.5 py-1.5 text-[11px] text-emerald-900">
          ✨ <b>新秀三月红利期生效中</b>（入宫首三月敬事房天然保留新秀露脸权重，避免开局坐冷板凳）
        </div>
        <div class="pt-1">
          <button
            class="w-full py-2 rounded-full font-bold"
            :class="stayBlock ? 'parchment-subcard opacity-60' : 'bg-[#8E2A2A] text-[#FBF4E4]'"
            :disabled="!!stayBlock"
            @click="store.attendEmperor()"
          >
            {{ stayOffered ? '应旨留宿' : '奉召伴驾（1 AP）' }}
          </button>
        </div>
      </div>

      <!-- 敬事房打点统一入口：首次承宠前（新人破冰 50 两/赠物） · 首次承宠后（高位/暗桩 80 两） -->
      <div class="parchment-subcard rounded-2xl p-3 space-y-2 border border-[#B68938]/35">
        <div class="flex items-center justify-between gap-2">
          <span class="font-bold sheet-gold">打点敬事房 · 挪绿头牌</span>
          <span v-if="tabletBribedThisTurn" class="text-[10.5px] sheet-jade font-bold">本旬已打点</span>
          <span v-else class="text-[10px] px-2 py-0.5 rounded-full bg-[#B68938]/15 sheet-gold font-semibold">
            {{ firstConsortPending ? '新人破冰 · 50 两' : '高位/暗桩专属 · 80 两' }}
          </span>
        </div>
        <p class="text-[11px] sheet-muted leading-relaxed">
          {{ firstConsortPending
            ? '首次承宠前可走新人破冰通道：花 50 两银子或赠 1 件亲绣香囊 / 江南胭脂匣打点小太监，将绿头牌挪到头排，大幅拉高下旬翻牌率。'
            : '首次承宠后须晋至贵人及以上或有敬事房暗桩引荐，耗银 80 两打点总管递牌在前，显著提高下旬翻牌机会。' }}
        </p>
        <div v-if="firstConsortPending" class="grid grid-cols-3 gap-1.5">
          <button
            class="py-1.5 px-2 rounded-full bg-[#1E423A] text-[#FBF4E4] font-bold text-[11px] disabled:opacity-45"
            :disabled="!!frontRowBlock || store.state.pc.silver < tabletCost"
            @click="store.moveTabletFrontRow('silver')"
          >
            {{ tabletCost }} 两挪牌
          </button>
          <button
            class="py-1.5 px-2 rounded-full parchment-subcard font-bold text-[11px] disabled:opacity-45"
            :disabled="!!frontRowBlock || sachetQty <= 0"
            @click="store.moveTabletFrontRow('gift_sachet')"
          >
            赠香囊 (×{{ sachetQty }})
          </button>
          <button
            class="py-1.5 px-2 rounded-full parchment-subcard font-bold text-[11px] disabled:opacity-45"
            :disabled="!!frontRowBlock || rougeQty <= 0"
            @click="store.moveTabletFrontRow('beauty_rouge_box')"
          >
            赠胭脂 (×{{ rougeQty }})
          </button>
        </div>
        <button
          v-else
          class="w-full py-2 rounded-full bg-[#1E423A] text-[#FBF4E4] font-bold text-[11.5px] disabled:opacity-45"
          :disabled="!!frontRowBlock || store.state.pc.silver < tabletCost"
          @click="store.moveTabletFrontRow('silver')"
        >
          {{ tabletBribedThisTurn ? '已递牌待下旬' : `打点敬事房（${tabletCost} 两）` }}
        </button>
        <p v-if="frontRowBlock" class="text-[10.5px] sheet-muted">{{ frontRowBlock }}</p>
      </div>

      <!-- 新人破冰路 2：公域蹲点偶遇 -->
      <div class="parchment-subcard rounded-2xl p-3 space-y-2">
        <div class="font-bold sheet-jade">公域蹲点偶遇 · 打听御驾去向</div>
        <p class="text-[11px] sheet-muted leading-relaxed">
          养心殿进不去，但陛下每旬会赴御花园、慈宁佛堂或观星台散心。花 20 两问洒扫小太监，换好贴合帝王性格的假面与妆造去蹲点即可拼才貌破冰。
        </p>
        <div v-if="publicHintActive" class="rounded-xl bg-[#B68938]/12 p-2.5 space-y-1.5">
          <div class="font-bold text-[#1D3832]">本旬线报：陛下午后将赴「{{ publicSpot.name }}」</div>
          <div class="text-[10.5px] sheet-muted">{{ publicSpot.hint }} · 当前妆造/假面预计破冰胜算 <b>{{ publicRate }}%</b></div>
          <button class="w-full py-1.5 rounded-full bg-[#1E423A] text-[#FBF4E4] font-bold" @click="jumpToPublicSpot">
            前往「{{ publicSpot.name }}」蹲点偶遇 →
          </button>
        </div>
        <button
          v-else
          class="w-full py-2 rounded-full bg-[#1E423A] text-[#FBF4E4] font-bold disabled:opacity-45"
          :disabled="store.state.pc.silver < 20 || store.state.emp.deceased || store.state.pc.rankIdx >= 8"
          @click="store.inquireEmperorSpot()"
        >
          花 20 两向洒扫小太监打听陛下本旬去向
        </button>
      </div>

      <!-- 反套路提示：黄金发育期 -->
      <div class="rounded-2xl bg-[#1E423A]/8 border border-[#1E423A]/20 p-3 space-y-1">
        <div class="font-serif-cn font-bold text-[#1D3832]">深宫潜规则 · 见不到皇帝，其实是黄金发育期</div>
        <p class="text-[11px] leading-relaxed text-[#3A352A]">
          初入宫未获圣宠时，帝王疑心极低、高位妃嫔也懒得把你当对手。你既可用上方挪绿头牌、公域蹲点、慈宁宫刷太后好感（≥550赐宠）、高位宠妃蹭局或五月端午/十月万寿献艺破冰，也可以故意前半年先不见驾——趁无人盯梢闷头在宫外经营暗庄行市攒第一桶金、收买眼线、刷满属性和把柄，再突然杀出来争宠！
        </p>
      </div>

      <div v-if="store.state.pregnancy.active" class="parchment-subcard rounded-2xl p-3 space-y-2 border-2 border-rose-700/35">
        <div class="font-bold text-rose-800">
          {{ store.state.pregnancy.discovered ? `十月护胎中 · 已孕 ${store.state.pregnancy.month}/10 月` : `隐秘暗孕中 · 第 ${store.state.pregnancy.month} 月` }}
        </div>
        <div class="text-[11px] sheet-muted">
          安胎防护：{{ store.state.pregnancy.protected ? '已稳固' : '未设防护（易滑胎）' }} ·
          暗毒警报：{{ store.state.pregnancy.poisoned ? `⚠️ 疑中「${store.state.pregnancy.poisoned.type}」！` : '暂无异常' }}
        </div>
        <div class="flex gap-2">
          <button class="flex-1 py-2 rounded-full bg-[#1E423A] text-[#FBF4E4] font-bold" @click="protectPregnancy">
            安胎护脉
          </button>
          <button
            v-if="store.state.pregnancy.poisoned"
            class="flex-1 py-2 rounded-full bg-[#8E2A2A] text-[#FBF4E4] font-bold"
            @click="curePregnancyPoison"
          >
            急服解药排毒
          </button>
        </div>
      </div>
    </div>
  </template>

  <!-- 3. 行囊（60 件道具） -->
  <template v-else-if="sheet.name === 'inventory'">
    <div class="p-4 border-b border-[var(--sheet-border)] flex items-center justify-between">
      <span class="font-serif-cn font-bold text-base">贴身行囊（已持有 {{ ownedItems.length }} 种）</span>
      <button class="p-1" @click="store.closeSheet()"><X class="w-4 h-4" /></button>
    </div>
    <div class="p-4 space-y-3 overflow-y-auto thin-scroll text-xs">
      <div class="flex flex-wrap gap-1.5">
        <button
          v-for="c in invCats"
          :key="c"
          class="px-2.5 py-1 rounded-full text-[11px]"
          :class="invCat === c ? 'bg-[#1E423A] text-[#FBF4E4] font-bold' : 'parchment-subcard'"
          @click="invCat = c"
        >
          {{ c }}
        </button>
      </div>
      <div v-if="!filteredInvItems.length" class="p-4 text-center sheet-muted">
        该分类下暂无持有物品，可前往「舆图 → 内务府采办司」或「京城鬼市」采购！
      </div>
      <div class="space-y-2">
        <div
          v-for="it in filteredInvItems"
          :key="it.id"
          class="parchment-subcard rounded-2xl p-3 flex items-center justify-between gap-2"
        >
          <div class="min-w-0">
            <div class="font-bold">{{ it.name }} <span class="sheet-jade">×{{ it.qty }}</span></div>
            <div class="text-[10.5px] sheet-muted">{{ it.desc }}</div>
          </div>
          <button
            class="px-3.5 py-1.5 rounded-full bg-[#1E423A] text-[#FBF4E4] font-bold shrink-0"
            @click="store.useOrBuyItem(it.id, false)"
          >
            {{ ['intel_disguise_pass','intel_makeup_kit','rare_map_escape'].includes(it.id) ? '赴宫门使用' : '使用' }}
          </button>
        </div>
      </div>
    </div>
  </template>

  <!-- 4. 凤印与中宫立后管理 -->
  <template v-else-if="sheet.name === 'phoenix'">
    <div class="p-4 border-b border-[var(--sheet-border)] flex items-center justify-between">
      <span class="font-serif-cn font-bold text-base">凤印管理 · 位分考核与中宫立后</span>
      <button class="p-1" @click="store.closeSheet()"><X class="w-4 h-4" /></button>
    </div>
    <div class="p-4 space-y-3 overflow-y-auto thin-scroll text-xs">
      <div class="flex flex-wrap gap-1.5">
        <button
          v-for="tb in [
            { id: 'rank', label: '位分考核' },
            { id: 'queen', label: '中宫与立后' },
            { id: 'subs', label: '同宫小主' },
            { id: 'decor', label: '装潢本宫' },
            { id: 'draft', label: '大选秀掌眼' }
          ]"
          :key="tb.id"
          class="px-3 py-1 rounded-full text-[11px]"
          :class="phoenixTab === tb.id ? 'bg-[#1E423A] text-[#FBF4E4] font-bold' : 'parchment-subcard'"
          @click="phoenixTab = tb.id"
        >
          {{ tb.label }}
        </button>
      </div>

      <div v-if="phoenixTab === 'rank'" class="space-y-2.5">
        <div class="parchment-subcard rounded-2xl p-3 space-y-1">
          <div class="font-bold text-sm">
            当前位分：{{ store.currentRank.name }}（月例净入 {{ monthlyAllowance(store.state.pc.rankIdx,store.state.pc.courtesyTitle).sal }} 两 · 在位 {{ store.state.pc.monthsInRank }} 月）
          </div>
          <div class="sheet-muted">当前特权：{{ store.currentRank.power }}</div>
          <p v-if="seniorRankSupport(store.state)" class="sheet-muted">{{ seniorRankSupport(store.state) }}。交情700且敌意低于300的知己、交情650且无宿仇的朝臣各计一份，民望700另计一份。</p>
          <div v-if="nextPromoRule" class="pt-1 text-[11px]">
            圣宠 {{ store.state.pc.favor }} · 威望 {{ store.state.pc.prestige }} · 忌惮 {{ store.state.pc.suspicion }}<br />下一级【{{ nextRankLabel }}】门槛：资历 ≥ {{ nextPromoRule.months }} 月 · 圣宠 ≥ {{ nextPromoRule.favor }} · 威望 ≥ {{ nextPromoRule.prestige }}（已计子嗣、礼部与记功减免，忌惮须 &lt; 550）
          </div>
          <div v-else class="pt-1 text-[11px] font-bold sheet-gold">
            常规晋升已达封顶，中宫皇后须前往「中宫与立后」经由立后大议晋封！
          </div>
        </div>
        <div class="space-y-1">
          <div
            v-for="(rk, idx) in RANKS"
            :key="rk.name"
            class="px-3 py-1.5 rounded-xl flex items-center justify-between text-[11px]"
            :class="idx === store.state.pc.rankIdx ? 'bg-[#1E423A] text-[#FBF4E4] font-bold' : 'parchment-subcard'"
          >
            <span>{{ idx + 1 }}. {{ rk.name }}（月例 {{ rk.salary }} 两，宫务 {{ monthlyAllowance(idx).upkeep }} 两）</span>
            <span class="opacity-80">{{ rk.power }}</span>
          </div>
        </div>
      </div>

      <div v-else-if="phoenixTab === 'queen'" class="space-y-3">
        <div class="parchment-subcard rounded-2xl p-3 space-y-1.5">
          <div class="font-bold text-sm">
            当前中宫状态：{{ store.state.queenState.status === 'vacant' ? '【中宫空悬！】' : store.state.queenState.holderName }}
          </div>
          <div class="sheet-muted">
            帝王暴戾 {{ store.state.emp.tyranny }}/100 · 中宫空悬、任皇贵妃满十二月且威望达到 900 时，可参加立后大议。
          </div>
        </div>
        <button
          v-if="store.state.queenState.status === 'active' && store.state.queenState.holderNpcId !== 'pc'"
          class="w-full py-2.5 rounded-full bg-[#8E2A2A] text-[#FBF4E4] font-bold disabled:opacity-50"
          :disabled="!!deposeBlock"
          @click="store.handleDeposeQueen()"
        >
          联手前朝参劾废后（-1 AP）
        </button>
        <p v-if="store.state.queenState.status === 'active' && store.state.queenState.holderNpcId !== 'pc' && deposeBlock" class="sheet-muted">
          {{ deposeBlock }}
        </p>
        <button
          v-if="store.state.queenState.status === 'vacant'"
          class="w-full py-2.5 rounded-full bg-[#1E423A] text-[#FBF4E4] font-bold disabled:opacity-50"
          :disabled="!!selectionBlock"
          @click="store.openSheet('empress_selection', { bonusNote: '', extraPts: 0 })"
        >
          开启立后大议 →
        </button>
        <p v-if="store.state.queenState.status === 'vacant' && selectionBlock" class="sheet-muted">{{ selectionBlock }}</p>
      </div>

      <div v-else-if="phoenixTab === 'subs'" class="space-y-2">
        <div v-if="!palaceUnlocked" class="parchment-subcard rounded-2xl p-3 sheet-muted">晋升至嫔后方可管辖同宫小主。</div>
        <template v-else>
          <div
            v-for="sb in store.state.subordinates"
            :key="sb.id"
            class="parchment-subcard rounded-2xl p-3 flex items-center justify-between gap-2"
          >
            <div>
              <div class="font-bold">{{ sb.name }} · {{ sb.title }} <span v-if="sb.vassal" class="sheet-jade">【死忠附庸】</span></div>
              <div class="text-[10.5px] sheet-muted">忠诚 {{ sb.loyalty }} · 敬畏 {{ sb.fear }}</div>
            </div>
            <div class="flex gap-1.5">
              <button class="px-2.5 py-1 rounded-full parchment-subcard font-bold" @click="store.speakWithSupportingCharacter(sb.id)">听回话</button>
              <button v-if="store.lifeEpisode(sb.id)" class="px-2.5 py-1 rounded-full parchment-subcard" @click="store.openLifeEpisode(sb.id)">{{ store.lifeEpisode(sb.id) }}（1 AP）</button>
              <button class="px-2.5 py-1 rounded-full bg-[#1E423A] text-[#FBF4E4] font-bold" @click="manageSubordinate(sb.id, 'reward')">赏 30两</button>
              <button class="px-2.5 py-1 rounded-full border border-[#8E2A2A]/40 text-[#8E2A2A] font-bold disabled:opacity-50"
                :disabled="sb.fear >= 100 || store.state.ap < 1" @click="manageSubordinate(sb.id, 'scold')">敲打 · 1 点</button>
            </div>
          </div>
        </template>
      </div>

      <div v-else-if="phoenixTab === 'decor'" class="space-y-2">
        <div v-if="!palaceUnlocked" class="parchment-subcard rounded-2xl p-3 sheet-muted">晋升至嫔后方可装潢本宫。</div>
        <div
          v-for="dc in store.state.palaceDecors"
          :key="dc.id"
          class="parchment-subcard rounded-2xl p-3 flex items-center justify-between gap-2"
        >
          <div>
            <div class="font-bold">{{ dc.name }} <span v-if="store.state.palaceDecorId === dc.id" class="sheet-jade">（使用中）</span></div>
            <div class="text-[10.5px] sheet-muted">{{ dc.bonus }}</div>
          </div>
          <button v-if="palaceUnlocked && store.state.palaceDecorId !== dc.id" class="px-3 py-1 rounded-full bg-[#1E423A] text-[#FBF4E4] font-bold" @click="buyDecor(dc.id)">
            {{ dc.owned ? '切换' : `${dc.cost}两装潢` }}
          </button>
        </div>
      </div>

      <div v-else class="space-y-2">
        <div v-if="draftBlock" class="parchment-subcard rounded-2xl p-3 sheet-muted">{{ draftBlock }}</div>
        <template v-else>
          <div v-if="verdictBlock" class="sheet-muted">{{ verdictBlock }}</div>
          <div
            v-for="c in store.state.courtCandidates"
            :key="c.id"
            class="parchment-subcard rounded-2xl p-3 flex items-center justify-between gap-2"
          >
            <div class="flex items-center gap-2">
              <img :src="getHeadUrl(c.look)" class="w-9 h-9 rounded-full object-cover" />
              <div>
                <div class="font-bold">{{ c.name }} · {{ c.origin }}</div>
                <div class="text-[10.5px] sheet-muted">当前裁决：{{ c.status }}</div>
                <button class="mt-1 underline underline-offset-2" @click="store.speakWithSupportingCharacter(c.id)">请她回话</button>
              </div>
            </div>
            <div v-if="!verdictBlock && c.status === '待定'" class="flex gap-1.5">
              <button class="px-2.5 py-1 rounded-full bg-[#1E423A] text-[#FBF4E4] font-bold" @click="judgeCandidate(c.id, '留牌子')">留牌子</button>
              <button class="px-2.5 py-1 rounded-full border border-[#8E2A2A]/40 text-[#8E2A2A] font-bold" @click="judgeCandidate(c.id, '撂牌子')">撂牌子</button>
            </div>
          </div>
        </template>
      </div>
    </div>
  </template>

  <!-- 5. 八重社交假面 -->
  <template v-else-if="sheet.name === 'mask'">
    <div class="p-4 border-b border-[var(--sheet-border)] flex items-center justify-between">
      <span class="font-serif-cn font-bold text-base">八重社交假面（当前破绽 {{ store.state.pc.maskCrack }}%）</span>
      <button class="p-1" @click="store.closeSheet()"><X class="w-4 h-4" /></button>
    </div>
    <div class="p-4 space-y-3 overflow-y-auto thin-scroll text-xs">
      <div class="parchment-subcard rounded-2xl p-3 flex items-center justify-between gap-2">
        <div>
          <div class="font-bold">当前生效：{{ store.currentMask.name }}</div>
          <div class="text-[10.5px] sheet-muted">{{ store.getMaskMods().label }}</div>
        </div>
        <button class="px-3.5 py-1.5 rounded-full bg-[#1E423A] text-[#FBF4E4] font-bold shrink-0" @click="repairMask">
          修复人设 (-1AP)
        </button>
      </div>
      <p class="sheet-muted">{{ store.state.crisis.active ? '御前大案未结，暂不可换面。' : maskWait(store.state) ? '还须 ' + maskWait(store.state) + ' 旬方可换面' : '换面后须等一年（36 旬）才可再换。修复不受此限。' }}</p>
      <section v-if="pendingMask" role="alertdialog" aria-labelledby="mask-confirm-title" aria-describedby="mask-confirm-description" class="parchment-subcard rounded-2xl p-4 space-y-3">
        <h3 id="mask-confirm-title" class="font-serif-cn font-bold text-base">确认换作「{{ pendingMask.name }}」？</h3>
        <p id="mask-confirm-description">当前为「{{ store.currentMask.name }}」。确认后一年（36旬）内不能再次切换，修复人设仍可使用。</p>
        <p class="sheet-muted">{{ MASK_EFFECTS[pendingMask.id]?.label || pendingMask.desc }}</p>
        <p class="sheet-jade">{{ maskTrade(pendingMask.id) }}</p>
        <div class="grid grid-cols-2 gap-2">
          <button autofocus class="py-3 rounded-xl parchment-subcard font-bold" @click="pendingMaskId=''">暂不切换</button>
          <button class="py-3 rounded-xl bg-[#1E423A] text-[#FBF4E4] font-bold" @click="confirmMask">确认切换</button>
        </div>
      </section>
      <div v-else class="grid grid-cols-1 @sm:grid-cols-2 gap-2">
        <button
          v-for="m in MASKS"
          :key="m.id"
          class="parchment-subcard rounded-2xl p-3 text-left transition"
          :class="store.state.pc.maskId === m.id ? 'ring-2 ring-[#1E423A]' : ''"
          :disabled="store.state.crisis.active || store.state.pc.maskId === m.id || maskWait(store.state) > 0"
          @click="equipMask(m.id)"
        >
          <div class="font-bold">{{ m.name }}</div>
          <div class="text-[10.5px] sheet-muted mt-0.5">{{ MASK_EFFECTS[m.id]?.label || m.desc }}</div>
          <div class="text-[10.5px] sheet-jade mt-1">{{ maskTrade(m.id) }}</div>
        </button>
      </div>
    </div>
  </template>

  <!-- 6. 妆造（49 立绘 + 15 华服） -->
  <template v-else-if="sheet.name === 'wardrobe'">
    <div class="p-4 border-b border-[var(--sheet-border)] flex items-center justify-between">
      <span class="font-serif-cn font-bold text-base">东暖阁妆台 · 立绘与十五套华服</span>
      <button class="p-1" @click="store.closeSheet()"><X class="w-4 h-4" /></button>
    </div>
    <div class="p-4 space-y-3 overflow-y-auto thin-scroll text-xs">
      <div class="grid grid-cols-2 gap-2">
        <button
          class="py-2 rounded-full font-bold"
          :class="wardrobeSub === 'looks' ? 'bg-[#1E423A] text-[#FBF4E4]' : 'parchment-subcard'"
          @click="wardrobeSub = 'looks'"
        >
          立绘形象 ({{ availableLooks.length }})
        </button>
        <button
          class="py-2 rounded-full font-bold"
          :class="wardrobeSub === 'outfits' ? 'bg-[#1E423A] text-[#FBF4E4]' : 'parchment-subcard'"
          @click="wardrobeSub = 'outfits'"
        >
          十五套华服 ({{ store.state.outfits.length }})
        </button>
      </div>

      <div v-if="wardrobeSub === 'looks'" class="grid grid-cols-4 @sm:grid-cols-5 gap-2">
        <button
          v-for="lk in availableLooks"
          :key="lk.id"
          class="p-1.5 rounded-xl parchment-subcard flex flex-col items-center gap-1"
          :class="store.state.pc.lookId === lk.id ? 'ring-2 ring-[#1E423A]' : ''"
          @click="store.state.pc.lookId = lk.id; store.sfx('reward'); store.showToast(`已切换立绘「${lk.name}」`)"
        >
          <img :src="getHeadUrl(lk.id)" class="w-12 h-12 rounded-lg object-cover" />
          <span class="text-[10px] truncate w-full text-center font-semibold">{{ lk.name }}</span>
        </button>
      </div>

      <div v-else class="space-y-2">
        <div
          v-for="o in store.state.outfits"
          :key="o.id"
          class="parchment-subcard rounded-2xl p-3 flex items-center justify-between gap-2"
        >
          <div>
            <div class="font-bold">
              {{ o.name }} <span class="text-[10px] sheet-muted font-normal">· {{ o.cat }}</span>
            </div>
            <div class="text-[10.5px] sheet-muted">{{ o.bonus }}</div>
          </div>
          <button
            class="px-3 py-1 rounded-full font-bold shrink-0"
            :class="store.state.pc.outfitId === o.id ? 'bg-emerald-700 text-white' : 'bg-[#1E423A] text-[#FBF4E4]'"
            @click="pickOutfit(o.id)"
          >
            {{ store.state.pc.outfitId === o.id ? '穿着中' : o.owned ? '换装' : '180两定制' }}
          </button>
        </div>
      </div>
    </div>
  </template>

  <!-- 7. 主角履历 -->
  <template v-else-if="sheet.name === 'protagonist'">
    <div class="p-4 border-b border-[var(--sheet-border)] flex items-center justify-between">
      <span class="font-serif-cn font-bold text-base">玉牒履历 · {{ store.state.pc.name }}</span>
      <button class="p-1" @click="store.closeSheet()"><X class="w-4 h-4" /></button>
    </div>
    <div class="p-4 space-y-3 overflow-y-auto thin-scroll text-xs">
      <div class="parchment-subcard rounded-2xl p-3 flex items-center gap-3">
        <img :src="getHeadUrl(store.state.pc.lookId)" class="w-14 h-14 rounded-2xl object-cover border border-[#DFC793]" />
        <div class="space-y-0.5">
          <div class="font-serif-cn font-bold text-sm">
            {{ store.state.pc.name }} · {{ store.currentRank.name }}（{{ store.state.pc.age }}岁）
          </div>
          <div class="sheet-muted">
            出身：{{ store.state.pc.gender === 'male' ? pcOrigin.maleName : pcOrigin.name }} · 性格：{{ pcPers.name }}
          </div>
          <div class="sheet-muted">
            当朝天子：{{ store.state.emp.name }}（{{ empPers.name }} · 暴戾 {{ store.state.emp.tyranny }}/100）
          </div>
        </div>
      </div>

      <div class="grid grid-cols-3 @sm:grid-cols-4 gap-2 text-center">
        <div class="parchment-subcard rounded-xl p-2">容貌<br /><b>{{ store.state.pc.beauty }}</b></div>
        <div class="parchment-subcard rounded-xl p-2">心计<br /><b>{{ store.state.pc.cunning }}</b></div>
        <div class="parchment-subcard rounded-xl p-2">才艺<br /><b>{{ store.state.pc.talent }}</b></div>
        <div class="parchment-subcard rounded-xl p-2">体质<br /><b>{{ store.state.pc.health }}</b></div>
        <div class="parchment-subcard rounded-xl p-2">心境<br /><b>{{ store.state.pc.mood }}</b></div>
        <div class="parchment-subcard rounded-xl p-2">福缘<br /><b>{{ store.state.pc.luck }}</b></div>
        <div class="parchment-subcard rounded-xl p-2">圣宠<br /><b class="sheet-gold">{{ store.state.pc.favor }}</b></div>
        <div class="parchment-subcard rounded-xl p-2">威望<br /><b class="sheet-jade">{{ store.state.pc.prestige }}</b></div>
        <div class="parchment-subcard rounded-xl p-2">忌惮<br /><b class="text-rose-700">{{ store.state.pc.suspicion }}</b></div>
        <div class="parchment-subcard rounded-xl p-2">狠辣<br /><b>{{ store.state.pc.ruthless }}</b></div>
        <div class="parchment-subcard rounded-xl p-2">势力<br /><b>{{ store.state.pc.family }}</b></div>
        <div class="parchment-subcard rounded-xl p-2">兵权/民望<br /><b>{{ store.state.pc.military }}/{{ store.state.pc.popularity }}</b></div>
      </div>

      <div class="parchment-subcard rounded-2xl p-3 space-y-1">
        <div class="font-bold">天赋词条</div>
        <div v-for="t in pcTraits" :key="t.id" class="text-[11px]">
          <b>{{ t.name }}</b>：<span class="sheet-muted">{{ t.desc }}</span>
        </div>
      </div>
    </div>
  </template>

  <!-- 8. 制香制药工坊 -->
  <template v-else-if="sheet.name === 'craft'">
    <div class="p-4 border-b border-[var(--sheet-border)] flex items-center justify-between">
      <span class="font-serif-cn font-bold text-base">寝宫 · 制香制药工坊</span>
      <button class="p-1" @click="store.closeSheet()"><X class="w-4 h-4" /></button>
    </div>
    <div class="p-4 space-y-2 overflow-y-auto thin-scroll text-xs">
      <div
        v-for="r in store.craftRecipes"
        :key="r.id"
        class="parchment-subcard rounded-2xl p-3 flex items-center justify-between gap-2"
      >
        <div>
          <div class="font-bold">
            {{ store.state.items.find((x) => x.id === r.id)?.name }}
            <span class="text-[10px] sheet-muted font-normal">
              （持有 ×{{ store.state.items.find((x) => x.id === r.id)?.qty || 0 }}）
            </span>
          </div>
          <div class="text-[10.5px] sheet-muted mt-0.5">{{ r.desc }}</div>
        </div>
        <div class="flex flex-col sm:flex-row gap-1.5 shrink-0">
          <button
            class="px-3 py-1.5 rounded-full bg-[#B68938] text-[#1D3832] font-bold whitespace-nowrap"
            @click="store.openAlchemyMiniGame(r.id)"
          >
            控火开炉 (双倍)
          </button>
          <button
            class="px-3 py-1.5 rounded-full bg-[#1E423A] text-[#FBF4E4] font-bold whitespace-nowrap"
            @click="store.craftRecipe(r.id, r.cost)"
          >
            {{ r.cost }}两速炼
          </button>
        </div>
      </div>
    </div>
  </template>

  <!-- 9. 闭门蛰伏 -->
  <template v-else-if="sheet.name === 'next_month'">
    <div class="p-4 border-b border-[var(--sheet-border)] flex items-center justify-between">
      <span class="font-serif-cn font-bold text-base">提前进入下月</span>
      <button class="p-1" aria-label="继续本月" @click="store.closeSheet()"><X class="w-4 h-4" /></button>
    </div>
    <div class="p-4 space-y-3 text-xs">
      <p>本月尚余 {{ store.monthActionsLeft }} 点行动。进入下月将放弃这些行动点，并依序结清余下各旬的宫廷动态。</p>
      <p class="sheet-muted">若途中遇到案件、节庆或剧情，会先停下处理。案件须逐日应对，不能借此跳过。</p>
      <div class="grid grid-cols-2 gap-2">
        <button class="py-2.5 rounded-full parchment-subcard font-bold" @click="store.closeSheet()">继续本月</button>
        <button class="py-2.5 rounded-full bg-[#1E423A] text-[#FBF4E4] font-bold" @click="store.startNextMonth()">放弃剩余行动，进入下月</button>
      </div>
    </div>
  </template>

  <template v-else-if="sheet.name === 'fast_forward'">
    <div class="p-4 border-b border-[var(--sheet-border)] flex items-center justify-between">
      <span class="font-serif-cn font-bold text-base">闭门蛰伏 · 休养生息快进</span>
      <button class="p-1" @click="store.closeSheet()"><X class="w-4 h-4" /></button>
    </div>
    <div class="p-4 space-y-2.5 text-xs">
      <div class="sheet-muted">闭门谢客不问是非，自动领取月例、推进孕期、恢复体质心境并小幅平息帝王疑心：</div>
      <div class="grid grid-cols-3 gap-2">
        <button class="py-3 rounded-2xl bg-[#1E423A] text-[#FBF4E4] font-bold" @click="store.fastForwardMonths(1)">蛰伏 1 个月</button>
        <button class="py-3 rounded-2xl bg-[#1E423A] text-[#FBF4E4] font-bold" @click="store.fastForwardMonths(3)">蛰伏 3 个月</button>
        <button class="py-3 rounded-2xl bg-[#8E2A2A] text-[#FBF4E4] font-bold" @click="store.fastForwardMonths(6)">蛰伏半年</button>
      </div>
    </div>
  </template>

  <!-- 10. 曲水流觞 · 深宫飞花令 -->
  <template v-else-if="sheet.name === 'poetry_quiz'">
    <div class="p-4 border-b border-[var(--sheet-border)] flex items-center justify-between">
      <span class="font-serif-cn font-bold text-base">曲水流觞 · 深宫飞花令</span>
      <button class="p-1" @click="store.closeSheet()"><X class="w-4 h-4" /></button>
    </div>
    <div class="p-4 space-y-3 overflow-y-auto thin-scroll text-xs">
      <div v-if="!quizActive" class="space-y-3">
        <div class="parchment-subcard rounded-2xl p-3 leading-relaxed">
          御花园曲水亭中，诸位妃嫔以花月为令、流觞接句。每场五轮，含续句、辨字与典故。清谈可练手，御前争魁无提示全中得七十五两；冷僻典章需直接输入原句，全中得一百二十两。两种争魁都记入年度魁首。直填兼容标点与空格，答完揭晓原句及出处。关闭后可继续，六旬后方可再开席。
          <span class="sheet-gold font-semibold">风雅文青帝王、桂月（八月）与「玲珑剔透」天赋均有额外加成。</span>
        </div>
        <button class="w-full py-2.5 rounded-full bg-[#1E423A] text-[#FBF4E4] font-bold disabled:opacity-55" :disabled="poetryCooling" @click="store.startPoetry('salon')">
          {{ poetryCooling ? '近六旬已参加飞花令' : '清谈试句（五轮 · 1 AP）' }}
        </button>
        <button class="w-full py-2.5 rounded-full bg-[#8E2A2A] text-[#FBF4E4] font-bold disabled:opacity-55" :disabled="poetryCooling" @click="store.startPoetry('imperial')">御前争魁（难题五轮 · 1 AP）</button>
        <button class="w-full py-2.5 rounded-full bg-[#6E4D26] text-[#FBF4E4] font-bold disabled:opacity-55" :disabled="poetryCooling" @click="store.startPoetry('rare')">冷僻典章（直填五轮 · 1 AP）</button>
      </div>
      <div v-else-if="!quizFinished && question && contest" class="space-y-2.5">
        <div class="flex justify-between font-bold">
          <span class="sheet-gold">第 {{ contest.index + 1 }} / {{ contest.questions.length }} 轮 · 「{{ question.keyword }}」字令</span>
          <span>已对 {{ quizScore }} 句</span>
        </div>
        <div v-if="quizLastFeedback" class="text-[11px] sheet-muted">{{ quizLastFeedback }}</div>
        <div class="parchment-subcard rounded-2xl p-3.5 font-serif-cn text-[13px] leading-relaxed">
          {{ question.prompt }}
        </div>
        <form v-if="question.input" class="space-y-2" @submit.prevent="store.answerPoetry(writtenVerse); writtenVerse = ''">
          <label for="written-verse" class="sheet-muted">直接写下一句，标点与空格不计。提交后方可见出处。</label>
          <input id="written-verse" v-model="writtenVerse" autocomplete="off" class="w-full rounded-xl p-3 parchment-subcard" placeholder="在此续句" />
          <button type="submit" :disabled="!writtenVerse.trim()" class="w-full py-2.5 rounded-full bg-[#1E423A] text-[#FBF4E4] font-bold disabled:opacity-50">落笔交卷</button>
        </form>
        <button v-for="(opt, oi) in question.input ? [] : question.options"
          :key="oi"
          class="w-full py-2.5 px-3.5 rounded-2xl bg-[#1E423A] text-[#FBF4E4] font-serif-cn font-bold text-left"
          :disabled="contest.omitted === oi" @click="store.answerPoetry(oi)"
        >
          {{ contest.omitted === oi ? '已排除' : opt }}
        </button>
        <button v-if="store.state.pc.talent >= 550 && !contest.hinted && !question.input" class="w-full py-2 rounded-full parchment-subcard" @click="store.poetryHint()">借才思排除一句（每席一次，使用后不计魁首）</button>
      </div>
      <div v-else class="space-y-3">
        <div class="parchment-subcard rounded-2xl p-3.5 font-bold leading-relaxed border border-[#B68938]/50">
          {{ quizLastFeedback }}
        </div>
        <button v-if="!poetryCooling" class="w-full py-2 rounded-full parchment-subcard" @click="store.state.poetryContest = undefined">另开一席</button>
        <div class="grid grid-cols-2 gap-2">
          <button class="py-2 rounded-full parchment-subcard font-bold" @click="store.closeSheet()">离席回宫</button>
        </div>
      </div>
    </div>
  </template>
</template>
