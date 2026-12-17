<script setup lang="ts">
import { educateHeir } from '@/engine/heirCare';
import { isLiving } from '@/engine/vitals';
import CourtPatronage from '@/components/CourtPatronage.vue';
import { pupilStatus } from '@/engine/courtCareers';
import { prospects } from '@/data/courtCareers';
import { trustedOfficials } from '@/engine/endings';
import { officialStatus, canBackCourt } from '@/engine/officialStatus';
import { appearance } from '@/engine/appearances';
import { computed, ref } from 'vue';
import { ChevronRight } from 'lucide-vue-next';
import { getHeadUrl, getSpriteUrl } from '@/data/assets';
import { getChildSprite, getChildStageInfo, getOrientationLabel } from '@/engine/formulas';
import { useGameStore } from '@/stores/gameStore';
import type { ArchiveSubTab, HeirState, NpcState } from '@/types/game';

const store = useGameStore();
store.ensureWorldRosters();

const pc = computed(() => store.isPcMode);
const patrons = ref(false);
const letters = computed(() => prospects.filter(p => pupilStatus(store.state, p).ready).length);
const officialFactionFilter = ref('全部');
const servantGroupFilter = ref('全部');

const subTabs: { id: ArchiveSubTab; label: string }[] = [
  { id: 'npcs', label: '后宫知己' },
  { id: 'officials', label: '前朝百官' },
  { id: 'servants', label: '宫人暗桩' },
  { id: 'royals', label: '皇嗣宗室' }
];

const filteredNpcs = computed(() => {
  const f = store.state.npcFilter === 'romance' ? 'all' : store.state.npcFilter;
  return store.state.npcs.filter((n) => (n.id !== 'dowager' || store.dowagerAlive) && (f === 'all' || n.group === f));
});
const selectedNpc = computed(() =>
  filteredNpcs.value.find((npc) => npc.unlocked && npc.id === store.state.selectedArchiveId) || filteredNpcs.value.find((npc) => npc.unlocked)
);

function openNpc(npc: NpcState) {
  if (!npc.unlocked) return;
  store.sfx('click');
  store.openSheet('npc_detail', { npcId: npc.id });
}

function selectNpc(npc: NpcState) {
  if (!npc.unlocked) return;
  if (!pc.value || selectedNpc.value?.id === npc.id) {
    openNpc(npc);
    return;
  }
  store.sfx('click');
  store.state.selectedArchiveId = npc.id;
}

const factions = ['全部', '清流文臣', '军功武勋', '钱粮御史', '宗室礼部', '刑律藩镇'];
const filteredOfficials = computed(() =>
  store.state.courtOfficials.filter(
    (o) => officialFactionFilter.value === '全部' || o.faction === officialFactionFilter.value
  )
);

const servantGroups = ['全部', '帝后宫', '各宫心腹', '内廷六局'];
const filteredPalaceServants = computed(() =>
  store.state.palaceServants.filter(
    (s) => servantGroupFilter.value === '全部' || s.group === servantGroupFilter.value
  )
);

const selectedChild = computed<HeirState | null>(
  () => store.state.children.find((c) => c.id === store.state.selectedChildId) || store.state.children[0] || null
);

function relBadge(rel: string) {
  if (rel === 'inlaw') return { text: '儿女亲家', cls: 'bg-rose-500/25 text-rose-200' };
  if (rel === 'ally') return { text: '母族世交', cls: 'bg-emerald-500/25 text-emerald-200' };
  if (rel === 'feud') return { text: '两族宿仇', cls: 'bg-amber-600/30 text-amber-200' };
  return { text: '朝堂中立', cls: 'bg-white/10 text-[#FAF7F0]/80' };
}

