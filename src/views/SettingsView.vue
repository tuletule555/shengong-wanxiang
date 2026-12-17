<script setup lang="ts">
import { MIN_PASSPHRASE, exportApiBackup, exportFullBackup, importFullBackup, inspectBackup, readApiBackup } from '@/services/backup';
import { flushPersistence } from '@/services/persistence';
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { BookOpen, Check, ChevronDown, ChevronLeft, ChevronRight, Compass, Cpu, Crown, Download, Loader2, LogOut, Maximize, Minimize, Palette, Play, RefreshCw, Save, ScrollText, Search, SlidersHorizontal, Wifi, X } from 'lucide-vue-next';
import { GUIDE_CHAPTERS } from '@/data/gameplayGuide';
import { API_PROVIDERS, PROTOCOLS } from '@/data/apiProviders';
import { fetchApiModels, testApiConnection, type TestConnectionResult } from '@/engine/ai';
import { endingCount } from '@/engine/collections';
import { computeRunAchievements } from '@/engine/progression';
import { AudioEngine } from '@/services/audio';
import { gameDisplay, installGame, toggleFullscreen } from '@/services/displayMode';
import PalaceSelect from '@/components/PalaceSelect.vue';
import { useGameStore } from '@/stores/gameStore';
import type { ApiProfile, BgmTrackId, FontSizeMode, LayoutMode, SavesMap, ThemeMode } from '@/types/game';

const store = useGameStore();
const { fullscreenAvailable, inFullscreen, installed, installPrompt } = gameDisplay;
const pc = computed(() => store.isPcMode);
const menuIcons: Record<string, typeof BookOpen> = {
  history: ScrollText,
  action_manual: BookOpen,
  action_tutorial: Compass,
  action_retire: Crown,
  action_prologue: Play,
  saves: Save,
  style: Palette,
  general: SlidersHorizontal,
  api: Cpu
};
const currentAchs = computed(() => computeRunAchievements(store.state, store.state.lastEndingId));
const themeNameMap: Record<ThemeMode, string> = {
  light: '宣纸青玉',
  crimson: '朱砂盛世',
  dark: '烟墨暗夜'
};
const themeOptions: ThemeMode[] = ['light', 'crimson', 'dark'];
const layoutOptions: { id: LayoutMode; label: string }[] = [
  { id: 'auto', label: '自动响应' },
  { id: 'pc', label: '桌面宽屏' },
  { id: 'mobile', label: '移动竖屏' }
];
const fontSizeOptions: { id: FontSizeMode; label: string }[] = [
  { id: 'sm', label: '雅致小号' },
  { id: 'md', label: '标准适中' },
  { id: 'lg', label: '舒目大号' }
];
const bgmTrackOptions: { id: BgmTrackId; label: string }[] = [
  { id: 'courtyard', label: '翠微晴雪' },
  { id: 'moonlight', label: '梅林月色' },
  { id: 'palace', label: '紫禁晨钟' }
];
const protocolOptions = PROTOCOLS.map((pr) => ({ value: pr.id, label: pr.label }));

const groups = computed(() => [
  {
    title: '手册与玩法教学',
    items: [
      { id: 'action_manual', label: '游戏手册与结局图鉴', desc: '结局、缘簿与历世成就', badge: `${store.collection.endings.length}/${endingCount}` },
      { id: 'action_tutorial', label: '玩法教学 · 宫中行路', desc: '图文入门 · 晋升朝堂 · 情缘谋局 · 经营传承', badge: GUIDE_CHAPTERS.length + '章图文' }
    ]
  },
  {
    title: '历世档案与进度',
    items: [
      { id: 'history', label: '历世史册与成就', desc: '查看各周目寿命、位分、达成结局与成就总览（纯览）', badge: `${store.dynastyHistory.length}世记录` },
      { id: 'action_retire', label: '功成身退 · 结算与二周目', desc: '手动结算本周目，或由儿子登基开启王朝二周目', badge: `第${store.state.generation || 1}世` },
      { id: 'action_prologue', label: '重温开局序章与新手引导', desc: '重新播放登基选秀剧场、圣旨宣读与 4 步深宫指南', badge: '沉浸体验' },
      { id: 'saves', label: '存档管理', desc: '1 自动月档 + 3 手动槽位 · JSON 导入导出', badge: '1+3槽位' }
    ]
  },
  {
    title: '视觉与交互体验',
    items: [
      { id: 'style', label: '界面风格与字号', desc: '主题配色 · 对白字号 · 桌面/移动布局切换', badge: themeNameMap[store.state.settings.theme] || '宣纸青玉' },
      { id: 'general', label: '音画与基础', desc: '古风 BGM 曲目音量 · 玉磬音效 · 自动存档', badge: store.state.settings.bgmOn ? '音乐开' : '静音' }
    ]
  },
  {
    title: 'AI 演绎引擎',
    items: [
      { id: 'api', label: 'AI 模型与 API 接口', desc: '配置创世和年度推演使用的模型', badge: `${store.state.settings.apiProfiles.length}项` }
    ]
  }
]);

const isL2Mobile = computed(() => !pc.value && store.state.settingsLevel === 2);
const activeMenu = computed(() => groups.value.flatMap((group) => group.items).find((item) => item.id === store.state.settingsTab));
const editingProfile = ref<ApiProfile | null>(null);
const showKey = ref(false);
const fetchedModels = ref<string[]>([]);
const modelFetchLoading = ref(false);
const modelFetchStatus = ref<{ ok: boolean; message: string } | null>(null);
const modelDropdownOpen = ref(false);
const modelSearch = ref('');
const modelPickerRef = ref<HTMLElement | null>(null);
const lastAutoFetchSig = ref('');
let autoFetchTimer: number | null = null;
const testLoading = ref(false);
const testResult = ref<TestConnectionResult | null>(null);
const cardTestingId = ref<string | null>(null);
const cardTestResults = ref<Record<string, TestConnectionResult>>({});

