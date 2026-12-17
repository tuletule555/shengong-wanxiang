import type { CourtWorld } from './court';
import type { PalaceLife } from './palaceLife';

export type Gender = 'female' | 'male';
export type Orientation = 'female' | 'male' | 'both' | 'unset';
export type XunIndex = 0 | 1 | 2;
export type MainTab =
  | 'title'
  | 'load'
  | 'setup'
  | 'chamber'
  | 'map'
  | 'room'
  | 'archive'
  | 'children'
  | 'schemes'
  | 'chronicle'
  | 'settings';
export type ArchiveSubTab = 'npcs' | 'officials' | 'servants' | 'royals';
export type SchemesSubTab = 'workshop' | 'letters' | 'estate' | 'festival';
export type ThemeMode = 'light' | 'crimson' | 'dark';
export type LayoutMode = 'auto' | 'pc' | 'mobile';
export type FontSizeMode = 'sm' | 'md' | 'lg';
export type BgmTrackId = 'courtyard' | 'moonlight' | 'palace';
export type OfficialRelation = 'ally' | 'neutral' | 'feud' | 'inlaw';

export type FxRecord = Partial<
  Record<
    | 'beauty'
    | 'cunning'
    | 'talent'
    | 'health'
    | 'luck'
    | 'prestige'
    | 'ruthless'
    | 'mood'
    | 'silver'
    | 'family'
    | 'popularity'
    | 'military'
    | 'favor'
    | 'suspicion'
    | 'maskCrack'
    // Legacy aliases accepted by applyFx() normalization only
    | 'vigilance'
    | 'power',
    number
  >
>;

export interface LookItem {
  id: string;
  name: string;
  gender: Gender;
  stage: string;
  tag: string;
  initial: boolean;
}

export interface EmperorLookItem {
  id: string;
  name: string;
  tag: string;
  desc: string;
}

export interface OriginConfig {
  id: string;
  name: string;
  maleName: string;
  rankIdx: number;
  silver: number;
  family: number;
  desc: string;
  fx: FxRecord;
}

export interface PersonalityConfig {
  id: string;
  name: string;
  desc: string;
  fx?: FxRecord;
}

export interface TraitConfig {
  id: string;
  name: string;
  desc: string;
  fx?: FxRecord;
}

export interface RankConfig {
  level: number;
  name: string;
  salary: number;
  req: string;
  power: string;
}

export interface PromoRule {
  favor: number;
  prestige: number;
  months: number;
}

export interface MaskConfig {
  id: string;
  name: string;
  desc: string;
}

export interface MaskEffectMods {
  label: string;
  tablet: number;
  lure: number;
  yangxin: number;
  scSucc: number;
  scExp: number;
  frame: number;
  affairRiskMod: number;
  poisonShield: boolean;
}

export interface OutfitItem {
  id: string;
  name: string;
  cat: string;
  bonus: string;
  lookHint: string;
  owned: boolean;
}

export interface PetItem {
  id: string;
  name: string;
  desc: string;
  icon?: string;
  bonus?: string;
  owned: boolean;
}

export interface GameItem {
  id: string;
  name: string;
  cat: string;
  price: number;
  qty: number;
  desc: string;
  fx: FxRecord;
}

export interface MapSubLocation {
  name: string;
  x: number;
  y: number;
  kind: 'room' | 'encounter' | 'yangxin' | 'outer_hub';
  roomKey?: string;
  action?: 'shop_rare' | 'casino' | 'pawn' | 'brothel' | 'tea_rumor' | 'actor' | 'sponsor_scholars' | 'villa_audit';
  visitor?: string;
  fxHint: string;
  desc: string;
}

export interface MapLocation {
  id: string;
  zone: 'inner' | 'outer';
  name: string;
  tag: string;
  bg: string;
  subBg: string;
  x: number;
  y: number;
  desc?: string;
  rumor?: string;
  room?: string;
  theater?: string;
  sceneKey?: string;
  subs: MapSubLocation[];
}

