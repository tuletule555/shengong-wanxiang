import { defineStore } from 'pinia';
import { computed, reactive, ref } from 'vue';
import {
  DOWAGER_PERSONALITIES,
  EMP_PERSONALITIES,
  LOOKS,
  ORIGINS,
  PC_PERSONALITIES
} from '@/data/creation';
import { ENDINGS, SCENES, SPECIAL_EVENTS, type FixedAnnualEventRuntime } from '@/data/events';
import { CRAFT_RECIPES, MASKS, RANKS } from '@/data/items';
import { MAP_LOCATIONS } from '@/data/map';
import { NPC_DYNAMIC_LINES, RECRUITABLE_SERVANTS, ROMANCE_ROUTES } from '@/data/rosters';
import { invokeFreeTalkAi } from '@/engine/ai';
import {
  borrowLoan,
  buyOrReopenShop,
  playCasinoRoll,
  repayDebt,
  settleEstateMonth
} from '@/engine/economy';
import {
  addMaskCrack,
  applyFx,
  calcAppeaseGiftRate,
  calcCoupOdds,
  calcEmpressRace,
  calcFrameRate,
  calcYangxinPassRate,
  estimateMonthlyShopIncome,
  getCurXunKey,
  getEventVisualMeta,
  getMaskMods,
  getPrincessMarriageFx,
  hasSafeOuterPass
} from '@/engine/formulas';
import {
  generateRandomEmpName,
  generateRandomEra,
  generateRandomPcName,
  rollDestinyDraft
} from '@/engine/names';
import {
  advanceXun as runAdvanceXun,
  attemptDeposeQueen,
  consumeAp as runConsumeAp,
  deduceNextDynasty,
  evaluateQualifiedEndings,
  launchSecondGen as runLaunchSecondGen,
  processPregnancyMonth,
  settleEmpressSelection,
  type EdictNotification
} from '@/engine/progression';
import {
  addChronicle,
  createInitialGameState,
  createSnapshot,
  deepClone,
  ensureImperialPolitics,
  ensureWorldRosters,
  getDefaultTyranny,
  restoreSnapshot
} from '@/engine/stateFactory';
import { AudioEngine, type SfxKind } from '@/services/audio';
import {
  loadDynastyHistory,
  loadPersistedSettings,
  loadPresets,
  loadSavesMap,
  persistSavesMap,
  recordDynastyHistory,
  savePersistedSettings,
  savePresets
} from '@/services/storage';
import type {
  ApiProfile,
  CreationPreset,
  DynastyHistoryRecord,
  FxRecord,
  GameState,
  MainTab,
  MapLocation,
  MapSubLocation,
  PregnancyPoison,
  SaveSnapshot,
  SavesMap,
  SpecialEventConfig,
  TheaterChoice
} from '@/types/game';

export type SheetName =
  | 'chamber_daily'
  | 'consort'
  | 'inventory'
  | 'phoenix'
  | 'mask'
  | 'wardrobe'
  | 'protagonist'
  | 'craft'
  | 'fast_forward'
  | 'npc_detail'
  | 'appease'
  | 'official_detail'
  | 'official_marriage'
  | 'palace_servant'
  | 'servants'
  | 'other_heir'
  | 'item_detail'
  | 'yangxin_gate'
  | 'palace_exit'
  | 'outer_quarter'
  | 'casino'
  | 'brothel'
  | 'miscarriage_frame'
  | 'tyrant_event'
  | 'empress_selection'
  | 'fixed_event'
  | 'special_event'
  | 'encounter'
  | 'coup_prep'
  | 'coup_battle'
  | 'ending_settlement'
  | 'manual_retire'
  | 'ng_plus'
  | 'manual'
  | 'presets'
  | 'import_json';

export interface ActiveSheet {
  name: SheetName;
  props: Record<string, any>;
  modern?: boolean;
}

export interface ToastItem {
  id: number;
  text: string;
}

export interface TyrantEventPayload {
  title: string;
  tag: string;
  desc: string;
  choices: { label: string; fn: () => string }[];
}

export interface EncounterChoice {
  label: string;
  fx?: FxRecord;
  npcDelta?: { bond?: number; hostility?: number };
  msg: string;
}

export interface EncounterPayload {
  npcId: string;
  locName: string;
  subName: string;
  wasLocked: boolean;
  spoken: string;
  activity: string;
  choices: EncounterChoice[];
}

