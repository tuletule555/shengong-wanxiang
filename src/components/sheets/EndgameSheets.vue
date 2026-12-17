<script setup lang="ts">
import { computed, ref } from 'vue';
import { X } from 'lucide-vue-next';
import { DOWAGER_PERSONALITIES } from '@/data/creation';
import { endingCount, secretPages, bondPages } from '@/engine/collections';
import { extraEndings } from '@/data/endingScenes';
import { canTakeThrone, canHoldRegency } from '@/engine/endings';
import { ENDINGS } from '@/data/events';
import { ENDING_EPILOGUES } from '@/data/flavor';
import { RANKS } from '@/data/items';
import { startCrisis } from '@/engine/crisis';
import { coupBlock } from '@/engine/palaceAccess';
import { mapPcToDowagerPers } from '@/engine/progression';
import { useGameStore } from '@/stores/gameStore';

const store = useGameStore();
const sheet = computed(() => store.activeSheet!);

// --- 紫禁宫变筹备与三阶段决战 ---
const coupInfo = computed(() => store.calcCoupOdds());
const blockedCoup = computed(() => coupBlock(store.state));
const coupStep = ref<1 | 2 | 3>(1);
const coupMomentum = ref<number>(50);
const coupLogs = ref<string[]>([]);

function startCoupBattle() {
  if (sheet.value.name !== 'coup_prep') return;
  if (blockedCoup.value) return store.showToast(blockedCoup.value);
  store.state.coup.attempts++;
  coupStep.value = 1;
  coupMomentum.value = coupInfo.value.odds;
  coupLogs.value = [];
  store.sfx('drama');
  store.openSheet('coup_battle');
}

function coupStep1(choice: 'lu' | 'force' | 'edict') {
  const lu = store.state.npcs.find((n) => n.id === 'lu');
  const dw = store.state.npcs.find((n) => n.id === 'dowager');
  const hasTalisman = (store.state.items.find((x) => x.id === 'rare_talisman')?.qty || 0) > 0;
  const hasPowder = (store.state.items.find((x) => x.id === 'rare_black_powder')?.qty || 0) > 0;
  let delta = 0;
  let msg = '';
  if (choice === 'lu') {
    if ((lu && lu.bond >= 650) || hasTalisman) { delta = 12; msg = '玄武门应声而开，禁军倒戈开道（胜势+12%）'; }
    else { delta = -10; msg = '门将疑窦丛生险些鸣锣，费力才强行控制宫门（胜势-10%）'; }
  } else if (choice === 'force') {
    if (hasPowder || store.state.pc.traitIds.includes('trait_martial')) {
      delta = 10;
      store.applyPcFx({ ruthless: 6 });
      msg = '暗卫奇袭雷霆破门，震慑内廷（胜势+10%）';
    } else {
      delta = -8;
      msg = '强攻折损部分人手，惊动了外围巡防（胜势-8%）';
    }
  } else {
    if(!store.dowagerAlive)return store.showToast('本朝无在世太后，慈宁急诏无人会信。');
    if ((dw && dw.bond >= 600) || store.state.pc.cunning >= 800) {
      delta = 10;
      msg = '假传慈宁急诏调虎离山，不费一兵一卒夺下宫门（胜势+10%）';
    } else {
      delta = -6;
      msg = '值守校尉半信半疑拖延了半刻钟（胜势-6%）';
    }
  }
  coupMomentum.value = Math.max(5, Math.min(98, coupMomentum.value + delta));
  coupLogs.value = [msg];
  coupStep.value = 2;
  store.sfx(delta > 0 ? 'reward' : 'drama');
}