const presetModels = computed(() => {
  if (!editingProfile.value) return [];
  return API_PROVIDERS.find((p) => p.id === editingProfile.value?.provider)?.models ?? [];
});
const availableModels = computed(() => (fetchedModels.value.length ? fetchedModels.value : presetModels.value));
const filteredModels = computed(() => {
  const q = modelSearch.value.trim().toLowerCase();
  if (!q) return availableModels.value;
  return availableModels.value.filter((m) => m.toLowerCase().includes(q));
});

function resetApiEditorState() {
  fetchedModels.value = [];
  modelFetchLoading.value = false;
  modelFetchStatus.value = null;
  modelDropdownOpen.value = false;
  modelSearch.value = '';
  lastAutoFetchSig.value = '';
  testLoading.value = false;
  testResult.value = null;
  if (autoFetchTimer) {
    window.clearTimeout(autoFetchTimer);
    autoFetchTimer = null;
  }
}

function canAutoFetchModels(prof: ApiProfile | null): boolean {
  if (!prof) return false;
  const url = prof.baseUrl.trim();
  const validUrl = /^https?:\/\/(localhost|[\w.-]+\.[a-z]{2,}|\d{1,3}(?:\.\d{1,3}){3})(:\d+)?/i.test(url);
  if (!validUrl) return false;
  return prof.provider === 'ollama' || prof.apiKey.trim().length >= 8;
}

async function loadModelsForEditing(isAuto = false) {
  if (!editingProfile.value) return;
  const snapshot: ApiProfile = { ...editingProfile.value };
  const sig = `${snapshot.id}|${snapshot.baseUrl.trim()}|${snapshot.apiKey.trim()}|${snapshot.protocol}`;
  lastAutoFetchSig.value = sig;
  modelFetchLoading.value = true;
  if (!isAuto) modelFetchStatus.value = null;
  const res = await fetchApiModels(snapshot);
  if (!editingProfile.value || editingProfile.value.id !== snapshot.id) return;
  modelFetchLoading.value = false;
  modelFetchStatus.value = { ok: res.ok, message: res.message };
  if (res.ok) {
    fetchedModels.value = res.models;
    if (!editingProfile.value.model.trim() && res.models.length) {
      editingProfile.value.model = res.models[0];
    }
    if (!isAuto) {
      modelDropdownOpen.value = true;
      store.showToast(res.message);
    }
  } else if (!isAuto) {
    store.showToast(res.message);
  }
}

watch(
  () => editingProfile.value && [
    editingProfile.value.id,
    editingProfile.value.baseUrl,
    editingProfile.value.apiKey,
    editingProfile.value.protocol,
    editingProfile.value.provider
  ],
  () => {
    if (autoFetchTimer) {
      window.clearTimeout(autoFetchTimer);
      autoFetchTimer = null;
    }
    const prof = editingProfile.value;
    if (!canAutoFetchModels(prof)) return;
    const sig = `${prof!.id}|${prof!.baseUrl.trim()}|${prof!.apiKey.trim()}|${prof!.protocol}`;
    if (sig === lastAutoFetchSig.value) return;
    autoFetchTimer = window.setTimeout(() => {
      void loadModelsForEditing(true);
    }, 650);
  }
);

function selectModelOption(model: string) {
  if (!editingProfile.value) return;
  editingProfile.value.model = model;
  modelDropdownOpen.value = false;
  modelSearch.value = '';
}

async function runEditConnectionTest() {
  if (!editingProfile.value || testLoading.value) return;
  const snapshot: ApiProfile = {
    ...editingProfile.value,
    name: editingProfile.value.name.trim() || editingProfile.value.name,
    baseUrl: editingProfile.value.baseUrl.trim(),
    apiKey: editingProfile.value.apiKey.trim(),
    model: editingProfile.value.model.trim()
  };
  editingProfile.value = { ...snapshot };
  const existingIdx = store.state.settings.apiProfiles.findIndex((p) => p.id === snapshot.id);
  if (existingIdx >= 0) {
    const next = [...store.state.settings.apiProfiles];
    next[existingIdx] = snapshot;
    store.updateSettings({ apiProfiles: next });
    void flushPersistence();
  }
  testLoading.value = true;
  testResult.value = null;
  const res = await testApiConnection(snapshot);
  if (!editingProfile.value || editingProfile.value.id !== snapshot.id) return;
  testLoading.value = false;
  testResult.value = res;
  cardTestResults.value = { ...cardTestResults.value, [snapshot.id]: res };
  store.sfx(res.ok ? 'reward' : 'click');
  store.showToast(res.message);
}

async function runProfileConnectionTest(prof: ApiProfile) {
  if (cardTestingId.value) return;
  cardTestingId.value = prof.id;
  const res = await testApiConnection(prof);
  cardTestingId.value = null;
  cardTestResults.value = { ...cardTestResults.value, [prof.id]: res };
  store.sfx(res.ok ? 'reward' : 'click');
  store.showToast(`「${prof.name}」${res.message}`);
}

function handleDocumentPointerDown(ev: PointerEvent) {
  if (!modelDropdownOpen.value) return;
  const el = modelPickerRef.value;
  if (el && !el.contains(ev.target as Node)) {
    modelDropdownOpen.value = false;
  }
}

onMounted(() => {
  document.addEventListener('pointerdown', handleDocumentPointerDown);
});

onBeforeUnmount(() => {
  document.removeEventListener('pointerdown', handleDocumentPointerDown);
  if (autoFetchTimer) window.clearTimeout(autoFetchTimer);
});

function selectMenuItem(id: string) {
  store.sfx('click');
  if (id === 'action_manual') {
    store.openSheet('manual', { tab: 'endings' });
    return;
  }
  if (id === 'action_tutorial') {
    store.openSheet('gameplay_tutorial');
    return;
  }
  if (id === 'action_retire') {
    store.openSheet('manual_retire');
    return;
  }
  if (id === 'action_prologue') {
    store.state.tab = 'chamber';
    store.syncBgForTab('chamber');
    store.prologueOpen = true;
    return;
  }
  store.state.settingsTab = id;
  if (!pc.value) store.state.settingsLevel = 2;
}