function educateChild(act: 'study' | 'virtue' | 'nurse' | 'support' | 'title') {
  const ch = selectedChild.value;
  if (!ch || !isLiving(store.state, ch.id)) return;
  if (act === 'title' && (ch.age < 15 || ch.titled)) {
    return store.showToast(ch.titled ? '此皇嗣已经受封。' : '皇嗣须满 15 岁方可请封。');
  }
  if (act === 'support' && ch.support >= 1000) return store.showToast('该皇嗣的储望已无须再造势。');
  if (!store.startTimedAction(`heir-care:${ch.id}:${act}`, act === 'support' ? 3 : 1)) return;
  if (act === 'study' || act === 'virtue' || act === 'nurse') {
    store.showToast(educateHeir(store.state, ch, act));
    store.sfx('reward');
  } else if (act === 'support') {
    ch.support = Math.min(1000, (ch.support ?? 300) + 30);
    store.applyPcFx({ prestige: 3 });
    store.sfx('reward');
    store.showToast(`在帝后与前朝重臣前替${ch.name}造势，储望提升`);
  } else if (act === 'title') {
    ch.titled = true;
    ch.support = Math.min(1000, (ch.support ?? 300) + 48);
    store.applyPcFx({ prestige: 8 });
    store.sfx('reward');
    store.showToast(`圣上恩准为${ch.name}赐封爵位，储望大涨！`);
  }
}
</script>

