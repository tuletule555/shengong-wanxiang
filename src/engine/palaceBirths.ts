import type { GameState, Gender, NpcState, Orientation } from '@/types/game';

export function rollPalaceOrientation(gender: Gender, rng: () => number): Orientation {
  const roll = rng();
  return roll < 0.26 ? 'both' : roll < 0.43 ? gender : gender === 'male' ? 'female' : 'male';
}

export function initializePalaceFamily(state: GameState, rng: () => number) {
  const choose = <T>(items: readonly T[]) => items[Math.floor(rng() * items.length)];
  const canHaveMale = state.emp.orientation !== 'female';
  const makeMale = canHaveMale && (state.emp.orientation === 'male' || rng() < 0.65);
  const ages = Math.max(0, state.emp.age - 18);
  const candidates = state.npcs.filter((npc) => npc.group === 'harem' || npc.id === 'rom_concubine');
  for (const npc of candidates) {
    npc.age = 19 + Math.floor(rng() * Math.min(16, Math.max(3, state.emp.age - 15)));
    npc.bond = 160 + Math.floor(rng() * 260);
    const rivalry = (npc.id === 'hua' ? 20 : npc.id === 'rom_concubine' ? 0 : 6) +
      (state.pc.originId === 'origin_prime' && ['hua', 'queen'].includes(npc.id) ? 15 : 0);
    npc.hostility = rivalry * 10 + Math.floor(rng() * (state.emp.tyranny >= 60 ? 320 : 180));
  }

  const names = ['谢临川', '孟云策', '陆怀瑾', '江听鹤', '裴望舒', '叶鸣珂'];
  const women = ['许凝霜', '陆映雪', '魏疏桐', '秦令仪', '孟长歌', '江含章'];
  const count = Math.min(3, Number(makeMale) + Number(state.emp.age >= 32) + Number(state.emp.age >= 46) + Number(rng() < 0.28));
  state.npcs = state.npcs.filter((npc) => !npc.id.startsWith('court_consort_'));
  for (let i = 0; i < count; i++) {
    const gender = i === 0 && makeMale || canHaveMale && rng() < 0.28 ? 'male' : 'female';
    const list = gender === 'male' ? names : women;
    const npc: NpcState = {
      id: 'court_consort_' + i, name: choose(list.filter((name) => !state.npcs.some((person) => person.name === name))),
      title: gender === 'male' ? choose(['男妃 · 贵人', '男妃 · 常在', '男妃 · 嫔']) : choose(['常在', '贵人', '嫔']),
      gender, orientation: rollPalaceOrientation(gender, rng), group: 'harem', age: 19 + Math.floor(rng() * 13),
      unlocked: false, bond: 140 + Math.floor(rng() * 220), hostility: Math.floor(rng() * 300),
      personality: choose(['沉静持重', '疏朗直率', '精于人情']), sprite: gender === 'male' ? 'hero_m' + (1 + i) : 'hero_f' + (1 + i),
      loc: 'loc_concubines', secret: '曾替母族保管一册内容有疑的边库旧账。',
      bio: '早年奉选入宫，熟知六宫份例和往年的恩怨。'
    };
    state.npcs.push(npc);
  }

  const mothers = state.npcs.filter((npc) => ['queen', 'hua', 'concubine_shen', 'concubine_liu'].includes(npc.id));
  const countHeirs = Math.min(5, Math.floor(ages / 8) + Number(ages >= 5 && rng() < 0.55) -
    Number(state.emp.persId === 'emp_ascetic' || state.emp.orientation === 'male'));
  const boyNames = ['景珩', '景煜', '景宁', '景澄', '景昀', '景望'];
  const girlNames = ['明昭', '永宁', '清嘉', '令华', '安澜', '望舒'];
  const surname = ['慕容', '宇文', '司马', '南宫', '上官', '欧阳', '拓跋', '独孤'].find((part) => state.emp.name.startsWith(part)) ?? state.emp.name[0];
  state.otherHeirs = Array.from({ length: Math.max(0, countHeirs) }, (_, i) => {
    const gender = rng() < 0.52 ? 'male' : 'female';
    const age = Math.max(0, ages - Math.floor(rng() * (ages + 1)));
    const mother = rng() < 0.2 ? undefined : choose(mothers);
    if(mother)mother.age=Math.max(mother.age,age+18);
    return {
      id: 'royal_heir_' + i, name: (surname || '萧') + (gender === 'male' ? boyNames[i] : girlNames[i]),
      title: gender === 'male' ? '皇子' : '公主', gender, age, orientation: age >= 18 ? rollPalaceOrientation(gender, rng) : 'unset',
      motherName: mother?.name ?? '已故生母', motherNpcId: mother?.id ?? '',
      sprite: age >= 18 ? gender === 'male' ? 'hero_m6' : 'hero_f14' : gender === 'male' ? 'child_boy' : 'child_girl',
      talent: 100 + Math.min(360,age*12) + Math.floor(rng() * 140), favor: 180 + Math.floor(rng() * 340), support: 120 + Math.floor(rng() * 340),
      bond: 100 + Math.floor(rng() * 140), personality: choose(['寡言好学', '开朗重诺', '谨慎守礼']),
      adoptable: age < 15 && !mother, bio: mother ? '幼时或长于亲宫，或随宗室师傅开蒙。' : '生母早逝，由宗室与内廷照看起居。'
    };
  }).sort((a, b) => b.age - a.age) as GameState['otherHeirs'];
}
