import type { FxRecord, PcState } from './game';
import type { LifeAgenda } from './palaceLife';

export type CourtTarget = 'rival' | 'official' | 'servant' | 'heir' | 'self';
export interface CourtAction {
  label: string;
  location: string;
  sub: number;
  target: CourtTarget;
  ap: number;
  silver?: number;
  item?: string;
  hostile?: boolean;
}

export interface CourtActor {
  profile: PcState;
  status: 'active' | 'retired' | 'exiled' | 'dead';
  ap: number;
  inventory: Record<string, number>;
  debt: number;
  shops: Record<string, 'open' | 'closed'>;
  allies: Record<string, number>;
  evidence: string[];
  passUntil: number;
  secret: string;
  holdings: Record<string, number>;
  margin: number;
  marginDue: number;
  loanDue: number;
  lastCoup: number;
}

export interface CourtIntent {
  id: string;
  actor: string;
  target: string;
  action: string;
  location: string;
  sub: number;
  turn: number;
  ap: number;
  status: 'scheduled' | 'done' | 'stopped';
  known: boolean;
  witnessed: boolean;
  marketLabel?: string;
  plotId?: string;
}

export interface CourtFact {
  hostile?: boolean;
  id: string;
  turn: number;
  actor: string;
  target: string;
  kind: string;
  detail: string;
  public: boolean;
}

export interface CourtPlot {
  id: string;
  actor: string;
  target: string;
  ally: string;
  steps: [string, string, string];
  backup: string;
  months: [number, number, number];
  causedBy: string;
  stage: number;
  status: 'active' | 'orphan' | 'completed' | 'failed';
  intercepted: boolean;
  fallbackUsed?: boolean;
}

export interface CourtEvent {
  narrative?: string;
  id: string;
  template: string;
  month: number;
  actor: string;
  target: string;
  causedBy: string;
  major: boolean;
  location?: string;
  status: 'pending' | 'offered' | 'resolved' | 'skipped';
}

export interface MacroTemplate {
  label: string;
  bias: Record<string, number>;
  faction: string;
  fx?: FxRecord;
  amnesty?: boolean;
}

export interface CourtPackage {
  imperialVisits?: { month: number; location: string; weight: number }[];
  year: number;
  source: 'local' | 'remote';
  affairs?: LifeAgenda[];
  plots: CourtPlot[];
  weights: Record<string, Record<string, number>>;
  events: CourtEvent[];
  macro: { template: string; month: number; causedBy: string }[];
}

export interface CourtBirth {
  actor: string;
  origin: string;
  personality: string;
  traits: [string, string];
  mask: string;
  official: string;
  tilt: number;
  secret: string;
}

export interface MarketShortContract {
  id: string;
  assetId: string;
  entryPrice: number;
  qty: number;
  margin: number;
  dueTurn: number;
}

export interface CourtMarket {
  prices: Record<string, number>;
  history: Record<string, number[]>;
  playerHoldings: Record<string, number>;
  playerMargin: number;
  playerMarginDue: number;
  playerAvgCost?: Record<string, number>;
  rumorBias?: Record<string, { delta: number; untilTurn: number; label: string }>;
  playerShorts?: MarketShortContract[];
}

export interface CourtWorld {
  identities?: Record<string, import('@/engine/worldIdentity').WorldIdentity>;
  identitiesFinalized?: boolean;
  aiEnabled: boolean;
  id: string;
  actors: Record<string, CourtActor>;
  current: CourtPackage | null;
  next: CourtPackage | null;
  annualRequest: number;
  lastReviewedYear?: number;
  lastTurn: number;
  schedule: CourtIntent[];
  pending: CourtIntent[];
  facts: CourtFact[];
  notes: string[];
  memories: string[];
  playerEvidence: string[];
  usedEvidence: string[];
  marriageClaims: Record<string, string>;
  adoptionClaims: Record<string, string>;
  market: CourtMarket;
}
