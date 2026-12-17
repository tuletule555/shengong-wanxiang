import { eventNarrative, settleSpecialChoice } from '@/engine/eventEffects';
import {
  buildImpeachTheater,
  buildTourDramaTheater,
  getPraiseCost,
  getSmearCost,
  getTrendConfig,
  isMaskMatchingTrend,
  resolveClanCrisisChoice,
  resolveImpeachTheater,
  resolveTourDepartChoice,
  resolveTourDramaChoice,
  resolveTourReturnChoice,
  runPraiseCampaign,
  runSmearCampaign,
  settleAlchemyMiniGame,
  settleArcheryMiniGame,
  settleStealthMiniGame
} from '@/engine/palaceIntriguePlus';
import { ensureEmperorBond, emperorBondHint, getAudienceReplyOptions, imperialContext, resolveImperialReply, openImperialScene, decideImperialScene, imperialSceneOptions, imperialContact } from '@/engine/emperorBond';
import type { ImperialReply } from '@/engine/emperorBond';
import { regencyScene } from '@/engine/succession';
import { rollDowagerDestiny } from '@/engine/names';
import { dowagerAlive, recreatedLines, syncDowager, worldText } from '@/engine/worldIdentity';
import { adaptFixedEvent } from '@/engine/worldEvents';
import { banquetScene, canonicalPerson, chooseBanquet, ensurePalaceLife, startBanquet, tickPalaceLife, breakPact, lifeBadge, petitionAction } from '@/engine/palaceLife';
import { petitions, type PetitionTemplate } from '@/data/palaceLife';
import { secretInvitation, secretScene, resolveSecret } from '@/engine/secretBonds';
import { collectSaves, mergeCollection, type Collection } from '@/engine/collections';
import { computeRunAchievements } from '@/engine/progression';
import { legacyEncounter, decideLegacy, legacySteps } from '@/engine/legacies';
import { initializeStartingAbilities } from '@/engine/startingBalance';
import { prepareDraft } from '@/engine/courtPlan';
import { defineStore } from 'pinia';
import { computed, reactive, ref, watch } from 'vue';
import {
  DOWAGER_PERSONALITIES,
  EMP_PERSONALITIES,
  LOOKS,
  ORIGINS,
  PC_PERSONALITIES
} from '@/data/creation';
import { endingPresentation } from '@/data/endingScenes';
import { hiddenEndingAt } from '@/engine/endings';
import { FIXED_ANNUAL_EVENTS, SCENES, SPECIAL_EVENTS, type FixedAnnualEventRuntime } from '@/data/events';
import { CHARACTER_LINES, DOWAGER_PERSONALITY_LINES, EMPEROR_PERSONALITY_LINES, LOCATION_DIALOGUE } from '@/data/characterDialogue';
import { RELATIONSHIP_DIALOGUE, supportingDialogue } from '@/data/relationshipDialogue';
import { medicalPatients, treatIllness, beginMortalPlan, answerMortalPlot, mortalPlanBlock, successionScene, succeedEmperor } from '@/engine/mortality';
import { makeIntimateScene, openPrivateScene, intimacyBlock, resolveIntimateChoice } from '@/engine/intimacy';
import { officialEncounter, officialFlirtBlock, flirtOfficial, officialInvitation, officialChapter, resolveOfficialChapter, officialTemper } from '@/engine/officialAffections';
import { offerHomeVisit, decideHomeVisit } from '@/engine/imperialHome';
import { requestExit, exitRoutes, outerMonthKey, type ExitMethod } from '@/engine/outerAccess';
import { startGathering, decideGathering, courtAmbient } from '@/engine/courtGatherings';
import { lifeLines, drawLifeLine, startLifeEpisode, nextLifeEpisode, decideLifeEpisode } from '@/engine/courtLife';
import { startContest, answerContest, contestHint } from '@/engine/poetryContest';
import { PALACE_STORIES } from '@/data/palaceStories';
import { NPC_MOOD_LINES } from '@/data/expandedEvents';
import { birthdayBeats, COURT_MINI_SCENES } from '@/data/festivalScenes';
import { DAILY_FLAVOR_LOGS, ENDING_EPILOGUES, getMonthSeason } from '@/data/flavor';
import { CRAFT_RECIPES, MASKS, RANKS } from '@/data/items';
import { MAP_LOCATIONS } from '@/data/map';
import { NPC_DYNAMIC_LINES, RECRUITABLE_SERVANTS } from '@/data/rosters';
import { actionOnCooldown, canSocializeWithNpc, currentTurn, isActiveConsort, lockAction } from '@/engine/actionLimits';
import {
  accuseConsort, audienceBlock, consortBlock, isNewbieGracePeriod, matchesEmperor, offerAudienceStay,
  recommendAtCourt, recommendAtCourtBlock, resolveConsortStay, type AudienceReply
} from '@/engine/imperialAudience';
import {
  attemptPublicEmperorEncounter, attendPatronBanquet, calcPublicEncounterRate,
  dowagerRecommendBlock, findPublicEncounterRival, frontRowTabletBlock, getEmperorPublicLoc,
  inquireEmperorWhereabouts, isEligiblePatronConsort, isEmperorPublicHintActive, isFirstConsortPending,
  moveGreenTabletToFront, patronBanquetBlock, publicEncounterBlock, requestDowagerRecommendation,
  tabletBribeCost, type TabletFrontPayment
} from '@/engine/newbieIcebreaker';
import { availableStories, groupStoryAt, makeStoryNode, recordStoryOutcome, storyEffects } from '@/engine/palaceStories';
import { royalCompanion, royalInvitation, royalScenes } from '@/engine/royalRelationships';
import { canOfferNpcFavor, goodwillAction, imperialBribeBlock, socialMood } from '@/engine/socialRules';
import { drawDialogue } from '@/engine/dialogue';
import {
  adaptSpecialEvent,
  adaptTheaterTemplate,
  getTheaterChoiceCost,
  isSceneEligible,
  isSpecialEventEligible,
  pickWeightedSpecialEvent
} from '@/engine/eventRules';
import { treatPlayerPoison } from '@/engine/playerPoison';
import { deepenTrust, nextRelationshipChapter, NPC_BUSINESSES, relationshipEndings } from '@/engine/relationships';
import { requestCourtPlan } from '@/engine/ai';
import { COURT_EVENTS, MACRO_TEMPLATES } from '@/data/court';
import {
  canShortMarket, counterCourtPlot, findCourtEvent, injectMarketRumor, runCourtTurn, settleCourtEvent, tradeCourtMarket, useCourtEvidence, witnessCourtIntent, yearlyCourtReview
} from '@/engine/court';
import { acceptCourtPlan, initCourt, makeCourtPackage } from '@/engine/courtPlan';
import { vacateThrone, canUseHerbGarden, coupBlock, empressSelectionBlock, hasCourtAlly, isCourtDraftActive, isCourtDraftMonth } from '@/engine/palaceAccess';
import {
  assignShopManager,
  borrowLoan,
  buyOrReopenShop,
  hasBankLv3,
  playCasinoRoll,
  repayDebt,
  settleEstateMonth,
  SHOP_LV3_PASSIVES,
  SHOP_TIER_NAMES,
  shopUpgradeCost,
  upgradeShop
} from '@/engine/economy';
import {
  buildMeritHall,
  buyAmnestyPass,
  donateDisasterRelief,
  goldNurtureHeir,
  HIRED_BLADES,
  hireFolkDoctor,
  investOfficial,
  RETAINER_DEFS,
  toggleRetainer
} from '@/engine/wealthSinks';
import {
  addMaskCrack,
  applyCreationBonuses,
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
  resolveCrisisAction as runResolveCrisisAction,
  settleEmpressSelection,
  type CrisisActionKind,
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
  safeGet, safeSet, loadDynastyHistory,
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
  RetainerId,
  SaveSnapshot,
  NpcState,
  SavesMap,
  SpecialEventConfig,
  TheaterChoice
} from '@/types/game';