export interface NpcState {
  health?: number; deceased?: boolean;
  gender?: Gender;
  orientation?: Orientation;
  id: string;
  name: string;
  title: string;
  group: 'royal' | 'harem' | 'romance' | 'servant';
  sprite: string;
  unlocked: boolean;
  age: number;
  personality: string;
  bond: number;
  hostility: number;
  loc: string;
  secret: string;
  dirtHeld?: boolean;
  allied?: boolean;
  grudges?: string[];
  bio?: string;
  activity?: string;
}

export interface RomanceRoute {
  unlockHint: string;
  like: string;
  actName: string;
  actFx: FxRecord;
  endId: string;
  endName: string;
  line: string;
}

export interface Apprenticeship {
  stage: number;
  started: number;
  training: number;
  trust: number;
  choices: string[];
}

export interface CourtOfficial {
  personality?: string;
  career?: {
    status: 'serving' | 'dismissed' | 'retired'; grade: number; ability: number; reputation: number;
    merit: number; trust: number; scandal: number; patronage: number; lastReview: number; lastChange: number;
    formerTitle?: string; reinstated?: boolean; vacancyFilled?: boolean; history: { turn: number; text: string }[];
  };
  health?: number; deceased?: boolean; met?: boolean; lastSeenTurn?: number; temperament?: string;
  id: string;
  name: string;
  title: string;
  rank: string;
  faction: string;
  sprite: string;
  age: number;
  power: number;
  bond: number;
  clanRel: OfficialRelation;
  heirMatch: { boy: string; girl: string };
  bio: string;
  secret: string;
  dirtFound: boolean;
  perkKey: string;
  perkLabel: string;
}

export interface PalaceServant {
  age?:number; health?:number; deceased?:boolean;
  id: string;
  name: string;
  title: string;
  palace: string;
  master: string;
  group: string;
  sprite: string;
  bribe: number;
  greed: number;
  isSpy: boolean;
  bio: string;
  intelText: string;
  perkKey: string;
  perkLabel: string;
}

export interface ServantState {
  age?:number; health?:number; deceased?:boolean;
  id: string;
  name: string;
  role: string;
  sprite: string;
  loyalty: number;
  clever: number;
  ambition: number;
  perk?: string;
  bribedBy?: string;
  exposed?: boolean;
}

export interface RecruitableServant {
  id: string;
  name: string;
  role: string;
  sprite: string;
  cost: number;
  loyalty: number;
  clever: number;
  ambition: number;
  perk: string;
}

export interface HeirState {
  realFatherName?: string;
  deceased?: boolean;
  id: string;
  name: string;
  title: string;
  gender: Gender;
  age: number;
  birthYear: number;
  orientation: Orientation;
  health: number;
  talent: number;
  virtue: number;
  recklessness: number;
  ambition: number;
  support: number;
  favor?: number;
  nurseSafe: number;
  titled: boolean;
  spouse: string;
  adopted?: boolean;
}

export interface OtherHeirState {
  health?: number; deceased?: boolean;
  orientation?: Orientation;
  id: string;
  name: string;
  title: string;
  gender: Gender;
  age: number;
  motherName: string;
  motherNpcId: string;
  sprite: string;
  talent: number;
  favor: number;
  support: number;
  bond: number;
  personality: string;
  adoptable: boolean;
  bio: string;
  adopted?: boolean;
  spouse?: string;
}

export interface ShopState {
  id: string;
  name: string;
  owned: boolean;
  status: 'open' | 'closed';
  level?: 1 | 2 | 3;
  managerId?: string;
  minY: number;
  maxY: number;
  cost: number;
  riskRate: number;
  auditAdd: number;
  perk: string;
}

export interface PalaceDecor {
  id: string;
  name: string;
  cost: number;
  owned: boolean;
  bonus: string;
}

export interface SubordinateState {
  id: string;
  name: string;
  title: string;
  sprite: string;
  loyalty: number;
  fear: number;
  vassal: boolean;
}

export interface DraftCandidate {
  id: string;
  name: string;
  origin: string;
  look: string;
  status: string;
}

export interface ChronicleEntry {
  date: string;
  title: string;
  detail: string;
}

