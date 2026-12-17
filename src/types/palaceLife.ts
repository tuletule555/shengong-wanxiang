export type PersonalStat = 'insight' | 'tact' | 'resolve' | 'integrity' | 'ambition' | 'greed' | 'loyalty' | 'empathy' | 'discretion';
export type PersonRole = 'sovereign' | 'consort' | 'official' | 'retainer' | 'attendant' | 'royal' | 'child' | 'companion' | 'pupil';
export interface InnerPerson {
  role: PersonRole;
  stats: Record<PersonalStat, number>;
  observations: number;
  met?: boolean;
  owed: number;
  resentment: number;
  memories: { turn: number; text: string }[];
}
export interface LifeAgenda {
  id: string;
  kind: 'petition' | 'banquet';
  template: string;
  actor: string;
  target: string;
  month: number;
  causedBy: string;
  narrative?: string;
}
export interface Petition {
  id: string;
  template: string;
  actor: string;
  target: string;
  opened: number;
  deadline: number;
  due: number;
  status: 'offered' | 'accepted' | 'done' | 'declined' | 'broken' | 'void';
  method?: 'personal' | 'delegate' | 'bargain';
  progress: number;
  text: string;
  result?: string;
}
export interface SecretCase {
  id: string;
  actor: string;
  witness: string;
  subject: string;
  source: string;
  truth: boolean;
  clues: string[];
  quality: number;
  protection: boolean;
  deadline: number;
  status: 'open' | 'reported' | 'traded' | 'suppressed' | 'expired';
}
export type PactTerm = 'news' | 'ward' | 'neutral';
export interface Pact {
  id: string;
  person: string;
  term: PactTerm;
  target: string;
  started: number;
  expires: number;
  status: 'active' | 'kept' | 'broken';
  lastBenefit: number;
}
export type PalaceStyle = 'news' | 'medicine' | 'letters' | 'commerce';
export type PalaceDuty = 'steward' | 'inquiry' | 'care';
export interface PalaceHousehold {
  style: PalaceStyle;
  duties: Partial<Record<PalaceDuty, string>>;
  lastSettlement: number;
  diligence: number;
}
export interface Banquet {
  id: string;
  theme: string;
  host: string;
  guests: string[];
  declined: string[];
  year: number;
  deadline: number;
  status: 'preparing' | 'playing' | 'finished' | 'cancelled';
  stage: number;
  paths: number[];
  seating: 'harmony' | 'bold';
  program: 'poetry' | 'music' | 'plain';
  security: 'ordinary' | 'careful';
  cost: number;
  trust: number;
  tension: number;
  text: string;
}
export interface OldTie {
  person: string;
  opened: number;
  deadline: number;
  status: 'pending' | 'resolved' | 'expired';
  outcome?: 'protect' | 'principle' | 'compromise';
}
export interface PalaceLife {
  seed: string;
  growthYear: number;
  people: Record<string, InnerPerson>;
  agendaDone: string[];
  petitions: Petition[];
  secrets: SecretCase[];
  pacts: Pact[];
  household: PalaceHousehold;
  banquet: Banquet | null;
  oldTies: OldTie[];
  lastTurn: number;
  lastPetition: number;
  lastBanquet: number;
}
