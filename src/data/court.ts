import type { CourtAction, MacroTemplate } from '@/types/court';

export const COURT_ACTIONS: Record<string, CourtAction> = {
  gift: { label: '登门送礼', location: 'loc_garden', sub: 0, target: 'rival', ap: 1, item: 'gift_sachet' },
  alliance: { label: '缔结暗盟', location: 'loc_concubines', sub: 2, target: 'rival', ap: 1, silver: 16 },
  courtier: { label: '拉拢百官', location: 'loc_academy', sub: 0, target: 'official', ap: 1, silver: 25 },
  marriage: { label: '为皇嗣议亲', location: 'loc_dowager', sub: 0, target: 'official', ap: 2, silver: 30 },
  rumor: { label: '散布流言', location: 'loc_concubines', sub: 3, target: 'rival', ap: 1, silver: 18, hostile: true },
  poison: { label: '布下毒局', location: 'loc_hospital', sub: 1, target: 'rival', ap: 2, item: 'poison_slow', hostile: true },
  frame: { label: '巫蛊嫁祸', location: 'loc_prison', sub: 1, target: 'rival', ap: 2, item: 'scheme_doll', hostile: true },
  flatter: { label: '捧杀皇嗣', location: 'loc_concubines', sub: 4, target: 'heir', ap: 1, silver: 18, hostile: true },
  leverage: { label: '查证把柄并暗中要挟', location: 'loc_prison', sub: 0, target: 'rival', ap: 1, silver: 12, hostile: true },
  expose: { label: '当众撕破假面', location: 'loc_queen', sub: 0, target: 'rival', ap: 2, hostile: true },
  bribe: { label: '收买宫人与李德全', location: 'loc_eunuch', sub: 0, target: 'servant', ap: 1, silver: 28 },
  turn_maid: { label: '策反贴身宫女', location: 'loc_home', sub: 3, target: 'self', ap: 2, silver: 45, hostile: true },
  audit: { label: '查封政敌暗庄', location: 'loc_eunuch', sub: 1, target: 'rival', ap: 2, hostile: true },
  impeach: { label: '具状弹劾皇后', location: 'loc_emperor', sub: 0, target: 'rival', ap: 2, hostile: true },
  pass: { label: '筹办出宫腰牌', location: 'loc_eunuch', sub: 2, target: 'self', ap: 1, silver: 35 },
  shop: { label: '盘下宫外商铺', location: 'loc_teahouse', sub: 0, target: 'self', ap: 2, silver: 160 },
  bazaar: { label: '在鬼市采买', location: 'loc_blackmarket', sub: 1, target: 'self', ap: 1, silver: 45 },
  loan: { label: '借取印子钱', location: 'loc_blackmarket', sub: 0, target: 'self', ap: 1 },
  intercept: { label: '打点养心殿截宠', location: 'loc_emperor', sub: 1, target: 'self', ap: 1, silver: 35 },
  mask: { label: '改换社交假面', location: 'loc_concubines', sub: 0, target: 'self', ap: 1 },
  adoption: { label: '争取过继皇嗣', location: 'loc_dowager', sub: 1, target: 'heir', ap: 2, silver: 50 },
  coup: { label: '联合内外准备宫变', location: 'loc_emperor', sub: 2, target: 'self', ap: 3, silver: 220, hostile: true }
};

export const MARKET_ASSETS = [
  { id: 'land', name: '城郊良田', price: 140, dividend: 4 },
  { id: 'storefront', name: '京城旺铺', price: 220, dividend: 6 },
  { id: 'estate', name: '西山别苑地皮', price: 240, dividend: 2 },
  { id: 'silk', name: '江南丝绸庄', price: 180, dividend: 5 },
  { id: 'salt', name: '官茶盐引', price: 210, dividend: 5 },
  { id: 'herb', name: '保和堂药行', price: 150, dividend: 4 },
  { id: 'grain', name: '漕运米粮期货', price: 120, dividend: 0 },
  { id: 'tribute', name: '西域奇珍行', price: 260, dividend: 5 }
];