export type SheetName =
  | 'gameplay_tutorial'
  | 'palace_affairs'
  | 'chamber_daily'
  | 'poetry_quiz'
  | 'consort'
  | 'inventory'
  | 'phoenix'
  | 'mask'
  | 'wardrobe'
  | 'protagonist'
  | 'craft'
  | 'next_month'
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
  | 'imperial_audience'
  | 'palace_exit'
  | 'outer_quarter'
  | 'casino'
  | 'brothel'
  | 'miscarriage_frame'
  | 'tyrant_event'
  | 'crisis_battle'
  | 'crisis_verdict'
  | 'empress_selection'
  | 'fixed_event'
  | 'special_event'
  | 'encounter'
  | 'coup_prep'
  | 'coup_battle'
  | 'ending_settlement'
  | 'manual_retire'
  | 'ng_plus'
  | 'court_event'
  | 'court_market'
  | 'court_intel'
  | 'manual'
  | 'presets'
  | 'import_json'
  | 'mini_archery'
  | 'mini_stealth'
  | 'mini_alchemy';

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
  const monthTarget = ref<number | null>(null);
  let settlingTime = false;
  const activeFixedEvent = ref<FixedAnnualEventRuntime | null>(null);
  const activeSpecialEvent = ref<SpecialEventConfig | null>(null);
  const activeTyrantEvent = ref<TyrantEventPayload | null>(null);
  const activeEncounter = ref<EncounterPayload | null>(null);
  const audienceDialogue = ref('');
  const setupAiEnabled = ref(false);
  const genesisStatus = ref<'idle'|'pending'|'ready'|'default'>('idle');
  let pendingGeneration: { id: string; year: number } | null = null;

  function generateCourt(year: number, genesis: boolean) {
    if (!state.court.aiEnabled) return;
    if(genesis)genesisStatus.value='pending';
    const task = { id: state.court.id, year };
    pendingGeneration = task;
    void requestCourtPlan(state, year, genesis, genesis ? 55000 : 25000).then((output) => {
      if (!output || pendingGeneration !== task || state.court.id !== task.id || state.terminal) return;
      const alreadyEntered = !genesis && state.year === year && state.month === 1;
      const genesisStillEligible = genesis && (
        prologueOpen.value ||
        (!state.court.identitiesFinalized && state.year === 1 && state.month === 3 && state.xun === 0)
      );
      const base = genesis || alreadyEntered ? state.court.current : state.court.next;
      if (!base || base.year !== year || (genesis && !genesisStillEligible) || (!genesis && state.year >= year && !alreadyEntered)) return;
      const packet = acceptCourtPlan(state, base, output, genesis);
      if (!packet) return;
      if (genesis) {
        state.court.current = packet;
        const ready = Object.keys(state.court.identities ?? {}).length > 0;
        genesisStatus.value = ready ? 'ready' : 'default';
        if (ready && !prologueOpen.value) showToast('AI 创世人物与六宫格局已拟定生效！');
      } else if (alreadyEntered) {
        const underway = new Set(state.court.pending.map((intent) => intent.plotId));
        packet.plots = packet.plots.map((plot, index) =>
          plot.status !== 'active' || plot.stage > 0 || underway.has(plot.id) ? base.plots[index] : plot);
        packet.events = packet.events.map((event, index) =>
          event.status !== 'pending' || event.month <= state.month ? base.events[index] : event);
        packet.macro = packet.macro.map((event, index) =>
          event.month <= state.month ? base.macro[index] : event);
        packet.affairs = packet.affairs?.map((event, index) =>
          state.life.agendaDone.includes(event.id) || event.month <= state.month ? base.affairs?.[index] ?? event : event);
        state.court.current = packet;
      } else state.court.next = packet;
    }).catch(() => {
      // 当年已准备本地计划，模型或校验失败时继续使用它。
    }).finally(() => {
      if(genesis && pendingGeneration===task && genesisStatus.value==='pending')genesisStatus.value='default';
      if (pendingGeneration === task) pendingGeneration = null;
    });
  }

  watch(prologueOpen, (open) => {
    if (!open && state.tab === 'chamber') {
      runCourtTurn(state);
      ensureLife();
    }
  }, { flush: 'sync' });

  // Reactive wrappers around localStorage data so views update immediately
  const savesMap = ref<SavesMap>(loadSavesMap());
  const dynastyHistory = ref<DynastyHistoryRecord[]>(loadDynastyHistory());
  const bookKey = 'sgwx_collection_v1';
  const previous = safeGet<Collection>(bookKey, { endings: [], bonds: {}, achievements: [] });
  const collection = ref(collectSaves(mergeCollection(previous, {
    unlockedEndings: dynastyHistory.value.filter(r => !/^(王朝更迭|王朝传承)/.test(r.endingName)).map(r => r.endingId)
  }, dynastyHistory.value.flatMap(r => r.achievements ?? [])), savesMap.value));

  function rememberRun(endId = '') {
    collection.value = mergeCollection(collection.value, state, computeRunAchievements(state, endId));
    safeSet(bookKey, collection.value);
  }
  const creationPresets = ref<CreationPreset[]>(loadPresets());

  const isPcMode = computed<boolean>(() => {
    const m = state.settings.layoutMode || 'auto';
    if (windowWidth.value < 768) return false;
    if (m === 'pc') return true;
    if (m === 'mobile') return false;
    return windowWidth.value >= 960;
  });

  /** 修复原 HTML 原型遗漏 'chronicle' 导致宫志页丢失顶部 HUD 与导航栏的 Bug */
  const isInGameChrome = computed<boolean>(() =>
    ['chamber', 'map', 'archive', 'children', 'schemes', 'room', 'chronicle'].includes(state.tab)
  );

  const currentRank = computed(() => state.pc.courtesyTitle ? {...RANKS[state.pc.rankIdx],name:state.pc.courtesyTitle} : RANKS[state.pc.rankIdx] || RANKS[0]);
  const currentMask = computed(() => MASKS.find((m) => m.id === state.pc.maskId) || MASKS[0]);
  const emperorSprite = computed(() => state.emp.lookId || 'emperor');
  function resolveSprite(sprite: string) {
    return sprite === 'emperor' ? emperorSprite.value : sprite;
  }
  const estimatedMonthlyIncome = computed(() => estimateMonthlyShopIncome(state.estate.shops));

  function sfx(kind: SfxKind = 'click') {
    AudioEngine.sfx(kind);
  }

  function showToast(text: string) {
    text=worldText(state,text);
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
    ensureLife();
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
    if (tab === 'chamber' && !state.court.current) {
      initCourt(state);
      runCourtTurn(state);
    }
    if (tab === 'chamber' && state.terminal) {
      resumeTerminal();
      return;
    }
    if (tab === 'map') {
      state.mapLevel = 1;
      state.selectedSubIdx = null;
    }
    state.tab = tab;
    syncBgForTab(tab);
    if(tab==='chamber'){state.outerPass.outside=false;if(!welcomeSuccession())welcomeHomeVisit();}
  }

  function startSetup() {
    setupAiEnabled.value = false;
    state.setupStep = 1;
    rollDestinyDraft(state.setupDraft);
    setTab('setup');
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

  function exitGame() {
    if (previousTab.value !== 'title' && state.court.current && !state.terminal && state.settings.autoSave) {
      saveToSlot('auto', '退出前自动存档', true);
    }
    setTab('title');
  }

  function syncBgForTab(tab: MainTab) {
    if (tab === 'title') updateBg('title', false);
    else if (tab === 'load' || tab === 'setup') updateBg('chamber', false);
    else if (tab === 'settings') updateBg('chamber', true);
    else if (tab === 'map') updateBg('map', false);
    else if (tab === 'schemes') updateBg('palace_hall', false);
    else if (tab === 'room') {
      const rm = state.activeRoom;
      if (rm === 'hospital') updateBg('hospital', false);
      else if (rm === 'blackmarket') updateBg('blackmarket', false);
      else if (rm === 'cining') updateBg('cining', false);
      else if (rm === 'blackmarket' || rm === 'eunuch' || rm === 'neiwufu') updateBg('blackmarket', false);
      else updateBg('chamber', false);
    } else {
      updateBg('chamber', false);
    }
  }

  function openSheet(name: SheetName, props: Record<string, any> = {}, modern = false) {
    if(['npc_detail','appease'].includes(name) && props.npcId==='dowager' && !dowagerAlive(state))return showToast('太后已故，慈宁宫无人召见。');
    if (name === 'manual' && state.court.id) rememberRun(state.terminal?.endId);
    if (state.crisis.active && !['crisis_battle','manual','gameplay_tutorial','protagonist','import_json'].includes(name)) {
      return showToast('当前有御前案件待审，其他事务暂缓。');
    }
    if(name==='official_detail'){
      const o=state.courtOfficials.find(o=>o.id===props.officialId);
      if(o){o.met=true;o.temperament??=officialTemper(state,o.id);}
    }
    if (name === 'npc_detail' && !state.npcs.some((npc) => npc.id === props.npcId && npc.unlocked)) return;
    if (state.terminal && name !== 'ending_settlement' && name !== 'ng_plus' &&
      !(name === 'gameplay_tutorial' && (state.tab === 'settings' || state.tab === 'title')) &&
      !(name === 'import_json' && (state.tab === 'load' || state.tab === 'settings'))) return;
    if (name === 'appease') {
      const npc = state.npcs.find((person) => person.id === props.npcId);
      if (!npc || !canSocializeWithNpc(state, npc)) return;
    }
    if (name === 'imperial_audience' && !hasOpenAudience()) return;
    const block = name === 'empress_selection' ? empressSelectionBlock(state)
      : name === 'coup_prep' || name === 'coup_battle' ? coupBlock(state) : '';
    if (block) {
      showToast(block);
      return;
    }
    if (['casino', 'brothel', 'outer_quarter', 'court_market'].includes(name) && !(name === 'court_market' && props.proxy)) {
      if (!hasSafeOuterPass(state).ok) {
        openSheet('palace_exit', { targetLocId: props.locId || 'loc_blackmarket', resumeSheet: name, resumeProps: props });
        return;
      }
      state.outerPass.outside=true;
    }
    activeSheet.value = { name, props, modern };
  }

  function closeSheet() {
    if (state.terminal && !['import_json','gameplay_tutorial'].includes(activeSheet.value?.name ?? '')) {
      resumeTerminal();
      return;
    }
    const eventId = activeSheet.value?.name === 'court_event' ? activeSheet.value.props.eventId : '';
    if (eventId) settleCourtEvent(state, eventId, false);
    activeSheet.value = null;
  }

  function returnFromTerminal() {
    if (!state.terminal || state.vn?.event === 'ending') return;
    activeSheet.value = null;
    setTab('title');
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
    if (!ensureLife()) return false;
    if(state.crisis.active){showToast('待审期间须按日应对，日常行动暂缓。');return false;}
    if (!runConsumeAp(state, n)) {
      sfx('warn');
      showToast(state.ap > 0 ? '本旬只剩'+state.ap+'点，当前行动需要'+n+'点。' : state.xun < 2 ? '本旬行动已尽，当前事务结束后自动换旬。' : '本月行动已尽，可点击右上角「下月」。');
      return false;
    }
    return true;
  }

  function startTimedAction(key: string, turns: number, ap = 1, message = '此事方才办过，须稍候些时日。'): boolean {
    if (actionOnCooldown(state, key)) {
      showToast(message);
      return false;
    }
    if (ap > 0 ? !consumeAp(ap) : !ensureLife()) return false;
    lockAction(state, key, turns);
    return true;
  }

  function hasOpenAudience() {
    const turn = currentTurn(state);
    return !state.terminal && !state.crisis.active && state.pc.rankIdx < 8 &&
      state.consort.audienceTurn === turn && state.consort.audienceResolvedTurn !== turn;
  }

  function bribeImperialOffice(office: 'audience' | 'tablet', viaSteward = false) {
    const block = imperialBribeBlock(state, office) || (office === 'audience' ? audienceBlock(state) : '');
    if (block) return showToast(block);
    if (office === 'tablet' && !matchesEmperor(state)) return showToast('此时打点敬事房无益。');
    const field = office === 'audience' ? 'yangxinBribed' : 'bribed';
    if (state.consort[field]) return showToast('本旬已有人替你递话。');
    const attendant = state.palaceServants.find((person) => person.id ===
      (office === 'audience' ? 'ps_lidequan' : 'ps_zhanggong'));
    if (viaSteward && (attendant?.bribe ?? 0) < 35) return showToast('交情尚浅，李德全未肯私下指点。');
    const cost = office === 'tablet' ? 80 : viaSteward ? 30 : 50;
    if (state.pc.silver < cost) return showToast(`须备银 ${cost} 两。`);
    if (!startTimedAction(`imperial-office:${office}`, 2, 0)) return;
    const rate = Math.min(90, 55 + (attendant?.bribe ?? 0) * 0.4 - state.pc.suspicion * 0.036);
    if (Math.random() * 100 >= rate) {
      applyPcFx({ suspicion: 3 });
      return showToast('对方退回银两，内廷已经有人留意到来意。');
    }
    state.pc.silver -= cost;
    state.consort[field] = true;
    if (viaSteward) applyPcFx({ suspicion: -2 });
    showToast(office === 'audience' ? '值事答应替你通传。' : '敬事房愿替你递牌，下旬更有机会被选中。');
  }

  function moveTabletFrontRow(payment: TabletFrontPayment) {
    const res = moveGreenTabletToFront(state, payment);
    sfx(res.ok ? 'reward' : 'warn');
    showToast(res.message);
    return res.ok;
  }

  function inquireEmperorSpot() {
    const res = inquireEmperorWhereabouts(state);
    sfx(res.ok ? 'reward' : 'warn');
    showToast(res.message);
    return res;
  }

  function attemptPublicEncounter(locId: string) {
    const block = publicEncounterBlock(state, locId);
    if (block) {
      sfx('warn');
      showToast(block);
      return false;
    }
    if (!consumeAp(1)) return false;
    const res = attemptPublicEmperorEncounter(state, locId);
    sfx(res.success ? 'reward' : 'click');
    showToast(res.message);
    if (res.summoned) openSheet('consort');
    return res.success;
  }

  function requestDowagerFavor() {
    const block = dowagerRecommendBlock(state);
    if (block) {
      sfx('warn');
      showToast(block);
      return false;
    }
    if (!consumeAp(1)) return false;
    const res = requestDowagerRecommendation(state);
    sfx(res.ok ? 'reward' : 'warn');
    showToast(res.message);
    if (res.ok) openSheet('consort');
    return res.ok;
  }

  function joinPatronBanquet(npcId: string, stealSpotlight = false) {
    const block = patronBanquetBlock(state, npcId, stealSpotlight);
    if (block) {
      sfx('warn');
      showToast(block);
      return false;
    }
    if (!consumeAp(1)) return false;
    const res = attendPatronBanquet(state, npcId, stealSpotlight);
    sfx(res.ok ? (stealSpotlight ? 'drama' : 'reward') : 'warn');
    showToast(res.message);
    if (res.summoned) openSheet('consort');
    return res.ok;
  }

  function tryImperialAudience(withSoup = false) {
    const block = audienceBlock(state);
    if (block) return showToast(block);
    if (withSoup && state.pc.silver < 35) return showToast('备御膳参汤需银 35 两。');
    if (!consumeAp(1)) return;
    state.consort.audienceTurn = currentTurn(state);
    if (withSoup) state.pc.silver -= 35;
    const rate = calcYangxinPassRate(state, withSoup ? 14 : 0);
    if (Math.random() * 100 < rate) {
      const emperor = state.npcs.find((npc) => npc.id === 'emperor');
      audienceDialogue.value = emperor ? nextNpcLine(emperor, '养心殿', 'emperor') : '';
      openSheet('imperial_audience');
      sfx('reward');
    } else {
      state.consort.audienceResolvedTurn = currentTurn(state);
      applyPcFx({ mood: -2 });
      sfx('warn');
      showToast('养心殿前候驾未得通传，下旬可再递牌。');
    }
  }

  function finishAudience() {
    state.consort.audienceResolvedTurn = currentTurn(state);
    closeSheet();
  }

  function replyToEmperor(reply: ImperialReply) {
    if (activeSheet.value?.name !== 'imperial_audience' || !hasOpenAudience()) return;
    const result = resolveImperialReply(state, reply);
    if (!result) return;
    const message = result.message;
    const staying = result.accepted && offerAudienceStay(state, reply === 'tea' || reply === 'family' ? reply : 'counsel');
    finishAudience();
    if (staying) {
      showToast('圣上命你今旬留宿。可应旨承恩，也可先行退下。');
      openSheet('consort');
    } else {
      showToast(message);
    }
  }

  function reportConsortToEmperor(npcId: string, throughEunuch = false) {
    if (state.crisis.active || state.pc.rankIdx >= 8) return showToast('当前情形不宜在御前递话。');
    if (!throughEunuch && (activeSheet.value?.name !== 'imperial_audience' || !hasOpenAudience())) return;
    const npc = state.npcs.find((person) => person.id === npcId);
    if (!npc || !isActiveConsort(state, npc)) return showToast('请选择仍在六宫当值的妃嫔。');
    if (state.emp.bond?.petition) return showToast('上一桩指摘尚在核查，先等御前回报。');
    if (throughEunuch) {
      const aide = state.palaceServants.find((person) => person.id === 'ps_lidequan');
      if ((aide?.bribe ?? 0) < 65) return showToast('李德全收买度须达到 65 才肯递话。');
    }
    if (!startTimedAction('imperial-accusation', 3, throughEunuch ? 1 : 0, '近三旬已在御前递过话。')) return;
    const result = accuseConsort(state, npc, throughEunuch);
    if (!result) return;
    breakPact(state, npc.id, '在御前递了针对对方的话。');
    if (!throughEunuch) finishAudience();
    applyPcFx(result.fx);
    const message = result.pending ? result.message! : result.hit ? `御前听进了你对${npc.name}的指摘，她的圣宠有所下降。` :
      `御前未采信你对${npc.name}的指摘，反生疑心。`;
    addChronicle(state, message, '御前递话');
    sfx(result.hit ? 'reward' : 'warn');
    showToast(message);
  }

  function recommendPersonToEmperor(kind: 'consort' | 'official', targetId: string) {
    if (activeSheet.value?.name !== 'imperial_audience' || !hasOpenAudience()) return;
    const block = recommendAtCourtBlock(state);
    if (block) return showToast(block);
    if (actionOnCooldown(state, 'imperial-recommend')) {
      return showToast('近两月已在御前举荐过人，切忌频频干政。');
    }
    const res = recommendAtCourt(state, kind, targetId);
    if (!res.ok) return showToast(res.message);
    lockAction(state, 'imperial-recommend', 6);
    finishAudience();
    applyPcFx(res.fx);
    addChronicle(state, res.message, '御前举荐');
    sfx(res.hit ? 'reward' : 'click');
    showToast(res.message);
  }

  function finishImperialStay() {
    const outcome=resolveConsortStay(state);
    if(!outcome)return;
    applyPcFx(outcome.fx);
    imperialContact(state);
    addChronicle(state,'今旬'+outcome.source+'，与'+state.emp.name+'伴驾。','承恩侍寝');
  }
  function openPrivate(id:string){
    const vn=openPrivateScene(state,id);if(!vn)return;
    closeSheet();state.vn=vn;state.theaterOpen=true;
  }
  function encounterOfficial(){
    if(state.theaterOpen||state.terminal||state.crisis.active||activeSheet.value?.name!=='yangxin_gate'||
      !startTimedAction('official-corridor',3,1))return;
    const o=officialEncounter(state);
    if(!o)return showToast('廊下只有值事，朝臣已各自散去。');
    openSheet('official_detail',{officialId:o.id});
    showToast('在养心殿外遇见'+o.title+'·'+o.name+'，对方仍须依时奏事。');
  }
  function openOfficialChapter(id:string){
    const vn=officialChapter(state,id);if(!vn)return;
    closeSheet();state.vn=vn;state.theaterOpen=true;
  }
  function attendEmperor(){
    if(state.theaterOpen)return;
    const block=consortBlock(state);if(block)return showToast(block);
    const fromAudience=['御前留宿','御驾留宿'].includes(state.consort.source);
    if(fromAudience?!ensureLife():!consumeAp(1))return;
    const vn=makeIntimateScene(state,'emperor',true);if(!vn)return;
    closeSheet();state.vn=vn;state.theaterOpen=true;
  }

  // --- 存档与历史 ---
  function refreshSaves() {
    savesMap.value = loadSavesMap();
  }

  function saveToSlot(slotKey: keyof SavesMap, label?: string, system = false) {
    if (slotKey === 'auto' && !system) {
      showToast('自动存档槽位由系统每月自动保存，不支持手动覆盖。');
      return;
    }
    rememberRun(state.terminal?.endId);
    const m = loadSavesMap();
    m[slotKey] = createSnapshot(
      state,
      label || (slotKey === 'auto' ? '月度自动存档' : `手动存档 ${slotKey.replace('slot', '')}`)
    );
    if (!persistSavesMap(m)) {
      showToast('存档未写入，请检查浏览器可用空间或先导出存档。');
      return;
    }
    savesMap.value = m;
    if (!system) {
      sfx('reward');
      showToast('当前进度已保存');
    }
  }

  function loadFromSlot(slotKey: keyof SavesMap) {
    const m = loadSavesMap();
    const snap = m[slotKey];
    if (!snap) return showToast('该槽位尚无存档');
    pendingGeneration = null;
    activeSheet.value = null;
    resetTransientStory();
    restoreSnapshot(state, snap);
    rememberRun();
    if (!state.court.current) initCourt(state);
    state.tab = 'chamber';
    state.outerPass.outside=false;
    syncBgForTab('chamber');
    ensureLife();
    sfx('advance');
    showToast(`已读取「${snap.label}」`);
  }

  function deleteSlot(slotKey: keyof SavesMap) {
    const m = loadSavesMap();
    m[slotKey] = null;
    if (!persistSavesMap(m)) return showToast('删除失败，请检查浏览器存储权限。');
    savesMap.value = m;
    sfx('click');
    showToast('已删除该存档槽位');
  }

  function resetAllSaves() {
    const empty: SavesMap = { auto: null, slot1: null, slot2: null, slot3: null };
    if (!persistSavesMap(empty)) return showToast('清空失败，请检查浏览器存储权限。');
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
      pendingGeneration = null;
      resetTransientStory();
      restoreSnapshot(state, parsed);
      rememberRun();
      if (!state.court.current) initCourt(state);
      state.tab = 'chamber';
      syncBgForTab('chamber');
      closeSheet();
      sfx('reward');
      ensureLife();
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
    rollDowagerDestiny(state.setupDraft);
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
    genesisStatus.value='idle';
    sfx('advance');
    const d = state.setupDraft;
    if(d.dowagerAlive===undefined)rollDowagerDestiny(d);
    const og = ORIGINS.find((o) => o.id === d.originId) || ORIGINS[0];
    const empPers = EMP_PERSONALITIES.find((p) => p.id === d.empPersId) || EMP_PERSONALITIES[0];
    const fresh = createInitialGameState(state.settings);
    Object.assign(state, fresh);
    monthTarget.value=null;
    state.era = d.era || '乾元';
    state.year = 1;
    state.month = 3;
    state.xun = 0;
    state.ap = 3;
    state.children = [];
    state.hasChildren = false;
    state.selectedChildId = '';
    state.triggeredFixedEvents = [];
    state.recentSpecialIds = [];
    state.pc = {
      ...state.pc, lastMaskTurn: undefined, merit: false,
      name: d.pcName || '沈清辞',
      gender: d.gender,
      age: d.pcAge,
      lookId: d.pcLookId,
      originId: d.originId,
      persId: d.persId,
      traitIds: [...d.traitIds],
      rankIdx: og.rankIdx,
      favor: 100 + og.rankIdx * 30,
      monthsInRank: 0,
      silver: og.silver,
      family: og.family * 6
    };
    initializeStartingAbilities(state);
    state.emp = {
      name: d.empName || '萧景琰',
      age: d.empAge,
      lookId: d.empLookId || 'emperor',
      orientation: d.empOrientation,
      persId: d.empPersId,
      health: (d.empPersId === 'emp_weak' ? 460 : 810) + Math.floor(Math.random() * 110),
      reserve: Math.floor(Math.random() * 101), taste: Math.floor(Math.random() * 101),
      tyranny: getDefaultTyranny(d.empPersId)
    };
    state.dowager = {
      ...state.dowager,
      age: d.dowagerAge,
      alive: d.dowagerAlive !== false,
      persId: d.dowagerPersId
    };
    syncDowager(state);
    ensureEmperorBond(state);
    const empNpc = state.npcs.find((n) => n.id === 'emperor');
    if (empNpc) {
      empNpc.name = state.emp.name;
      empNpc.age = state.emp.age;
      empNpc.sprite = state.emp.lookId || 'emperor';
      empNpc.personality = empPers.name;
    }
    const bonusNotes = applyCreationBonuses(state, og.fx);
    if (bonusNotes.length) {
      addChronicle(state, `入宫天命显现：${bonusNotes.join('；')}。`, '天命入宫');
    }
    state.tab = 'chamber';
    syncBgForTab('chamber');
    initCourt(state, setupAiEnabled.value, undefined, true);
    prologueOpen.value = true;
    generateCourt(state.year, true);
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
            label: '冒死柔声进谏，婉言安抚圣怒（需心计≥650）',
            fn: () => {
              if (state.pc.cunning >= 650) {
                state.emp.tyranny = Math.max(0, state.emp.tyranny - 10);
                applyPcFx({ favor: 14, prestige: 10, suspicion: -8 });
                addChronicle(state, `御前雷霆震怒之际巧言安抚圣心，大获天子偏爱（暴戾-10、圣宠提升）。`, '伴君化解圣怒');
                return '圣上长叹一声竟收敛怒意，赞你独具慧心（圣宠提升、威望提升、暴戾-10）！';
              }
              applyPcFx({ favor: -12, health: -10, suspicion: 12 });
              return '触怒龙颜被罚跪御阶半个时辰（圣宠降低、体质-100、疑心+120）！';
            }
          },
          {
            label: '顺应圣意落井下石，暗递政敌弹劾折子',
            fn: () => {
              state.emp.tyranny = Math.min(100, state.emp.tyranny + 6);
              applyPcFx({ favor: 10, ruthless: 10, suspicion: -4 });
              const foe = state.npcs.find((n) => n.group === 'harem' && n.unlocked && n.hostility >= 500);
              if (foe) foe.hostility = Math.min(1000, foe.hostility + 150);
              addChronicle(state, `趁${state.emp.name}大怒顺势递刀打压政敌，反得暴君欢心。`, '顺意递刀');
              return '暴君冷笑称善，当即重罚政敌母族并赏你绸缎（圣宠提升、狠辣提升）！';
            }
          },
          {
            label: '奉上安神清茶，低眉顺眼转移怒火',
            fn: () => {
              applyPcFx({ mood: -4, suspicion: -6, favor: 4 });
              return '明哲保身躲过雷霆之怒，还换来圣上几分温和（圣宠提升、疑心-60）。';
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
            label: '坦然打开私库主动呈账（疑心<450 得重赏）',
            fn: () => {
              if ((state.pc.suspicion ?? 0) < 450) {
                applyPcFx({ silver: 220, prestige: 10, favor: 8, suspicion: -10 });
                addChronicle(state, '暴君突查六宫私库，你坦然自证清白反获御赐赏银 220 两！', '清查获赏');
                return '账目清白深合圣心，龙颜大悦重赏 220 两并嘉奖六宫（威望提升）！';
              }
              const oldRank = state.pc.rankIdx;
              if (state.queenState.holderNpcId === 'pc') vacateThrone(state);
              else state.pc.rankIdx = Math.max(0, state.pc.rankIdx - 1);
              state.pc.monthsInRank = 0;
              state.pc.merit = false;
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
                return '银两不足疏通失败，被记了一笔疑账（疑心+120）！';
              }
              state.pc.silver -= 80;
              applyPcFx({ cunning: 4, suspicion: -4 });
              return '重金打点生效，慎刑司走个过场便匆匆离去（银-80、心计提升）。';
            }
          }
        ]
      },
      {
        title: '钦天监夜奏 · 荧惑守心问责',
        tag: `暴君事件 · 暴戾值 ${tVal}`,
        desc: `钦天监星官连夜密奏「天象有异，主后宫阴气太盛」，${state.emp.name}杀气腾腾召集高位主位至乾清宫问话，殿外刀斧手林立！`,
        choices: [
          {
            label: '借古喻今引《尚书》解星象为祥瑞（需才艺≥680 或 通晓星象）',
            fn: () => {
              if (state.pc.talent >= 680 || (state.pc.traitIds || []).includes('trait_occult')) {
                state.emp.tyranny = Math.max(0, state.emp.tyranny - 8);
                applyPcFx({ favor: 12, prestige: 12, popularity: 6 });
                addChronicle(state, '乾清宫妙解星象化凶为吉，稳住帝心且救六宫免遭牵连。', '妙解天象');
                return '一番典籍推演令天子转怒为喜，大赞你乃天佑福星（圣宠提升 · 威望提升）！';
              }
              applyPcFx({ suspicion: 10, prestige: -6 });
              return '释义略显牵强，虽未获罪却引来天子冷眼打量（忌惮+100）';
            }
          },
          {
            label: '主动请命替陛下往慈宁佛堂茹素祈福七日',
            fn: () => {
              const dw = dowagerAlive(state) ? state.npcs.find((n) => n.id === 'dowager') : undefined;
              if (dw) dw.bond = Math.min(1000, dw.bond + 40);
              applyPcFx({ health: -4, suspicion: -10, prestige: 6 });
              return dw ? '太后出言力保，圣上颔首准奏（忌惮降低 · 太后好感提升）' : '你依礼独往佛堂祈福，御前认可这份诚意（忌惮降低 · 威望提升）。';
            }
          }
        ]
      },
      {
        title: '御园醉酒 · 借酒试探忠奸',
        tag: `暴君事件 · 暴戾值 ${tVal}`,
        desc: `深秋寒夜，${state.emp.name}独饮烈酒七分醉意，突然捏住你的下颌冷声发问：“若有一日朕众叛亲离，你是随朕同去，还是另投新主？”`,
        choices: [
          {
            label: '直视龙目淡然作答：“陛下剑锋所指，臣妾绝不退半步。”',
            fn: () => {
              applyPcFx({ favor: 14, prestige: 6, suspicion: -6 });
              addChronicle(state, `御园寒夜伴醉帝，一番胆魄之言令${state.emp.name}动容。`, '伴醉得宠');
              return '暴君大笑三声将披风裹在你肩头（圣宠提升 · 威望提升 · 忌惮-60）！';
            }
          },
          {
            label: '借醒酒汤与笑语化险为夷，绝不接谋逆话茬',
            fn: () => {
              applyPcFx({ cunning: 5, suspicion: -8, favor: 5 });
              return '四两拨千斤转移了杀机，天子睡去后赏了一对玉镯（忌惮-80 · 心计提升）';
            }
          },
          {
            label: '趁他酒醉暗记龙案边一份密折内容（极高风险！）',
            fn: () => {
              if (state.pc.cunning >= 750) {
                applyPcFx({ cunning: 10, military: 8, suspicion: 6 });
                return '你悄无声息记下京营换防密令，收获极大（兵权提升 · 心计提升）！';
              }
              applyPcFx({ suspicion: 18, favor: -10 });
              return '天子假醉试探骤然睁眼，寒意彻骨（忌惮+180 · 圣宠降低）！';
            }
          }
        ]
      },
      {
        title: '边报失利 · 迁怒后宫奢靡',
        tag: `暴君事件 · 暴戾值 ${tVal}`,
        desc: `北境八百里加急军报失利，${state.emp.name}震怒之下斥责六宫胭脂水粉靡费国帑，下令彻削各宫份例以充军饷！`,
        choices: [
          {
            label: '率先捐出 120 两私房银并遣散冗余仪仗做表率',
            fn: () => {
              if (state.pc.silver < 120) {
                applyPcFx({ prestige: 4, favor: 4 });
                return '虽囊中羞涩只捐出首饰，仍换得圣上一句贤淑赞誉（圣宠提升）';
              }
              state.pc.silver -= 120;
              state.emp.tyranny = Math.max(0, state.emp.tyranny - 6);
              applyPcFx({ favor: 12, prestige: 12, popularity: 10, suspicion: -8 });
              addChronicle(state, '边军急缺粮饷之际率先捐银百二十两充饷，满朝交口称贤！', '捐银助饷');
              return '满朝文武皆赞你深明大义，天子亲笔嘉奖（威望提升 · 民望提升 · 圣宠提升）！';
            }
          },
          {
            label: '顺水推舟检举某宫私建暖阁铺张浪费',
            fn: () => {
              const foe = state.npcs.find((n) => n.group === 'harem' && n.unlocked);
              if (foe) foe.hostility = Math.min(1000, foe.hostility + 180);
              applyPcFx({ favor: 8, ruthless: 8, silver: 60 });
              return '政敌遭罚抄私库，你反领了一笔清廉赏银（银+60 · 狠辣提升 · 圣宠提升）';
            }
          }
        ]
      },
      {
        title: '深夜急召 · 铁腕清君侧试探',
        tag: `暴君事件 · 暴戾值 ${tVal}`,
        desc: `三更鼓响，养心殿忽传急旨令你即刻觐见。御案上摊着一封匿名密信，竟称你母族与前朝某位重臣过从甚密！`,
        choices: [
          {
            label: '沉着逐条拆解笔迹与时日破绽，反证密信伪造（需心计≥720）',
            fn: () => {
              if (state.pc.cunning >= 720) {
                applyPcFx({ prestige: 10, cunning: 6, suspicion: -14, favor: 8 });
                addChronicle(state, '三更奉召面圣，抽丝剥茧当庭拆穿匿名诬告信，反获天子重信。', '拆穿密诬');
                return '你一针见血点破伪造破绽，暴君当即下令严查投书之人（忌惮-140 · 威望提升）！';
              }
              applyPcFx({ suspicion: 12, family: -6 });
              return '辩白未能彻底消解圣疑，母族被御史台盯梢一月（忌惮+120 · 势力降低）';
            }
          },
          {
            label: '果断自请暂避风头，交出家书由圣上亲自拆阅以明心志',
            fn: () => {
              applyPcFx({ suspicion: -10, family: -4, favor: 6 });
              return '坦荡态度令暴君暂歇雷霆之怒（忌惮-100 · 圣宠提升）';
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
    ev=adaptFixedEvent(state,ev);
    if (!state.triggeredFixedEvents.includes(ev.id)) {
      if (isCourtDraftMonth(state) && ev.id === `fy_y${state.year}_m3`) prepareDraft(state);
      state.triggeredFixedEvents.push(ev.id);
    }
    activeFixedEvent.value = ev;
    sfx('drama');
    if (ev.id === 'fy_y1_m10' || ev.id.startsWith('court-birthday-')) {
      state.vn = {
        bgKey: 'palace_hall', location: ev.title, event: 'birthday',
        beats: birthdayBeats(state), beatIdx: 0,
        choices: ev.choices.map((choice) => ({ label: choice.label, msg: '' })), done: false
      };
      state.theaterOpen = true;
    } else openSheet('fixed_event');
  }

  function resolveFixedEventChoice(idx: number) {
    const ev = activeFixedEvent.value;
    if (!ev) return closeSheet();
    const ch = ev.choices[idx];
    const receipt: string[] = [];
    const narrative = ch ? ch.fn(state, (fx) => { receipt.push(...applyFx(state, fx)); }) : ev.title;
    const msg = [eventNarrative(narrative), ...receipt].join(' · ');
    if (!ensureLife()) return;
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
    if (!force && (actionOnCooldown(state, 'surprise-event') || Math.random() > 0.14)) return;
    lockAction(state, 'surprise-event', 6);
    const recent = state.recentSpecialIds || [];
    const eligible = SPECIAL_EVENTS.filter((e) => isSpecialEventEligible(state, e));
    if (!eligible.length) return;
    const picked = pickWeightedSpecialEvent(state, eligible, recent);
    if (!picked) return;
    const ev = adaptSpecialEvent(state, picked);
    state.recentSpecialIds = [ev.id, ...recent].slice(0, 16);
    activeSpecialEvent.value = ev;
    sfx('drama');
    openSheet('special_event');
  }

  function resolveSpecialEventChoice(idx: number) {
    const ev = activeSpecialEvent.value;
    if (!ev) return closeSheet();
    const ch = ev.choices[idx];
    if (!ch) return closeSheet();
    if(!dowagerAlive(state) && ch.npcBond?.id==='dowager')return showToast('本朝无在世太后，请另择应对。');
    if (ch.cost && state.pc.silver < ch.cost) {
      sfx('warn');
      return showToast(`银两不足 ${ch.cost} 两`);
    }
    const receipt = settleSpecialChoice(state, ch);
    if (!ensureLife()) return;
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
    showToast([eventNarrative(ch.toast || ev.title), ...receipt].join(' · '));
  }

  function closeCourtYear() {
    const nextYear = state.year + 1;
    const review = yearlyCourtReview(state);
    if (!ensureLife()) return;
    state.court.lastReviewedYear = state.year;
    state.court.annualRequest = nextYear;
    state.court.next = makeCourtPackage(state, nextYear);
    generateCourt(nextYear, false);
    state.vn = {
      bgKey: 'palace_hall', location: `${state.era}${state.year}年 · 岁末封册`,
      event: 'annual_review', beatIdx: 0, done: false,
      beats: [
        { speaker: '掌册宫人', sprite: 'maid_qingdai', text: '更漏将尽，朱印落在册尾。宫人捧上今年的簿册，逐一唱报各宫的明案与余波。' },
        ...review.map((note) => ({ speaker: '宫志', sprite: 'maid_qingdai', text: note })),
        { speaker: '岁末小结', sprite: 'maid_qingdai', text: `私房银 ${state.pc.silver} 两，圣宠 ${state.pc.favor}，威望 ${state.pc.prestige}。封存旧册后，明日启用新岁历。` }
      ],
      choices: [{ label: '合册 · 迎新岁', msg: '' }]
    };
    state.theaterOpen = true;
  }

  function offerCourtEvent(location?: string) {
    const event = findCourtEvent(state, location);
    if (!event || state.terminal || state.crisis.active) return false;
    if (!location && actionOnCooldown(state, 'court-popups')) return false;
    if (!location) lockAction(state, 'court-popups', 3);
    event.status = 'offered';
    const template = COURT_EVENTS[event.template];
    const clue = state.court.facts.find((fact) => fact.id === event.causedBy && fact.public)?.detail;
    const dramatic = !event.major && COURT_MINI_SCENES[event.template];
    if (dramatic) {
      state.vn = {
        bgKey: dramatic.bgKey, location: template.title, event: 'court_mini', eventId: event.id,
        beats: [...dramatic.beats, ...(clue ? [{ speaker: '旁白', sprite: 'maid_qingdai', text: clue }] : [])],
        beatIdx: 0, done: false,
        choices: [{ label: template.choice, msg: '' }, { label: '默记此事，先行离开', msg: '' }]
      };
      state.theaterOpen = true;
      return true;
    }
    openSheet('court_event', { eventId: event.id, title: template.title, choice: template.choice,
      cost: Math.max(0, -(template.fx.silver || 0)), clue, narrative: event.narrative, major: event.major });
    return true;
  }

  function respondCourtEvent(id: string, respond: boolean) {
    if (!settleCourtEvent(state, id, respond)) {
      if (respond) showToast('当前无法应对此事，请核对所需银两。');
      return;
    }
    if (ensureLife()) closeSheet();
  }

  function exploreCourt(location: string, sub?: number) {
    const evidence = witnessCourtIntent(state, location, sub);
    if (evidence) {
      openSheet('court_intel');
      return true;
    }
    return offerCourtEvent(location);
  }

  function resolveCourtCounter(id: string, method: 'stop' | 'redirect' | 'abet') {
    const note = counterCourtPlot(state, id, method);
    showToast(note || '当前没有可用的反制机会，或本旬行动点不足。');
  }

  function useEvidence(id: string, method: 'confront' | 'report') {
    if (!ensureLife()) return;
    showToast(useCourtEvidence(state, id, method) || '本旬没有可用的证据或行动点。');
  }

  function courtTrade(
    asset: string,
    order: 'buy' | 'sell' | 'margin' | 'short',
    opts?: { qty?: number; proxy?: boolean }
  ) {
    if (!ensureLife()) return;
    showToast(tradeCourtMarket(state, asset, order, opts));
  }

  const monthActionsLeft = computed(() => (2-state.xun)*state.maxAp+state.ap);
  const timeBlocked = () => !!(state.terminal || state.theaterOpen || activeSheet.value ||
    activeEdict.value || prologueOpen.value || guideOpen.value);
  const settledSheets = new Set<SheetName>(['chamber_daily','inventory','phoenix','mask','wardrobe','protagonist',
    'craft','npc_detail','official_detail','official_marriage','palace_servant','servants','other_heir','item_detail',
    'appease','outer_quarter','casino','brothel','court_market','court_intel','palace_exit']);
  const inPlay = () => ['chamber','map','room','archive','children','schemes','chronicle'].includes(state.tab);

  function requestNextMonth() {
    if(timeBlocked() || !inPlay())return;
    if(state.crisis.active)return showToast('当前案件须逐日应对，请先处理御前危机。');
    if(monthActionsLeft.value>0){openSheet('next_month');return;}
    startNextMonth();
  }

  function startNextMonth() {
    if(activeSheet.value?.name==='next_month')closeSheet();
    if(timeBlocked() || !inPlay() || state.crisis.active)return;
    monthTarget.value=(state.year-1)*12+state.month;
    settleActionTime();
  }

  function settleActionTime() {
    if(settlingTime || !inPlay())return;
    if(state.terminal){monthTarget.value=null;return;}
    if(!state.crisis.active && state.ap===0 && state.xun===2 && !actionOnCooldown(state,'month-exhausted')) {
      lockAction(state,'month-exhausted',1);
      showToast('本月九点行动已全部用完。可查看宫志、整理行囊，准备好后点击右上角「下月」。');
    }
    if(state.ap===0 && state.xun<2 && activeSheet.value && settledSheets.has(activeSheet.value.name) &&
      !state.crisis.active && !state.theaterOpen && !activeEdict.value && !prologueOpen.value && !guideOpen.value)closeSheet();
    if(timeBlocked())return;
    if(state.crisis.active){
      monthTarget.value=null;
      return;
    }
    settlingTime=true;
    try{
      if(monthTarget.value!==null) {
        for(let i=0;i<3;i++){
          const now=(state.year-1)*12+state.month-1;
          if(now>=monthTarget.value){monthTarget.value=null;break;}
          const before=currentTurn(state);
          advanceXun();
          if(timeBlocked() || state.crisis.active || currentTurn(state)===before)break;
        }
        if((state.year-1)*12+state.month-1 >= (monthTarget.value??Infinity))monthTarget.value=null;
      } else if(state.ap===0 && state.xun<2) {
        advanceXun();
      }
    }finally{settlingTime=false;}
  }

  function welcomeSuccession(){
    if(activeSheet.value||activeEdict.value||state.theaterOpen)return false;
    const vn=successionScene(state);if(!vn)return false;
    state.vn=vn;state.theaterOpen=true;return true;
  }

  function welcomeHomeVisit() {
    if(activeSheet.value||activeEdict.value||prologueOpen.value||state.theaterOpen)return false;
    const vn=offerHomeVisit(state);
    if(!vn)return false;
    state.vn=vn;state.theaterOpen=true;return true;
  }

  function advanceXun() {
    if (!ensureLife() || prologueOpen.value || activeEdict.value || activeSheet.value || state.theaterOpen) return;
    if (!state.court.current) initCourt(state);
    const wasCrisis = state.crisis.active;
    if (!wasCrisis && state.month === 12 && state.xun === 2 && state.court.lastReviewedYear !== state.year) {
      closeCourtYear();
      return;
    }
    const beforeTab = state.tab;
    const res = runAdvanceXun(state);
    if (beforeTab !== state.tab) syncBgForTab(state.tab);
    if (res.fatalEndingId) {
      openEndingSettlement(res.fatalEndingId, res.fatalEndingNote || '', true);
      return;
    }
    if (!wasCrisis) runCourtTurn(state);
    if (!wasCrisis) tickPalaceLife(state);
    if (!ensureLife()) return;
    sfx(res.sfx);
    res.floats.forEach((f) => floatMsg(f));
    res.toasts.forEach((t) => showToast(t));
    if (res.tabletToast) showToast(state.consort.tabletReply || res.tabletToast);
    if (res.autoSaveLabel) saveToSlot('auto', res.autoSaveLabel, true);
    if (!wasCrisis && state.xun === 0) {
      for (const step of legacySteps(state).filter(x => x.due)) {
        const reminder = step.name + ' · 本月可赴' + step.place.name + '，细节见宫志。';
        addChronicle(state, reminder, '旧约来信');
        showToast(reminder);
      }
    }
    if (res.edict) {
      openEdict(res.edict);
    } else if (res.triggerMiscarriageFrame) {
      openSheet('miscarriage_frame', { poison: res.triggerMiscarriageFrame.poison, wasConcealed: res.triggerMiscarriageFrame.wasConcealed });
    } else if (!wasCrisis && state.crisis.active) {
      openSheet('crisis_battle');
    } else if (res.fixedEvent) {
      triggerFixedEvent(res.fixedEvent);
    } else if (res.tourTheater) {
      state.vn = res.tourTheater;
      state.theaterOpen = true;
      sfx('drama');
    } else if (res.clanCrisisTheater) {
      state.vn = res.clanCrisisTheater;
      state.theaterOpen = true;
      sfx('drama');
    } else if (res.triggerTyrantEvent) {
      triggerTyrantEvent();
    } else if (!wasCrisis && !welcomeSuccession() && !welcomeHomeVisit() && !offerCourtEvent() && res.shouldTrySpecialEvent) {
      triggerRandomSpecialEvent(false);
    }
  }

  function advanceCrisisDay() {
    if (activeSheet.value?.name !== 'crisis_battle' || !state.crisis.active) return;
    closeSheet();
    advanceXun();
    if (state.crisis.active) openSheet('crisis_battle');
    else if(!state.terminal)openSheet('crisis_verdict');
  }

  // --- 剧场 ---
  function canTriggerTheater(sceneKey: string) {
    if (sceneKey === 'emperor_tea' || sceneKey === 'court_storm') return true;
    return Boolean(SCENES[sceneKey]) && isSceneEligible(state, sceneKey);
  }

  function triggerTheater(sceneKey: string) {
    if (sceneKey === 'emperor_tea' || sceneKey === 'court_storm') return openSheet('yangxin_gate');
    if (!isSceneEligible(state, sceneKey)) return;
    const repeat = actionOnCooldown(state, `scene:${sceneKey}`);
    if (!repeat) lockAction(state, `scene:${sceneKey}`, 3);
    const sc = adaptTheaterTemplate(state, SCENES[sceneKey] || SCENES.garden_hua);
    state.vn = {
      bgKey: sc.bgKey,
      location: sc.location,
      beats: deepClone(sc.beats),
      beatIdx: 0,
      choices: repeat ? [] : deepClone(sc.choices),
      done: false
    };
    state.theaterOpen = true;
    sfx('click');
  }

  function closeTheater() {
    state.theaterOpen = false;
    state.vn = null;
  }

  function visitLegacy(key: string) {
    const step=legacySteps(state).find(entry=>entry.key===key);
    if(step?.place.zone==='outer'&&!hasSafeOuterPass(state).ok) {
      openSheet('palace_exit',{targetLocId:step.place.id,returnToMap:true,resumeLegacy:key});
      return;
    }
    const encounter = legacyEncounter(state, key);
    if (!encounter) return showToast('此时无法赴约，请核对时节与出宫凭证。');
    if (!encounter.vn) return showToast(encounter.block);
    if (!consumeAp(1)) return;
    state.vn = encounter.vn;
    state.theaterOpen = true;
  }

  function chooseTheaterOption(idx: number) {
    const vn = state.vn;
    if (!vn || vn.beatIdx < vn.beats.length - 1) return;
    const c: TheaterChoice | undefined = vn.choices[idx];
    if (!c) return;
    if (vn.event === 'tour_depart') {
      const res = resolveTourDepartChoice(state, idx);
      closeTheater();
      sfx('reward');
      showToast(res.message);
      return;
    }
    if (vn.event === 'tour_drama') {
      const msg = resolveTourDramaChoice(state, idx);
      closeTheater();
      sfx('reward');
      showToast(msg);
      return;
    }
    if (vn.event === 'tour_return' && vn.eventId) {
      const msg = resolveTourReturnChoice(state, vn.eventId, idx);
      closeTheater();
      sfx('reward');
      showToast(msg);
      return;
    }
    if (vn.event === 'impeach_rival' && vn.eventId) {
      const msg = resolveImpeachTheater(state, vn.eventId, idx);
      closeTheater();
      sfx('drama');
      showToast(msg);
      return;
    }
    if (vn.event === 'clan_crisis') {
      const msg = resolveClanCrisisChoice(state, idx);
      closeTheater();
      sfx('drama');
      showToast(msg);
      return;
    }
    if (vn.event === 'emperor_bond') {
      const result = decideImperialScene(state, idx);
      if (result.message) return showToast(result.message);
      if (result.vn) state.vn = result.vn;
      else { closeTheater(); rememberRun(); }
      return;
    }
    if (vn.event === 'palace_petition' && vn.eventId) {
      if (vn.branch?.node !== 'offer') {
        closeTheater(); openSheet('palace_affairs', { tab: 'petitions' }); return;
      }
      const message = petitionAction(state, vn.eventId, (['accept', 'bargain', 'decline'] as const)[idx]);
      const p = state.life.petitions.find(p => p.id === vn.eventId);
      if (!p || p.status === 'offered') return showToast(message);
      state.vn = { ...vn, branch: { id: vn.eventId, node: 'result' }, beatIdx: 0,
        beats: [{ speaker: '回话之后', sprite: state.pc.lookId, text: message }],
        choices: [{ label: '收好来信', msg: '' }] };
      return;
    }
    if (vn.event === 'palace_banquet') {
      if (!chooseBanquet(state, idx)) return;
      const next = state.life.banquet?.status === 'playing' ? banquetScene(state) : undefined;
      if (next) state.vn = next;
      else { closeTheater(); openSheet('palace_affairs', { tab: 'banquet' }); }
      return;
    }
    if(vn.event==='intimacy'){
      if(vn.intimacy?.step===1){closeTheater();return;}
      const result=resolveIntimateChoice(state,idx);
      if(!result)return;
      if(result.imperial){
        if(result.choice===0)finishImperialStay();
        else {state.consort.summoned=false;state.consort.source='';state.consort.attendedTurn=currentTurn(state);}
      }
      state.vn=result.vn;return;
    }
    if(vn.event==='official_bond'){
      const note=resolveOfficialChapter(state,idx);
      closeTheater();if(note){rememberRun();showToast(note);}return;
    }
    if(vn.event==='succession'){succeedEmperor(state);closeTheater();return;}
    if (vn.event === 'home_visit') {
      if(vn.eventId){
        closeTheater();
        if(vn.eventId==='stay')openSheet('consort');
        return;
      }
      const result=decideHomeVisit(state,idx);
      if(result.message)return showToast(result.message);
      if(result.vn)state.vn=result.vn;else closeTheater();
      return;
    }
    if (vn.event === 'gathering') {
      const result=decideGathering(state,idx);
      if(result.message)return showToast(result.message);
      if(result.vn)state.vn=result.vn;else closeTheater();
      return;
    }
    if (vn.event === 'life') {
      const result = decideLifeEpisode(state, idx);
      if (result.message) return showToast(result.message);
      if (result.vn) state.vn = result.vn;
      else closeTheater();
      return;
    }
    if (vn.event === 'private' && vn.npcId) {
      const note = resolveSecret(state, vn.npcId, Number(vn.eventId), idx);
      if (note) {
        addChronicle(state, note, vn.location);
        showToast(note);
        rememberRun();
      }
      closeTheater();
      return;
    }
    if (vn.event === 'regency') {
      if (!vn.eventId) {
        if (idx === 2) return closeTheater();
        state.vn = regencyScene(state, idx === 0 ? 'council' : 'seal') ?? null;
        if (!state.vn) closeTheater();
        return;
      }
      const branch = regencyScene(state, vn.eventId === 'council' ? 'council' : 'seal');
      if (!branch?.choices[idx]) return closeTheater();
      closeTheater();
      const end = idx === 1 ? 'end_unveil' : 'end_guardian';
      state.storyHistory['mandate'] = { result: vn.eventId, turn: currentTurn(state) };
      openEndingSettlement(end, idx === 1 ? '你剪开帘绳，将幼时替他保管的印，郑重交还到他掌中。' :
        vn.eventId === 'seal' ? '新君执笔，你掌印。朝中都知道，那架珠帘之后还有一道关。' :
        '顾命大臣退席，新帝请你留帘。往后朝中大事，须由两宫共同署名。', true);
      return;
    }
    if (vn.event === 'legacy' && vn.eventId) {
      const outcome = decideLegacy(state, vn.eventId, idx);
      if (outcome.block) return showToast(outcome.block);
      closeTheater();
      if (outcome.ending) {
        state.storyHistory['ending:' + outcome.ending] = { result: 'discovered', turn: currentTurn(state) };
        openEndingSettlement(outcome.ending, outcome.text);
      } else if (outcome.text) showToast(outcome.text);
      return;
    }
    if (vn.event === 'ending' && vn.ending) {
      const { endId, epilogue } = vn.ending;
      closeTheater();
      if (state.terminal?.endId === endId && state.terminal.theaterSeen === false) {
        state.terminal.theaterSeen = true;
        if (state.settings.autoSave) saveToSlot('auto', state.terminal.dead ? '本世终局' : '本世结算', true);
      }
      showEndingCard(endId, epilogue);
      return;
    }
    if (vn.event === 'branch' && vn.branch) {
      const { id, node, audience } = vn.branch;
      const branch = PALACE_STORIES[id].nodes[node].choices[idx];
      if ('to' in branch) {
        state.vn = makeStoryNode(state, id, branch.to, audience);
        return;
      }
      if (!recordStoryOutcome(state, id, branch.result)) return closeTheater();
      applyPcFx(storyEffects[branch.result]);
      addChronicle(state, branch.text, PALACE_STORIES[id].title);
      const stay = audience && !['pressure','withdraw'].includes(branch.result) && offerAudienceStay(state, branch.result === 'favor' ? 'tea' : 'counsel');
      if (audience) finishAudience();
      state.vn = {
        ...vn, branch: undefined, beatIdx: 0, event: 'branch',
        beats: [{ speaker: '旁白', sprite: vn.beats[0].sprite, text: branch.text }],
        choices: [{ label: stay ? '御前留宿 · 听旨' : '收起此页', msg: '' }],
        eventId: stay ? 'stay' : undefined
      };
      return;
    }
    if (vn.event === 'branch') {
      closeTheater();
      if (vn.eventId === 'stay') openSheet('consort');
      return;
    }
    if (vn.royalVow) {
      const { id, stage } = vn.royalVow;
      const person = royalCompanion(state, id);
      if (!person) return closeTheater();
      const progress = state.relationships[id] ??= { trust: 0, stage: 0, lastChapterTurn: -999 };
      progress.lastChapterTurn = currentTurn(state);
      if (idx === 0 || (idx === 2 && stage < 3)) {
        progress.stage = stage;
        person.bond = Math.min(1000, person.bond + 12);
        deepenTrust(state, id);
        if (stage === 3) {
          progress.committed = true;
          rememberRun();
          addChronicle(state, `你与${person.name}把约定留在心里，各自照常回宫。`, '宫门之约');
        }
        showToast('你们把今夜的话留给彼此。');
      } else if (idx === 1) {
        progress.trust = Math.max(0, progress.trust - 1);
        applyPcFx({ suspicion: 6, family: stage < 3 ? 2 : 0 });
        showToast('这话传到了不该知道的人耳里，对方暂且与你疏远。');
      }
      closeTheater();
      return;
    }
    if (vn.event === 'birthday') {
      closeTheater();
      return resolveFixedEventChoice(idx);
    }
    if (vn.event === 'annual_review') {
      closeTheater();
      if (state.crisis.active) return openSheet('crisis_battle');
      advanceXun();
      return;
    }
    if (vn.event === 'court_mini' && vn.eventId) {
      if (!settleCourtEvent(state, vn.eventId, idx === 0)) return showToast('眼下无法应下此事。');
      closeTheater();
      ensureLife();
      showToast(idx === 0 ? '你已应下此事。' : '你暂且置身事外。');
      return;
    }
    if (vn.relationshipStage && vn.npcId) {
      const progress = state.relationships[vn.npcId] ??= { trust: 0, stage: 0, lastChapterTurn: -999 };
      progress.lastChapterTurn = currentTurn(state);
      if (vn.relationshipStage < 4 || idx === 0) progress.stage = vn.relationshipStage;
      if (vn.relationshipStage === 4 && idx === 0) {
        progress.committed = true;
        rememberRun();
        addChronicle(state, c.msg, '情义已定');
      }
    }
    const cost = getTheaterChoiceCost(c);
    if (cost > 0 && state.pc.silver < cost) {
      sfx('warn');
      showToast(`银两不足 ${cost} 两，无法选择此项`);
      return;
    }
    sfx('reward');
    applyPcFx(c.fx);
    if (c.npcDelta) {
      const tn = state.npcs.find((n) => n.id === c.npcDelta!.id);
      if (tn) {
        if (c.npcDelta.bond) tn.bond = Math.max(0, Math.min(1000, (tn.bond ?? 400) + c.npcDelta.bond * 4));
        if (c.npcDelta.hostility) {
          tn.hostility = Math.max(0, Math.min(1000, (tn.hostility ?? 0) + c.npcDelta.hostility * 10));
        }
      }
    }
    // 攻略线第 3 阶段暗夜私情触发私情风险与暗孕暗线（联动太医院林太医改脉案）
    if (c.affairIntimate && vn.npcId && vn.npcId !== 'emperor') {
      const partner = state.npcs.find((n) => n.id === vn.npcId);
      const riskGain = Math.max(
        4,
        (state.emp.persId === 'emp_obsessive' ? 24 : 16) + getMaskMods(state).affairRiskMod
      );
      state.affair.risk = Math.min(100, (state.affair.risk || 0) + riskGain);
      if (partner) state.affair.lastPartnerName = partner.name;
      if (
        state.pc.age>=18 && partner && partner.age>=18 && state.pc.gender === 'female' && (partner.gender??'male')==='male' &&
        !state.pregnancy.active &&
        !state.consort.avoidConceive &&
        Math.random() < 0.35
      ) {
        state.pregnancy = {
          active: true,
          discovered: false,
          month: 0,
          protected: false,
          risk: 0,
          symptomHinted: false,
          isAffair: true,
          fatherName: partner?.name || '神秘故人',
          empCoverOk: false,
          poisoned: null
        };
        addChronicle(
          state,
          `暗夜私会情难自禁（私情风险+${riskGain}%），似乎暗结珠胎，务须早赴太医院或设法承恩掩护！`,
          '暗夜私情'
        );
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

  function nextNpcLine(npc: NpcState, sub: string, location: string) {
    const remade=recreatedLines(state,npc.id);
    if(remade.length)return drawDialogue(state,'recreated:'+npc.id,remade) ?? remade[0];
    const mood = NPC_MOOD_LINES[npc.id];
    const disposition = npc.id === 'emperor' ? socialMood({ bond: state.pc.favor, hostility: state.pc.suspicion }) :
      socialMood(npc);
    const contextual = RELATIONSHIP_DIALOGUE[npc.id] ?? supportingDialogue(npc.id);
    const persLines = npc.id === 'emperor'
      ? (EMPEROR_PERSONALITY_LINES[state.emp.persId] ?? [])
      : npc.id === 'dowager'
        ? (DOWAGER_PERSONALITY_LINES[state.dowager.persId] ?? [])
        : [];
    const lines = CHARACTER_LINES[npc.id] ?? contextual;
    const fitting = disposition === 'feud' || disposition === 'guarded'
      ? [...contextual.slice(disposition === 'feud' ? 5 : 3, 7), ...(mood?.cold ?? [])]
      : disposition === 'trusted' ? [...contextual.slice(0, 3), ...(mood?.warm ?? [])]
      : contextual.slice(7);
    const neutral = [...persLines, ...lines, ...(sub && disposition === 'formal' ? NPC_DYNAMIC_LINES[npc.id] ?? [] : [])];
    const pool = [...new Set([...persLines, ...lifeLines(state, npc.id), ...fitting, ...neutral])];
    const gossip=state.storyHistory['gossip:'+npc.id];
    if(gossip&&currentTurn(state)-gossip.turn<18)pool.unshift('上回「'+gossip.result.split('|')[0]+'」的事，宫里还在议论。你我说过的话，我并没有忘。');
    const persKey = npc.id === 'emperor' ? state.emp.persId : npc.id === 'dowager' ? state.dowager.persId : '';
    const key = `${npc.id}:${persKey}:${disposition}`;
    const seen = state.dialogueHistory[key]?.length ?? 0;
    const line = drawDialogue(state, key, pool) ?? '“你来得正好，请进来说话。”';
    const stage = LOCATION_DIALOGUE[location.replace('loc_', '')];
    const setting = stage?.[(currentTurn(state) + seen) % stage.length];
    const dialogue = line.replaceAll('{sub}', sub || '此处').replaceAll('{pc}', state.pc.name);
    return setting ? setting + '\n' + dialogue : dialogue;
  }

  // --- 舆图地点动态偶遇 ---
  function tryGroupEncounter(location: string, sub?: number, alreadyPaid = false) {
    const key = `gathering:${location}:${sub ?? 'all'}`;
    if (actionOnCooldown(state, key)) return false;
    const story = groupStoryAt(state, location, sub);
    lockAction(state, key, 1);
    if (!story) {
      const vn=startGathering(state,location,sub,Math.random,false,alreadyPaid);
      if(!vn)return false;
      closeSheet();state.vn=vn;state.theaterOpen=true;return true;
    }
    witnessCourtIntent(state, location, sub);
    openPalaceStory(story);
    return true;
  }

  function triggerDynamicLocEncounter(loc: MapLocation, sub?: MapSubLocation | null, preferredId?: string, visited = false) {
    if(loc.zone==='outer'&&!hasSafeOuterPass(state).ok) {
      openSheet('palace_exit',{targetLocId:loc.id,returnToMap:true,subIndex:sub?loc.subs.indexOf(sub):undefined});
      return;
    }
    const subName = sub ? sub.name : loc.name;
    const subIndex = sub ? loc.subs.indexOf(sub) : undefined;
    if (!visited && (discoverHiddenEnding(loc.id) || tryGroupEncounter(loc.id, subIndex, true) || exploreCourt(loc.id, subIndex))) return;
    const present = state.npcs.filter((npc) => {
      if (npc.id === preferredId) return !state.court.actors[npc.id] || isActiveConsort(state, npc, true);
      const actor = state.court.actors[npc.id];
      const here = actor ? isActiveConsort(state, npc, true) &&
        (state.court.schedule.some((intent) => intent.actor === npc.id && intent.location === loc.id &&
          (subIndex === undefined || intent.sub === subIndex) && intent.turn === currentTurn(state) && intent.status !== 'stopped') ||
          npc.id.startsWith('court_consort_') && loc.id === 'loc_concubines' && subIndex === undefined) : npc.loc === loc.id;
      return here && npc.id !== 'maid_qingdai' &&
        (npc.id !== 'queen' || state.queenState.holderNpcId === 'queen' || state.court.actors.queen?.profile.rankIdx < 7);
    });
    let candidates = present.filter((n) => !(state.recentEncounterKeys || []).includes(n.id));
    if (!candidates.length) candidates = present;

    if (!candidates.length) {
      applyPcFx({ mood: 1 });
      sfx('click');
      showToast(courtAmbient(state,loc.id) ?? `你在「${subName}」探访一番，未遇熟人。`);
      return;
    }

    const npc = present.find((entry) => entry.id === preferredId) ?? candidates[Math.floor(Math.random() * candidates.length)];
    state.recentEncounterKeys = [npc.id, ...(state.recentEncounterKeys || [])].slice(0, 4);
    const wasLocked = !npc.unlocked;
    if (wasLocked) npc.unlocked = true;
    if (npc.id === 'emperor') {
      const vn = startLifeEpisode(state, npc.id, true);
      if (vn) { closeSheet(); state.vn = vn; state.theaterOpen = true; return; }
      closeSheet();
      state.vn = { bgKey: loc.bg, location: '回廊遇驾', beatIdx: 0, done: false, choices: [],
        beats: [{ speaker: state.emp.name, sprite: 'emperor', text: nextNpcLine(npc, subName, loc.id) }] };
      state.theaterOpen = true;
      return;
    }
    const spoken = nextNpcLine(npc, subName, loc.id);
    const actText = npc.activity || '缓步而行';
    const disposition = socialMood(npc);

    const choices: EncounterChoice[] = disposition === 'feud' || disposition === 'guarded'
      ? [
          { label: '以退为进，笑里藏刀试探虚实（心计提升 · 敌意-40）', fx: { cunning: 4 }, npcDelta: { hostility: -4 }, msg: `你言语机敏化解了与${npc.name}的针锋相对` },
          { label: '针锋相对，当众立威不落下风（威望提升 · 敌意+60）', fx: { prestige: 5, ruthless: 2 }, npcDelta: { hostility: 6 }, msg: `你在${subName}气势压过${npc.name}，旁人暗暗侧目` },
          { label: '借故退步，暗中记下随行宫人动向（破绽-3 · 心计提升）', fx: { maskCrack: -3, cunning: 3 }, msg: `你悄然记下了${npc.name}在${subName}的行踪细节` }
        ]
      : disposition === 'trusted' ? [
          { label: '请对方屏退左右，私下相谈', fx: { mood: 3 }, npcDelta: { bond: 2 }, msg: '你们各留下一句只说给对方听的话。' },
          { label: '提起此前一起办过的事', fx: { prestige: 1 }, npcDelta: { hostility: -3 }, msg: '这份旧日的人情又被提起。' }
        ] : [
          { label: '就眼前的事叙话' , fx: { mood: 2 }, npcDelta: { bond: 3 }, msg: `与${npc.name}在${subName}叙了会儿话。` },
          { label: '不动声色打探宫中暗流（心计提升 · 好感提升）', fx: { cunning: 4 }, npcDelta: { bond: 3 }, msg: `从${npc.name}口中探得些许紧要风声` },
          { label: '借景赠诗/展示才艺留佳印象（才艺提升 · 容貌提升）', fx: { talent: 3, beauty: 2 }, npcDelta: { bond: 5 }, msg: `${npc.name}对你气韵才情颇为赞赏` }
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
    if (ch && npc && canSocializeWithNpc(state, npc)) {
      const key = `encounter:${npc.id}`;
      if (actionOnCooldown(state, key)) {
        showToast('近三旬已与此人见过，这次只略作寒暄。');
        activeEncounter.value = null;
        closeSheet();
        return;
      }
      lockAction(state, key, 3);
      applyPcFx(ch.fx);
      if (ch.npcDelta) {
        if (ch.npcDelta.bond) npc.bond = Math.max(0, Math.min(1000, (npc.bond ?? 400) + ch.npcDelta.bond * 4));
        if (ch.npcDelta.hostility) {
          npc.hostility = Math.max(0, Math.min(1000, (npc.hostility ?? 0) + ch.npcDelta.hostility * 10));
        }
      }
      sfx('reward');
      showToast(ch.msg);
    }
    activeEncounter.value = null;
    closeSheet();
  }

  function selectMapZone(zone: 'inner' | 'outer') {
    if (zone === 'outer' && !hasSafeOuterPass(state).ok) {
      openSheet('palace_exit', { targetLocId: 'loc_blackmarket', returnToMap: true, mapOverview: true });
      return false;
    }
    state.outerPass.outside=zone==='outer';
    state.mapZone = zone; state.mapLevel = 1; state.selectedSubIdx = null;
    state.selectedLocId = MAP_LOCATIONS.find(l => l.zone === zone)?.id || 'loc_home';
    return true;
  }

  function completeOuterPass(id: ExitMethod) {
    if (activeSheet.value?.name !== 'palace_exit') return;
    const props = { ...activeSheet.value.props };
    const result = requestExit(state, id);
    showToast(result.message);
    if (!result.ok) return;
    state.outerPass.outside=true;
    const location = MAP_LOCATIONS.find(l => l.id === props.targetLocId && l.zone === 'outer') ||
      MAP_LOCATIONS.find(l => l.id === 'loc_blackmarket')!;
    closeSheet();
    if (props.returnToMap) {
      state.tab = 'map'; state.mapZone = 'outer'; state.selectedLocId = location.id;
      state.mapLevel = props.mapOverview ? 1 : 2; state.selectedSubIdx = props.subIndex ?? null;
      syncBgForTab('map');
      if(props.resumeLegacy) visitLegacy(props.resumeLegacy);
    } else {
      const allowed = ['casino','brothel','court_market','outer_quarter'] as const;
      const resume = allowed.find(name => name === props.resumeSheet) || 'outer_quarter';
      openSheet(resume, { ...props.resumeProps, locId: location.id, passReason: result.message });
    }
  }

  function openOuterGateOrQuarter(locId: string, subName?: string, action?: MapSubLocation['action']) {
    const pass = hasSafeOuterPass(state);
    if (!pass.ok) {
      openSheet('palace_exit', { targetLocId: locId, resumeSheet: 'outer_quarter', resumeProps: { locId, subName, action } });
      return;
    }
    openSheet('outer_quarter', { locId, subName, action, passReason: pass.reason });
  }

  // --- 攻略线（9 人物 × 4 阶段独立剧场章节） & 结局 ---
  function relationshipChapter(npcId: string) {
    const npc = state.npcs.find((entry) => entry.id === npcId);
    return npc ? nextRelationshipChapter(state, npc) : undefined;
  }

  function openEmperorScene(id: string) {
    if (state.theaterOpen || !hasOpenAudience() || activeSheet.value?.name !== 'imperial_audience') return;
    const vn = openImperialScene(state, id);
    if (!vn) return;
    finishAudience(); state.vn = vn; state.theaterOpen = true;
  }

  function emperorChapterAvailable(): boolean {
    return !!relationshipChapter('emperor');
  }

  function npcConversation(npcId: string) {
    const npc = state.npcs.find((entry) => entry.id === npcId);
    if (!npc || !canSocializeWithNpc(state, npc) || state.crisis.active) return;
    const disposition = socialMood(npc);
    if (!startTimedAction(`relationship:${npcId}`, 3, 1, '近三旬已与此人叙过话。')) return;
    if (disposition === 'feud') {
      closeSheet();
      state.vn = {
        bgKey: 'submap_palace', location: '隔帘来话', npcId,
        beats: [{ speaker: npc.name, sprite: npc.sprite, text: nextNpcLine(npc, '', 'visit') }],
        beatIdx: 0, done: false, choices: [
          { label: '只说明来意，依礼告退', npcDelta: { id: npcId, hostility: -2 }, msg: '对方收起了方才准备作答的那句话。' },
          { label: '当面追问此前的过节', fx: { prestige: 1, suspicion: 3 }, npcDelta: { id: npcId, hostility: 5 }, msg: '帘外候着的人一字不漏地听了去。' }
        ]
      };
      state.theaterOpen = true;
      return;
    }
    const ease = state.pc.persId === 'pc_romantic' && npc.bond < 700 ? 1 : 0;
    npc.bond = Math.min(1000, npc.bond + (npc.hostility >= 350 ? 4 : npc.bond >= 700 ? 9 : 18 + ease));
    const dialogue = nextNpcLine(npc, '', 'visit');
    closeSheet();
    state.vn = {
      bgKey: disposition === 'trusted' ? 'chamber' : disposition === 'guarded' ? 'submap_palace' : 'garden',
      location: disposition === 'trusted' ? '帘内叙旧' : disposition === 'guarded' ? '隔廊问话' : '廊下茶叙',
      beats: [{ speaker: npc.name, sprite: npc.sprite, text: dialogue }],
      beatIdx: 0, choices: [], done: false
    };
    state.theaterOpen = true;
  }

  function openPalaceStory(id: string) {
    if (state.theaterOpen || state.terminal) return;
    const story = PALACE_STORIES[id];
    if (!story) return;
    const audience = story.kind === 'audience';
    if (audience && (!hasOpenAudience() || activeSheet.value?.name !== 'imperial_audience')) return;
    if (story.kind !== 'group' && !availableStories(state, story.cast[0], story.kind).some((entry) => entry.id === id)) return;
    if (!startTimedAction('stories', 4, story.kind === 'personal' ? 1 : 0)) return;
    closeSheet();
    state.vn = makeStoryNode(state, id, 'start', audience);
    state.theaterOpen = true;
  }

  function speakWithRoyalCompanion(id: string) {
    const person = royalCompanion(state, id);
    if (!person || !startTimedAction(`royal-trust:${id}`, 6)) return;
    deepenTrust(state, id);
    person.bond = Math.min(1000, person.bond + (person.bond < 750 ? 22 : 14));
    speakWithSupportingCharacter(id);
  }

  function openSecret(id: string) {
    const vn = secretScene(state, id);
    if (!vn || state.theaterOpen || activeSheet.value?.name !== 'npc_detail' ||
      activeSheet.value.props.npcId !== id || !startTimedAction('relationship:' + id, 3)) return;
    closeSheet();
    state.vn = vn;
    state.theaterOpen = true;
  }

  function openRoyalInvitation(id: string) {
    if (state.theaterOpen || !ensureLife()) return;
    const invitation = royalInvitation(state, id);
    if (!invitation || !startTimedAction(`royal-trust:${id}`, 3)) return;
    const { stage, person } = invitation;
    const scene = royalScenes[stage - 1];
    closeSheet();
    state.vn = {
      bgKey: 'garden', location: scene.title, royalVow: { id, stage },
      beats: [{ speaker: person.name, sprite: person.sprite, text: scene.line }], beatIdx: 0, done: false,
      choices: scene.labels.map((label) => ({ label, msg: '' }))
    };
    state.theaterOpen = true;
  }

  function showGoodwill(id: string) {
    const npc = state.npcs.find((entry) => entry.id === id);
    if (!npc || !canSocializeWithNpc(state, npc) || state.crisis.active) return;
    const action = goodwillAction(npc,state);
    if (!action || state.pc[action.skill] < action.min) return showToast('对方眼下尚未开口邀你合办此事。');
    if (!startTimedAction(`npc-goodwill:${id}`, 6)) return;
    npc.bond = Math.min(1000, npc.bond + 16);
    deepenTrust(state, id);
    showToast(npc.name + '领了你这份心意。');
  }

  function offerNpcFavor(id: string) {
    const npc = state.npcs.find((entry) => entry.id === id);
    if (!npc || !canOfferNpcFavor(state, npc)) return showToast('须有旧交与共事的信任，对方才肯作保。');
    if (npc.allied || !startTimedAction(`npc-alliance:${id}`, 9)) return;
    npc.allied = true;
    addChronicle(state, npc.name + '答应日后遇事相互照应。', '同心作保');
    showToast(npc.name + '愿与你照应。');
  }

  function openLifeEpisode(id: string) {
    if (!ensureLife() || state.theaterOpen) return;
    if (id === 'emperor' && !hasOpenAudience()) return;
    const vn = startLifeEpisode(state, id);
    if (!vn) return;
    if (id === 'emperor') finishAudience();
    closeSheet(); state.vn = vn; state.theaterOpen = true;
  }

  function speakWithSupportingCharacter(id: string) {
    if([...state.npcs,...state.courtOfficials,...state.palaceServants,...state.servants,...state.children,...state.otherHeirs].some(p=>p.id===id&&p.deceased))return;
    const npc = state.npcs.find((entry) => entry.id === id && entry.unlocked && entry.id.startsWith('court_consort_'));
    const official = state.courtOfficials.find((entry) => entry.id === id);
    const servant = [...state.palaceServants, ...state.servants, ...RECRUITABLE_SERVANTS].find((entry) => entry.id === id);
    const heir = state.otherHeirs.find((entry) => entry.id === id) ?? state.children.find((entry) => entry.id === id);
    const other = state.subordinates.find((entry) => entry.id === id);
    const candidate = state.courtCandidates.find((entry) => entry.id === id);
    const doctors: Record<string, string> = { doctor_zhang: '张院正', doctor_lin: '林太医', doctor_chen: '陈药童' };
    const person = npc ?? official ?? servant ?? heir ?? other;
    const speaker = person?.name ?? candidate?.name ?? doctors[id];
    if (!speaker || !ensureLife() || state.theaterOpen || (candidate && !isCourtDraftActive(state))) return;
    const lines = id === 's1' ? CHARACTER_LINES.maid_qingdai : supportingDialogue(id, !!heir);
    if (!lines.length) return;
    const line = drawLifeLine(state, id, !!heir) ?? drawDialogue(state, id, lines);
    if (!line) return;
    const inner = ensurePalaceLife(state).people[canonicalPerson(state, id)];
    if (inner) inner.met = true;
    const sprite = (person && 'sprite' in person ? person.sprite : undefined) ?? candidate?.look ?? (heir?.gender === 'female' ? 'child_girl' : heir ? 'child_boy' : 'wen');
    closeSheet();
    state.vn = {
      bgKey: official ? 'palace_hall' : doctors[id] ? 'hospital' : 'submap_palace',
      location: speaker + ' · 叙话', beats: [{ speaker, sprite, text: line }],
      beatIdx: 0, choices: [], done: false
    };
    state.theaterOpen = true;
  }

  function treatPoisonAtHospital() {
    if (!state.playerPoison || state.tab !== 'room' || state.activeRoom !== 'hospital') return;
    const cost = state.playerPoison.stage >= 3 ? 85 : 40;
    if (state.pc.silver < cost) return showToast(`诊治须备 ${cost} 两，可在行囊中查看解药。`);
    if (!consumeAp(1)) return;
    state.pc.silver -= cost;
    treatPlayerPoison(state, true);
    showToast('太医确诊膳食有异。现已稳住病势。');
  }

  function useNpcBusiness(npcId: string) {
    const npc = state.npcs.find((entry) => entry.id === npcId);
    const business = NPC_BUSINESSES[npcId];
    if (!npc || !business || !canSocializeWithNpc(state, npc) || state.crisis.active) return;
    if (npc.bond < (business.bond ?? 0) || npc.hostility >= 450) return showToast('交情尚浅，对方暂不便相助。');
    if(npcId==='lu'){
      if(hasSafeOuterPass(state).ok)return showToast('本月通行已办妥，无须重复托付。');
      const block=exitRoutes(state).find(route=>route.id==='guard')!.block;
      if(block)return showToast(block);
    }
    const cost = npcId === 'rom_minister' ? 60 : npcId === 'rom_actor' ? 20 : 0;
    if (state.pc.silver < cost) return showToast(`须备银 ${cost} 两。`);
    const unknown = state.npcs.find((other) => other.id !== npcId && isActiveConsort(state, other) && !other.dirtHeld);
    if (npcId === 'rom_concubine' && !unknown) return showToast('最近没听见可核实的新消息。');
    if (npcId === 'rom_prince' && !state.estate.shops.some((shop) => shop.owned && shop.status !== 'closed')) {
      return showToast('名下暂无营业中的商号。');
    }
    if (!startTimedAction(`npc-business:${npcId}`, 6, 1, '此事近两个月已托付过。')) return;
    state.pc.silver -= cost;
    deepenTrust(state, npcId);
    npc.bond = Math.min(1000, npc.bond + 12);
    let message = business.label + '，对方已应下。';
    if (npcId === 'wen') {
      if (state.pregnancy.active && (!state.pregnancy.isAffair || state.pregnancy.empCoverOk)) {
        state.pregnancy.discovered = true;
        state.pregnancy.protected = true;
      }
      applyPcFx({ health: 5 });
    } else if (npcId === 'lu') {
      state.outerPass = { ...state.outerPass, grantedXunKey: getCurXunKey(state), grantedMonthKey: outerMonthKey(state), method: '陆统领安排当月护送，换月回宫', route:'guard', outside:false };
    } else if (npcId === 'rom_concubine' && unknown) {
      unknown.dirtHeld = true;
      message = `苏婉清悄悄递来「${unknown.name}」的一份把柄。`;
    } else if (npcId === 'rom_prince') {
      state.estate.auditRisk = Math.max(0, state.estate.auditRisk - 9);
    } else if (npcId === 'rom_minister') {
      applyPcFx({ popularity: 3 });
    } else if (npcId === 'rom_hostage') {
      const clue = state.court.current?.macro.find((event) => event.month >= state.month);
      const label = clue && MACRO_TEMPLATES[clue.template]?.label;
      message = label ? `赫连烬低声提醒，近日行市或受「${label}」影响。` : '边市近日暂无新风声。';
    } else if (npcId === 'rom_master') {
      applyPcFx({ maskCrack: -6, mood: 3 });
    } else if (npcId === 'rom_actor') {
      applyPcFx({ talent: 2, maskCrack: -3 });
    }
    showToast(message);
  }

  function romanceDate(npcId: string) {
    if (state.theaterOpen || state.terminal || state.pc.age < 18) return;
    const npc = state.npcs.find((entry) => entry.id === npcId);
    if (!npc) return;
    if (npcId === 'emperor' && activeSheet.value?.name === 'imperial_audience' && hasOpenAudience()) return openEmperorScene('chapter');
    if (npcId === 'emperor' && (activeSheet.value?.name !== 'imperial_audience' || !hasOpenAudience())) {
      return openSheet('yangxin_gate');
    }
    const chapter = relationshipChapter(npcId);
    if (!chapter) return showToast('眼下没有新的私下邀约。');
    if (npcId === 'emperor') finishAudience();
    else if (!startTimedAction(`relationship:${npcId}`, 3)) return;
    closeSheet();
    const empName = state.emp.name || '萧景琰';
    state.vn = {
      bgKey: chapter.bgKey,
      location: `${npc.name} · ${chapter.title}`,
      npcId,
      relationshipStage: chapter.stage,
      beats: chapter.beats.map((beat) => ({
        ...beat, speaker: beat.speaker.replaceAll('萧景琰', empName), text: beat.text.replaceAll('萧景琰', empName)
      })),
      choices: chapter.choices.map((choice, index) => ({
        label: choice.label.replace(/（触发私情暗线）/g, ''),
        fx: chapter.stage === 4 && index !== 0 ? undefined : Object.fromEntries(
          Object.entries(choice.fx ?? {}).map(([key, value]) => [key, Math.sign(value) * Math.ceil(Math.abs(value) / 2)])),
        npcDelta: npcId !== 'emperor' ? { id: npcId, bond: 2 } : null,
        affairIntimate: choice.affairIntimate && npcId !== 'emperor',
        msg: chapter.stage === 4 ? (index === 0 ? `你与${npc.name}定下了彼此的承诺。` : '你们把话留在今夜，仍可来日再谈。') : '这次叙话让你们更了解彼此。'
      })),
      beatIdx: 0, done: false
    };
    state.theaterOpen = true;
  }

  function triggerRomanceEnding(npcId: string, endId?: string) {
    const ending = relationshipEndings(state).find((entry) => entry.npcId === npcId && (!endId || entry.id === endId));
    if (ending) openEndingSettlement(ending.id, ending.note, true);
  }

  function showEndingCard(endId: string, epilogue: string) {
    const scene = endingPresentation(state, endId, epilogue);
    openSheet('ending_settlement', { endId, poem: scene.poem, epilogue, title: scene.title });
  }

  function playEndingTheater(endId: string, epilogue: string) {
    const scene = endingPresentation(state, endId, epilogue);
    state.vn = {
      location: scene.title, bgKey: scene.bg, event: 'ending', ending: { endId, epilogue: scene.finale },
      beats: scene.beats, beatIdx: 0, done: false,
      choices: [{ label: '合上终卷', msg: '' }]
    };
    state.theaterOpen = true;
  }

  function resumeTerminal() {
    const terminal = state.terminal;
    if (!terminal || state.vn?.event === 'ending') return;
    if (terminal.theaterSeen === false) playEndingTheater(terminal.endId, terminal.epilogue);
    else showEndingCard(terminal.endId, terminal.epilogue);
  }

  function settleDiscoveredEnding() {
    const card = activeSheet.value;
    const id = card?.props.endId;
    if (state.terminal || card?.name !== 'ending_settlement' || !id || !state.storyHistory[`ending:${id}`]) return;
    state.terminal = { endId: id, epilogue: card.props.epilogue, dead: false, theaterSeen: true };
    if (state.settings.autoSave) saveToSlot('auto', '本世结算', true);
  }

  function ensureLife() {
    if (state.terminal) {
      resumeTerminal();
      return false;
    }
    if (state.pc.health > 0) return true;
    const murdered = !!state.playerPoison;
    const natural=state.pc.age>=65 || (state.lifeCycle?.records.pc?.illness??0)>0;
    openEndingSettlement(murdered ? 'end_murder' : natural ? 'end_natural' : 'end_poison',
      murdered ? '翠微宫的症候出自暗害，太医院终究未能救回。' : '体质耗尽，本世落幕。', true);
    return false;
  }

  function discoverHiddenEnding(location: string) {
    if (!ensureLife() || state.theaterOpen) return false;
    const id = hiddenEndingAt(state, location);
    if (!id || state.storyHistory[`ending:${id}`]) return false;
    state.storyHistory[`ending:${id}`] = { result: 'discovered', turn: currentTurn(state) };
    openEndingSettlement(id);
    return true;
  }

  function openEndingSettlement(endId: string, customEpilogue = '', finish = false) {
    if (state.terminal) return resumeTerminal();
    if (state.vn?.event === 'ending') return;
    if (finish && endId === 'end_guardian' && !state.storyHistory.mandate) {
      const vn = regencyScene(state);
      if (!vn) return showToast('此时尚未具备顾命条件。');
      closeSheet();
      state.vn = vn;
      state.theaterOpen = true;
      return;
    }
    const restoredPower = endId === 'end_unveil' && state.storyHistory.mandate?.result === 'council' &&
      regencyScene(state, 'council')?.choices.length === 2;
    if (finish && endId && !restoredPower && !['end_execution', 'end_poison', 'end_murder', 'end_natural', 'end_cold_palace', 'end_prison_debt',
      'end_tunnel', 'end_emperor_female', 'end_dowager_regent'].includes(endId) &&
      !evaluateQualifiedEndings(state).some((entry) => entry.id === endId)) return showToast('此时尚未具备结局条件。');
    if (finish && ['end_guardian', 'end_unveil', 'end_two_courts', 'end_dowager_peace'].includes(endId)) state.pc.rankIdx = 8;
    const scene = endingPresentation(state, endId, customEpilogue);
    const dead = ['end_execution', 'end_poison', 'end_murder'].includes(endId) || state.pc.health <= 0;
    state.lastEndingId = endId;
    if (endId && !state.unlockedEndings.includes(endId)) state.unlockedEndings.push(endId);
    rememberRun(endId);
    recordDynastyHistory(state, endId || 'custom', scene.title);
    dynastyHistory.value = loadDynastyHistory();
    addChronicle(state, scene.poem + ' ' + scene.finale, '达成终局 · ' + scene.title);
    activeSheet.value = null;
    activeEdict.value = null;
    guideOpen.value = false;
    if (dead || finish) {
      state.terminal = { endId, epilogue: scene.finale, dead, theaterSeen: false };
      prologueOpen.value = false;
      if (state.settings.autoSave) saveToSlot('auto', dead ? '本世终局' : '本世结算', true);
    }
    playEndingTheater(endId, scene.finale);
    sfx(dead ? 'drama' : 'reward');
  }

  // --- 寝殿沉浸起居（四时加成 + 丰富随机文案）与三日危机破局 ---
  function performDailyAction(actionId: string, baseFx: FxRecord, actionName: string) {
    if (actionId === 'garden_herb' && !canUseHerbGarden(state)) {
      return showToast('晋升至贵人后才可在寝宫药圃采药。');
    }
    if (!startTimedAction(`daily:${actionId}`, 1, 1, '本旬已做过这项起居。')) return;
    const pool = DAILY_FLAVOR_LOGS[actionId] || [];
    const pick = pool.length ? pool[Math.floor(Math.random() * pool.length)] : null;
    const mergedFx: FxRecord = { ...baseFx };
    const extraTags: string[] = [];

    if (pick?.bonusFx) {
      Object.entries(pick.bonusFx).forEach(([k, v]) => {
        if (typeof v === 'number') (mergedFx as Record<string, number>)[k] = ((mergedFx as Record<string, number>)[k] || 0) + v;
      });
      if (pick.bonusHint) extraTags.push(pick.bonusHint);
    }

    // 十二月令应景微加成
    const m = state.month;
    if (m === 2 && actionId === 'mirror') {
      mergedFx.beauty = (mergedFx.beauty ?? 0) + 1;
      extraTags.push('杏月春衫（容貌提升）');
    } else if (m === 4 && actionId === 'garden_herb') {
      mergedFx.silver = (mergedFx.silver || 0) + 15;
      extraTags.push('槐月百草（银两+15）');
    } else if (m === 6 && actionId === 'incense') {
      mergedFx.mood = (mergedFx.mood ?? 0) + 2;
      extraTags.push('荷月避暑（心境+20）');
    } else if (m === 7 && actionId === 'study') {
      mergedFx.talent = (mergedFx.talent ?? 0) + 1;
      extraTags.push('巧月雅集（才艺提升）');
    } else if (m === 11 && actionId === 'study') {
      mergedFx.cunning = (mergedFx.cunning ?? 0) + 1;
      extraTags.push('冬月围炉（心计提升）');
    }

    sfx('reward');
    applyPcFx(mergedFx);
    const narrative = pick ? pick.text : `在翠微宫完成「${actionName}」`;
    if (actionId === 'incense' && !actionOnCooldown(state, 'maid-dialogue')) {
      const maid = state.npcs.find((npc) => npc.id === 'maid_qingdai');
      if (maid) {
        lockAction(state, 'maid-dialogue', 1);
        showToast(maid.name + ' ' + nextNpcLine(maid, '', 'visit'));
      }
    }
    showToast(extraTags.length ? `${narrative} 【${extraTags.join(' · ')}】` : narrative);
  }

  function runCrisisAction(kind: CrisisActionKind) {
    const res = runResolveCrisisAction(state, kind);
    sfx(res.sfx);
    showToast(res.message);
    if (res.resolved && activeSheet.value?.name === 'crisis_battle') {
      closeSheet();
    }
  }

  function launchSecondGen(childId: string, mode: 'pc_dowager' | 'deduced' = 'pc_dowager') {
    const ded = deduceNextDynasty(state);
    const useDeduced = Boolean(state.terminal?.dead) || mode === 'deduced' || childId === 'deduced' || !ded.canPcBeDowager;
    recordDynastyHistory(
      state,
      state.lastEndingId || 'custom',
      useDeduced ? `王朝更迭 · ${ded.deducedPrince.name}登基` : `王朝传承 · 晋尊${state.pc.name[0]}太后`
    );
    dynastyHistory.value = loadDynastyHistory();
    const aiEnabled = state.court.aiEnabled;
    state.terminal = null;
    pendingGeneration = null;
    const res = runLaunchSecondGen(state, childId, useDeduced ? 'deduced' : mode);
    initCourt(state, aiEnabled, undefined, true);
    closeSheet();
    syncBgForTab('chamber');
    if (aiEnabled) {
      prologueOpen.value = true;
      generateCourt(state.year, true);
    } else {
      runCourtTurn(state);
    }
    sfx('reward');
    showToast(res.toast);
  }

  function restartFreshGame() {
    pendingGeneration = null;
    activeSheet.value = null;
    startSetup();
    showToast('已返回创角界面，可重新定制全新一周目人生！');
  }

  function resetTransientStory() {
    monthTarget.value=null;
    prologueOpen.value = false;
    guideOpen.value = false;
    activeEdict.value = null;
    activeFixedEvent.value = null;
    activeSpecialEvent.value = null;
    activeTyrantEvent.value = null;
    activeEncounter.value = null;
    state.theaterOpen = false;
    state.vn = null;
  }

  // --- 道具使用与采买 ---
  function useOrBuyItem(itemId: string, buyMode = false) {
    const it = state.items.find((x) => x.id === itemId);
    if (!it) return;
    if (!ensureLife()) return;
    if(state.crisis.active)return showToast('待审期间不能另购道具或临时改换案情条件，请在庭审中递呈现有筹码。');
    const passageTool=['intel_disguise_pass','intel_makeup_kit','rare_map_escape'].includes(it.id);
    if (buyMode) {
      if(passageTool&&it.qty>0)return showToast('此物可重复使用，无须重复采买。');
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
    if(passageTool){
      openSheet('palace_exit',{targetLocId:'loc_blackmarket',returnToMap:true,mapOverview:true});
      showToast('此物在宫门办理出宫时使用，验放不消耗道具。');
      return;
    }
    if (it.id === 'incense_allure') {
      if (state.consort.incenseBoost || !matchesEmperor(state) || state.pc.rankIdx >= 8) {
        return showToast('此时再点合欢香无益。');
      }
      it.qty--;
      state.consort.incenseBoost = true;
      return showToast('合欢香已备妥，若下旬圣上召幸，你的绿头牌更有机会被选中。');
    }
    if (it.id === 'med_avoid_soup' && state.consort.avoidConceive) return showToast('本月已服避子汤。');
    const hiddenNpc = it.id === 'intel_rumor_pack'
      ? state.npcs.find((npc) => isActiveConsort(state, npc) && !npc.dirtHeld) : undefined;
    if (it.id === 'intel_rumor_pack' && !hiddenNpc) return showToast('已无新的妃嫔把柄可揭晓。');
    const boostsCourtStats = ['favor', 'prestige', 'military', 'family', 'popularity'].some(
      (key) => (it.fx[key as keyof FxRecord] ?? 0) > 0);
    if (boostsCourtStats && !startTimedAction('court-item', 3, 0, '近三旬已用过能抬升朝局数值的道具。')) return;
    it.qty--;
    if (state.playerPoison && ['anti_basic', 'anti_universal'].includes(it.id)) {
      treatPlayerPoison(state, it.id === 'anti_universal');
      applyPcFx(it.fx);
      if (it.id === 'anti_universal' && state.pregnancy.active && state.pregnancy.poisoned) state.pregnancy.poisoned = null;
      showToast(state.playerPoison ? '服药后症状稍缓，仍须再诊。' : '药效已起，身上的暗毒平息了。');
      return;
    }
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
    } else if (hiddenNpc) {
      hiddenNpc.dirtHeld = true;
      showToast(`研读秘闻录！揭晓了「${hiddenNpc.name}」的隐秘把柄！`);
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

  function handleUpgradeShop(shopId: string) {
    const res = upgradeShop(state, shopId);
    sfx(res.ok ? 'reward' : 'warn');
    showToast(res.message);
  }

  function handleAssignShopManager(shopId: string, servantId: string) {
    const res = assignShopManager(state, shopId, servantId);
    sfx(res.ok ? 'click' : 'warn');
    showToast(res.message);
  }

  function handleInjectMarketRumor(asset: string, direction: 'bull' | 'bear') {
    if (!ensureLife()) return;
    const res = injectMarketRumor(state, asset, direction);
    sfx(res.ok ? 'drama' : 'warn');
    showToast(res.message);
  }

  function handleToggleRetainer(id: RetainerId) {
    if (!ensureLife()) return;
    const res = toggleRetainer(state, id);
    sfx(res.ok ? 'reward' : 'warn');
    showToast(res.message);
  }

  function handleInvestOfficial(officialId: string, action: 'merit' | 'scandal' | 'reinstate') {
    if (!ensureLife()) return;
    const res = investOfficial(state, officialId, action);
    sfx(res.ok ? 'reward' : 'warn');
    showToast(res.message);
  }

  function handleGoldNurtureHeir(childId: string, kind: 'scholar' | 'martial' | 'academy' | 'dowry') {
    if (!ensureLife()) return;
    const res = goldNurtureHeir(state, childId, kind);
    sfx(res.ok ? 'reward' : 'warn');
    showToast(res.message);
  }

  function handleHireFolkDoctor() {
    if (!ensureLife()) return;
    const res = hireFolkDoctor(state);
    sfx(res.ok ? 'reward' : 'warn');
    showToast(res.message);
  }

  function handleBuyAmnestyPass() {
    if (!ensureLife()) return;
    const res = buyAmnestyPass(state);
    sfx(res.ok ? 'reward' : 'warn');
    showToast(res.message);
  }

  function handleDonateDisasterRelief(tier: 500 | 2000 | 5000 | 10000) {
    if (!ensureLife()) return;
    const res = donateDisasterRelief(state, tier);
    sfx(res.ok ? 'reward' : 'warn');
    showToast(res.message);
  }

  function handleBuildMeritHall(kind: 'sutra' | 'temple') {
    if (!ensureLife()) return;
    const res = buildMeritHall(state, kind);
    sfx(res.ok ? 'reward' : 'warn');
    showToast(res.message);
  }

  function handleBorrowLoan() {
    if (activeSheet.value?.name !== 'casino' || !hasSafeOuterPass(state).ok) return;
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
    if (activeSheet.value?.name !== 'casino' || !hasSafeOuterPass(state).ok) return;
    if (!Number.isSafeInteger(bet) || bet <= 0 || state.pc.silver < bet) return showToast('筹码不足。');
    if (!startTimedAction('casino', 1, 1, '本旬已在赌坊下注。')) return;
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
    const sheet = activeSheet.value;
    if (sheet?.name !== 'empress_selection') return;
    const block = empressSelectionBlock(state);
    if (block) return showToast(block);
    if (kind === 'dowager' && !dowagerAlive(state)) return showToast('本朝无在世太后，无法请领懿旨。');
    if (kind === 'court' && !hasCourtAlly(state)) return showToast('须有交情达到 650 的朝臣保举。');
    const used: string[] = sheet.props.usedBoosts || [];
    if (used.includes(kind)) return showToast('本次立后大议已请过这方保举。');
    const cost = kind === 'court' ? 100 : 120;
    const pts = kind === 'court' ? 16 : 18;
    if (state.pc.silver < cost) {
      sfx('warn');
      return showToast(`现银不足 ${cost} 两`);
    }
    state.pc.silver -= cost;
    sfx('reward');
    const prevExtra = sheet.props.extraPts || 0;
    openSheet('empress_selection', {
      bonusNote: kind === 'court' ? '已获前朝暗盟联名保举（+16筹）' : '已得慈宁宫太后懿旨力挺（+18筹）',
      extraPts: prevExtra + pts,
      usedBoosts: [...used, kind]
    });
  }

  function handleSettleEmpress() {
    const sheet = activeSheet.value;
    if (sheet?.name !== 'empress_selection') return;
    const res = settleEmpressSelection(state, sheet.props.extraPts || 0);
    closeSheet();
    if (res.edict) openEdict(res.edict);
    else showToast(res.toast);
  }

  // --- 制药与蛰伏 ---
  function craftRecipe(id: string, cost: number) {
    if (!ensureLife() || state.crisis.active) return;
    const recipe=CRAFT_RECIPES.find(r=>r.id===id);
    if (!recipe) return;
    cost=recipe.cost;
    if (actionOnCooldown(state,'craft-medicine')) return showToast('本旬已开炉，须待下旬药材备齐。');
    if (state.ap<1) return showToast('制药需要一行动点。');
    if (state.pc.silver < cost) {
      sfx('warn');
      return showToast('药材银两不足');
    }
    const it = state.items.find((x) => x.id === id);
    if (!it) return;
    state.pc.silver -= cost;
    state.ap--;lockAction(state,'craft-medicine',1);
    it.qty++;
    sfx('reward');
    showToast(`炼制成功！获得「${it.name}」×1（消耗 ${cost} 两）`);
  }

  function fastForwardMonths(months: number) {
    monthTarget.value=null;
    if (!ensureLife()) return;
    closeSheet();
    if (state.playerPoison) return showToast('病因未明，请先到太医院验看。');
    const oldHealth = state.pc.health;
    let passed = 0;
    for (let i = 0; i < months * 3; i++) {
      const before = state.month;
      advanceXun();
      if (state.month !== before) passed++;
      if (state.terminal || state.crisis.active || state.theaterOpen || state.playerPoison || activeSheet.value || activeEdict.value) break;
    }
    if (ensureLife() && passed > 0) {
      applyPcFx({ health: Math.min(20, passed * 3, (1000 - oldHealth) / 10), mood: Math.min(20, passed * 3) });
      showToast('蛰伏期间各宫照常运转，已休养 ' + passed + ' 个月。');
    }
  }

  watch(() => [state.ap, state.xun, state.month, state.year, state.theaterOpen, state.crisis.active,
    state.terminal, activeSheet.value, activeEdict.value, prologueOpen.value, guideOpen.value, state.tab], () => {
      if(!inPlay()){monthTarget.value=null;return;}
      settleActionTime();
    }, {flush:'post'});

  return {
    state,
    genesisStatus,
    dowagerAlive: computed(() => dowagerAlive(state)),
    worldText: (text: string) => worldText(state,text),
    lifeCount: computed(() => lifeBadge(state)),
    openPalaceAffairs: (tab = 'petitions', person = '') => {
      tickPalaceLife(state);
      openSheet('palace_affairs', { tab, person: canonicalPerson(state, person) });
    },
    beginPalaceBanquet: () => {
      if (state.life.banquet?.status === 'playing') {
        const vn = banquetScene(state); if (vn) { closeSheet(); state.vn = vn; state.theaterOpen = true; } return;
      }
      const message = startBanquet(state);
      if (message) return showToast(message);
      const vn = banquetScene(state);
      if (!vn) return;
      closeSheet(); state.vn = vn; state.theaterOpen = true;
    },
    readPalacePetition: (id: string) => {
      tickPalaceLife(state, false);
      const p = state.life.petitions.find(p => p.id === id);
      if (!p || state.terminal || state.crisis.active) return;
      const n = state.npcs.find(n => n.id === p.actor) ?? state.courtOfficials.find(n => n.id === p.actor);
      const title = petitions[p.template as PetitionTemplate].title;
      closeSheet();
      state.vn = { event: 'palace_petition', eventId: id, bgKey: 'palace_hall', location: title, beatIdx: 0, done: false,
        branch: { id, node: p.status === 'offered' ? 'offer' : 'read' },
        beats: [{ speaker: n?.name ?? '来信', sprite: n?.sprite ?? state.pc.lookId, text: p.text }],
        choices: (p.status === 'offered' ? ['应下此事，按期回话', '先谈事成之后的回报 · 1行动', '据实婉拒，不轻许诺'] : ['收好来信，安排此事']).map(label => ({ label, msg: '' })) };
      state.theaterOpen = true;
    },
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
    setupAiEnabled,
    returnFromTerminal,
    exploreCourt,
    resolveCourtCounter,
    useEvidence,
    respondCourtEvent,
    courtTrade,
    collection,
    openSecret,
    secretLabel: (id: string) => secretInvitation(state, id)?.scene[0],
    savesMap,
    dynastyHistory,
    creationPresets,
    isPcMode,
    isInGameChrome,
    currentRank,
    currentMask,
    emperorSprite,
    resolveSprite,
    estimatedMonthlyIncome,
    sfx,
    showToast,
    floatMsg,
    applyPcFx,
    startTimedAction,
    tryImperialAudience,
    bribeImperialOffice,
    moveTabletFrontRow,
    inquireEmperorSpot,
    attemptPublicEncounter,
    requestDowagerFavor,
    joinPatronBanquet,
    isNewbieGracePeriod: () => isNewbieGracePeriod(state),
    isFirstConsortPending: () => isFirstConsortPending(state),
    tabletBribeCost: () => tabletBribeCost(state),
    frontRowTabletBlock: () => frontRowTabletBlock(state),
    isEmperorPublicHintActive: () => isEmperorPublicHintActive(state),
    getEmperorPublicSpot: () => getEmperorPublicLoc(state),
    calcPublicEncounterRate: (locId: string) => calcPublicEncounterRate(state, locId),
    publicEncounterBlock: (locId: string) => publicEncounterBlock(state, locId),
    findPublicEncounterRival: (locId: string) => findPublicEncounterRival(state, locId),
    dowagerRecommendBlock: () => dowagerRecommendBlock(state),
    isEligiblePatronConsort: (npc: NpcState) => isEligiblePatronConsort(state, npc),
    patronBanquetBlock: (npcId: string, stealSpotlight = false) => patronBanquetBlock(state, npcId, stealSpotlight),
    replyToEmperor,
    reportConsortToEmperor,
    recommendPersonToEmperor,
    recommendAtCourtBlock: () => recommendAtCourtBlock(state),
    audienceReplyOptions: () => getAudienceReplyOptions(state),
    attendEmperor,
    emperorChapterAvailable,
    openEmperorScene,
    emperorBondHint: () => emperorBondHint(state),
    imperialContext: () => imperialContext(state),
    imperialSceneOptions: () => imperialSceneOptions(state),
    audienceDialogue,
    relationshipChapter,
    availableStories: (id: string, kind: 'personal' | 'audience') => availableStories(state, id, kind),
    openPalaceStory,
    openLifeEpisode,
    lifeEpisode: (id: string) => nextLifeEpisode(state, id)?.scene.title,
    startPoetry: (difficulty: 'salon' | 'imperial' | 'rare') => startContest(state, difficulty),
    answerPoetry: (index: number | string) => answerContest(state, index),
    poetryHint: () => contestHint(state),
    offerNpcFavor,
    showGoodwill,
    speakWithSupportingCharacter,
    canPrivatelyMeetRoyal: (id: string) => !!royalCompanion(state, id),
    hasRoyalInvitation: (id: string) => !!royalInvitation(state, id),
    speakWithRoyalCompanion,
    openRoyalInvitation,
    treatPoisonAtHospital,
    npcConversation,
    useNpcBusiness,
    applyThemeAndLayoutDom,
    updateSettings,
    toggleBgm,
    toggleLayoutMode,
    updateBg,
    setTab,
    startSetup,
    openSettings,
    returnFromSettings,
    exitGame,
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
    requestNextMonth,
    startNextMonth,
    monthActionsLeft,
    canTriggerTheater,
    triggerTheater,
    chooseTheaterOption,
    closeTheater,
    triggerDynamicLocEncounter,
    tryGroupEncounter,
    resolveEncounterChoice,
    openOuterGateOrQuarter,
    selectMapZone,
    welcomeHomeVisit,
    openPrivate,
    privateBlock:(id:string)=>intimacyBlock(state,id),
    encounterOfficial,
    officialFlirtBlock:(id:string)=>officialFlirtBlock(state,id),
    flirtOfficial:(id:string)=>showToast(flirtOfficial(state,id)),
    officialInvitation:(id:string)=>!!officialInvitation(state,id),
    officialTemper:(id:string)=>officialTemper(state,id),
    openOfficialChapter,
    patients:()=>medicalPatients(state),
    treatIllness:(id:string)=>showToast(treatIllness(state,id)),
    beginMortalPlan:()=>showToast(beginMortalPlan(state)),
    mortalPlanBlock:()=>mortalPlanBlock(state),
    answerMortalPlot:(action:'record'|'backer'|'advance'|'abandon'|'escape')=>showToast(answerMortalPlot(state,action)),
    completeOuterPass,
    outerRoutes: () => exitRoutes(state),
    romanceDate,
    triggerRomanceEnding,
    openEndingSettlement,
    visitLegacy,
    discoverHiddenEnding,
    settleDiscoveredEnding,
    performDailyAction,
    runCrisisAction,
    advanceCrisisDay,
    launchSecondGen,
    restartFreshGame,
    useOrBuyItem,
    settleEstate,
    handleBuyOrReopenShop,
    handleUpgradeShop,
    handleAssignShopManager,
    handleInjectMarketRumor,
    handleToggleRetainer,
    handleInvestOfficial,
    handleGoldNurtureHeir,
    handleHireFolkDoctor,
    handleBuyAmnestyPass,
    handleDonateDisasterRelief,
    handleBuildMeritHall,
    canShortMarket: () => canShortMarket(state),
    hasBankLv3: () => hasBankLv3(state),
    shopUpgradeCost,
    SHOP_TIER_NAMES,
    SHOP_LV3_PASSIVES,
    RETAINER_DEFS,
    HIRED_BLADES,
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
    getMonthSeason: () => getMonthSeason(state.month),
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
    currentTurn: () => currentTurn(state),
    getPrincessMarriageFx,
    getEventVisualMeta,
    evaluateQualifiedEndings: () => evaluateQualifiedEndings(state),
    deduceNextDynasty: () => deduceNextDynasty(state),
    addChronicle: (detail: string, title = '宫廷纪事') => addChronicle(state, detail, title),
    ensureWorldRosters: () => ensureWorldRosters(state),
    ensureImperialPolitics: () => ensureImperialPolitics(state),
    craftRecipes: CRAFT_RECIPES,
    currentTrend: computed(() => getTrendConfig(state.capitalTrend?.id)),
    isMaskTrendMatch: computed(() => isMaskMatchingTrend(state)),
    clanOverheated: computed(() => (state.pc.family || 0) >= 650),
    getSmearCost: () => getSmearCost(state),
    getPraiseCost: () => getPraiseCost(state),
    openTourActivity: () => {
      const tour = state.imperialTour;
      if (!tour?.active || tour.role === 'pending') return showToast('当前未处于行宫或秋狝期间。');
      if (!tour.miniGameDone) {
        sfx('click');
        openSheet(tour.role === 'accompany' ? 'mini_archery' : 'mini_stealth');
        return;
      }
      if (!tour.plotDone) {
        const vn = buildTourDramaTheater(state);
        if (vn) {
          state.vn = vn;
          state.theaterOpen = true;
          sfx('drama');
          return;
        }
      }
      showToast('本次行宫要事皆已办妥，静待下月圣驾回宫清算即可。');
    },
    finishArcheryMiniGame: (score: number, bullseyes: number) => {
      const msg = settleArcheryMiniGame(state, score, bullseyes);
      closeSheet();
      sfx('reward');
      showToast(msg);
    },
    finishStealthMiniGame: (mode: 'dirt' | 'plant', targetId: string, success: boolean) => {
      const msg = settleStealthMiniGame(state, mode, targetId, success);
      closeSheet();
      sfx(success ? 'reward' : 'warn');
      showToast(msg);
    },
    openAlchemyMiniGame: (recipeId: string) => {
      if (!ensureLife() || state.crisis.active) return;
      const recipe = CRAFT_RECIPES.find((r) => r.id === recipeId);
      if (!recipe) return;
      if (actionOnCooldown(state, 'craft-medicine')) return showToast('本旬已开炉，须待下旬药材备齐。');
      if (state.ap < 1) return showToast('开炉控火需要 1 行动点。');
      if (state.pc.silver < recipe.cost) {
        sfx('warn');
        return showToast(`药材银两不足（需 ${recipe.cost} 两）`);
      }
      sfx('click');
      openSheet('mini_alchemy', { recipeId: recipe.id, cost: recipe.cost });
    },
    finishAlchemyMiniGame: (recipeId: string, cost: number, grade: 'perfect' | 'normal' | 'boom') => {
      if (state.ap > 0) state.ap--;
      lockAction(state, 'craft-medicine', 1);
      const msg = settleAlchemyMiniGame(state, recipeId, cost, grade);
      closeSheet();
      sfx(grade === 'boom' ? 'warn' : 'reward');
      showToast(msg);
    },
    runSmear: (targetId: string) => {
      const res = runSmearCampaign(state, targetId);
      sfx(res.sfx);
      showToast(res.message);
      if (res.triggerImpeachNpcId) {
        state.vn = buildImpeachTheater(state, res.triggerImpeachNpcId);
        state.theaterOpen = true;
      }
    },
    runPraise: (mode: 'heir' | 'wash') => {
      const res = runPraiseCampaign(state, mode);
      sfx(res.sfx);
      showToast(res.message);
    }
  };
});
