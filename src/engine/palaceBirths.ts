import { LOOKS } from '@/data/creation';
import { NPC_ACTIVITIES, NPC_SCHEDULES } from '@/data/rosters';
import type { GameState, Gender, NpcState, Orientation } from '@/types/game';
import { generateRandomPcName } from './names';

const CONSORT_PALACES = [
  '钟粹宫', '咸福宫', '景阳宫', '永寿宫', '承乾宫', '储秀宫', '延禧宫', '长春宫', '启祥宫', '永和宫'
] as const;

const CONSORT_PERSONALITIES = [
  '沉静持重', '疏朗直率', '精于人情', '温雅守礼', '机敏多思', '清冷自持',
  '明艳张扬', '外柔内刚', '玲珑剔透', '淡泊少言', '好强争胜', '敏锐审慎'
] as const;

const CONSORT_BIOS_FEMALE = [
  '江南旧族出身，擅工笔花鸟，入宫后极少张扬，却对各宫份例门清。',
  '出身书香清流，常年闭门抄经读史，偶在御花园题诗颇得圣上留意。',
  '边镇武将旁支之女，性情爽利不喜弯绕，骑射与茶艺皆有几分章法。',
  '盐政世家送选入宫，手头宽裕，与内务府采办旧人多有往来。',
  '早年奉选入宫，资历虽不算顶高，却极熟六宫旧例与往年恩怨。',
  '母族久居京畿，家中姐妹多嫁宗室，对前朝风向极为敏感。',
  '自幼习琴棋书画，言谈温润有度，常被各宫邀去评点衣料茶点。',
  '出身寒门小吏之家，凡事步步为营，最懂察言观色与借势周旋。',
  '岭南旧宦之后，善制熏香与药膳，寝殿常年飘着清苦药香。',
  '性子看着随和爱笑，实则记账极细，谁欠过她半分人情从不遗忘。'
] as const;

const CONSORT_BIOS_MALE = [
  '出身清贵文臣支脉，言辞温润，常于书阁代拟诗笺而入圣眼。',
  '早年以伴读之身入宫，熟谙前朝礼制与内廷规矩，行事极有分寸。',
  '将门庶子出身，眉目俊朗、性情疏朗，不屑后宫琐碎争风。',
  '江南名士之后，擅抚琴品茗，居于偏苑却与多位内廷要职相熟。',
  '久居京城的宗室远亲举荐入宫，精于算学与商道，暗中颇有积蓄。',
  '出身寒门却气度沉静，初入宫闱便以克己守礼赢得几分清名。'
] as const;

const CONSORT_SECRETS = [
  '曾替母族保管一册内容有疑的边库旧账。',
  '私下托出宫采买的内监向京城书肆寄送匿名诗稿。',
  '妆匣夹层里藏着一封未寄出的旧日婚约退书。',
  '曾与尚膳监旧人私下交易过一味失传的安神偏方。',
  '母族早年卷入漕运亏空案，至今仍在暗中凑银填窟窿。',
  '深夜曾撞见他宫心腹在冷宫墙角埋藏旧物，一直秘而不宣。',
  '暗中在城南置有一处小茶铺，借远亲名义收租贴补用度。',
  '入宫前曾与一位前朝新科进士有过数面诗文之交。',
  '手里留着半张当年大选秀时被人做过手脚的验看名册。',
  '常年托太医院药童私配一味调理旧疾的秘丸，不欲人知。'
] as const;

export function rollPalaceOrientation(gender: Gender, rng: () => number): Orientation {
  const roll = rng();
  return roll < 0.26 ? 'both' : roll < 0.43 ? gender : gender === 'male' ? 'female' : 'male';
}

function pickUnique<T>(items: readonly T[], used: Set<T>, rng: () => number): T {
  const fresh = items.filter((item) => !used.has(item));
  const pool = fresh.length ? fresh : items;
  const chosen = pool[Math.floor(rng() * pool.length)];
  used.add(chosen);
  return chosen;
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
    const schedule = NPC_SCHEDULES[npc.id];
    if (schedule?.length) npc.loc = choose(schedule);
    npc.activity = choose(NPC_ACTIVITIES);
  }

  // 每局稳定生成 2~4 位随机初始妃嫔（随帝王年岁可略增），姓名/立绘/宫殿/位分/性格/履历/秘密全随机
  const count = Math.min(
    4,
    Math.max(2, 2 + Math.floor(rng() * 2) + Number(state.emp.age >= 32 && rng() < 0.6) + Number(makeMale && rng() < 0.35))
  );
  state.npcs = state.npcs.filter((npc) => !npc.id.startsWith('court_consort_'));

  const usedNames = new Set<string>([state.pc.name, state.emp.name, ...state.npcs.map((p) => p.name)]);
  const usedSprites = new Set<string>([state.pc.lookId, state.emp.lookId || 'emperor', ...state.npcs.map((p) => p.sprite)]);
  const usedPalaces = new Set<string>();
  const usedBios = new Set<string>();
  const usedSecrets = new Set<string>();

  for (let i = 0; i < count; i++) {
    const gender: Gender = (i === 0 && makeMale) || (canHaveMale && rng() < 0.32) ? 'male' : 'female';
    let name = '';
    for (let attempt = 0; attempt < 24; attempt++) {
      const candidate = generateRandomPcName(gender, '', rng);
      if (!usedNames.has(candidate)) {
        name = candidate;
        break;
      }
    }
    if (!name) name = generateRandomPcName(gender, '', rng);
    usedNames.add(name);

    const age = 18 + Math.floor(rng() * Math.min(15, Math.max(5, state.emp.age - 14)));
    const palace = pickUnique(CONSORT_PALACES, usedPalaces, rng);
    const rankLabel = gender === 'male'
      ? (age >= 25 ? choose(['男妃 · 贵人', '男妃 · 嫔']) : choose(['男妃 · 答应', '男妃 · 常在', '男妃 · 贵人']))
      : (age >= 26 ? choose(['贵人', '嫔', '妃']) : age >= 22 ? choose(['常在', '贵人', '嫔']) : choose(['答应', '常在', '贵人']));
    const title = gender === 'male' ? rankLabel : `${palace} · ${rankLabel}`;

    const lookPool = LOOKS.filter((l) => l.gender === gender && !usedSprites.has(l.id));
    const fallbackLooks = LOOKS.filter((l) => l.gender === gender);
    const sprite = (lookPool.length ? choose(lookPool) : choose(fallbackLooks))?.id
      || (gender === 'male' ? 'hero_m' + (1 + i) : 'hero_f' + (1 + i));
    usedSprites.add(sprite);

    const bio = pickUnique(gender === 'male' ? CONSORT_BIOS_MALE : CONSORT_BIOS_FEMALE, usedBios, rng);
    const secret = pickUnique(CONSORT_SECRETS, usedSecrets, rng);
    const unlocked = i < 2;

    const npc: NpcState = {
      id: 'court_consort_' + i,
      name,
      title,
      gender,
      orientation: rollPalaceOrientation(gender, rng),
      group: 'harem',
      age,
      unlocked,
      bond: 150 + Math.floor(rng() * 240),
      hostility: Math.floor(rng() * (state.emp.tyranny >= 60 ? 340 : 240)),
      personality: choose(CONSORT_PERSONALITIES),
      sprite,
      loc: choose(['loc_concubines', 'loc_garden', 'loc_queen', 'loc_home']),
      activity: choose(NPC_ACTIVITIES),
      secret,
      bio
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