export const useGameStore = defineStore('game', () => {
  const savedSettings = loadPersistedSettings();
  const state = reactive<GameState>(createInitialGameState(savedSettings));
  AudioEngine.bindSettings(state.settings);

  const windowWidth = ref<number>(typeof window !== 'undefined' ? window.innerWidth : 1280);
  const bgKey = ref<string>('title');
  const bgHidden = ref<boolean>(false);
  const previousTab = ref<MainTab>('chamber');

  const toasts = ref<ToastItem[]>([]);
  const floats = ref<ToastItem[]>([]);
  let msgSeq = 1;

  const activeSheet = ref<ActiveSheet | null>(null);
  const activeEdict = ref<EdictNotification | null>(null);
  const prologueOpen = ref<boolean>(false);
  const guideOpen = ref<boolean>(false);
  const activeFixedEvent = ref<FixedAnnualEventRuntime | null>(null);
  const activeSpecialEvent = ref<SpecialEventConfig | null>(null);
  const activeTyrantEvent = ref<TyrantEventPayload | null>(null);
  const activeEncounter = ref<EncounterPayload | null>(null);
  const aiBusy = ref<boolean>(false);

  // Reactive wrappers around localStorage data so views update immediately
  const savesMap = ref<SavesMap>(loadSavesMap(state));
  const dynastyHistory = ref<DynastyHistoryRecord[]>(loadDynastyHistory());
  const creationPresets = ref<CreationPreset[]>(loadPresets());

  const isPcMode = computed<boolean>(() => {
    const m = state.settings.layoutMode || 'auto';
    if (m === 'pc') return true;
    if (m === 'mobile') return false;
    return windowWidth.value >= 1024;
  });

  /** 修复原 HTML 原型遗漏 'chronicle' 导致宫志页丢失顶部 HUD 与导航栏的 Bug */
  const isInGameChrome = computed<boolean>(() =>
    ['chamber', 'map', 'archive', 'children', 'schemes', 'room', 'chronicle'].includes(state.tab)
  );

  const currentRank = computed(() => RANKS[state.pc.rankIdx] || RANKS[0]);
  const currentMask = computed(() => MASKS.find((m) => m.id === state.pc.maskId) || MASKS[0]);
  const estimatedMonthlyIncome = computed(() => estimateMonthlyShopIncome(state.estate.shops));

  function sfx(kind: SfxKind = 'click') {
    AudioEngine.sfx(kind);
  }

  function showToast(text: string) {
    const id = msgSeq++;
    toasts.value.push({ id, text });
    if (toasts.value.length > 4) toasts.value.shift();
    setTimeout(() => {
      toasts.value = toasts.value.filter((t) => t.id !== id);
    }, 3000);
  }

  function floatMsg(text: string) {
    const id = msgSeq++;
    floats.value.push({ id, text });
    setTimeout(() => {
      floats.value = floats.value.filter((f) => f.id !== id);
    }, 1500);
  }

  function applyPcFx(fx: FxRecord | null | undefined) {
    const msgs = applyFx(state, fx);
    if (msgs.length) floatMsg(msgs.join(' · '));
  }

  function applyThemeAndLayoutDom() {
    if (typeof document === 'undefined') return;
    document.documentElement.setAttribute('data-theme', state.settings.theme || 'light');
    const fsMap = { sm: '12.5px', md: '14px', lg: '16px' };
    document.documentElement.style.setProperty('--dialogue-size', fsMap[state.settings.fontSize] || '14px');
    document.body.classList.toggle('is-pc', isPcMode.value);
    AudioEngine.syncVol();
  }

  function updateSettings(patch: Partial<GameState['settings']>) {
    Object.assign(state.settings, patch);
    savePersistedSettings(state.settings);
    applyThemeAndLayoutDom();
  }

  function toggleBgm() {
    const next = !state.settings.bgmOn;
    updateSettings({ bgmOn: next });
    if (next) AudioEngine.startBgm();
    else AudioEngine.stopBgm();
    showToast(next ? '古风雅乐已开启' : '音乐已静音');
  }

  function toggleLayoutMode() {
    const next = isPcMode.value ? 'mobile' : 'pc';
    updateSettings({ layoutMode: next });
    sfx('click');
    showToast(next === 'pc' ? '已切换为桌面宽屏布局' : '已切换为移动端竖屏布局');
  }

  function updateBg(key: string, hide = false) {
    bgKey.value = key;
    bgHidden.value = hide;
  }

  function setTab(tab: MainTab) {
    sfx('click');
    if (tab === 'map') {
      state.mapLevel = 1;
      state.selectedSubIdx = null;
    }
    state.tab = tab;
    syncBgForTab(tab);
  }

  function openSettings() {
    sfx('click');
    if (state.tab !== 'settings') {
      previousTab.value = state.tab;
    }
    state.settingsLevel = 1;
    state.tab = 'settings';
    syncBgForTab('settings');
  }

  function returnFromSettings() {
    sfx('click');
    const target = previousTab.value && previousTab.value !== 'settings' ? previousTab.value : 'chamber';
    state.tab = target;
    syncBgForTab(target);
  }

  function syncBgForTab(tab: MainTab) {
    if (tab === 'title') updateBg('title', false);
    else if (tab === 'load' || tab === 'setup') updateBg('garden', false);
    else if (tab === 'settings') updateBg('chamber', true);
    else if (tab === 'map') updateBg('map', false);
    else if (tab === 'room') {
      const rm = state.activeRoom;
      if (rm === 'hospital') updateBg('hospital', false);
      else if (rm === 'cining') updateBg('cining', false);
      else if (rm === 'blackmarket') updateBg('blackmarket', false);
      else updateBg('chamber', false);
    } else {
      updateBg('chamber', false);
    }
  }

  function openSheet(name: SheetName, props: Record<string, any> = {}, modern = false) {
    activeSheet.value = { name, props, modern };
  }

  function closeSheet() {
    activeSheet.value = null;
  }

  function openEdict(edict: EdictNotification) {
    activeEdict.value = edict;
    sfx('reward');
  }

  function closeEdict() {
    const toast = activeEdict.value?.afterToast;
    activeEdict.value = null;
    if (toast) showToast(toast);
  }

  function consumeAp(n = 1): boolean {
    if (!runConsumeAp(state, n)) {
      sfx('warn');
      showToast('本旬行动点已耗尽，请点击右上角推进至下一旬');
      return false;
    }
    return true;
  }

  // --- 存档与历史 ---
  function refreshSaves() {
    savesMap.value = loadSavesMap(state);
  }

  function saveToSlot(slotKey: keyof SavesMap, label?: string) {
    const m = loadSavesMap(state);
    m[slotKey] = createSnapshot(
      state,
      label || (slotKey === 'auto' ? '自动存档' : `手动存档 ${slotKey.replace('slot', '')}`)
    );
    persistSavesMap(m);
    savesMap.value = m;
    sfx('reward');
    showToast('当前进度已保存');
  }

  function loadFromSlot(slotKey: keyof SavesMap) {
    const m = loadSavesMap(state);
    const snap = m[slotKey];
    if (!snap) return showToast('该槽位尚无存档');
    restoreSnapshot(state, snap);
    state.tab = 'chamber';
    syncBgForTab('chamber');
    sfx('advance');
    showToast(`已读取「${snap.label}」`);
  }

  function deleteSlot(slotKey: keyof SavesMap) {
    const m = loadSavesMap(state);
    m[slotKey] = null;
    persistSavesMap(m);
    savesMap.value = m;
    sfx('click');
    showToast('已删除该存档槽位');
  }

  function resetAllSaves() {
    const empty: SavesMap = { auto: null, slot1: null, slot2: null, slot3: null };
    persistSavesMap(empty);
    savesMap.value = empty;
    sfx('warn');
    showToast('已清空全部存档');
  }

  function exportSaveJson(): string {
    return JSON.stringify(createSnapshot(state, `导出存档·${state.pc.name}`), null, 2);
  }

  function importSaveJson(raw: string): boolean {
    try {
      const parsed = JSON.parse(raw) as SaveSnapshot;
      if (!parsed || !parsed.payload) {
        showToast('存档 JSON 格式无效（缺少 payload）');
        return false;
      }
      restoreSnapshot(state, parsed);
      state.tab = 'chamber';
      syncBgForTab('chamber');
      closeSheet();
      sfx('reward');
      showToast('已成功导入存档！');
      return true;
    } catch {
      showToast('JSON 解析失败，请检查内容是否完整');
      return false;
    }
  }

  // --- 创角与预设 ---
  function rollSetupDestiny() {
    sfx('dice');
    rollDestinyDraft(state.setupDraft);
  }

  function randomizePcName() {
    sfx('dice');
    state.setupDraft.pcName = generateRandomPcName(state.setupDraft.gender, state.setupDraft.pcName);
  }

  function randomizeEmpAndEra() {
    sfx('dice');
    state.setupDraft.empName = generateRandomEmpName(state.setupDraft.empName);
    state.setupDraft.era = generateRandomEra(state.setupDraft.era);
  }

  function saveCurrentPreset() {
    const d = state.setupDraft;
    const list = loadPresets();
    list.unshift({
      id: `pre_${Date.now()}`,
      name: `${d.pcName}·${d.era}帝`,
      draft: deepClone(d)
    });
    const next = list.slice(0, 8);
    savePresets(next);
    creationPresets.value = next;
    sfx('reward');
    showToast(`已保存开局预设「${d.pcName}·${d.era}帝」`);
  }

  function applyPreset(presetId: string) {
    const p = creationPresets.value.find((x) => x.id === presetId);
    if (!p) return;
    state.setupDraft = deepClone(p.draft);
    closeSheet();
    sfx('reward');
    showToast(`已载入开局预设「${p.name}」`);
  }

  function deletePreset(presetId: string) {
    const next = creationPresets.value.filter((x) => x.id !== presetId);
    savePresets(next);
    creationPresets.value = next;
    sfx('click');
    showToast('已删除该开局预设');
  }

  function enterPalaceFromSetup() {
    sfx('advance');
    const d = state.setupDraft;
    const og = ORIGINS.find((o) => o.id === d.originId) || ORIGINS[0];
    const empPers = EMP_PERSONALITIES.find((p) => p.id === d.empPersId) || EMP_PERSONALITIES[0];
    state.era = d.era || '乾元';
    state.year = 1;
    state.month = 3;
    state.xun = 0;
    state.ap = 3;
    state.pc = {
      ...state.pc,
      name: d.pcName || '沈清辞',
      gender: d.gender,
      age: d.pcAge,
      lookId: d.pcLookId,
      originId: d.originId,
      persId: d.persId,
      traitIds: [...d.traitIds],
      rankIdx: og.rankIdx,
      monthsInRank: 0,
      silver: og.silver,
      family: og.family
    };
    state.emp = {
      name: d.empName || '萧景琰',
      age: d.empAge,
      orientation: d.empOrientation,
      persId: d.empPersId,
      tyranny: getDefaultTyranny(d.empPersId)
    };
    state.dowager = {
      ...state.dowager,
      age: d.dowagerAge,
      persId: d.dowagerPersId
    };
    const empNpc = state.npcs.find((n) => n.id === 'emperor');
    if (empNpc) {
      empNpc.name = state.emp.name;
      empNpc.age = state.emp.age;
      empNpc.personality = empPers.name;
    }
    if (state.pc.gender === 'male') state.hasChildren = false;
    state.tab = 'chamber';
    syncBgForTab('chamber');
    prologueOpen.value = true;
  }

  // --- 时间推进与大事件 ---
  function triggerTyrantEvent() {
    ensureImperialPolitics(state);
    const tVal = state.emp.tyranny;
    const pool: TyrantEventPayload[] = [
      {
        title: '御前震怒 · 伴君如伴虎',
        tag: `暴君事件 · 暴戾值 ${tVal}`,
        desc: `${state.emp.name}因前朝奏折逆鳞大怒，当庭摔碎青玉镇纸，殿内太监宫女跪倒一片、噤若寒蝉。圣上冷眼扫向你，问你对此事作何看法。`,
        choices: [
          {
            label: '冒死柔声进谏，婉言安抚圣怒（需心计≥65）',
            fn: () => {
              if (state.pc.cunning >= 65) {
                state.emp.tyranny = Math.max(0, state.emp.tyranny - 10);
                applyPcFx({ favor: 14, prestige: 10, suspicion: -8 });
                addChronicle(state, `御前雷霆震怒之际巧言安抚圣心，大获天子偏爱（暴戾-10、圣宠+14）。`, '伴君化解圣怒');
                return '圣上长叹一声竟收敛怒意，赞你独具慧心（圣宠+14、威望+10、暴戾-10）！';
              }
              applyPcFx({ favor: -12, health: -10, suspicion: 12 });
              return '触怒龙颜被罚跪御阶半个时辰（圣宠-12、体质-10、疑心+12）！';
            }
          },
          {
            label: '顺应圣意落井下石，暗递政敌弹劾折子',
            fn: () => {
              state.emp.tyranny = Math.min(100, state.emp.tyranny + 6);
              applyPcFx({ favor: 10, ruthless: 10, suspicion: -4 });
              const foe = state.npcs.find((n) => n.group === 'harem' && n.unlocked && n.hostility >= 50);
              if (foe) foe.hostility = Math.min(100, foe.hostility + 15);
              addChronicle(state, `趁${state.emp.name}大怒顺势递刀打压政敌，反得暴君欢心。`, '顺意递刀');
              return '暴君冷笑称善，当即重罚政敌母族并赏你绸缎（圣宠+10、狠辣+10）！';
            }
          },
          {
            label: '奉上安神清茶，低眉顺眼转移怒火',
            fn: () => {
              applyPcFx({ mood: -4, suspicion: -6, favor: 4 });
              return '明哲保身躲过雷霆之怒，还换来圣上几分温和（圣宠+4、疑心-6）。';
            }
          }
        ]
      },
      {
        title: '暴君雷霆 · 六宫连坐清查',
        tag: `暴君事件 · 暴戾值 ${tVal}`,
        desc: `${state.emp.name}疑心后宫与前朝暗通款曲，突命慎刑司联合内务府彻查六宫私库与密信往来，人人自危！`,
        choices: [
          {
            label: '坦然打开私库主动呈账（疑心<45 得重赏）',
            fn: () => {
              if ((state.pc.suspicion || 0) < 45) {
                applyPcFx({ silver: 220, prestige: 10, favor: 8, suspicion: -10 });
                addChronicle(state, '暴君突查六宫私库，你坦然自证清白反获御赐赏银 220 两！', '清查获赏');
                return '账目清白深合圣心，龙颜大悦重赏 220 两并嘉奖六宫（威望+10）！';
              }
              const oldRank = state.pc.rankIdx;
              state.pc.rankIdx = Math.max(0, state.pc.rankIdx - 1);
              applyPcFx({ silver: -100, prestige: -12, suspicion: 8 });
              addChronicle(state, `清查中被揪出往来痕迹，遭暴君震怒罚银百两${oldRank > 0 ? '并降位一级' : ''}！`, '清查降位');
              return `慎刑司查出暗账端倪，遭罚银 100 两${oldRank > 0 ? '并降为「' + RANKS[state.pc.rankIdx].name + '」' : ''}！`;
            }
          },
          {
            label: '急花 80 两重金暗中打点慎刑司绕道',
            fn: () => {
              if (state.pc.silver < 80) {
                applyPcFx({ suspicion: 12, prestige: -6 });
                return '银两不足疏通失败，被记了一笔疑账（疑心+12）！';
              }
              state.pc.silver -= 80;
              applyPcFx({ cunning: 4, suspicion: -4 });
              return '重金打点生效，慎刑司走个过场便匆匆离去（银-80、心计+4）。';
            }
          }
        ]
      }
    ];
    activeTyrantEvent.value = pool[Math.floor(Math.random() * pool.length)];
    sfx('drama');
    openSheet('tyrant_event');
  }

  function resolveTyrantChoice(idx: number) {
    const ev = activeTyrantEvent.value;
    if (!ev) return closeSheet();
    const ch = ev.choices[idx];
    closeSheet();
    activeTyrantEvent.value = null;
    if (ch) {
      const msg = ch.fn();
      sfx('click');
      showToast(msg);
    }
  }

  function triggerFixedEvent(ev: FixedAnnualEventRuntime) {
    if (!state.triggeredFixedEvents.includes(ev.id)) {
      state.triggeredFixedEvents.push(ev.id);
    }
    activeFixedEvent.value = ev;
    sfx('drama');
    openSheet('fixed_event');
  }

  function resolveFixedEventChoice(idx: number) {
    const ev = activeFixedEvent.value;
    if (!ev) return closeSheet();
    const ch = ev.choices[idx];
    const msg = ch ? ch.fn(state, (fx) => applyPcFx(fx)) : '尘埃落定';
    state.chronicles.unshift({
      date: `${state.era}${state.year}年·${state.month}月`,
      title: ev.title,
      detail: msg
    });
    activeFixedEvent.value = null;
    closeSheet();
    sfx('reward');
    showToast(msg);
  }

  function triggerRandomSpecialEvent(force = false) {
    if (!force && Math.random() > 0.38) return;
    const ev = SPECIAL_EVENTS[Math.floor(Math.random() * SPECIAL_EVENTS.length)];
    activeSpecialEvent.value = ev;
    sfx('drama');
    openSheet('special_event');
  }

  function resolveSpecialEventChoice(idx: number) {
    const ev = activeSpecialEvent.value;
    if (!ev) return closeSheet();
    const ch = ev.choices[idx];
    if (!ch) return closeSheet();
    if (ch.cost && state.pc.silver < ch.cost) {
      sfx('warn');
      return showToast(`银两不足 ${ch.cost} 两`);
    }
    if (ch.cost) state.pc.silver -= ch.cost;
    if (ch.fx) applyPcFx(ch.fx);
    if (ch.unlockNpc) {
      const u = state.npcs.find((n) => n.id === ch.unlockNpc);
      if (u) u.unlocked = true;
    }
    if (ch.npcBond) {
      const t = state.npcs.find((n) => n.id === ch.npcBond!.id);
      if (t) t.bond = Math.min(100, (t.bond || 40) + ch.npcBond.delta);
    }
    if (ch.npcHostility) {
      const t = state.npcs.find((n) => n.id === ch.npcHostility!.id);
      if (t) t.hostility = Math.max(0, Math.min(100, (t.hostility || 30) + ch.npcHostility.delta));
    }
    if (ch.giveItem && ch.giveItem.length) {
      const pickId = ch.giveItem[Math.floor(Math.random() * ch.giveItem.length)];
      const it = state.items.find((x) => x.id === pickId);
      if (it) it.qty++;
    }
    if (ch.servantLoyalty && state.servants) {
      state.servants.forEach((s) => {
        s.loyalty = Math.min(100, (s.loyalty || 80) + ch.servantLoyalty!);
      });
    }
    if (ch.rumorBoost && state.rumors && state.rumors[0]) {
      state.rumors[0].spread = Math.min(100, state.rumors[0].spread + ch.rumorBoost);
    }
    if (ch.estateUp && state.estate) {
      state.estate.monthlyIncome = (state.estate.monthlyIncome || 120) + ch.estateUp;
    }
    if (ch.log) {
      state.chronicles.unshift({
        date: `${state.era}${state.year}年·${state.month}月`,
        title: ev.title,
        detail: ch.log
      });
    }
    activeSpecialEvent.value = null;
    closeSheet();
    sfx('reward');
    showToast(ch.toast || '奇遇事件已尘埃落定');
  }

  function advanceXun() {
    const res = runAdvanceXun(state);
    sfx(res.sfx);
    res.floats.forEach((f) => floatMsg(f));
    res.toasts.forEach((t) => showToast(t));
    if (res.autoSaveLabel) {
      saveToSlot('auto', res.autoSaveLabel);
    }
    if (res.edict) {
      openEdict(res.edict);
    } else if (res.triggerMiscarriageFrame) {
      openSheet('miscarriage_frame', {
        poison: res.triggerMiscarriageFrame.poison,
        wasConcealed: res.triggerMiscarriageFrame.wasConcealed
      });
    } else if (res.triggerTyrantEvent) {
      setTimeout(() => triggerTyrantEvent(), 220);
    } else if (res.fixedEvent) {
      setTimeout(() => triggerFixedEvent(res.fixedEvent!), 160);
    } else if (res.shouldTrySpecialEvent) {
      setTimeout(() => triggerRandomSpecialEvent(false), 180);
    }
  }

  // --- 剧场与 AI 自由嘴炮 ---
  function triggerTheater(sceneKey: string) {
    const sc = SCENES[sceneKey] || SCENES.garden_hua;
    state.vn = {
      bgKey: sc.bgKey,
      location: sc.location,
      beats: deepClone(sc.beats),
      beatIdx: 0,
      choices: deepClone(sc.choices),
      done: false
    };
    state.theaterOpen = true;
    sfx('click');
  }

  function chooseTheaterOption(idx: number) {
    const vn = state.vn;
    if (!vn) return;
    const c: TheaterChoice | undefined = vn.choices[idx];
    if (!c) return;
    sfx('reward');
    applyPcFx(c.fx);
    if (c.npcDelta) {
      const tn = state.npcs.find((n) => n.id === c.npcDelta!.id);
      if (tn) {
        if (c.npcDelta.bond) tn.bond = Math.max(0, Math.min(100, (tn.bond || 40) + c.npcDelta.bond));
        if (c.npcDelta.hostility) {
          tn.hostility = Math.max(0, Math.min(100, (tn.hostility || 0) + c.npcDelta.hostility));
        }
      }
    }
    if (vn.location.includes('观星台')) {
      const m = state.npcs.find((n) => n.id === 'rom_master');
      if (m) m.unlocked = true;
    }
    if (vn.location.includes('梨园')) {
      const a = state.npcs.find((n) => n.id === 'rom_actor');
      if (a) a.unlocked = true;
    }
    if (vn.location.includes('书院')) {
      const mi = state.npcs.find((n) => n.id === 'rom_minister');
      if (mi) mi.unlocked = true;
    }
    if (vn.location.includes('别院')) {
      const h = state.npcs.find((n) => n.id === 'rom_hostage');
      if (h) h.unlocked = true;
    }
    showToast(c.msg);
    state.theaterOpen = false;
    state.vn = null;
  }

  async function submitTheaterFreeTalk(rawText: string) {
    const txt = rawText.trim();
    if (!txt) return showToast('请先输入你的应对台词');
    const vn = state.vn;
    if (!vn || aiBusy.value) return;
    aiBusy.value = true;
    try {
      const reply = await invokeFreeTalkAi(state, vn.location, txt, vn.npcId);
      sfx('reward');
      applyPcFx(reply.fx);
      if (reply.npcDelta && vn.npcId) {
        const tn = state.npcs.find((n) => n.id === vn.npcId);
        if (tn) {
          if (reply.npcDelta.bond) tn.bond = Math.max(0, Math.min(100, (tn.bond || 40) + reply.npcDelta.bond));
          if (reply.npcDelta.hostility) {
            tn.hostility = Math.max(0, Math.min(100, (tn.hostility || 0) + reply.npcDelta.hostility));
          }
        }
      }
      state.chronicles.unshift({
        date: `${state.era}${state.year}年·${state.month}月`,
        title: `${vn.location}交锋`,
        detail: reply.narrative
      });
      const fxSummary = Object.entries(reply.fx)
        .map(([k, v]) => `${k}${v && v > 0 ? '+' : ''}${v}`)
        .join(' · ');
      showToast(
        reply.usedRemote
          ? `AI 演绎生效：${reply.narrative.slice(0, 36)}`
          : `自由应对生效：机敏舌辩，心计 +3 · 威望 +3${fxSummary ? '' : ''}`
      );
      state.theaterOpen = false;
      state.vn = null;
    } finally {
      aiBusy.value = false;
    }
  }

  // --- 舆图地点动态偶遇 ---
  function triggerDynamicLocEncounter(loc: MapLocation, sub?: MapSubLocation | null) {
    const subName = sub ? sub.name : loc.name;
    const present = state.npcs.filter((n) => n.loc === loc.id && n.id !== 'maid_qingdai');
    let candidates = present.filter((n) => !(state.recentEncounterKeys || []).includes(n.id));
    if (!candidates.length) candidates = present;

    if (!candidates.length) {
      const fx: FxRecord = { cunning: 2, mood: 2 };
      const isClumsy = state.pc.maskId === 'mask_clumsy' && state.pc.maskCrack < 85;
      if (isClumsy) fx.silver = 30;
      applyPcFx(fx);
      sfx('click');
      showToast(
        isClumsy
          ? `你在「${subName}」顺手吃瓜打听得一桩趣闻（憨直吃货加成：银两+30 · 心计+2）`
          : `在「${subName}」四处探访未遇熟人，倒听得几句风声（心计+2 · 心境+2）`
      );
      return;
    }

    const npc = candidates[Math.floor(Math.random() * candidates.length)];
    state.recentEncounterKeys = [npc.id, ...(state.recentEncounterKeys || [])].slice(0, 4);
    const wasLocked = !npc.unlocked;
    if (wasLocked) npc.unlocked = true;
    const lines = NPC_DYNAMIC_LINES[npc.id] || ['“真巧，竟在{sub}遇上了{pc}。”'];
    const rawLine = lines[Math.floor(Math.random() * lines.length)];
    const spoken = rawLine.replace(/\{sub\}/g, subName).replace(/\{pc\}/g, state.pc.name);
    const actText = npc.activity || '缓步而行';
    const isHostile = (npc.hostility || 0) >= 50;

    const choices: EncounterChoice[] = isHostile
      ? [
          { label: '以退为进，笑里藏刀试探虚实（心计+4 · 敌意-4）', fx: { cunning: 4 }, npcDelta: { hostility: -4 }, msg: `你言语机敏化解了与${npc.name}的针锋相对` },
          { label: '针锋相对，当众立威不落下风（威望+5 · 敌意+6）', fx: { prestige: 5, ruthless: 2 }, npcDelta: { hostility: 6 }, msg: `你在${subName}气势压过${npc.name}，旁人暗暗侧目` },
          { label: '借故退步，暗中记下随行宫人动向（破绽-3 · 心计+3）', fx: { maskCrack: -3, cunning: 3 }, msg: `你悄然记下了${npc.name}在${subName}的行踪细节` }
        ]
      : [
          { label: '寒暄叙旧，言谈甚欢（好感+7 · 心境+4）', fx: { mood: 4 }, npcDelta: { bond: 7 }, msg: `与${npc.name}在${subName}相谈甚欢（羁绊+7）` },
          { label: '不动声色打探宫中暗流（心计+4 · 好感+3）', fx: { cunning: 4 }, npcDelta: { bond: 3 }, msg: `从${npc.name}口中探得些许紧要风声` },
          { label: '借景赠诗/展示才艺留佳印象（才艺+3 · 容貌+2）', fx: { talent: 3, beauty: 2 }, npcDelta: { bond: 5 }, msg: `${npc.name}对你气韵才情颇为赞赏` }
        ];

    activeEncounter.value = {
      npcId: npc.id,
      locName: loc.name,
      subName,
      wasLocked,
      spoken,
      activity: actText,
      choices
    };
    sfx('click');
    openSheet('encounter');
  }

  function resolveEncounterChoice(idx: number) {
    const enc = activeEncounter.value;
    if (!enc) return closeSheet();
    const ch = enc.choices[idx];
    const npc = state.npcs.find((n) => n.id === enc.npcId);
    if (ch) {
      applyPcFx(ch.fx);
      if (npc && ch.npcDelta) {
        if (ch.npcDelta.bond) npc.bond = Math.max(0, Math.min(100, (npc.bond || 40) + ch.npcDelta.bond));
        if (ch.npcDelta.hostility) {
          npc.hostility = Math.max(0, Math.min(100, (npc.hostility || 0) + ch.npcDelta.hostility));
        }
      }
      sfx('reward');
      showToast(ch.msg);
    }
    activeEncounter.value = null;
    closeSheet();
  }

  function openOuterGateOrQuarter(locId: string) {
    const pass = hasSafeOuterPass(state);
    if (!pass.ok) {
      openSheet('palace_exit', { targetLocId: locId });
      return;
    }
    openSheet('outer_quarter', { locId, passReason: pass.reason });
  }

  // --- 攻略线 & 结局 ---
  function romanceDate(npcId: string) {
    const n = state.npcs.find((x) => x.id === npcId);
    const rt = ROMANCE_ROUTES[npcId];
    if (!n || !rt) return;
    if (!consumeAp(1)) return;
    sfx('reward');
    if (npcId === 'emperor') applyPcFx(rt.actFx);
    else {
      n.bond = Math.min(100, (n.bond || 0) + 9);
      applyPcFx(rt.actFx);
    }
    closeSheet();
    state.vn = {
      bgKey: npcId === 'wen' ? 'hospital' : npcId === 'rom_master' ? 'observatory' : npcId === 'emperor' ? 'palace_hall' : 'garden',
      location: `${n.name} · ${rt.actName}`,
      npcId: n.id,
      beats: [{ speaker: `${n.title.split(' · ')[0]} · ${n.name}`, sprite: n.sprite, text: rt.line }],
      beatIdx: 0,
      choices: [
        {
          label: '执手深谈，互诉衷肠（羁绊+4 · 心境+4）',
          fx: { mood: 4 },
          npcDelta: npcId !== 'emperor' ? { id: n.id, bond: 4 } : null,
          msg: `与${n.name}情意更深（羁绊再+4）`
        },
        {
          label: '借机打探宫中暗流与助力（心计+5）',
          fx: { cunning: 5 },
          msg: `${n.name}悄声告知了数条紧要密报`
        }
      ],
      done: false
    };
    state.theaterOpen = true;
  }

  function triggerRomanceEnding(npcId: string) {
    const n = state.npcs.find((x) => x.id === npcId);
    const rt = ROMANCE_ROUTES[npcId];
    if (!n || !rt) return;
    const hasForeignSeal = (state.items.find((x) => x.id === 'rare_foreign_seal')?.qty || 0) > 0;
    const actualEndId = npcId === 'rom_hostage' && hasForeignSeal ? 'end_steppe_queen' : rt.endId;
    openEndingSettlement(actualEndId, `你与「${n.name}」走完四阶段专属感情线——「${rt.line}」`);
  }

  function openEndingSettlement(endId: string, customEpilogue = '') {
    state.lastEndingId = endId || '';
    if (endId && !state.unlockedEndings.includes(endId)) {
      state.unlockedEndings.push(endId);
    }
    const meta = ENDINGS.find((e) => e.id === endId);
    const title = meta ? meta.name : '平淡终老 · 功成身退';
    recordDynastyHistory(state, endId || 'custom', title);
    dynastyHistory.value = loadDynastyHistory();
    state.chronicles.unshift({
      date: `${state.era}${state.year}年·${state.month}月`,
      title: `达成终局 · ${title}`,
      detail: customEpilogue || meta?.cond || '深宫岁月尘埃落定，已永久收录入「结局」图鉴！'
    });
    sfx('reward');
    openSheet('ending_settlement', { endId, epilogue: customEpilogue || meta?.cond || '' });
  }

  function launchSecondGen(childId: string, mode: 'pc_dowager' | 'deduced' = 'pc_dowager') {
    const ded = deduceNextDynasty(state);
    const useDeduced = mode === 'deduced' || childId === 'deduced' || !ded.canPcBeDowager;
    recordDynastyHistory(
      state,
      state.lastEndingId || 'end_dowager_peace',
      useDeduced ? `王朝更迭 · ${ded.deducedPrince.name}登基` : `王朝传承 · 晋尊${state.pc.name[0]}太后`
    );
    dynastyHistory.value = loadDynastyHistory();
    const res = runLaunchSecondGen(state, childId, mode);
    closeSheet();
    syncBgForTab('chamber');
    sfx('reward');
    showToast(res.toast);
  }

  function restartFreshGame() {
    closeSheet();
    state.generation = 1;
    state.setupStep = 1;
    state.tab = 'setup';
    syncBgForTab('setup');
    sfx('click');
    showToast('已返回创角界面，可重新定制全新一周目人生！');
  }

  // --- 道具使用与采买 ---
  function useOrBuyItem(itemId: string, buyMode = false) {
    const it = state.items.find((x) => x.id === itemId);
    if (!it) return;
    if (buyMode) {
      if (state.pc.silver < it.price) {
        sfx('warn');
        return showToast(`银两不足（需 ${it.price} 两）`);
      }
      state.pc.silver -= it.price;
      it.qty++;
      sfx('reward');
      showToast(`已耗银 ${it.price} 两购入「${it.name}」（现存 ×${it.qty}）`);
      return;
    }
    if (it.qty <= 0) {
      sfx('warn');
      return showToast('行囊中暂无此物，请前往内务府或鬼市采办');
    }
    it.qty--;
    applyPcFx(it.fx);
    if (it.id === 'med_fetal_tonic' && state.pregnancy.active) {
      state.pregnancy.protected = true;
      showToast('服下「固本安胎散」，本孕期已设安胎防护！');
    } else if (it.id === 'med_avoid_soup') {
      state.consort.avoidConceive = true;
      showToast('服下「避子汤」，当月规避受孕风险');
    } else if (it.id === 'poison_emperor_slow') {
      state.coup.empWeakened = true;
      showToast('暗中施放「龙涎暗药」，帝王精力暗损（宫变胜率+18%）');
    } else if (it.id === 'intel_rumor_pack') {
      const hidden = state.npcs.find((n) => n.unlocked && !n.dirtHeld && n.id !== 'maid_qingdai');
      if (hidden) {
        hidden.dirtHeld = true;
        showToast(`研读秘闻录！揭晓了「${hidden.name}」的隐秘把柄！`);
      } else {
        showToast('研读「宫闱秘闻录」，心计大增');
      }
    } else if (it.cat === '解药急救' && state.pregnancy.active && state.pregnancy.poisoned) {
      const pType = state.pregnancy.poisoned.type;
      state.pregnancy.poisoned = null;
      showToast(`服下「${it.name}」，已清除体内残留的「${pType}」暗毒！`);
    } else {
      showToast(`已使用「${it.name}」`);
    }
    sfx('reward');
  }

  // --- 暗庄与赌坊 ---
  function settleEstate() {
    const res = settleEstateMonth(state);
    sfx(res.sfx);
    showToast(res.message);
  }

  function handleBuyOrReopenShop(shopId: string) {
    const res = buyOrReopenShop(state, shopId);
    sfx(res.ok ? 'reward' : 'warn');
    showToast(res.message);
  }

  function handleBorrowLoan() {
    const res = borrowLoan(state);
    sfx(res.ok ? 'click' : 'warn');
    showToast(res.message);
  }

  function handleRepayDebt() {
    const res = repayDebt(state);
    sfx(res.ok ? 'reward' : 'warn');
    showToast(res.message);
  }

  function handleCasinoPlay(mode: 'big' | 'triple' | 'cheat', bet: number) {
    const res = playCasinoRoll(state, mode, bet);
    sfx(res.ok ? (res.win ? 'reward' : 'drama') : 'warn');
    showToast(res.message);
  }

  // --- 废后与立后大议 ---
  function handleDeposeQueen() {
    const res = attemptDeposeQueen(state);
    sfx(res.success ? 'reward' : 'warn');
    if (res.success) closeSheet();
    showToast(res.toast);
  }

  function handleEmpressBoost(kind: 'court' | 'dowager') {
    const cost = kind === 'court' ? 100 : 120;
    const pts = kind === 'court' ? 16 : 18;
    if (state.pc.silver < cost) {
      sfx('warn');
      return showToast(`现银不足 ${cost} 两`);
    }
    state.pc.silver -= cost;
    sfx('reward');
    const prevExtra = activeSheet.value?.props?.extraPts || 0;
    openSheet('empress_selection', {
      bonusNote: kind === 'court' ? '已获前朝暗盟联名保举（+16筹）' : '已得慈宁宫太后懿旨力挺（+18筹）',
      extraPts: prevExtra + pts
    });
  }

  function handleSettleEmpress(extraPts = 0) {
    const res = settleEmpressSelection(state, extraPts);
    closeSheet();
    if (res.edict) openEdict(res.edict);
    else showToast(res.toast);
  }

  // --- 制药与蛰伏 ---
  function craftRecipe(id: string, cost: number) {
    if (state.pc.silver < cost) {
      sfx('warn');
      return showToast('药材银两不足');
    }
    const it = state.items.find((x) => x.id === id);
    if (!it) return;
    state.pc.silver -= cost;
    it.qty++;
    sfx('reward');
    showToast(`炼制成功！获得「${it.name}」×1（消耗 ${cost} 两）`);
  }

  function fastForwardMonths(months: number) {
    let totalSal = 0;
    for (let i = 0; i < months; i++) {
      state.month++;
      const sal = RANKS[state.pc.rankIdx]?.salary || 20;
      state.pc.silver += sal;
      totalSal += sal;
      processPregnancyMonth(state, true);
      if (state.month > 12) {
        state.month = 1;
        state.year++;
        state.pc.age++;
        state.emp.age++;
        state.dowager.age++;
      }
    }
    state.xun = 0;
    state.ap = state.maxAp;
    applyPcFx({ health: Math.min(20, months * 3), mood: Math.min(20, months * 3), suspicion: -months * 2 });
    closeSheet();
    sfx('advance');
    showToast(`蛰伏 ${months} 个月闭门休养，累计领月例 +${totalSal} 两，体质心境渐佳`);
  }

  return {
    state,
    windowWidth,
    bgKey,
    bgHidden,
    toasts,
    floats,
    activeSheet,
    activeEdict,
    prologueOpen,
    guideOpen,
    activeFixedEvent,
    activeSpecialEvent,
    activeTyrantEvent,
    activeEncounter,
    aiBusy,
    savesMap,
    dynastyHistory,
    creationPresets,
    isPcMode,
    isInGameChrome,
    currentRank,
    currentMask,
    estimatedMonthlyIncome,
    sfx,
    showToast,
    floatMsg,
    applyPcFx,
    applyThemeAndLayoutDom,
    updateSettings,
    toggleBgm,
    toggleLayoutMode,
    updateBg,
    setTab,
    openSettings,
    returnFromSettings,
    syncBgForTab,
    openSheet,
    closeSheet,
    openEdict,
    closeEdict,
    consumeAp,
    refreshSaves,
    saveToSlot,
    loadFromSlot,
    deleteSlot,
    resetAllSaves,
    exportSaveJson,
    importSaveJson,
    rollSetupDestiny,
    randomizePcName,
    randomizeEmpAndEra,
    saveCurrentPreset,
    applyPreset,
    deletePreset,
    enterPalaceFromSetup,
    triggerTyrantEvent,
    resolveTyrantChoice,
    triggerFixedEvent,
    resolveFixedEventChoice,
    triggerRandomSpecialEvent,
    resolveSpecialEventChoice,
    advanceXun,
    triggerTheater,
    chooseTheaterOption,
    submitTheaterFreeTalk,
    triggerDynamicLocEncounter,
    resolveEncounterChoice,
    openOuterGateOrQuarter,
    romanceDate,
    triggerRomanceEnding,
    openEndingSettlement,
    launchSecondGen,
    restartFreshGame,
    useOrBuyItem,
    settleEstate,
    handleBuyOrReopenShop,
    handleBorrowLoan,
    handleRepayDebt,
    handleCasinoPlay,
    handleDeposeQueen,
    handleEmpressBoost,
    handleSettleEmpress,
    craftRecipe,
    fastForwardMonths,
    // Re-export helpers for components
    calcYangxinPassRate: (extra = 0) => calcYangxinPassRate(state, extra),
    calcEmpressRace: () => calcEmpressRace(state),
    calcCoupOdds: () => calcCoupOdds(state),
    calcAppeaseGiftRate: (n: any) => calcAppeaseGiftRate(state, n),
    calcFrameRate: (propId?: string) => calcFrameRate(state, propId),
    getMaskMods: () => getMaskMods(state),
    addMaskCrack: (delta: number, reason = '') => {
      const res = addMaskCrack(state, delta, reason);
      if (res.cracked && res.message) {
        sfx('drama');
        showToast(res.message);
      }
      return res;
    },
    hasSafeOuterPass: () => hasSafeOuterPass(state),
    getCurXunKey: () => getCurXunKey(state),
    getPrincessMarriageFx,
    getEventVisualMeta,
    evaluateQualifiedEndings: () => evaluateQualifiedEndings(state),
    deduceNextDynasty: () => deduceNextDynasty(state),
    addChronicle: (detail: string, title = '宫廷纪事') => addChronicle(state, detail, title),
    ensureWorldRosters: () => ensureWorldRosters(state),
    ensureImperialPolitics: () => ensureImperialPolitics(state),
    craftRecipes: CRAFT_RECIPES
  };
});