function coupStep2(choice: 'edict' | 'poison' | 'prince') {
  const hasEdict = (store.state.items.find((x) => x.id === 'rare_edict_blank')?.qty || 0) > 0;
  const prince = store.state.npcs.find((n) => n.id === 'rom_prince');
  let delta = 0;
  if (choice === 'edict') delta = hasEdict ? 14 : -12;
  else if (choice === 'poison') delta = store.state.coup.empWeakened ? 16 : store.state.pc.ruthless >= 550 ? 6 : -8;
  else {
    const pledge = store.state.relationships.rom_prince?.committed && store.state.storyHistory.prince_ledger;
    delta = pledge ? 16 : prince && prince.bond >= 750 ? 10 : store.state.pc.military >= 850 ? 6 : -8;
  }

  const finalOdds = Math.max(5, Math.min(98, coupMomentum.value + delta));
  coupMomentum.value = finalOdds;

  if ((canTakeThrone(store.state) || canHoldRegency(store.state)) && Math.random() * 100 < finalOdds) {
    coupStep.value = 3;
    store.sfx('reward');
    return;
  }

  // 兵败分流
  const hasMap = (store.state.items.find((x) => x.id === 'rare_map_escape')?.qty || 0) > 0;
  const hasAmnesty = (store.state.items.find((x) => x.id === 'rare_amnesty_plate')?.qty || 0) > 0;
  const lu = store.state.npcs.find((n) => n.id === 'lu');
  const hostage = store.state.npcs.find((n) => n.id === 'rom_hostage');
  store.sfx('drama');

  if (hasMap || (lu && lu.bond >= 750) || (hostage && hostage.bond >= 750)) {
    const savior =
      lu && lu.bond >= 750
        ? '陆沉舟拼死断后护你杀出重围'
        : hostage && hostage.bond >= 750
          ? '赫连烬率北狄死士策应接应出城'
          : '你凭「皇城密道图」于火光中悄然潜出地宫';
    store.openEndingSettlement('end_tunnel', `${savior}，虽失紫禁城却保全性命远遁江湖。`, true);
  } else if (hasAmnesty) {
    const it = store.state.items.find((x) => x.id === 'rare_amnesty_plate');
    if (it) it.qty = Math.max(0, it.qty - 1);
    store.state.pc.military = Math.max(100, store.state.pc.military - 300);
    store.state.pc.favor = Math.max(0, store.state.pc.favor - 300);
    store.state.pc.suspicion = 950;
    startCrisis(store.state, 'coup', '宫变余波 · 免死金牌保命对质', 78);
    if(store.state.crisis.dossier)store.state.crisis.dossier.amnestyUsed=true;
    store.closeSheet();
    store.showToast('逼宫失利！消耗「御赐免死金牌」保住一命，兵权大损并切入三日危机！');
  } else {
    store.state.pc.military = Math.max(50, store.state.pc.military - 350);
    store.state.pc.favor = Math.max(0, store.state.pc.favor - 400);
    store.state.pc.suspicion = 1000;
    startCrisis(store.state, 'coup', '谋逆逼宫败露 · 慎刑司绝境', 91);
    store.closeSheet();
    store.showToast('宫变兵败！圣宠暴跌、忌惮拉满，切入「三日危机模式」！');
  }
}

function finishCoupEnding(endId: 'end_emperor_female' | 'end_dowager_regent') {
  if (coupStep.value !== 3 || (endId === 'end_emperor_female' ? !canTakeThrone(store.state) : !canHoldRegency(store.state))) return;
  store.state.pc.rankIdx = 8; // 8 = 太后 / 女帝
  const epilogue =
    endId === 'end_emperor_female'
      ? '铁甲定乾坤，你身披十二章龙袍登临太和殿，改元称帝，成为千古无双的一代女帝！'
      : '传国玉玺入掌，你拥立幼帝登基，自居慈宁珠帘之后垂帘听政，执掌大周朝纲数十载！';
  store.openEndingSettlement(endId, epilogue, true);
}

// --- 结局结算 / 手动退休 / 二周目推演 ---
const endingMeta = computed(() => ENDINGS.find((e) => e.id === sheet.value.props?.endId) ?? extraEndings[sheet.value.props?.endId]);
const secrets = computed(() => secretPages(store.collection));
const bonds = computed(() => bondPages(store.collection));
const qualifiedEndings = computed(() => store.evaluateQualifiedEndings());
const dynastyDed = computed(() => store.deduceNextDynasty());
const pcDowagerPers = computed(() => {
  const id = mapPcToDowagerPers(store.state);
  return DOWAGER_PERSONALITIES.find((p) => p.id === id) || DOWAGER_PERSONALITIES[0];
});
const inheritSilver = computed(() => Math.max(260, Math.round((store.state.pc.silver || 0) * 0.3)));