export interface LetterEntry {
  from: string;
  date: string;
  body: string;
}

export interface RumorEntry {
  id: string;
  target: string;
  content: string;
  spread: number;
  cred: number;
}

export interface SetupDraft {
  /** Legacy preset field; the fate is now rolled during creation. */
  dowagerFate?: 'random' | 'alive' | 'deceased';
  dowagerAlive?: boolean;
  pcName: string;
  gender: Gender;
  pcLookId: string;
  pcAge: number;
  originId: string;
  persId: string;
  traitIds: string[];
  empName: string;
  era: string;
  empLookId?: string;
  empOrientation: Orientation;
  empAge: number;
  empPersId: string;
  dowagerAge: number;
  dowagerPersId: string;
}

export interface PcState {
  growthProgress?: Record<string,number>;
  courtesyTitle?: string;
  name: string;
  gender: Gender;
  age: number;
  lookId: string;
  outfitId: string;
  rankIdx: number;
  monthsInRank: number;
  merit?: boolean;
  lastMaskTurn?: number;
  originId: string;
  persId: string;
  traitIds: string[];
  maskId: string;
  maskCrack: number;
  beauty: number;
  cunning: number;
  talent: number;
  health: number;
  luck: number;
  prestige: number;
  ruthless: number;
  mood: number;
  silver: number;
  family: number;
  popularity: number;
  military: number;
  favor: number;
  suspicion: number;
}

export interface EmperorState {
  bond?: import('@/engine/emperorBond').EmperorBond;
  deceased?: boolean;
  lookId?: string;
  health: number;
  reserve: number;
  taste: number;
  name: string;
  age: number;
  orientation: Orientation;
  persId: string;
  tyranny: number;
}

export interface DowagerState {
  alive?: boolean;
  name?: string;
  age: number;
  sprite?: string;
  persId: string;
}

export interface QueenState {
  status: 'active' | 'vacant';
  holderName: string;
  holderNpcId: string;
  vacantMonths: number;
}

export interface PregnancyPoison {
  type: string;
  culpritId: string;
  culpritName?: string;
}

export interface PregnancyState {
  active: boolean;
  discovered: boolean;
  month: number;
  protected: boolean;
  risk: number;
  symptomHinted: boolean;
  isAffair: boolean;
  hearingOpened?: boolean;
  fatherName: string;
  empCoverOk: boolean;
  poisoned: PregnancyPoison | null;
}

export interface ConsortState {
  summoned: boolean;
  tabletId?: string;
  tabletReply?: string;
  tabletHistory?: string[];
  source: string;
  bribed: boolean;
  frontRowTablet?: boolean;
  emperorPublicLoc?: string;
  emperorPublicTurn?: number;
  emperorPublicHinted?: boolean;
  publicEncounterTurn?: number;
  incenseBoost: boolean;
  avoidConceive: boolean;
  lastEmpMonth: number;
  yangxinBribed: boolean;
  audienceTurn: number;
  audienceResolvedTurn: number;
  attendedTurn: number;
  quietUntilTurn: number;
  romanceChapters: number[];
  reportedDirt: string[];
}

export type RetainerId = 'neiwufu_ear' | 'hospital_spy' | 'court_scribe' | 'shadow_guard';

export interface RetainerRecord {
  active: boolean;
  arrears: number;
  hiredMonth: number;
}

export interface EstateState {
  interestMonth?: number;
  level: number;
  monthlyIncome: number;
  collectedMonth: number;
  lastRecognition?: number;
  mode: 'safe' | 'smuggle' | 'treasury';
  auditRisk: number;
  debt: number;
  shops: ShopState[];
  ledger: { date: string; text: string }[];
  retainers?: Partial<Record<RetainerId, RetainerRecord>>;
  lastRetainerQuarter?: number;
}

export type CrisisActionKind = 'review_records' | 'debate' | 'counter_dirt' | 'bribe_note' | 'call_backer' | 'concede' | 'buy_dossier' | 'buy_witness';