<template>
  <div
    class="flex-1 min-h-0 flex flex-col gap-2.5 overflow-hidden"
    :class="pc ? 'px-5 pb-4' : 'px-3 pb-2'"
  >
    <!-- 顶部四大模块切换 -->
    <div class="flex flex-wrap items-center justify-between gap-2 shrink-0">
      <div class="flex flex-wrap gap-1.5">
        <button
          v-for="t in subTabs"
          :key="t.id"
          class="px-2.5 py-1.5 rounded-full text-xs font-serif-cn whitespace-nowrap transition"
          :class="store.state.archiveTab === t.id ? 'cream-card font-bold' : 'ink-card'"
          @click="store.sfx('click'); store.state.archiveTab = t.id"
        >
          {{ t.label }}{{ t.id === 'officials' ? ' (' + store.state.courtOfficials.length + ')' : '' }}
        </button>
      </div>
      <button
        v-if="store.state.archiveTab === 'servants'"
        class="px-3 py-1.5 rounded-full cream-card text-xs font-bold"
        @click="store.sfx('click'); store.openSheet('servants')"
      >
        本殿宫人 / 反间 / 收编 ({{ store.state.servants.length }})
      </button>
    </div>

    <!-- 模块 1：后宫知己与帝后太后 (15人) -->
    <div v-if="store.state.archiveTab === 'npcs'" class="flex-1 min-h-0 flex flex-col gap-2 overflow-hidden">
      <div class="flex items-center justify-between gap-2 shrink-0 text-xs">
        <div class="flex flex-wrap gap-1.5">
          <button
            v-for="g in [
              { id: 'all', label: '全部' },
              { id: 'royal', label: '帝后太后' },
              { id: 'harem', label: '六宫妃嫔' },
              { id: 'servant', label: '心腹' }
            ]"
            :key="g.id"
            class="px-2.5 py-1 rounded-full text-[11px]"
            :class="(store.state.npcFilter === 'romance' ? 'all' : store.state.npcFilter) === g.id ? 'cream-card font-bold' : 'ink-card'"
            @click="store.sfx('click'); store.state.npcFilter = g.id"
          >
            {{ g.label }}
          </button>
        </div>
        <button
          class="px-2.5 py-1 rounded-full ink-card text-[11px] shrink-0"
          @click="store.sfx('click'); store.state.npcViewMode = store.state.npcViewMode === 'list' ? 'grudges' : 'list'"
        >
          {{ store.state.npcViewMode === 'list' ? '切至恩怨图谱' : '切至人物列表' }}
        </button>
      </div>

      <div
        class="flex-1 min-h-0"
        :class="pc && store.state.npcViewMode === 'list' ? 'grid grid-cols-2 gap-4 overflow-hidden' : 'overflow-y-auto thin-scroll'"
      >
        <!-- 恩怨图谱视图 -->
        <div v-if="store.state.npcViewMode === 'grudges'" class="grid grid-cols-1 @sm:grid-cols-2 gap-2.5 text-xs">
          <div
            v-for="n in filteredNpcs.filter((x) => x.unlocked)"
            :key="n.id"
            class="ink-card-strong rounded-2xl p-3 space-y-1.5"
          >
            <div class="flex items-center justify-between">
              <div class="flex items-center gap-2">
                <img :src="getHeadUrl(n.sprite)" class="w-9 h-9 rounded-full object-cover border border-[#DFC793]" />
                <div>
                  <div class="font-bold">{{ n.name }} · {{ n.title }}</div>
                  <div class="text-[10.5px] opacity-75">{{ n.id === 'emperor' ? `圣宠 ${store.state.pc.favor} · 忌惮 ${store.state.pc.suspicion}` : `好感 ${n.bond} · 敌意 ${n.hostility}` }}</div>
                  <div class="text-[10.5px] opacity-80">{{ appearance(store.state, n) }}</div>
                </div>
              </div>
              <button class="px-2.5 py-1 rounded-full cream-card text-[10.5px] font-bold" @click="store.openSheet('npc_detail', { npcId: n.id })">
                详情
              </button>
            </div>
            <div v-if="n.id !== 'emperor'" class="text-[11px] opacity-85">
              把柄状态：{{ n.dirtHeld ? `【已握把柄】${n.secret}` : '尚未查实（可派宫人或陈药童查探）' }}
            </div>
          </div>
        </div>

        <div v-else class="min-h-0 overflow-y-auto thin-scroll pr-1 space-y-1.5 text-xs">
          <button
            v-for="n in filteredNpcs"
            :key="n.id"
            class="w-full rounded-2xl p-2.5 text-left flex items-center gap-3 transition"
            :class="pc && selectedNpc?.id === n.id ? 'cream-card' : 'ink-card-strong hover:bg-white/10'"
            :disabled="!n.unlocked"
            @click="selectNpc(n)"
          >
            <img
              v-if="n.unlocked" :src="getHeadUrl(n.sprite)"
              alt=""
              class="w-12 h-12 rounded-full object-cover border-2 border-[#DFC793] bg-[#FBF4E4] shrink-0"
            />
            <div v-else class="w-12 h-12 rounded-full bg-black border border-white/20 shrink-0" aria-hidden="true"></div>
            <div v-if="n.unlocked" class="min-w-0 flex-1 space-y-1">
              <div class="flex items-center gap-1.5">
                <span class="font-serif-cn font-bold text-xs truncate">{{ n.name }}</span>
                <span class="text-[10px] px-1.5 py-0.5 rounded-full bg-[#FBF4E4] text-[#1E423A] truncate">{{ n.title }}</span>
              </div>
              <div class="truncate text-[11px] opacity-80">
                {{ n.personality }} · {{ n.age }}岁 · {{ n.id === 'emperor' ? `圣宠 ${store.state.pc.favor}` : `好感 ${n.bond} · 敌意 ${n.hostility}` }}
              </div>
              <div class="text-[10.5px] opacity-80">{{ appearance(store.state, n) }}</div>
            </div>
            <span v-else class="text-white/50">未识之人</span>
            <ChevronRight v-if="n.unlocked" class="w-4 h-4 opacity-60 shrink-0" />
          </button>
        </div>
        <aside
          v-if="pc && store.state.npcViewMode === 'list' && selectedNpc"
          class="ink-card-strong rounded-3xl p-4 min-h-0 overflow-y-auto thin-scroll space-y-3"
        >
          <div class="flex items-center gap-4">
            <div class="portrait-stage w-30 h-40 rounded-2xl flex items-end justify-center overflow-hidden shrink-0">
              <img :src="getSpriteUrl(selectedNpc.sprite)" alt="" class="h-[96%] object-contain object-bottom" />
            </div>
            <div class="min-w-0 text-xs space-y-1.5">
              <h2 class="font-serif-cn font-bold text-lg text-[#F5DC9F]">{{ selectedNpc.name }}</h2>
              <p class="text-xs">{{ appearance(store.state, selectedNpc) }}</p>
              <p class="opacity-85">{{ selectedNpc.title }} · {{ selectedNpc.age }}岁 · {{ selectedNpc.personality }}</p>
              <div class="flex flex-wrap gap-1.5">
                <span class="px-2 py-1 rounded-xl bg-white/15">{{ selectedNpc.id === 'emperor' ? `圣宠 ${store.state.pc.favor}` : `好感 ${selectedNpc.bond}` }}</span>
                <span class="px-2 py-1 rounded-xl bg-white/15">{{ selectedNpc.id === 'emperor' ? `忌惮 ${store.state.pc.suspicion}` : `敌意 ${selectedNpc.hostility}` }}</span>
              </div>
              <p class="opacity-85 leading-relaxed">{{ selectedNpc.bio }}</p>
            </div>
          </div>
          <div v-if="selectedNpc.id !== 'emperor' && selectedNpc.dirtHeld" class="p-3 rounded-2xl bg-black/25 border border-[#DFC793]/25 text-xs">
            <p class="text-[#F5DC9F] font-semibold">已掌握的把柄</p>
            <p class="opacity-85 mt-1">{{ selectedNpc.secret }}</p>
          </div>
          <button class="w-full py-2.5 rounded-full cream-card text-xs font-bold" @click="openNpc(selectedNpc)">查看详情与互动</button>
        </aside>
      </div>
    </div>

    <!-- 模块 2：前朝百官 (16位 · 5派系) -->
    <div v-else-if="store.state.archiveTab === 'officials'" class="flex-1 min-h-0 flex flex-col gap-2 overflow-hidden">
      <div class="flex gap-2 text-xs shrink-0">
        <button class="flex-1 py-2 rounded-xl font-bold" :class="!patrons ? 'cream-card' : 'ink-card'" @click="patrons = false">百官往来 · {{ trustedOfficials(store.state) }} 人可作保</button>
        <button class="flex-1 py-2 rounded-xl font-bold" :class="patrons ? 'cream-card' : 'ink-card'" @click="patrons = true">识拔寒微{{ letters ? ' · ' + letters + ' 封来信' : '' }}</button>
      </div>
      <CourtPatronage v-if="patrons" />
      <template v-else>
      <p class="text-[11px] leading-relaxed opacity-90">交情达 650 可助晋封，720 可作保，宿仇须先和解。</p>
      <div class="flex flex-wrap gap-1.5 shrink-0">
        <button
          v-for="f in factions"
          :key="f"
          class="px-2.5 py-1 rounded-full text-[11px]"
          :class="officialFactionFilter === f ? 'cream-card font-bold' : 'ink-card'"
          @click="store.sfx('click'); officialFactionFilter = f"
        >
          {{ f }}
        </button>
      </div>

      <div class="flex-1 min-h-0 overflow-y-auto thin-scroll pr-1 grid grid-cols-1 @sm:grid-cols-2 @lg:grid-cols-3 gap-2.5 text-xs">
        <button
          v-for="o in filteredOfficials"
          :key="o.id"
          class="ink-card-strong rounded-2xl p-3 text-left flex items-center gap-3 hover:bg-white/10 transition"
          @click="store.sfx('click'); store.openSheet('official_detail', { officialId: o.id })"
        >
          <img :src="getHeadUrl(o.sprite)" class="w-12 h-12 rounded-2xl object-cover border border-[#DFC793]/50 shrink-0" />
          <div class="min-w-0 flex-1 space-y-1">
            <div class="flex items-center justify-between gap-1">
              <span class="font-serif-cn font-bold text-sm truncate">{{ o.name }}</span>
              <span class="px-1.5 py-0.5 rounded-full text-[10px]" :class="relBadge(o.clanRel).cls">
                {{ relBadge(o.clanRel).text }}
              </span>
            </div>
            <div class="text-[10.5px] text-[#F5DC9F] truncate">{{ o.title }}（{{ o.rank }}）· {{ o.faction }}</div>
            <div class="flex flex-wrap items-center gap-1 text-[10.5px]">
              <span class="text-[#7CE3CC]">交情 {{ o.bond }} · {{ appearance(store.state, o) }}</span>
              <span class="opacity-75">{{ officialStatus(o) }}</span>
              <span v-if="canBackCourt(o) && o.bond >= 650" class="text-[#F5DC9F]">{{ o.bond >= 720 ? '可作保' : '助晋封' }}</span>
              <span class="opacity-75">权重 {{ o.power }}/100</span>
              <span v-if="o.dirtFound" class="text-amber-300 font-bold">已握把柄</span>
            </div>
          </div>
        </button>
      </div>
      </template>
    </div>

    <!-- 模块 3：他宫与六局要职宫人 (8位) + 本殿心腹入口 -->
    <div v-else-if="store.state.archiveTab === 'servants'" class="flex-1 min-h-0 flex flex-col gap-2 overflow-hidden">
      <div class="flex flex-wrap items-center justify-between gap-2 shrink-0">
        <div class="flex flex-wrap gap-1.5">
          <button
            v-for="g in servantGroups"
            :key="g"
            class="px-2.5 py-1 rounded-full text-[11px]"
            :class="servantGroupFilter === g ? 'cream-card font-bold' : 'ink-card'"
            @click="store.sfx('click'); servantGroupFilter = g"
          >
            {{ g }}
          </button>
        </div>
        <span class="text-[11px] opacity-80">收买度 ≥ 60 自动转为暗桩解锁特权</span>
      </div>

      <div class="flex-1 min-h-0 overflow-y-auto thin-scroll pr-1 grid grid-cols-1 @sm:grid-cols-2 @lg:grid-cols-3 gap-2.5 text-xs">
        <button
          v-for="s in filteredPalaceServants"
          :key="s.id"
          class="ink-card-strong rounded-2xl p-3 text-left flex items-center gap-3 hover:bg-white/10 transition"
          @click="store.sfx('click'); store.openSheet('palace_servant', { servantId: s.id })"
        >
          <img :src="getHeadUrl(s.sprite)" class="w-12 h-12 rounded-2xl object-cover border border-[#DFC793]/50 shrink-0" />
          <div class="min-w-0 flex-1 space-y-1">
            <div class="flex items-center justify-between gap-1">
              <span class="font-serif-cn font-bold text-sm truncate">{{ s.name }}</span>
              <span
                class="px-1.5 py-0.5 rounded-full text-[10px]"
                :class="s.isSpy ? 'bg-emerald-500/25 text-emerald-200 font-bold' : 'bg-white/10'"
              >
                {{ s.isSpy ? '已成暗桩' : s.palace }}
              </span>
            </div>
            <div class="text-[10.5px] text-[#F5DC9F] truncate">{{ s.title }} · {{ s.group }}</div>
            <div class="text-[10.5px] opacity-80">{{ appearance(store.state, s) }} · 收买度 {{ s.bribe }} / 100 · {{ s.perkLabel }}</div>
          </div>
        </button>
      </div>
    </div>

    <!-- 模块 4：皇嗣宗室（膝下皇嗣教养 + 5 位他宫皇子公主） -->
    <div v-else class="flex-1 min-h-0 overflow-y-auto thin-scroll pr-1 space-y-3 text-xs">
      <!-- 膝下皇嗣教养面板 -->
      <div class="ink-card-strong rounded-2xl p-3.5 space-y-3">
        <div class="flex items-center justify-between">
          <span class="font-serif-cn font-bold text-sm text-[#F5DC9F]">膝下皇嗣（{{ store.state.children.length }} 位）</span>
          <span class="text-[10.5px] opacity-75">年满 15 岁显现取向，可封爵、联姻与继承二周目</span>
        </div>

        <div v-if="!store.state.children.length" class="p-3 rounded-xl bg-black/20 text-center opacity-80">
          当前膝下尚无皇嗣，可通过「承恩侍寝」十月怀胎，或在下方亲近过继他宫皇嗣！
        </div>

        <template v-else-if="selectedChild">
          <div class="flex flex-wrap gap-1.5">
            <button
              v-for="ch in store.state.children"
              :key="ch.id"
              class="px-3 py-1.5 rounded-full text-xs flex items-center gap-1.5"
              :class="selectedChild.id === ch.id ? 'cream-card font-bold' : 'ink-card'"
              @click="store.sfx('click'); store.state.selectedChildId = ch.id"
            >
              <span>{{ ch.name }}（{{ ch.age }}岁）</span>
            </button>
          </div>

          <div class="grid grid-cols-1 @md:grid-cols-12 gap-3 items-center">
            <div class="@md:col-span-4 flex items-center gap-3 p-2.5 rounded-2xl bg-black/25">
              <img
                :src="getHeadUrl(getChildSprite(selectedChild))"
                class="w-14 h-14 rounded-2xl object-cover border border-[#DFC793]"
              />
              <div class="space-y-0.5">
                <div class="font-serif-cn font-bold text-sm text-[#F5DC9F]">
                  {{ selectedChild.title }} · {{ selectedChild.name }}
                </div>
                <div class="text-[10.5px]">{{ selectedChild.age }}岁 · {{ getChildStageInfo(selectedChild).stage }}</div>
                <div class="text-[10px] text-[#7CE3CC]">取向：{{ getOrientationLabel(selectedChild) }}</div>
                <div v-if="selectedChild.spouse" class="text-[10px] text-amber-300">婚配：{{ selectedChild.spouse }}</div>
              </div>
            </div>

            <div class="@md:col-span-8 space-y-2">
              <div class="grid grid-cols-3 @sm:grid-cols-6 gap-1.5 text-center text-[10.5px]">
                <div class="p-1.5 rounded-xl bg-black/25"><b>{{ appearance(store.state, selectedChild) }}</b></div>
                <div class="p-1.5 rounded-xl bg-black/25">才学<br /><b>{{ selectedChild.talent }}</b></div>
                <div class="p-1.5 rounded-xl bg-black/25">德行<br /><b>{{ selectedChild.virtue }}</b></div>
                <div class="p-1.5 rounded-xl bg-black/25">骄纵<br /><b class="text-rose-300">{{ selectedChild.recklessness }}/100</b></div>
                <div class="p-1.5 rounded-xl bg-black/25">储望<br /><b class="text-[#F5DC9F]">{{ selectedChild.support }}</b></div>
                <div class="p-1.5 rounded-xl bg-black/25">乳母安<br /><b>{{ selectedChild.nurseSafe }}/100</b></div>
              </div>
              <div class="flex flex-wrap gap-1.5">
                <button class="px-3 py-1.5 rounded-full cream-card font-bold" @click="educateChild('study')">上书房习文 (-1 AP)</button>
                <button class="px-3 py-1.5 rounded-full ink-card" @click="educateChild('virtue')">严教抑骄 (-1 AP)</button>
                <button class="px-3 py-1.5 rounded-full ink-card" @click="educateChild('nurse')">查验乳母 (-1 AP)</button>
                <button class="px-3 py-1.5 rounded-full ink-card" @click="educateChild('support')">前朝造势 (-1 AP)</button>
                <button class="px-3 py-1.5 rounded-full ink-card" @click="store.speakWithSupportingCharacter(selectedChild.id)">听孩子说话</button>
                <button v-if="store.lifeEpisode(selectedChild.id)" class="px-3 py-1.5 rounded-full ink-card" @click="store.openLifeEpisode(selectedChild.id)">{{ store.lifeEpisode(selectedChild.id) }}（1 AP）</button>
                <button :disabled="selectedChild.age < 15 || selectedChild.titled" class="px-3 py-1.5 rounded-full ink-card disabled:opacity-55"
                  @click="educateChild('title')">{{ selectedChild.titled ? '已受封' : '请旨封爵（1 AP）' }}</button>
              </div>
              <div class="pt-2 border-t border-white/10 space-y-1.5">
                <div class="text-[10.5px] font-bold text-[#F5DC9F]">皇嗣金贵培养（重金砸出储君底蕴 · 1 AP）</div>
                <div class="flex flex-wrap gap-1.5">
                  <button
                    class="px-2.5 py-1 rounded-full bg-amber-600/30 border border-[#DFC793]/40 text-[#FAF7F0] text-[11px] disabled:opacity-45"
                    :disabled="store.state.pc.silver < 240"
                    @click="store.handleGoldNurtureHeir(selectedChild.id, 'scholar')"
                  >
                    延请大儒私塾 · 240两
                  </button>
                  <button
                    class="px-2.5 py-1 rounded-full bg-amber-600/30 border border-[#DFC793]/40 text-[#FAF7F0] text-[11px] disabled:opacity-45"
                    :disabled="store.state.pc.silver < 320"
                    @click="store.handleGoldNurtureHeir(selectedChild.id, 'martial')"
                  >
                    武学名师/良马 · 320两
                  </button>
                  <button
                    class="px-2.5 py-1 rounded-full bg-amber-600/30 border border-[#DFC793]/40 text-[#FAF7F0] text-[11px] disabled:opacity-45"
                    :disabled="store.state.pc.silver < 450"
                    @click="store.handleGoldNurtureHeir(selectedChild.id, 'academy')"
                  >
                    打点太学同窗 · 450两
                  </button>
                  <button
                    class="px-2.5 py-1 rounded-full bg-rose-700/40 border border-rose-300/40 text-[#FAF7F0] text-[11px] disabled:opacity-45"
                    :disabled="selectedChild.age < 14 || store.state.pc.silver < 1200"
                    @click="store.handleGoldNurtureHeir(selectedChild.id, 'dowry')"
                  >
                    豪奢大婚嫁妆 · 1200两{{ selectedChild.age < 14 ? '(14岁)' : '' }}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </template>
      </div>

      <!-- 5 位他宫皇子与公主 -->
      <div class="ink-card-strong rounded-2xl p-3.5 space-y-2.5">
        <div class="font-serif-cn font-bold text-sm text-[#F5DC9F]">他宫皇嗣与宗室子嗣（5 位 · 支持亲近/过继）</div>
        <div class="grid grid-cols-1 @sm:grid-cols-2 @lg:grid-cols-3 gap-2">
          <button
            v-for="h in store.state.otherHeirs"
            :key="h.id"
            class="p-2.5 rounded-2xl bg-black/25 hover:bg-white/10 border border-[#DFC793]/20 text-left flex items-center gap-2.5 transition"
            @click="store.sfx('click'); store.openSheet('other_heir', { heirId: h.id })"
          >
            <img :src="getHeadUrl(h.sprite)" class="w-11 h-11 rounded-xl object-cover border border-[#DFC793]/50 shrink-0" />
            <div class="min-w-0 flex-1 space-y-0.5">
              <div class="flex items-center justify-between gap-1">
                <span class="font-bold truncate">{{ h.name }}（{{ h.age }}岁）</span>
                <span
                  v-if="h.adoptable && !h.adopted"
                  class="px-1.5 py-0.5 rounded-full bg-emerald-500/25 text-emerald-200 text-[9.5px]"
                >
                  可过继
                </span>
              </div>
              <div class="text-[10px] text-[#F5DC9F] truncate">{{ h.title }} · {{ h.motherName }}</div>
              <div class="text-[10px] opacity-80">才学 {{ h.talent }} · 储望 {{ h.support }} · 亲近 {{ h.bond }} · {{ appearance(store.state, h) }}</div>
            </div>
          </button>
        </div>
      </div>
    </div>
  </div>
</template>