function goBack() {
  if (isL2Mobile.value) {
    store.sfx('click');
    store.state.settingsLevel = 1;
  } else {
    store.returnFromSettings();
  }
}

async function changeFullscreen() {
  try {
    await toggleFullscreen();
  } catch {
    store.showToast('当前浏览器无法切换全屏。');
  }
}

async function promptInstall() {
  try {
    await installGame();
  } catch {
    store.showToast('安装提示无法打开，可使用浏览器菜单安装游戏。');
  }
}

function downloadSave() {
  const blob = new Blob([store.exportSaveJson()], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `shengong_${store.state.pc.name}_y${store.state.year}.json`;
  a.click();
  URL.revokeObjectURL(a.href);
  store.showToast('已导出 JSON 存档');
}


// --- 一键导出 / 导入（全部数据与 API 配置） ---
const importMode = ref<'full' | 'api'>('full');
const backupInput = ref<HTMLInputElement | null>(null);

function saveTextFile(text: string, name: string) {
  const blob = new Blob([text], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  URL.revokeObjectURL(a.href);
}
function stamp() {
  const d = new Date();
  return `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
}
function askPass(msg: string): string | null {
  const v = window.prompt(msg);
  return v === null ? null : v;
}
async function exportAllData() {
  const pass = askPass(`设置备份密码（至少 ${MIN_PASSPHRASE} 位，整体加密导出）。\n留空则明文导出（包含全部存档与 API Key）：`);
  if (pass === null) return;
  try {
    const text = await exportFullBackup(pass || undefined);
    saveTextFile(text, `shengong_backup_${stamp()}${pass ? '_enc' : ''}.json`);
    store.showToast(pass ? '已导出加密的全部数据（含 API Key）' : '已导出全部数据（含 API Key）');
  } catch (e) {
    store.showToast((e as Error).message);
  }
}
async function exportApiData() {
  if (!store.state.settings.apiProfiles.length) return store.showToast('还没有 API 配置可导出');
  const pass = askPass(`可选设置加密密码（至少 ${MIN_PASSPHRASE} 位）。\n留空则明文导出（包含 API Key）：`);
  if (pass === null) return;
  try {
    const text = await exportApiBackup(store.state.settings, pass || undefined);
    saveTextFile(text, `shengong_api_${stamp()}${pass ? '_enc' : ''}.json`);
    store.showToast(pass ? '已导出加密的 API 配置（含密钥）' : '已导出 API 配置（含密钥）');
  } catch (e) {
    store.showToast((e as Error).message);
  }
}
function pickBackup(mode: 'full' | 'api') {
  importMode.value = mode;
  backupInput.value?.click();
}
async function onBackupFile(ev: Event) {
  const input = ev.target as HTMLInputElement;
  const file = input.files?.[0];
  input.value = '';
  if (!file) return;
  try {
    const text = await file.text();
    const info = inspectBackup(text);
    if (info.kind !== importMode.value) {
      return store.showToast(info.kind === 'api' ? '这是 API 配置备份，请在「AI 模型与 API 接口」里导入' : '这是完整数据备份，请在「存档管理」里导入');
    }
    const pass = info.encrypted ? askPass('请输入备份密码：') || undefined : undefined;
    if (info.encrypted && !pass) return;
    if (info.kind === 'full') {
      if (!window.confirm('导入将覆盖本机现有的存档、设置与图鉴，确定继续？')) return;
      const n = await importFullBackup(text, pass);
      store.showToast(`已导入 ${n} 项数据，即将刷新…`);
      window.setTimeout(() => window.location.reload(), 900);
    } else {
      const data = await readApiBackup(text, pass);
      const cur = [...store.state.settings.apiProfiles];
      for (const p of data.apiProfiles) {
        const i = cur.findIndex((x) => x.id === p.id);
        if (i >= 0) cur[i] = p;
        else cur.push(p);
      }
      store.updateSettings({ apiProfiles: cur, activeApiId: data.activeApiId || cur[0]?.id || '' });
      store.showToast(`已导入 ${data.apiProfiles.length} 个 API 配置`);
    }
  } catch (e) {
    store.showToast((e as Error).message);
  }
}

function openEditProfile(prof: ApiProfile) {
  resetApiEditorState();
  editingProfile.value = { ...prof };
  showKey.value = false;
}

function closeEditProfile() {
  resetApiEditorState();
  editingProfile.value = null;
}

function startAddProvider(providerId: string) {
  resetApiEditorState();
  const pv = API_PROVIDERS.find((p) => p.id === providerId) || API_PROVIDERS[0];
  editingProfile.value = {
    id: `api_${Date.now()}`,
    name: pv.name,
    provider: pv.id,
    protocol: pv.id === 'anthropic' ? 'anthropic' : pv.id === 'gemini' ? 'gemini' : 'openai',
    baseUrl: pv.defaultUrl,
    apiKey: '',
    model: pv.models[0] || ''
  };
  showKey.value = false;
}

function saveApiProfile() {
  if (!editingProfile.value) return;
  const draft: ApiProfile = {
    ...editingProfile.value,
    name: editingProfile.value.name.trim() || '未命名接口',
    baseUrl: editingProfile.value.baseUrl.trim(),
    apiKey: editingProfile.value.apiKey.trim(),
    model: editingProfile.value.model.trim()
  };
  const idx = store.state.settings.apiProfiles.findIndex((p) => p.id === draft.id);
  const next = [...store.state.settings.apiProfiles];
  if (idx >= 0) next[idx] = draft;
  else next.push(draft);
  store.updateSettings({ apiProfiles: next, activeApiId: draft.id });
  void flushPersistence();
  closeEditProfile();
  store.sfx('reward');
  store.showToast(`已保存并启用「${draft.name}」`);
}

function deleteApiProfile(id: string) {
  const next = store.state.settings.apiProfiles.filter((p) => p.id !== id);
  const activeId = store.state.settings.activeApiId === id ? next[0]?.id || '' : store.state.settings.activeApiId;
  store.updateSettings({ apiProfiles: next, activeApiId: activeId });
  void flushPersistence();
  store.showToast('已删除该接口配置');
}

function setBgmTrack(track: BgmTrackId) {
  store.updateSettings({ bgmTrack: track, bgmOn: true });
  AudioEngine.restartBgm();
}

function splitProviderName(name: string): { title: string; sub: string } {
  const paren = name.match(/^(.+?)\s*\((.+)\)$/);
  if (paren) return { title: paren[1].trim(), sub: paren[2].trim() };
  const slash = name.match(/^(.+?)\s*\/\s*(.+)$/);
  if (slash) return { title: slash[1].trim(), sub: slash[2].trim() };
  return { title: name, sub: '' };
}

const slotDefs: { key: keyof SavesMap; title: string; auto?: boolean }[] = [
  { key: 'auto', title: '月度自动存档', auto: true },
  { key: 'slot1', title: '手动存档 1' },
  { key: 'slot2', title: '手动存档 2' },
  { key: 'slot3', title: '手动存档 3' }
];
</script>

<template>
  <div class="modern-settings-page flex-1 min-h-0 flex flex-col overflow-hidden">
    <!-- 顶栏 -->
    <div class="modern-header settings-header px-4 py-3.5 shrink-0">
      <button class="justify-self-start px-2.5 py-1 rounded-full modern-btn-soft flex items-center gap-0.5 text-xs font-semibold whitespace-nowrap" @click="goBack">
        <ChevronLeft class="w-4 h-4" />
        <span>{{ isL2Mobile ? '系统设置' : '返回' }}</span>
      </button>
      <div class="font-serif-cn font-bold text-[15px] text-center tracking-wider">{{ isL2Mobile ? activeMenu?.label : '系统设置' }}</div>
    </div>

    <div class="flex-1 min-h-0 flex max-w-5xl mx-auto w-full overflow-hidden">
      <aside
        v-if="pc || !isL2Mobile"
        class="overflow-y-auto thin-scroll p-4 space-y-4"
        :class="pc ? 'w-64 border-r border-[var(--set-divider)] shrink-0' : 'flex-1'"
      >
        <div v-for="g in groups" :key="g.title" class="space-y-1.5">
          <div class="px-2 text-[11px] font-semibold modern-sub">{{ g.title }}</div>
          <div :class="pc ? 'space-y-1' : 'modern-card modern-divider rounded-2xl overflow-hidden'">
            <button
              v-for="item in g.items"
              :key="item.id"
              class="w-full text-left flex items-center justify-between gap-2 transition"
              :class="[
                pc ? 'px-3 py-2.5 rounded-2xl' : 'p-3.5',
                pc && store.state.settingsTab === item.id ? 'modern-btn-primary' : 'hover:bg-[var(--set-soft-bg)]'
              ]"
              @click="selectMenuItem(item.id)"
            >
              <div class="min-w-0 flex items-center gap-2.5">
                <component :is="menuIcons[item.id]" class="w-4 h-4 shrink-0" :class="pc ? '' : 'modern-accent-text'" />
                <div class="min-w-0">
                  <div class="text-xs font-semibold truncate">{{ item.label }}</div>
                  <div class="text-[10.5px] opacity-75 truncate mt-0.5">{{ pc ? item.badge : item.desc }}</div>
                </div>
              </div>
              <div class="flex items-center gap-1 shrink-0">
                <span v-if="!pc" class="px-2 py-0.5 rounded-full modern-btn-soft text-[10px]">{{ item.badge }}</span>
                <ChevronRight class="w-3.5 h-3.5 opacity-60" />
              </div>
            </button>
          </div>
        </div>
      </aside>

      <!-- 右侧详情区 -->
      <section v-if="pc || isL2Mobile" class="flex-1 min-w-0 min-h-0 overflow-y-auto thin-scroll p-4 @sm:p-6">
        <div class="max-w-2xl mx-auto space-y-4 text-xs">
          <h2 v-if="pc" class="pb-2 border-b border-[var(--set-divider)] font-serif-cn font-bold text-lg">{{ activeMenu?.label }}</h2>
          <!-- 历世史册与成就（纯览） -->
          <template v-if="store.state.settingsTab === 'history'">
            <div class="modern-card rounded-2xl p-4 space-y-3">
              <div class="font-serif-cn font-bold text-sm">当前周目档案 · 第 {{ store.state.generation }} 世</div>
              <div class="grid grid-cols-4 gap-2 text-center">
                <div class="p-2 rounded-xl modern-btn-soft"><div class="text-[10px] modern-sub">位分</div><b>{{ store.currentRank.name }}</b></div>
                <div class="p-2 rounded-xl modern-btn-soft"><div class="text-[10px] modern-sub">年岁</div><b>{{ store.state.pc.age }}岁</b></div>
                <div class="p-2 rounded-xl modern-btn-soft"><div class="text-[10px] modern-sub">私库</div><b>{{ store.state.pc.silver }}两</b></div>
                <div class="p-2 rounded-xl modern-btn-soft"><div class="text-[10px] modern-sub">皇嗣</div><b>{{ store.state.children.length }}人</b></div>
              </div>
              <div class="flex flex-wrap gap-1.5">
                <span v-for="a in currentAchs" :key="a" class="px-2 py-0.5 rounded-full modern-btn-soft text-[10.5px]">{{ a }}</span>
              </div>
              <div class="flex gap-2">
                <button class="flex-1 py-2 rounded-xl modern-btn-soft font-semibold" @click="store.openSheet('manual', { tab: 'endings' })">
                  查看结局图鉴与手册
                </button>
                <button class="flex-1 py-2 rounded-xl modern-btn-primary font-semibold" @click="store.openSheet('manual_retire')">
                  功成身退 / 开启二周目
                </button>
              </div>
            </div>

            <div class="space-y-2">
              <div class="font-semibold modern-sub">往期历世记录（共 {{ store.dynastyHistory.length }} 世）</div>
              <div v-if="!store.dynastyHistory.length" class="modern-card rounded-2xl p-4 text-center modern-sub">
                暂无已定格的历世档案，达成任意结局或功成身退后将自动记入史册。
              </div>
              <div
                v-for="h in store.dynastyHistory"
                :key="h.id"
                class="modern-card rounded-2xl p-3.5 space-y-1"
              >
                <div class="flex justify-between font-bold">
                  <span>第{{ h.generation }}世 · {{ h.pcName }}（{{ h.rankName }}）</span>
                  <span class="modern-sub font-normal">{{ h.recordedAt }}</span>
                </div>
                <div>终局：<b>{{ h.endingName }}</b> · 历 {{ h.years }} 年 · 私银 {{ h.silver }} 两</div>
              </div>
            </div>
          </template>

          <!-- 存档管理 -->
          <template v-else-if="store.state.settingsTab === 'saves'">
            <div class="modern-card rounded-2xl p-4 space-y-2.5">
              <div class="flex items-center justify-between gap-2">
                <span class="font-serif-cn font-bold text-sm">存档槽位（1 自动 + 3 手动）</span>
                <div class="flex gap-1.5 shrink-0">
                  <button class="px-3 py-1.5 rounded-xl modern-btn-soft font-semibold" @click="downloadSave">导出 JSON</button>
                  <button class="px-3 py-1.5 rounded-xl modern-btn-primary font-semibold" @click="store.openSheet('import_json', {}, true)">导入 JSON</button>
                </div>
              </div>
              <div
                v-for="s in slotDefs"
                :key="s.key"
                class="p-3 rounded-xl modern-btn-soft flex items-center justify-between gap-2"
              >
                <div class="min-w-0">
                  <div class="font-bold flex items-center gap-1.5 flex-wrap">
                    <span>{{ s.title }}</span>
                    <span v-if="s.auto" class="px-1.5 py-0.5 rounded-full modern-card text-[9.5px] font-medium modern-sub">每月自动</span>
                    <span v-if="store.savesMap[s.key]" class="font-normal modern-sub">· {{ store.savesMap[s.key]?.savedAt }}</span>
                  </div>
                  <div class="text-[11px] modern-sub truncate mt-0.5">
                    {{ store.savesMap[s.key]?.summary || (s.auto ? '换月时自动保存，不支持手动覆盖' : '空槽位') }}
                  </div>
                </div>
                <div class="flex items-center gap-1.5 shrink-0">
                  <button v-if="store.savesMap[s.key]" class="px-3 py-1 rounded-lg modern-btn-primary font-semibold" @click="store.loadFromSlot(s.key)">读档</button>
                  <button
                    v-if="!s.auto"
                    class="px-3 py-1 rounded-lg modern-card font-semibold"
                    @click="store.saveToSlot(s.key, s.title)"
                  >
                    {{ store.savesMap[s.key] ? '覆盖' : '保存' }}
                  </button>
                  <span v-else-if="!store.savesMap[s.key]" class="text-[10.5px] modern-sub px-1">自动维护</span>
                </div>
              </div>
            </div>

            <div class="modern-card rounded-2xl p-4 space-y-2">
              <div class="font-serif-cn font-bold text-sm">全部数据备份（换设备 / 重装主屏时用）</div>
              <div class="text-[11px] modern-sub">含全部存档槽、设置（含 API Key）、创角预设、王朝历史与图鉴。设密码可加密导出，留空则明文导出。</div>
              <div class="grid grid-cols-2 gap-2">
                <button class="py-2 rounded-xl modern-btn-soft font-semibold" @click="exportAllData">一键导出</button>
                <button class="py-2 rounded-xl modern-btn-primary font-semibold" @click="pickBackup('full')">一键导入</button>
              </div>
            </div>

            <div class="grid grid-cols-2 gap-2">
              <button class="py-2.5 rounded-xl modern-card font-semibold" @click="store.setTab('title')">返回游戏首页</button>
              <button class="py-2.5 rounded-xl modern-btn-danger font-semibold" @click="store.resetAllSaves()">清空全部存档</button>
            </div>
          </template>

          <!-- 界面风格与字号 -->
          <template v-else-if="store.state.settingsTab === 'style'">
            <div class="modern-card rounded-2xl p-4 space-y-4">
              <div class="space-y-2">
                <div class="font-bold">界面主题配色</div>
                <div class="grid grid-cols-3 gap-2">
                  <button
                    v-for="th in themeOptions"
                    :key="th"
                    class="py-2.5 rounded-xl font-semibold border transition"
                    :class="store.state.settings.theme === th ? 'modern-btn-primary border-transparent' : 'modern-btn-soft border-[var(--set-border)]'"
                    @click="store.sfx('click'); store.updateSettings({ theme: th })"
                  >
                    {{ themeNameMap[th] }}
                  </button>
                </div>
              </div>

              <div class="space-y-2">
                <div class="font-bold">桌面 / 移动端布局模式</div>
                <div class="grid grid-cols-3 gap-2">
                  <button
                    v-for="lm in layoutOptions"
                    :key="lm.id"
                    class="py-2.5 rounded-xl font-semibold border transition"
                    :class="store.state.settings.layoutMode === lm.id ? 'modern-btn-primary border-transparent' : 'modern-btn-soft border-[var(--set-border)]'"
                    @click="store.sfx('click'); store.updateSettings({ layoutMode: lm.id })"
                  >
                    {{ lm.label }}
                  </button>
                </div>
              </div>

              <div class="space-y-2">
                <div class="font-bold">剧场对白字号</div>
                <div class="grid grid-cols-3 gap-2">
                  <button
                    v-for="fs in fontSizeOptions"
                    :key="fs.id"
                    class="py-2.5 rounded-xl font-semibold border transition"
                    :class="store.state.settings.fontSize === fs.id ? 'modern-btn-primary border-transparent' : 'modern-btn-soft border-[var(--set-border)]'"
                    @click="store.sfx('click'); store.updateSettings({ fontSize: fs.id })"
                  >
                    {{ fs.label }}
                  </button>
                </div>
              </div>
            </div>
          </template>

          <!-- 音画与基础 -->
          <template v-else-if="store.state.settingsTab === 'general'">
            <div class="modern-card rounded-2xl p-4 space-y-4">
              <div class="flex items-center justify-between">
                <div>
                  <div class="font-bold">古风五声 BGM</div>
                  <div class="text-[11px] modern-sub">Web Audio 实时合成古筝与竹笛</div>
                </div>
                <button
                  class="px-4 py-1.5 rounded-full font-semibold"
                  :class="store.state.settings.bgmOn ? 'modern-btn-primary' : 'modern-btn-soft'"
                  @click="store.toggleBgm()"
                >
                  {{ store.state.settings.bgmOn ? '已开启' : '已静音' }}
                </button>
              </div>

              <div class="space-y-1.5">
                <div class="font-bold">切换古风曲目（3 首）</div>
                <div class="grid grid-cols-3 gap-2">
                  <button
                    v-for="tr in bgmTrackOptions"
                    :key="tr.id"
                    class="py-2 rounded-xl font-semibold"
                    :class="store.state.settings.bgmTrack === tr.id ? 'modern-btn-primary' : 'modern-btn-soft'"
                    @click="setBgmTrack(tr.id)"
                  >
                    {{ tr.label }}
                  </button>
                </div>
              </div>

              <div class="space-y-1">
                <div class="flex justify-between font-bold">
                  <span>音乐音量</span><span>{{ store.state.settings.bgmVol }}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="100"
                  :value="store.state.settings.bgmVol"
                  class="w-full accent-[#1E423A]"
                  @input="store.updateSettings({ bgmVol: Number(($event.target as HTMLInputElement).value) })"
                />
              </div>

              <div class="flex items-center justify-between">
                <span class="font-bold">玉磬点击与事件音效</span>
                <button
                  class="px-4 py-1.5 rounded-full font-semibold"
                  :class="store.state.settings.soundOn ? 'modern-btn-primary' : 'modern-btn-soft'"
                  @click="store.updateSettings({ soundOn: !store.state.settings.soundOn })"
                >
                  {{ store.state.settings.soundOn ? '开' : '关' }}
                </button>
              </div>

              <div class="flex items-center justify-between gap-3">
                <div>
                  <div class="font-bold">每月自动存档</div>
                  <div class="text-[11px] modern-sub">换月时自动写入「月度自动存档」槽位</div>
                </div>
                <button
                  class="px-4 py-1.5 rounded-full font-semibold shrink-0"
                  :class="store.state.settings.autoSave ? 'modern-btn-primary' : 'modern-btn-soft'"
                  @click="store.updateSettings({ autoSave: !store.state.settings.autoSave })"
                >
                  {{ store.state.settings.autoSave ? '开' : '关' }}
                </button>
              </div>
            </div>
          </template>

          <!-- AI API 接口配置 -->
          <template v-else-if="store.state.settingsTab === 'api'">
            <div class="modern-card rounded-2xl p-4 space-y-4">
              <div class="space-y-1.5">
                <div class="font-serif-cn font-bold text-sm">年度推演模型 · 14 项供应商预设</div>
                <div class="text-[11px] modern-sub leading-relaxed">
                  配置 API Key 后，剧场「自由嘴炮」将实时注入当前位分/圣宠/假面/暴戾状态 JSON 调用大模型并启用 [-15, +15] 数值护栏；未配置或网络超时自动无缝降级为本地规则引擎。
                </div>
              </div>

              <div class="space-y-1.5 pb-3.5 border-b border-[var(--set-divider)]">
                <div class="grid grid-cols-2 gap-2">
                  <button class="py-2 rounded-xl modern-btn-soft font-semibold" @click="exportApiData">导出 API 配置</button>
                  <button class="py-2 rounded-xl modern-btn-primary font-semibold" @click="pickBackup('api')">导入 API 配置</button>
                </div>
                <div class="text-[10.5px] modern-sub leading-normal">导出均包含 API Key，可选设置密码使用 AES-256-GCM 加密。</div>
              </div>

              <!-- 已配置的档案 -->
              <div v-if="store.state.settings.apiProfiles.length" class="space-y-2">
                <div class="font-bold text-xs">已配置接口（{{ store.state.settings.apiProfiles.length }}）</div>
                <div
                  v-for="prof in store.state.settings.apiProfiles"
                  :key="prof.id"
                  class="p-3 rounded-xl modern-btn-soft border space-y-2.5 transition"
                  :class="store.state.settings.activeApiId === prof.id ? 'border-emerald-600/40' : 'border-transparent'"
                >
                  <div class="space-y-1">
                    <div class="flex items-center justify-between gap-2">
                      <div class="font-bold text-[12.5px] truncate">{{ prof.name }}</div>
                      <span
                        v-if="store.state.settings.activeApiId === prof.id"
                        class="px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-semibold shrink-0 flex items-center gap-1"
                      >
                        <Check class="w-2.5 h-2.5" />
                        <span>当前启用</span>
                      </span>
                    </div>
                    <div class="text-[11px] modern-sub leading-snug break-all">
                      <span>{{ prof.model || '未选模型' }}</span>
                      <span class="mx-1 opacity-60">·</span>
                      <span>{{ prof.apiKey ? '已配置密钥' : prof.provider === 'ollama' ? '本地免密' : '未填密钥（将走本地降级）' }}</span>
                    </div>
                  </div>

                  <div class="flex items-center gap-1.5 pt-2 border-t border-[var(--set-divider)]">
                    <button
                      class="px-2.5 py-1.5 rounded-lg modern-card text-[11px] font-medium flex items-center gap-1 disabled:opacity-50"
                      :disabled="cardTestingId === prof.id"
                      @click="runProfileConnectionTest(prof)"
                    >
                      <Loader2 v-if="cardTestingId === prof.id" class="w-3 h-3 animate-spin" />
                      <Wifi v-else class="w-3 h-3" />
                      <span>{{ cardTestingId === prof.id ? '测速中' : '测试' }}</span>
                    </button>
                    <button
                      v-if="store.state.settings.activeApiId !== prof.id"
                      class="px-2.5 py-1.5 rounded-lg modern-btn-primary text-[11px] font-semibold"
                      @click="store.updateSettings({ activeApiId: prof.id }); store.showToast(`已切换至「${prof.name}」`)"
                    >
                      启用
                    </button>
                    <button class="px-2.5 py-1.5 rounded-lg modern-card text-[11px] font-medium" @click="openEditProfile(prof)">编辑</button>
                    <button class="ml-auto px-2.5 py-1.5 rounded-lg modern-btn-danger text-[11px] font-medium" @click="deleteApiProfile(prof.id)">删除</button>
                  </div>

                  <div
                    v-if="cardTestResults[prof.id]"
                    class="text-[10.5px] px-2.5 py-1.5 rounded-lg"
                    :class="cardTestResults[prof.id].ok ? 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300' : 'bg-rose-500/12 text-rose-700 dark:text-rose-300'"
                  >
                    {{ cardTestResults[prof.id].ok ? '✓ ' : '✕ ' }}{{ cardTestResults[prof.id].message }}
                  </div>
                </div>
              </div>

              <!-- 编辑表单 -->
              <div v-if="editingProfile" class="p-3.5 rounded-2xl border border-[var(--set-border)] space-y-2.5">
                <div class="flex items-center justify-between gap-2">
                  <div class="font-bold">编辑接口配置 · {{ editingProfile.name }}</div>
                  <span class="text-[10px] modern-sub">填好地址与 Key 后将自动拉取模型列表</span>
                </div>
                <div class="grid grid-cols-1 @sm:grid-cols-2 gap-2">
                  <input v-model="editingProfile.name" placeholder="配置名称" class="px-3 py-2 rounded-xl bg-[var(--set-input-bg)] border border-[var(--set-border)]" />
                  <PalaceSelect
                    variant="settings"
                    :model-value="editingProfile.protocol"
                    :options="protocolOptions"
                    @update:model-value="editingProfile.protocol = $event as ApiProfile['protocol']"
                  />
                  <input
                    v-model="editingProfile.baseUrl"
                    placeholder="Base URL（如 https://api.example.com/v1）"
                    class="px-3 py-2 rounded-xl bg-[var(--set-input-bg)] border border-[var(--set-border)] @sm:col-span-2"
                  />
                  <div class="flex gap-1 @sm:col-span-2">
                    <input
                      v-model="editingProfile.apiKey"
                      :type="showKey ? 'text' : 'password'"
                      placeholder="API Key（仅保存在本地浏览器）"
                      class="flex-1 min-w-0 px-3 py-2 rounded-xl bg-[var(--set-input-bg)] border border-[var(--set-border)]"
                    />
                    <button type="button" class="px-2.5 rounded-xl modern-btn-soft" @click="showKey = !showKey">{{ showKey ? '隐' : '显' }}</button>
                  </div>

                  <!-- 模型选择：支持自动拉取 + 下拉选择 + 搜索 + 手动输入 -->
                  <div ref="modelPickerRef" class="@sm:col-span-2 relative space-y-1">
                    <div class="flex items-center justify-between gap-2">
                      <span class="text-[11px] font-semibold modern-sub">
                        模型选择
                        <span v-if="fetchedModels.length" class="text-emerald-700 dark:text-emerald-400">（已拉取 {{ fetchedModels.length }} 个）</span>
                        <span v-else-if="presetModels.length">（预设 {{ presetModels.length }} 个，输入地址和 Key 自动拉取）</span>
                      </span>
                      <button
                        type="button"
                        class="px-2 py-0.5 rounded-lg modern-btn-soft text-[10.5px] font-semibold flex items-center gap-1 disabled:opacity-50"
                        :disabled="modelFetchLoading"
                        @click="loadModelsForEditing(false)"
                      >
                        <RefreshCw class="w-3 h-3" :class="{ 'animate-spin': modelFetchLoading }" />
                        <span>{{ modelFetchLoading ? '拉取中…' : '拉取模型' }}</span>
                      </button>
                    </div>
                    <div class="flex gap-1">
                      <div class="relative flex-1 min-w-0">
                        <input
                          v-model="editingProfile.model"
                          placeholder="点击下拉搜索选择，或直接输入模型名称"
                          class="w-full pl-3 pr-8 py-2 rounded-xl bg-[var(--set-input-bg)] border border-[var(--set-border)]"
                          @focus="modelDropdownOpen = true"
                          @keydown.escape="modelDropdownOpen = false"
                        />
                        <button
                          type="button"
                          class="absolute right-1.5 top-1/2 -translate-y-1/2 p-1 rounded-lg opacity-70 hover:opacity-100"
                          @click="modelDropdownOpen = !modelDropdownOpen"
                        >
                          <ChevronDown class="w-4 h-4 transition-transform" :class="{ 'rotate-180': modelDropdownOpen }" />
                        </button>
                      </div>
                    </div>
                    <div
                      v-if="modelFetchStatus"
                      class="text-[10.5px]"
                      :class="modelFetchStatus.ok ? 'text-emerald-700 dark:text-emerald-400' : 'text-amber-700 dark:text-amber-400'"
                    >
                      {{ modelFetchStatus.message }}
                    </div>

                    <!-- 可搜索模型下拉框 -->
                    <div
                      v-if="modelDropdownOpen"
                      class="absolute left-0 right-0 top-full mt-1 z-30 rounded-2xl border border-[var(--set-border)] bg-[var(--set-card)] shadow-xl overflow-hidden"
                    >
                      <div class="p-2 border-b border-[var(--set-divider)] flex items-center gap-1.5">
                        <Search class="w-3.5 h-3.5 opacity-60 shrink-0" />
                        <input
                          v-model="modelSearch"
                          type="text"
                          placeholder="搜索模型名称，如 gpt-4o / claude / deepseek..."
                          class="flex-1 min-w-0 bg-transparent outline-none text-xs"
                          @keydown.escape="modelDropdownOpen = false"
                        />
                        <button
                          v-if="modelSearch"
                          type="button"
                          class="p-0.5 rounded opacity-60 hover:opacity-100"
                          @click="modelSearch = ''"
                        >
                          <X class="w-3.5 h-3.5" />
                        </button>
                        <span class="text-[10px] modern-sub shrink-0">{{ filteredModels.length }}/{{ availableModels.length }}</span>
                      </div>
                      <div class="max-h-56 overflow-y-auto thin-scroll p-1 space-y-0.5">
                        <button
                          v-for="m in filteredModels"
                          :key="m"
                          type="button"
                          class="w-full text-left px-2.5 py-1.5 rounded-xl text-xs flex items-center justify-between gap-2 transition hover:bg-[var(--set-soft-bg)]"
                          :class="editingProfile.model === m ? 'modern-btn-primary font-semibold' : ''"
                          @click="selectModelOption(m)"
                        >
                          <span class="truncate">{{ m }}</span>
                          <Check v-if="editingProfile.model === m" class="w-3.5 h-3.5 shrink-0" />
                        </button>
                        <div v-if="!filteredModels.length" class="px-3 py-3 text-center text-[11px] modern-sub space-y-1.5">
                          <div>未匹配到模型</div>
                          <button
                            v-if="modelSearch.trim()"
                            type="button"
                            class="px-2.5 py-1 rounded-lg modern-btn-soft font-semibold"
                            @click="selectModelOption(modelSearch.trim())"
                          >
                            直接使用「{{ modelSearch.trim() }}」
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                <!-- 连通性测试结果条 -->
                <div
                  v-if="testResult"
                  class="px-3 py-2 rounded-xl text-[11px]"
                  :class="testResult.ok ? 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300' : 'bg-rose-500/12 text-rose-700 dark:text-rose-300'"
                >
                  {{ testResult.ok ? '✓ ' : '✕ ' }}{{ testResult.message }}
                </div>

                <div class="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <button
                    type="button"
                    class="px-3.5 py-1.5 rounded-xl modern-btn-soft font-semibold flex items-center gap-1.5 disabled:opacity-50"
                    :disabled="testLoading"
                    @click="runEditConnectionTest"
                  >
                    <Loader2 v-if="testLoading" class="w-3.5 h-3.5 animate-spin" />
                    <Wifi v-else class="w-3.5 h-3.5" />
                    <span>{{ testLoading ? '正在测试连通…' : '测试连通' }}</span>
                  </button>
                  <div class="flex gap-2">
                    <button type="button" class="px-3.5 py-1.5 rounded-xl modern-btn-soft" @click="closeEditProfile">取消</button>
                    <button type="button" class="px-4 py-1.5 rounded-xl modern-btn-primary font-bold" @click="saveApiProfile">保存并启用</button>
                  </div>
                </div>
              </div>

              <!-- 14 家快速预设 -->
              <div class="space-y-2 pt-3 border-t border-[var(--set-divider)]">
                <div class="font-bold text-xs">快速新增预设供应商（14 家）</div>
                <div class="grid grid-cols-2 @sm:grid-cols-3 gap-2">
                  <button
                    v-for="pv in API_PROVIDERS"
                    :key="pv.id"
                    class="min-h-[46px] px-2.5 py-2 rounded-xl modern-btn-soft text-left flex items-center gap-2.5 transition hover:brightness-95 active:scale-[0.98]"
                    @click="startAddProvider(pv.id)"
                  >
                    <span
                      class="w-7 h-7 rounded-lg text-white text-[10px] font-bold flex items-center justify-center shrink-0"
                      :style="{ background: pv.color }"
                    >
                      {{ pv.badge }}
                    </span>
                    <div class="min-w-0 leading-tight">
                      <div class="font-semibold text-[11.5px] truncate">{{ splitProviderName(pv.name).title }}</div>
                      <div v-if="splitProviderName(pv.name).sub" class="text-[10px] modern-sub truncate mt-0.5">{{ splitProviderName(pv.name).sub }}</div>
                    </div>
                  </button>
                </div>
              </div>
            </div>
          </template>
        </div>
      </section>
    </div>
    <footer class="settings-footer px-4 py-2.5 border-t border-[var(--set-border)] shrink-0">
      <div class="max-w-5xl mx-auto flex flex-wrap justify-end gap-2">
        <button
          v-if="installPrompt && !installed"
          class="px-3 py-2 rounded-xl modern-btn-soft text-xs font-semibold flex items-center gap-1.5"
          @click="promptInstall"
        >
          <Download class="w-4 h-4" />安装游戏
        </button>
        <button
          v-if="fullscreenAvailable && !installed"
          class="px-3 py-2 rounded-xl modern-btn-soft text-xs font-semibold flex items-center gap-1.5"
          @click="changeFullscreen"
        >
          <Minimize v-if="inFullscreen" class="w-4 h-4" />
          <Maximize v-else class="w-4 h-4" />
          {{ inFullscreen ? '退出全屏' : '沉浸全屏' }}
        </button>
        <button class="px-3 py-2 rounded-xl modern-btn-danger text-xs font-semibold flex items-center gap-1.5" @click="store.exitGame()">
          <LogOut class="w-4 h-4" />退出游戏
        </button>
      </div>
    </footer>
  </div>
  <input ref="backupInput" type="file" accept="application/json,.json" class="hidden" @change="onBackupFile" />
</template>

<style scoped>
.settings-header {
  display: grid;
  grid-template-columns: 1fr minmax(0, auto) 1fr;
  align-items: center;
  gap: 6px;
}
.settings-footer {
  background: var(--set-header);
}
</style>