export interface CrisisState {
  dossier?: {
    id: string; evidence: number; reviewed: boolean; argued: boolean; admitted: boolean;
    savedAp: number; allegation: string; entries: {day:number;text:string}[];
    verdict?: string; amnestyUsed?: boolean;
  };
  source?: 'rival' | 'suspicion' | 'affair' | 'pregnancy' | 'coup';
  accuserId?: string;
  lastStartedTurn: number;
  rivalYear: number;
  actedDay: number;
  used: CrisisActionKind[];
  warning: { source: 'rival' | 'suspicion' | 'affair'; turn: number; accuserId?: string } | null;
  active: boolean;
  title: string;
  day: number;
  maxDays: number;
  pressure?: number;
}

export interface SchemeDraft {
  itemId: string;
  actorId: string;
  scapegoatId: string;
  targetId: string;
}

export interface ApiProvider {
  id: string;
  name: string;
  badge: string;
  color: string;
  defaultUrl: string;
  needsUrl?: boolean;
  needsProtocol?: boolean;
  models: string[];
}

export interface ApiProfile {
  id: string;
  name: string;
  provider: string;
  protocol: 'auto' | 'openai' | 'anthropic' | 'gemini';
  baseUrl: string;
  apiKey: string;
  model: string;
}

export interface GameSettings {
  theme: ThemeMode;
  layoutMode: LayoutMode;
  glassLevel: 'light' | 'standard' | 'deep';
  fontSize: FontSizeMode;
  bgmOn: boolean;
  bgmVol: number;
  bgmTrack: BgmTrackId;
  soundOn: boolean;
  typeSpeed: number;
  autoSave: boolean;
  activeApiId: string;
  apiProfiles: ApiProfile[];
}

export interface TheaterBeat {
  speaker: string;
  sprite: string;
  text: string;
}

export interface TheaterChoice {
  label: string;
  fx?: FxRecord;
  npcDelta?: { id: string; bond?: number; hostility?: number } | null;
  affairIntimate?: boolean;
  msg: string;
}

export interface TheaterState {
  bgKey: string;
  location: string;
  beats: TheaterBeat[];
  beatIdx: number;
  choices: TheaterChoice[];
  done: boolean;
  npcId?: string;
  relationshipStage?: number;
  cast?: { name: string; sprite: string }[];
  artKey?: string;
  intimacy?: {id:string;imperial:boolean;step:number;turn:number};
  lifeStep?: number;
  gathering?: { kind: 'consorts' | 'attendants' | 'daily'; index: number; cast: string[]; location: string; step: number };
  event?: 'emperor_bond' | 'palace_petition' | 'palace_banquet' | 'intimacy' | 'official_bond' | 'succession' | 'home_visit' | 'gathering' | 'life' | 'regency' | 'private' | 'legacy' | 'birthday' | 'annual_review' | 'court_mini' | 'branch' | 'ending' | 'tour_depart' | 'tour_drama' | 'tour_return' | 'impeach_rival' | 'clan_crisis';
  ending?: { endId: string; epilogue: string };
  royalVow?: { id: string; stage: number };
  branch?: { id: string; node: string; audience?: boolean };
  eventId?: string;
}

export interface EndingConfig {
  id: string;
  cat: string;
  name: string;
  cond: string;
}

export interface SpecialEventChoice {
  label: string;
  cost?: number;
  fx?: FxRecord;
  npcBond?: { id: string; delta: number };
  npcHostility?: { id: string; delta: number };
  unlockNpc?: string;
  giveItem?: string[];
  servantLoyalty?: number;
  rumorBoost?: number;
  estateUp?: number;
  log?: string;
  toast?: string;
}

export interface SpecialEventConfig {
  id: string;
  tag: string;
  title: string;
  desc: string;
  choices: SpecialEventChoice[];
}

export interface FixedEventChoice {
  label: string;
  effectId: string;
}

export interface FixedAnnualEventConfig {
  id: string;
  year: number;
  month: number;
  tag: string;
  title: string;
  desc: string;
  choices: FixedEventChoice[];
}

