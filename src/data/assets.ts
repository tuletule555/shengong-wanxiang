const BASE = (typeof import.meta !== 'undefined' && import.meta.env?.BASE_URL) || './';

export const BG_KEYS = [
  'title',
  'chamber',
  'map',
  'garden',
  'palace_hall',
  'hospital',
  'cining',
  'blackmarket',
  'observatory',
  'submap_palace',
  'submap_street'
] as const;

export type BgAssetKey = (typeof BG_KEYS)[number];

export const SPRITE_KEYS = [
  'child_boy',
  'child_girl',
  'dowager',
  'emperor',
  'hero_f1',
  'hero_f2',
  'hero_f3',
  'hero_f4',
  'hero_f5',
  'hero_f6',
  'hero_f7',
  'hero_f8',
  'hero_f9',
  'hero_f10',
  'hero_f11',
  'hero_f12',
  'hero_f13',
  'hero_f14',
  'hero_f15',
  'hero_f16',
  'hero_f17',
  'hero_f18',
  'hero_f19',
  'hero_f20',
  'hero_f21',
  'hero_f22',
  'hero_f23',
  'hero_f24',
  'hero_f_elder',
  'hero_f_empress',
  'hero_f_mature',
  'hero_m1',
  'hero_m2',
  'hero_m3',
  'hero_m4',
  'hero_m5',
  'hero_m6',
  'hero_m7',
  'hero_m8',
  'hero_m9',
  'hero_m10',
  'hero_m11',
  'hero_m12',
  'hero_m13',
  'hero_m14',
  'hero_m15',
  'hero_m16',
  'hero_m17',
  'hero_m18',
  'hero_m19',
  'hero_m20',
  'hero_m21',
  'hero_m22',
  'hua',
  'lu',
  'maid_qingdai',
  'queen',
  'rom_actor',
  'rom_concubine',
  'rom_hostage',
  'rom_master',
  'rom_minister',
  'rom_prince',
  'wen'
] as const;

const BG_SET = new Set<string>(BG_KEYS);
const SPRITE_SET = new Set<string>(SPRITE_KEYS);
const PNG_SPRITE_SET = new Set<string>([
  'emperor',
  'hero_f19',
  'hero_f20',
  'hero_f24',
  'hero_m2',
  'hero_m14',
  'hero_m15'
]);

export function getBgUrl(key: string): string {
  const safeKey = BG_SET.has(key) ? key : 'chamber';
  return `${BASE}assets/bg/${safeKey}_bg.webp`;
}

export function getSpriteUrl(key: string): string {
  const safeKey = SPRITE_SET.has(key) ? key : 'hero_f19';
  const ext = PNG_SPRITE_SET.has(safeKey) ? 'png' : 'webp';
  return `${BASE}assets/sprites/${safeKey}.${ext}`;
}

export function getHeadUrl(key: string): string {
  const safeKey = SPRITE_SET.has(key) ? key : 'hero_f19';
  const ext = PNG_SPRITE_SET.has(safeKey) ? 'png' : 'webp';
  return `${BASE}assets/heads/${safeKey}_head.${ext}`;
}