export const MACRO_TEMPLATES: Record<string, MacroTemplate> = {
  war: { label: '边关用兵', bias: { grain: 9, tribute: -7 }, faction: '军功武勋' },
  exams: { label: '秋闱扩额', bias: { storefront: 7, silk: 4 }, faction: '清流文臣' },
  survey: { label: '田亩清丈', bias: { land: -8, estate: -4 }, faction: '钱粮御史' },
  salt_reform: { label: '盐课改制', bias: { salt: -9, storefront: 4 }, faction: '钱粮御史' },
  drought: { label: '京畿旱灾', bias: { land: -8, grain: 11 }, faction: '钱粮御史', fx: { health: -3 } },
  flood: { label: '漕河决口', bias: { grain: 11, silk: -6 }, faction: '钱粮御史', fx: { health: -2 } },
  locusts: { label: '蝗灾减产', bias: { land: -7, grain: 10 }, faction: '钱粮御史', fx: { mood: -3 } },
  epidemic: { label: '城内时疫', bias: { storefront: -7, herb: 12 }, faction: '钱粮御史', fx: { health: -5 } },
  harvest: { label: '秋收丰年', bias: { land: 8, grain: -8 }, faction: '钱粮御史', fx: { mood: 3 } },
  delegation: { label: '西域来使进贡', bias: { tribute: 11, silk: 6 }, faction: '宗室礼部' },
  amnesty: { label: '皇室大赦', bias: { storefront: 6, estate: 4 }, faction: '刑律藩镇', amnesty: true },
  trade: { label: '边市重开', bias: { tribute: 8, salt: 5 }, faction: '军功武勋' },
  road: { label: '官道改线', bias: { land: 5, estate: 12 }, faction: '钱粮御史' },
  find: { label: '鬼市珍品重现', bias: { tribute: 8 }, faction: '钱粮御史' },
  fire: { label: '坊市走水', bias: { storefront: -12, land: 4 }, faction: '钱粮御史', fx: { mood: -2 } },
  medicine: { label: '药材商道重通', bias: { herb: -9, silk: 4 }, faction: '钱粮御史', fx: { health: 3 } }
};

export const COURT_EVENTS: Record<string, { title: string; choice: string; location?: string; fx: import('@/types/game').FxRecord }> = {
  audit: { title: '六宫账册对审', choice: '交出副账协查（25 两）', fx: { silver: -25, suspicion: 4 } },
  faction: { title: '群臣联署议宫规', choice: '请御前定夺，承受母族非议', fx: { prestige: 4, family: -3 } },
  relief: { title: '京城赈济议银', choice: '出银赈济（30 两）', fx: { silver: -30, popularity: 5 } },
  favor: { title: '御前查问传言', choice: '如实禀明，担下失宠风险', fx: { favor: -4, cunning: 3 } },
  receipt: { title: '茶楼账页失落', choice: '收起账页留证', location: 'loc_teahouse', fx: { cunning: 4 } },
  attendant: { title: '御药房有人递话', choice: '请医官对照记录', location: 'loc_hospital', fx: { cunning: 3, mood: 2 } },
  rumor: { title: '花廊里的后话', choice: '留下听完原委', location: 'loc_garden', fx: { cunning: 3 } },
  confession: { title: '慎刑司传出供词', choice: '将供词递给执事', location: 'loc_prison', fx: { prestige: 2, suspicion: -2 } },
  letter: { title: '宫人转交旧信', choice: '收信，暂且留待核验', fx: { mood: 3 } },
  broker: { title: '内务府复核账票', choice: '领回先前多扣的份银', location: 'loc_eunuch', fx: { silver: 15 } },
  envoy: { title: '外坊商人求见', choice: '听商人陈情', location: 'loc_blackmarket', fx: { silver: 12, family: 2 } },
  apology: { title: '一封迟来的赔罪帖', choice: '收下赔罪帖，往事暂揭过', fx: { mood: 4 } }
};