// --- 手册与 结局图鉴 ---
const manualTab = ref<'rules' | 'endings' | 'bonds'>(sheet.value.props?.tab || 'endings');

// --- JSON 导入 ---
const jsonText = ref('');
</script>

<template>
  <!-- 1. 紫禁宫变筹备 -->
  <template v-if="sheet.name === 'coup_prep'">
    <div class="p-4 border-b border-[var(--sheet-border)] flex items-center justify-between">
      <span class="font-serif-cn font-bold text-base text-[#8E2A2A]">紫禁宫变 · 铁血逼宫筹备</span>
      <button class="p-1" @click="store.closeSheet()"><X class="w-4 h-4" /></button>
    </div>
    <div class="p-4 space-y-3 overflow-y-auto thin-scroll text-xs">
      <div class="parchment-subcard rounded-2xl p-3 space-y-1.5">
        <div class="flex justify-between font-bold text-sm">
          <span>综合宫变胜率推演</span>
          <span class="text-[#8E2A2A]">{{ coupInfo.odds }}%</span>
        </div>
        <div class="sheet-muted">兵权 {{ store.state.pc.military }} · 民望 {{ store.state.pc.popularity }} · 威望 {{ store.state.pc.prestige }}</div>
        <p v-if="!canTakeThrone(store.state) && !canHoldRegency(store.state)" class="sheet-muted">
          先备立国法理与朝臣支持，或扶立有足够储望的皇子。否则即便取下宫门，也无人愿承认新朝。
        </p>
        <div v-if="coupInfo.notes.length" class="flex flex-wrap gap-1 pt-1">
          <span v-for="n in coupInfo.notes" :key="n" class="px-2 py-0.5 rounded-full bg-[#1E423A]/10 text-[10.5px]">{{ n }}</span>
        </div>
      </div>
      <button
        class="w-full py-3 rounded-full bg-[#8E2A2A] text-[#FBF4E4] font-serif-cn font-bold tracking-widest shadow-lg disabled:opacity-50"
        :disabled="!!blockedCoup"
        @click="startCoupBattle"
      >
        {{ blockedCoup || '今夜子时起兵 · 发动紫禁宫变！' }}
      </button>
    </div>
  </template>

  <!-- 2. 紫禁宫变三阶段决战 -->
  <template v-else-if="sheet.name === 'coup_battle'">
    <div class="p-4 border-b border-[var(--sheet-border)] flex items-center justify-between">
      <span class="font-serif-cn font-bold text-base">
        {{ coupStep === 1 ? '宫变第一阵 · 夺取玄武宫门' : coupStep === 2 ? '宫变决胜阵 · 养心殿夺传国玉玺' : '大局已定 · 紫禁城易主！' }}
      </span>
      <span class="text-xs font-bold sheet-gold">当前胜势 {{ coupMomentum }}%</span>
    </div>
    <div class="p-4 space-y-3 text-xs">
      <div v-if="coupStep === 1" class="space-y-2">
        <div class="parchment-subcard rounded-2xl p-3 leading-relaxed">
          子夜寒风呼啸，三军已潜伏宫墙外。如何撕开紫禁城第一道防线？
        </div>
        <button class="w-full py-2.5 rounded-2xl bg-[#1E423A] text-[#FBF4E4] font-bold" @click="coupStep1('lu')">
          {{ store.worldText('联络禁军统领陆沉舟 / 亮出禁军虎符开玄武门') }}
        </button>
        <button class="w-full py-2.5 rounded-2xl bg-[#8E2A2A] text-[#FBF4E4] font-bold" @click="coupStep1('force')">
          动用火器与暗卫死士雷霆强攻破门
        </button>
        <button v-if="store.dowagerAlive" class="w-full py-2.5 rounded-2xl parchment-subcard font-bold" @click="coupStep1('edict')">
          借慈宁宫太后急诏调虎离山智取宫门
        </button>
      </div>

      <div v-else-if="coupStep === 2" class="space-y-2">
        <div class="parchment-subcard rounded-2xl p-3 space-y-1">
          <div class="font-bold">前阵战报</div>
          <div class="sheet-muted">{{ coupLogs.join('；') }}</div>
        </div>
        <div class="parchment-subcard rounded-2xl p-3 leading-relaxed">
          铁甲踏碎养心殿白玉阶！{{ store.state.emp.name }}按剑立于龙案后，胜负在此一举：
        </div>
        <button class="w-full py-2.5 rounded-2xl bg-[#8E2A2A] text-[#FBF4E4] font-bold" @click="coupStep2('edict')">
          宣读空白圣旨与百官联名，大义逼签禅位
        </button>
        <button class="w-full py-2.5 rounded-2xl parchment-subcard font-bold" @click="coupStep2('poison')">
          趁帝王心神大乱/暗药发力，亲率精锐夺玉玺
        </button>
        <button class="w-full py-2.5 rounded-2xl parchment-subcard font-bold" @click="coupStep2('prince')">
          请宗室靖安王与铁甲压阵迫其退位
        </button>
      </div>

      <div v-else class="space-y-2.5">
        <div class="parchment-subcard rounded-2xl p-3.5 leading-relaxed">
          传国玉玺已落入掌中，养心殿内外百官伏地高呼！你决定如何书写自己的千秋史册：
        </div>
        <button v-if="canTakeThrone(store.state)" class="w-full py-3 rounded-full bg-[#8E2A2A] text-[#FBF4E4] font-bold" @click="finishCoupEnding('end_emperor_female')">
          👑 废帝自立 · 登基为一代女帝（《铁血逼宫 · 登基女帝》）
        </button>
        <button v-if="canHoldRegency(store.state)" class="w-full py-3 rounded-full bg-[#1E423A] text-[#FBF4E4] font-bold" @click="finishCoupEnding('end_dowager_regent')">
          🏯 拥立幼帝 · 幕后垂帘听政（《太后 · 垂帘听政》）
        </button>
      </div>
    </div>
  </template>

  <!-- 3. 结局统一结算卡 -->
  <template v-else-if="sheet.name === 'ending_settlement'">
    <div class="p-4 border-b border-[var(--sheet-border)] flex items-center justify-between">
      <span class="font-serif-cn font-bold text-base">青史定格 · 终局结算</span>
      <button v-if="!store.state.terminal" class="p-1" @click="store.closeSheet()"><X class="w-4 h-4" /></button>
    </div>
    <div class="p-4 min-h-0 overflow-y-auto thin-scroll space-y-3 text-xs">
      <div class="parchment-subcard rounded-2xl p-4 text-center space-y-2 border border-[#B68938]/60">
        <div class="text-[11px] sheet-gold font-bold">{{ endingMeta?.cat || '功成身退' }}</div>
        <div class="font-serif-cn font-bold text-lg text-[#1D3832]">{{ endingMeta?.name || '平淡终老 · 功成身退' }}</div>
        <div
          v-if="sheet.props?.poem || (sheet.props?.endId && ENDING_EPILOGUES[sheet.props.endId]?.poem)"
          class="font-serif-cn text-[13px] font-semibold text-[#8E2A2A] py-1 border-y border-[#B68938]/30"
        >
          {{ sheet.props?.poem || ENDING_EPILOGUES[sheet.props.endId]?.poem }}
        </div>
        <p class="leading-relaxed sheet-muted pt-0.5 text-left">{{ sheet.props?.epilogue }}</p>
      </div>
      <div class="space-y-2">
        <button v-if="!store.state.terminal" class="w-full py-2.5 rounded-full bg-[#1E423A] text-[#FBF4E4] font-bold" @click="store.closeSheet()">
          继续游历本周目
        </button>
        <button v-if="!store.state.terminal && store.state.storyHistory[`ending:${sheet.props.endId}`]"
          class="w-full py-2.5 rounded-full parchment-subcard font-semibold" @click="store.settleDiscoveredEnding()">
          以此结局结束本周目
        </button>
        <button class="w-full py-2.5 rounded-full bg-[#8E2A2A] text-[#FBF4E4] font-bold" @click="store.openSheet('ng_plus')">
          👑 开启第 {{ (store.state.generation || 1) + 1 }} 世二周目（真实王朝推演传承）
        </button>
        <button v-if="store.state.terminal" class="w-full py-2 rounded-full parchment-subcard font-semibold" @click="store.returnFromTerminal()">返回首页</button>
        <button class="w-full py-2 rounded-full border border-[#8E2A2A]/35 text-[#8E2A2A] font-semibold" @click="store.restartFreshGame()">
          清档重开一周目
        </button>
      </div>
    </div>
  </template>

  <!-- 4. 功成身退手动结算 -->
  <template v-else-if="sheet.name === 'manual_retire'">
    <div class="p-4 border-b border-[var(--sheet-border)] flex items-center justify-between">
      <span class="font-serif-cn font-bold text-base">功成身退 · 手动结算与二周目</span>
      <button class="p-1" @click="store.closeSheet()"><X class="w-4 h-4" /></button>
    </div>
    <div class="p-4 space-y-3 overflow-y-auto thin-scroll text-xs">
      <div class="parchment-subcard rounded-2xl p-3 space-y-2">
        <div class="font-bold sheet-gold">已满足条件的特色结局（点击后结束本世）</div>
        <p v-if="Object.values(store.state.relationships).some(r => r.committed)" class="sheet-muted">各人赴约的时节与准备不同，可翻阅宫志中的约定。寻常旧约可在三个月后重叙，或相守满一年。</p>
        <div v-if="!qualifiedEndings.length" class="sheet-muted">
          尚未达成高阶特色结局，仍可直接以「平淡终老」结算，或直接开启二周目传承！
        </div>
        <button
          v-for="q in qualifiedEndings"
          :key="q.npcId || q.id"
          class="w-full py-2 px-3 rounded-xl bg-[#1E423A] text-[#FBF4E4] font-bold text-left flex justify-between items-center"
          @click="q.npcId ? store.triggerRomanceEnding(q.npcId, q.id) : store.openEndingSettlement(q.id, q.note, true)"
        >
          <span>{{ ENDINGS.find((e) => e.id === q.id)?.name || (store.collection.endings.includes(q.id) ? extraEndings[q.id]?.name : '隐卷 · 赴此约') }}
            <small v-if="q.npcId" class="block mt-1 font-normal">{{ q.note }}</small>
          </span>
          <span class="text-[10px] opacity-85">{{ q.id === 'end_guardian' ? '入殿议政' : '点击结算' }} →</span>
        </button>
      </div>
      <div class="space-y-2">
        <button class="w-full py-2.5 rounded-full bg-[#8E2A2A] text-[#FBF4E4] font-bold" @click="store.openSheet('ng_plus')">
          👑 直接开启第 {{ (store.state.generation || 1) + 1 }} 世二周目（真实王朝推演）
        </button>
        <button
          class="w-full py-2 rounded-full parchment-subcard font-semibold"
          @click="store.openEndingSettlement('', `你选择于${store.state.era}${store.state.year}年功成身退，以「${RANKS[store.state.pc.rankIdx]?.name || '常在'}」之尊安享余生。`, true)"
        >
          以当前位分平淡终老 · 定格本周目
        </button>
        <button class="w-full py-2 rounded-full border border-[#8E2A2A]/35 text-[#8E2A2A] font-semibold" @click="store.restartFreshGame()">
          彻底重新开局（重置一周目）
        </button>
      </div>
    </div>
  </template>

  <!-- 5. 二周目真实王朝推演 -->
  <template v-else-if="sheet.name === 'ng_plus'">
    <div class="p-4 border-b border-[var(--sheet-border)] flex items-center justify-between">
      <span class="font-serif-cn font-bold text-base">第 {{ (store.state.generation || 1) + 1 }} 世 · 真实王朝传承推演</span>
      <button class="p-1" @click="store.closeSheet()"><X class="w-4 h-4" /></button>
    </div>
    <div class="p-4 space-y-3 overflow-y-auto thin-scroll text-xs">
      <!-- 路线一：己出登基 · 你任慈宁太后 -->
      <div v-if="dynastyDed.canPcBeDowager && !store.state.terminal?.dead" class="parchment-subcard rounded-2xl p-3 space-y-2 border border-[#B68938]/60">
        <div class="font-bold sheet-gold">路线一：己出登基 · 上一世的你晋尊慈宁太后</div>
        <div class="sheet-muted">
          你的太后性格将映射为「{{ pcDowagerPers.name }}」，继承 30% 私银（{{ inheritSilver }} 两）并永久保留已解锁的结局图鉴！
        </div>
        <div v-if="dynastyDed.mySons.length" class="space-y-1.5">
          <button
            v-for="son in dynastyDed.mySons"
            :key="son.id"
            class="w-full py-2 px-3 rounded-xl bg-[#8E2A2A] text-[#FBF4E4] font-bold text-left"
            @click="store.launchSecondGen(son.id, 'pc_dowager')"
          >
            由皇子「{{ son.name }}」（{{ son.age }}岁 · 储望{{ son.support }}）登基 → 你任慈宁太后
          </button>
        </div>
        <button
          v-else
          class="w-full py-2 px-3 rounded-xl bg-[#8E2A2A] text-[#FBF4E4] font-bold"
          @click="store.launchSecondGen('adopt', 'pc_dowager')"
        >
          以中宫之尊过继宗室登基 → 你任慈宁太后
        </button>
      </div>

      <!-- 路线二：真实王朝自然推演 -->
      <div class="parchment-subcard rounded-2xl p-3 space-y-2">
        <div class="font-bold sheet-jade">
          路线二：{{ dynastyDed.canPcBeDowager ? '不想做太后 · 走王朝自然更迭推演' : '先朝失势/早逝 · 自动触发真实王朝自然推演' }}
        </div>
        <div>推演新帝：<b>{{ dynastyDed.deducedPrince.name }}</b>（生母：{{ dynastyDed.deducedPrince.motherName }}）</div>
        <div>推演新朝太后：<b>{{ dynastyDed.deducedDowager.name }}</b></div>
        <div class="text-[10.5px] sheet-muted">{{ dynastyDed.deducedDowager.reason }}</div>
        <button
          class="w-full py-2.5 rounded-full bg-[#1E423A] text-[#FBF4E4] font-bold"
          @click="store.launchSecondGen('deduced', 'deduced')"
        >
          按此王朝推演开启第 {{ (store.state.generation || 1) + 1 }} 世！
        </button>
      </div>
    </div>
  </template>

  <!-- 6. 游戏手册与 结局图鉴 -->
  <template v-else-if="sheet.name === 'manual'">
    <div class="p-4 border-b border-[var(--sheet-border)] flex items-center justify-between">
      <span class="font-serif-cn font-bold text-base">深宫玉典 · 手册与结局图鉴</span>
      <button class="p-1" @click="store.closeSheet()"><X class="w-4 h-4" /></button>
    </div>
    <div class="p-4 space-y-3 overflow-y-auto thin-scroll text-xs">
      <div class="grid grid-cols-3 gap-1">
        <button
          class="py-2 rounded-full font-bold"
          :class="manualTab === 'endings' ? 'bg-[#1E423A] text-[#FBF4E4]' : 'parchment-subcard'"
          @click="manualTab = 'endings'"
        >
          结局图鉴 {{ store.collection.endings.length }}/{{ endingCount }}
        </button>
        <button class="py-2 rounded-full font-bold" :class="manualTab === 'bonds' ? 'bg-[#1E423A] text-[#FBF4E4]' : 'parchment-subcard'" @click="manualTab = 'bonds'">
          缘簿与成就
        </button>
        <button
          class="py-2 rounded-full font-bold"
          :class="manualTab === 'rules' ? 'bg-[#1E423A] text-[#FBF4E4]' : 'parchment-subcard'"
          @click="manualTab = 'rules'"
        >
          核心机制速查
        </button>
      </div>

      <div v-if="manualTab === 'endings'" class="space-y-1.5">
        <details class="parchment-subcard rounded-xl p-3" open>
          <summary class="font-bold cursor-pointer sheet-gold">隐卷 · 隐藏结局 {{ secrets.filter(Boolean).length }}/{{ secrets.length }}</summary>
          <div class="grid grid-cols-2 gap-1.5 mt-2">
            <div v-for="(page, i) in secrets" :key="i" class="rounded-lg p-2 border border-[var(--sheet-border)]" :class="page ? 'sheet-jade' : 'sheet-muted'">
              <b class="font-serif-cn">{{ String(i + 1).padStart(2, '0') }} · {{ page?.title || '未揭晓' }}</b>
              <p v-if="page" class="text-[11px] mt-1">{{ page.text }}</p>
            </div>
          </div>
        </details>
        <h3 class="pt-2 font-bold sheet-gold">正卷 · 公开结局</h3>
        <div
          v-for="(e, idx) in ENDINGS"
          :key="e.id"
          class="parchment-subcard rounded-xl p-2.5 flex items-center justify-between gap-2"
          :class="store.collection.endings.includes(e.id) ? 'ring-1 ring-emerald-700/50' : 'opacity-80'"
        >
          <div>
            <div class="font-bold">
              {{ idx + 1 }}. {{ e.name }}
              <span class="text-[10px] sheet-gold font-normal">· {{ e.cat }}</span>
            </div>
            <div class="text-[10.5px] sheet-muted">{{ e.cond }}</div>
            <div
              v-if="store.collection.endings.includes(e.id) && ENDING_EPILOGUES[e.id]"
              class="text-[11px] font-serif-cn text-[#8E2A2A] mt-0.5"
            >
              {{ ENDING_EPILOGUES[e.id].poem }}
            </div>
          </div>
          <span
            class="px-2 py-0.5 rounded-full text-[10px] shrink-0 font-bold"
            :class="store.collection.endings.includes(e.id) ? 'bg-emerald-700 text-white' : 'bg-black/10'"
          >
            {{ store.collection.endings.includes(e.id) ? '已解锁' : '未达成' }}
          </span>
        </div>
      </div>

      <section v-else-if="manualTab === 'bonds'" class="space-y-3">
        <h3 class="font-bold sheet-gold">缘簿 · {{ bonds.filter(Boolean).length }}/{{ bonds.length }}</h3>
        <p class="sheet-muted">定约后方可落名。另有隐缘，待有心人相逢。历世同类机缘合记一席。</p>
        <div class="grid grid-cols-2 gap-2">
          <div v-for="(name, i) in bonds" :key="i" class="parchment-subcard rounded-xl p-2.5 font-serif-cn" :class="name ? 'sheet-jade font-bold' : 'sheet-muted'">
            {{ String(i + 1).padStart(2, '0') }} · {{ name || '缘未定' }}
          </div>
        </div>
        <h3 class="font-bold sheet-gold">历世成就 · {{ store.collection.achievements.length }}</h3>
        <div class="flex flex-wrap gap-2">
          <span v-for="name in store.collection.achievements" :key="name" class="parchment-subcard px-3 py-1.5 rounded-full">{{ name }}</span>
          <span v-if="!store.collection.achievements.length" class="sheet-muted">尚无题记，等你写下第一笔。</span>
        </div>
      </section>

      <div v-else class="space-y-2 leading-relaxed">
        <div class="parchment-subcard rounded-2xl p-3 space-y-2">
          <b>宫中往来</b>
          <p>寝殿「往来」可读来信、筹宴、查密卷、议约和安排本宫差使。人物各有操守、逐利、重诺等内在倾向，须通过相处了解，察人所得也只是一时观感。</p>
          <p>来信可婉拒。应承后须分旬办事，十二旬内回话才算兑现。情分可以换一次实在的帮忙，对方仍可能因原则或旧怨拒绝。</p>
          <p>秘密须有两次独立核验才可交涉，保护证人能延长查办时间。互通消息、共同照护与暂息争端皆以一季为限，失约会留下旧账。</p>
          <p>小宴须先写帖，至少下旬再开席，半年最多一次。宾客可能拒绝，座次、节目与三次席间选择会影响散席后的关系。宫苑可以专修耳目、医药、书卷或账房，所属宫人需能胜任才可委办。</p>
          <p>寒微故人入仕一年后会带着自己的主张来信。早年的提携与后来的取舍会一同记在往来中。启用年度推演时，私请与宴帖也会承接当年局势，离线同样可遇。</p>
        </div>
        <div class="parchment-subcard rounded-2xl p-3">
          <b>1. 千分属性与晋封</b>　人物的成长、交情与忌惮以千为满，长期修习在 650、850 后收益递减。破绽、暴戾和风险仍按百分制。凤印页可看月考门槛，低位功绩出众可提前两月获破格恩旨。任皇贵妃满一年、威望达到 900 且中宫空悬时可争后位。
        </div>
        <div class="parchment-subcard rounded-2xl p-3">
          <b>敬事房与假面</b>　寝宫「承恩」可查近十二旬翻牌，旁人得召时可截驾或帮忙。群芳气色会受假面遮掩，到太医院查药单可核对当旬脉象。每次换面须相隔三十六旬。
        </div>
        <div class="parchment-subcard rounded-2xl p-3">
          <b>2. 暴君机制与三日危机：</b>帝王暴戾值 ≥ 55 激活暴君月度事件（≥72 可能雷霆废后，≥70 宫变胜率+15%）；政敌须有口供或实证，宫中也会先有风声。三日庭审每天可用一策。
        </div>
        <div class="parchment-subcard rounded-2xl p-3">
          <b>3. 前朝往来</b>　群芳 → 前朝百官。初入宫可凭专长投书，或接差事、下旬再回话。识拔寒微可亲授、资助或请同派朝臣举荐，三次抉择后入仕。亲授积情义，走捷径易招忌惮。
        </div>
        <div class="parchment-subcard rounded-2xl p-3">
          <b>共议朝政</b>　朝臣交情达到720且无宿仇才肯作保。顾命、议政与公主入阁各有门槛，条件齐备后可在「功成身退」选择。顾命剧场的最后一问将决定本世去向。
        </div>
        <div class="parchment-subcard rounded-2xl p-3">
          <b>4. 宫外经营与年度推演</b>　持出宫凭证可进入京城行市。AI 推演在开局选择，应用于创世和十二月封册后的下一年图谋，整个游戏可以离线游玩。
        </div>
      </div>
    </div>
  </template>

  <!-- 7. 创角预设库 -->
  <template v-else-if="sheet.name === 'presets'">
    <div class="p-4 border-b border-[var(--sheet-border)] flex items-center justify-between">
      <span class="font-serif-cn font-bold text-base">开局创角预设库</span>
      <button class="p-1" @click="store.closeSheet()"><X class="w-4 h-4" /></button>
    </div>
    <div class="p-4 space-y-2 overflow-y-auto thin-scroll text-xs">
      <div v-if="!store.creationPresets.length" class="p-4 text-center sheet-muted">
        暂无保存的创角预设，可在创角第 3 步点击「存为预设」。
      </div>
      <div
        v-for="p in store.creationPresets"
        :key="p.id"
        class="parchment-subcard rounded-2xl p-3 flex items-center justify-between gap-2"
      >
        <div>
          <div class="font-bold">{{ p.name }}</div>
          <div class="text-[10.5px] sheet-muted">{{ p.draft.pcName }} · {{ p.draft.era }}朝</div>
        </div>
        <div class="flex gap-1.5">
          <button class="px-3 py-1 rounded-full bg-[#1E423A] text-[#FBF4E4] font-bold" @click="store.applyPreset(p.id)">载入</button>
          <button class="px-2.5 py-1 rounded-full text-[#8E2A2A]" @click="store.deletePreset(p.id)">删</button>
        </div>
      </div>
    </div>
  </template>

  <!-- 8. JSON 存档导入 -->
  <template v-else-if="sheet.name === 'import_json'">
    <div class="p-4 border-b border-[var(--sheet-border)] flex items-center justify-between">
      <span class="font-serif-cn font-bold text-base">导入 JSON 存档</span>
      <button class="p-1" @click="store.closeSheet()"><X class="w-4 h-4" /></button>
    </div>
    <div class="p-4 space-y-3 text-xs">
      <textarea
        v-model="jsonText"
        rows="7"
        placeholder="在此粘贴导出的深宫万象存档 JSON 文本..."
        class="w-full p-3 rounded-2xl parchment-subcard border border-[#B68938]/50 font-mono text-[11px]"
      />
      <button class="w-full py-2.5 rounded-full bg-[#1E423A] text-[#FBF4E4] font-bold" @click="store.importSaveJson(jsonText)">
        确认解析并载入存档
      </button>
    </div>
  </template>
</template>