export interface GameState {
  lifeCycle?: import('@/engine/mortality').LifeCycle;
  homeVisit?: import('@/engine/imperialHome').HomeVisit;
  poetryContest?: import('@/engine/poetryContest').PoetryContest;
  capitalTrend?: import('@/engine/palaceIntriguePlus').CapitalTrendState;
  imperialTour?: import('@/engine/palaceIntriguePlus').ImperialTourState;
  clanBacklash?: import('@/engine/palaceIntriguePlus').ClanBacklashState;
  schemaVersion: number;
  life: PalaceLife;
  court: CourtWorld;
  terminal: { endId: string; epilogue: string; dead: boolean; theaterSeen?: boolean } | null;
  generation: number;
  dynastyNote: string;
  era: string;
  year: number;
  month: number;
  xun: XunIndex;
  ap: number;
  maxAp: number;
  tab: MainTab;
  hasChildren: boolean;
  selectedChildId: string;
  mapZone: 'inner' | 'outer';
  mapLevel: 1 | 2;
  selectedLocId: string;
  selectedSubIdx: number | null;
  activeRoom: string | null;
  archiveTab: ArchiveSubTab;
  npcFilter: string;
  itemCatFilter: string;
  selectedArchiveId: string;
  selectedItemId: string;
  unlockedEndings: string[];
  lastEndingId: string;
  schemesTab: SchemesSubTab;
  estate: EstateState;
  pregnancy: PregnancyState;
  consort: ConsortState;
  actionReadyTurns: Record<string, number>;
  storyHistory: Record<string, { result: string; turn: number }>;
  dialogueHistory: Record<string, string[]>;
  playerPoison: { culprit: string; nextTurn: number; stage: number; diagnosed: boolean } | null;
  relationships: Record<string, { trust: number; stage: number; lastChapterTurn: number; committed?: boolean }>;
  affair: { risk: number; lastPartnerName: string };
  crisis: CrisisState;
  queenState: QueenState;
  servants: ServantState[];
  apprentices: Record<string, Apprenticeship>;
  courtOfficials: CourtOfficial[];
  palaceServants: PalaceServant[];
  otherHeirs: OtherHeirState[];
  npcViewMode: 'list' | 'grudges';
  palaceDecorId: string;
  palaceDecors: PalaceDecor[];
  subordinates: SubordinateState[];
  courtCandidates: DraftCandidate[];
  chronicles: ChronicleEntry[];
  lettersLog: LetterEntry[];
  scheme: SchemeDraft;
  coup: { empWeakened: boolean; attempts: number };
  outerPass: { grantedMonthKey?: string; grantedXunKey: string; method: string; route?: import('@/engine/outerAccess').ExitMethod; attemptedXunKey?: string; outside?: boolean };
  triggeredFixedEvents: string[];
  recentEncounterKeys: string[];
  recentSpecialIds?: string[];
  xunRumor: string;
  rumors: RumorEntry[];
  setupStep: 1 | 2 | 3;
  setupDraft: SetupDraft;
  pc: PcState;
  emp: EmperorState;
  dowager: DowagerState;
  npcs: NpcState[];
  items: GameItem[];
  outfits: OutfitItem[];
  pets: PetItem[];
  children: HeirState[];
  settingsTab: string;
  settingsLevel: 1 | 2;
  editingApiId: string | null;
  apiDraft: ApiProfile | null;
  showApiKey: boolean;
  theaterOpen: boolean;
  vn: TheaterState | null;
  settings: GameSettings;
}

export interface SaveSnapshot {
  schemaVersion: number;
  label: string;
  savedAt: string;
  summary: string;
  payload: Record<string, unknown>;
}

export interface SavesMap {
  auto: SaveSnapshot | null;
  slot1: SaveSnapshot | null;
  slot2: SaveSnapshot | null;
  slot3: SaveSnapshot | null;
}

export interface DynastyHistoryRecord {
  id: string;
  generation: number;
  era: string;
  years: number;
  pcName: string;
  pcAge: number;
  rankName: string;
  endingId: string;
  endingName: string;
  silver: number;
  childrenCount: number;
  achievements: string[];
  recordedAt: string;
}

export interface CreationPreset {
  id: string;
  name: string;
  draft: SetupDraft;
}
