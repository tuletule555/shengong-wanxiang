import type {
  GameItem,
  MaskConfig,
  MaskEffectMods,
  OutfitItem,
  PalaceDecor,
  PetItem,
  PromoRule,
  RankConfig
} from '@/types/game';

export const XUN_NAMES = ['上旬', '中旬', '下旬'] as const;

export const RANKS: RankConfig[] = [
  {
    "level": 1,
    "name": "答应",
    "salary": 20,
    "req": "开局保底",
    "power": "基础宫廷行动"
  },
  {
    "level": 2,
    "name": "常在",
    "salary": 40,
    "req": "8月 · 圣宠295 · 威望190",
    "power": "贴身宫人扩招至 2 人"
  },
  {
    "level": 3,
    "name": "贵人",
    "salary": 80,
    "req": "11月 · 圣宠395 · 威望280",
    "power": "解锁寝宫药圃与御宠领养"
  },
  {
    "level": 4,
    "name": "嫔",
    "salary": 150,
    "req": "15月 · 圣宠500 · 威望390",
    "power": "一宫主位：管辖同宫低位小主、装潢本宫"
  },
  {
    "level": 5,
    "name": "妃",
    "salary": 260,
    "req": "20月 · 圣宠610 · 威望520",
    "power": "参与三年大选秀掌眼、前朝递话渠道"
  },
  {
    "level": 6,
    "name": "贵妃",
    "salary": 400,
    "req": "27月 · 圣宠730 · 威望675",
    "power": "协理六宫权，介入慎刑司裁决"
  },
  {
    "level": 7,
    "name": "皇贵妃",
    "salary": 600,
    "req": "36月 · 圣宠835 · 威望800",
    "power": "副后实权，可发起废后/立储议案"
  },
  {
    "level": 8,
    "name": "皇后",
    "salary": 1000,
    "req": "皇贵妃满12月 · 中宫空缺 · 威望900",
    "power": "执掌凤印：批阅六宫账本、裁决选秀留撂牌子"
  },
  {
    "level": 9,
    "name": "太后 / 女帝",
    "salary": 2000,
    "req": "触发终局条件",
    "power": "君临天下 / 垂帘听政"
  }
];

/**
 * 常规晋升门槛表（严格 0-based 对齐 RANKS[0..6]）：
 * 0=答应, 1=常在, 2=贵人, 3=嫔, 4=妃, 5=贵妃, 6=皇贵妃。
 * 7=皇后须经「中宫空悬 -> 立后大议」晋封，8=太后/女帝由终局触发。
 */
export const PROMO_RULES: PromoRule[] = [
  { favor: 0, prestige: 0, months: 0 },   // 0 答应
  { favor: 295, prestige: 190, months: 8 }, // 1 常在
  { favor: 395, prestige: 280, months: 11 }, // 2 贵人
  { favor: 500, prestige: 390, months: 15 }, // 3 嫔
  { favor: 610, prestige: 520, months: 20 }, // 4 妃
  { favor: 730, prestige: 675, months: 27 }, // 5 贵妃
  { favor: 835, prestige: 800, months: 36 }  // 6 皇贵妃（常规封顶）
];

export const MASKS: MaskConfig[] = [
  {
    "id": "mask_innocent",
    "name": "病弱小白花",
    "desc": "激发保护欲，降低高位戒心，体弱词条效果翻倍"
  },
  {
    "id": "mask_spoiled",
    "name": "娇纵草包",
    "desc": "示弱藏拙，让强敌轻视你的真实心计"
  },
  {
    "id": "mask_pious",
    "name": "淡泊礼佛人",
    "desc": "极受礼佛太后与清冷帝王赏识，破绽增长慢"
  },
  {
    "id": "mask_virtuous",
    "name": "贤良端庄",
    "desc": "威望与中宫好感加成，适配皇后线"
  },
  {
    "id": "mask_clumsy",
    "name": "憨直吃货",
    "desc": "存在感极低，最适合在各宫偷听吃瓜收集把柄"
  },
  {
    "id": "mask_flirty",
    "name": "妖娆宠妃",
    "desc": "圣宠涨速大增，但同时极易拉高后宫敌意"
  },
  {
    "id": "mask_cold_scholar",
    "name": "孤高才女",
    "desc": "专克风雅文青帝王，飞花令与策论压制力强"
  },
  {
    "id": "mask_obedient",
    "name": "怯懦小透明",
    "desc": "大幅降低高位妃嫔敌意，适合前期蛰伏发育"
  }
];

export const MASK_EFFECTS: Record<string, MaskEffectMods> = {
  mask_innocent: { label: '做局暴露-12% · 滑胎定罪+12% · 暗毒概率减半', tablet: 4, lure: 4, yangxin: 0, scSucc: 0, scExp: -12, frame: 12, affairRiskMod: 0, poisonShield: true },
  mask_spoiled: { label: '做局成功+10% · 做局暴露-8% · 养心殿通传-5%', tablet: 0, lure: 2, yangxin: -5, scSucc: 10, scExp: -8, frame: 0, affairRiskMod: 0, poisonShield: false },
  mask_pious: { label: '破绽涨速减半 · 禁欲帝王翻牌+14% · 防暗毒', tablet: 6, lure: 0, yangxin: 4, scSucc: 0, scExp: -6, frame: 4, affairRiskMod: 0, poisonShield: true },
  mask_virtuous: { label: '养心殿通传+12% · 翻牌+6% · 滑胎定罪+8%', tablet: 6, lure: 0, yangxin: 12, scSucc: 0, scExp: 0, frame: 8, affairRiskMod: 2, poisonShield: false },
  mask_clumsy: { label: '盲探易获银两线索 · 私情风声增长-5%', tablet: 0, lure: 0, yangxin: -2, scSucc: 4, scExp: -6, frame: 0, affairRiskMod: -5, poisonShield: false },
  mask_flirty: { label: '翻牌率+16% · 御前偶遇+14% · 做局暴露+6%', tablet: 16, lure: 14, yangxin: 6, scSucc: 0, scExp: 6, frame: 0, affairRiskMod: 2, poisonShield: false },
  mask_cold_scholar: { label: '养心殿通传+8% · 做局成功+8% · 才艺压制', tablet: 4, lure: 6, yangxin: 8, scSucc: 8, scExp: 0, frame: 4, affairRiskMod: 0, poisonShield: false },
  mask_obedient: { label: '做局暴露-14% · 防暗毒 · 私情风声-4% · 翻牌-6%', tablet: -6, lure: -4, yangxin: -4, scSucc: 0, scExp: -14, frame: 0, affairRiskMod: -4, poisonShield: true }
};

export const OUTFITS: OutfitItem[] = [
  {
    "id": "outfit_plain_white",
    "name": "月白素绫",
    "cat": "日常素雅",
    "bonus": "心境 +30 · 降敌意",
    "lookHint": "hero_f1",
    "owned": true
  },
  {
    "id": "outfit_bamboo",
    "name": "竹青襦裙",
    "cat": "日常素雅",
    "bonus": "才艺提升 · 书香气韵",
    "lookHint": "hero_f3",
    "owned": true
  },
  {
    "id": "outfit_lotus",
    "name": "烟雨荷纱",
    "cat": "日常素雅",
    "bonus": "容貌提升 · 温婉柔美",
    "lookHint": "hero_f8",
    "owned": true
  },
  {
    "id": "outfit_peony",
    "name": "牡丹织金",
    "cat": "华贵宫装",
    "bonus": "威望提升 · 容貌提升",
    "lookHint": "hero_f_mature",
    "owned": true
  },
  {
    "id": "outfit_crimson",
    "name": "朱砂锦缎",
    "cat": "华贵宫装",
    "bonus": "圣宠提升 · 艳压群芳",
    "lookHint": "hero_f4",
    "owned": true
  },
  {
    "id": "outfit_phoenix_sim",
    "name": "翟衣仿制",
    "cat": "华贵宫装",
    "bonus": "威望提升（高危越制！）",
    "lookHint": "hero_f_empress",
    "owned": false
  },
  {
    "id": "outfit_feast_gold",
    "name": "万寿鎏金礼服",
    "cat": "华贵宫装",
    "bonus": "万寿节大考评分 +18%",
    "lookHint": "hero_f4",
    "owned": false
  },
  {
    "id": "outfit_exotic",
    "name": "西域红纱",
    "cat": "特殊风情",
    "bonus": "风流帝王圣宠暴涨",
    "lookHint": "hero_f7",
    "owned": true
  },
  {
    "id": "outfit_mourning",
    "name": "素缟祭服",
    "cat": "特殊风情",
    "bonus": "慈宁宫礼佛/祭祀必备",
    "lookHint": "hero_f6",
    "owned": true
  },
  {
    "id": "outfit_classic_old",
    "name": "故人旧制步摇装",
    "cat": "特殊风情",
    "bonus": "触发文青帝王白月光加成",
    "lookHint": "hero_f9",
    "owned": false
  },
  {
    "id": "outfit_hunt",
    "name": "骑射胡服",
    "cat": "特殊风情",
    "bonus": "秋狝遇刺生存率 +25%",
    "lookHint": "hero_f5",
    "owned": true
  },
  {
    "id": "outfit_scholar_male",
    "name": "书生男装",
    "cat": "宫外伪装",
    "bonus": "微服妆造·出宫仍须宫门验放",
    "lookHint": "hero_m3",
    "owned": true
  },
  {
    "id": "outfit_knight_male",
    "name": "江湖劲装",
    "cat": "宫外伪装",
    "bonus": "夜探鬼市与密道脱身加成",
    "lookHint": "hero_m5",
    "owned": false
  },
  {
    "id": "outfit_empress",
    "name": "皇后朝服",
    "cat": "凤主礼服",
    "bonus": "威望提升 · 六宫臣服",
    "lookHint": "hero_f_empress",
    "owned": false
  },
  {
    "id": "outfit_emperor_female",
    "name": "十二章龙袍",
    "cat": "凤主礼服",
    "bonus": "登基女帝终局专属礼服",
    "lookHint": "hero_f_empress",
    "owned": false
  }
];

export const PETS: PetItem[] = [
  {
    "id": "pet_cat",
    "name": "御猫 · 雪团",
    "desc": "每日撸猫心境 +80，偶遇皇帝时触发萌宠破冰",
    "icon": "cat",
    "owned": true
  },
  {
    "id": "pet_fox",
    "name": "白狐 · 灵素",
    "desc": "嗅觉敏锐，识破膳食暗毒概率 +20%",
    "icon": "sparkles",
    "owned": false
  },
  {
    "id": "pet_pigeon",
    "name": "信鸽 · 追风",
    "desc": "宫外密信传递时间缩短，可直达城郊别院",
    "icon": "feather",
    "owned": true
  },
  {
    "id": "pet_thrush",
    "name": "画眉 · 翠羽",
    "desc": "才艺提升，偶能学舌泄露出宫人窃窃私语",
    "icon": "music",
    "owned": false
  }
];

export const ITEMS_60: GameItem[] = [
  {
    "id": "incense_calm",
    "name": "安神沉水香",
    "cat": "调香养颜",
    "price": 35,
    "qty": 1,
    "desc": "心境 +120，夜寝安神降郁结",
    "fx": {
      "mood": 12
    }
  },
  {
    "id": "incense_allure",
    "name": "醉春合欢香",
    "cat": "调香养颜",
    "price": 80,
    "qty": 0,
    "desc": "点香熏衣，提高下旬递牌比选的权重",
    "fx": {}
  },
  {
    "id": "incense_sandal",
    "name": "慈宁檀香",
    "cat": "调香养颜",
    "price": 55,
    "qty": 0,
    "desc": "赠予太后好感大增，礼佛抄经必备",
    "fx": {
      "prestige": 3
    }
  },
  {
    "id": "incense_snow",
    "name": "鹅梨帐中香",
    "cat": "调香养颜",
    "price": 95,
    "qty": 0,
    "desc": "宫廷名香，容貌提升、心境 +60",
    "fx": {
      "beauty": 4,
      "mood": 6
    }
  },
  {
    "id": "beauty_jade_cream",
    "name": "玉容珍珠膏",
    "cat": "调香养颜",
    "price": 65,
    "qty": 0,
    "desc": "容貌提升，润肤驻颜",
    "fx": {
      "beauty": 5
    }
  },
  {
    "id": "beauty_rose_dew",
    "name": "蔷薇花露",
    "cat": "调香养颜",
    "price": 40,
    "qty": 0,
    "desc": "容貌提升、心境 +50",
    "fx": {
      "beauty": 3,
      "mood": 5
    }
  },
  {
    "id": "beauty_rouge_box",
    "name": "江南胭脂匣",
    "cat": "调香养颜",
    "price": 50,
    "qty": 1,
    "desc": "容貌提升，亦是极佳姐妹赠礼",
    "fx": {
      "beauty": 4
    }
  },
  {
    "id": "beauty_hair_oil",
    "name": "桂花头油",
    "cat": "调香养颜",
    "price": 30,
    "qty": 0,
    "desc": "容貌提升、心境 +40",
    "fx": {
      "beauty": 2,
      "mood": 4
    }
  },
  {
    "id": "med_avoid_soup",
    "name": "避子汤",
    "cat": "医理子嗣",
    "price": 45,
    "qty": 0,
    "desc": "规避当月受孕风险，体质 -20",
    "fx": {
      "health": -2
    }
  },
  {
    "id": "med_fertility_tea",
    "name": "坐胎暖宫茶",
    "cat": "医理子嗣",
    "price": 90,
    "qty": 0,
    "desc": "有受孕机会时，伴驾自动用一份以提高几率。也可单独服用补养体质",
    "fx": {
      "health": 4
    }
  },
  {
    "id": "med_fetal_tonic",
    "name": "固本安胎散",
    "cat": "医理子嗣",
    "price": 110,
    "qty": 0,
    "desc": "十月护胎必备，抵御一次暗算滑胎",
    "fx": {
      "health": 6
    }
  },
  {
    "id": "med_vital_pill",
    "name": "参茸补元丹",
    "cat": "医理子嗣",
    "price": 120,
    "qty": 0,
    "desc": "体质 +120，大病初愈回血神药",
    "fx": {
      "health": 12
    }
  },
  {
    "id": "med_bird_nest",
    "name": "血燕窝",
    "cat": "医理子嗣",
    "price": 85,
    "qty": 0,
    "desc": "体质 +60、容貌提升",
    "fx": {
      "health": 6,
      "beauty": 3
    }
  },
  {
    "id": "med_ginseng",
    "name": "百年老山参",
    "cat": "医理子嗣",
    "price": 220,
    "qty": 0,
    "desc": "体质 +200，危急关头续命奇珍",
    "fx": {
      "health": 20
    }
  },
  {
    "id": "med_child_tonic",
    "name": "小儿保和丸",
    "cat": "医理子嗣",
    "price": 60,
    "qty": 0,
    "desc": "皇嗣健康 +15，防风寒疾厄",
    "fx": {
      "mood": 5
    }
  },
  {
    "id": "med_silver_needle",
    "name": "验毒银针套",
    "cat": "医理子嗣",
    "price": 75,
    "qty": 0,
    "desc": "常备随身，大幅提升膳食验毒察觉率",
    "fx": {
      "cunning": 3
    }
  },
  {
    "id": "poison_insomnia",
    "name": "失眠散",
    "cat": "毒药秘药",
    "price": 70,
    "qty": 0,
    "desc": "做局道具：令目标夜不能寐、容貌体质双降",
    "fx": {
      "cunning": 2,
      "ruthless": 3
    }
  },
  {
    "id": "poison_musk",
    "name": "寒麝香",
    "cat": "毒药秘药",
    "price": 140,
    "qty": 0,
    "desc": "做局道具：隐蔽损孕奇药，破绽极低",
    "fx": {
      "ruthless": 6
    }
  },
  {
    "id": "poison_saffron",
    "name": "红花汁",
    "cat": "毒药秘药",
    "price": 130,
    "qty": 0,
    "desc": "做局道具：烈性落胎药，高风险高威力",
    "fx": {
      "ruthless": 8
    }
  },
  {
    "id": "poison_rash",
    "name": "毁容花粉",
    "cat": "毒药秘药",
    "price": 115,
    "qty": 0,
    "desc": "做局道具：令政敌容貌大损、失宠于御前",
    "fx": {
      "ruthless": 6
    }
  },
  {
    "id": "poison_slow",
    "name": "牵机慢毒",
    "cat": "毒药秘药",
    "price": 180,
    "qty": 0,
    "desc": "做局道具：无色无味慢性蚕食体质",
    "fx": {
      "ruthless": 9
    }
  },
  {
    "id": "poison_mute",
    "name": "失声散",
    "cat": "毒药秘药",
    "price": 125,
    "qty": 0,
    "desc": "做局道具：令目标大考献艺或御前对质失声",
    "fx": {
      "ruthless": 5
    }
  },
  {
    "id": "poison_fatal",
    "name": "鹤顶红",
    "cat": "毒药秘药",
    "price": 320,
    "qty": 0,
    "desc": "剧毒绝命药，一旦暴露即抄家大罪",
    "fx": {
      "ruthless": 12
    }
  },
  {
    "id": "poison_emperor_slow",
    "name": "慢性温毒·龙涎暗药",
    "cat": "毒药秘药",
    "price": 450,
    "qty": 0,
    "desc": "逼宫/垂帘暗线秘药，缓慢削弱帝王精力",
    "fx": {
      "ruthless": 15
    }
  },
  {
    "id": "anti_basic",
    "name": "清灵解毒丸",
    "cat": "解药急救",
    "price": 65,
    "qty": 1,
    "desc": "化解常规失眠散、花粉等轻毒，体质 +50",
    "fx": {
      "health": 5
    }
  },
  {
    "id": "anti_musk",
    "name": "驱寒护脉丹",
    "cat": "解药急救",
    "price": 120,
    "qty": 0,
    "desc": "专解寒麝香与红花残留寒毒，体质 +80",
    "fx": {
      "health": 8
    }
  },
  {
    "id": "anti_universal",
    "name": "百草解毒散",
    "cat": "解药急救",
    "price": 240,
    "qty": 0,
    "desc": "太医秘制，可解牵机慢毒等多数奇毒",
    "fx": {
      "health": 14
    }
  },
  {
    "id": "anti_fakedeath",
    "name": "龟息假死丸",
    "cat": "解药急救",
    "price": 380,
    "qty": 0,
    "desc": "触发「假死逍遥」或危机金蝉脱壳核心道具",
    "fx": {
      "cunning": 5
    }
  },
  {
    "id": "anti_mind_calm",
    "name": "清心宁神汤",
    "cat": "解药急救",
    "price": 45,
    "qty": 0,
    "desc": "心境 +160，迅速驱散深宫郁结",
    "fx": {
      "mood": 16
    }
  },
  {
    "id": "anti_hangover",
    "name": "醒醒酒汤",
    "cat": "解药急救",
    "price": 25,
    "qty": 0,
    "desc": "宫宴献殷勤利器，体质 +30、圣宠提升",
    "fx": {
      "health": 3,
      "favor": 3
    }
  },
  {
    "id": "gift_tea",
    "name": "雨前龙井",
    "cat": "礼品教具",
    "price": 40,
    "qty": 0,
    "desc": "雅致清茶，赠予文臣/清高妃嫔好感提升",
    "fx": {
      "mood": 4
    }
  },
  {
    "id": "gift_sachet",
    "name": "亲绣香囊",
    "cat": "礼品教具",
    "price": 35,
    "qty": 1,
    "desc": "玲珑巧手自制可升档，可作相熟之人的见面礼",
    "fx": {
      "talent": 3
    }
  },
  {
    "id": "gift_wine",
    "name": "桂花陈酿",
    "cat": "礼品教具",
    "price": 55,
    "qty": 0,
    "desc": "中秋/宫宴助兴佳酿，赠侍卫王爷好感大增",
    "fx": {
      "mood": 5
    }
  },
  {
    "id": "gift_sutra",
    "name": "手抄佛经",
    "cat": "礼品教具",
    "price": 30,
    "qty": 0,
    "desc": "慈宁宫请安必备，大幅提升太后好感并降破绽",
    "fx": {
      "mood": 6,
      "maskCrack": -6
    }
  },
  {
    "id": "gift_jade",
    "name": "羊脂白玉佩",
    "cat": "礼品教具",
    "price": 130,
    "qty": 0,
    "desc": "贵重定情与拉拢厚礼，威望提升",
    "fx": {
      "prestige": 4
    }
  },
  {
    "id": "gift_birthday_mid",
    "name": "苏绣屏风",
    "cat": "礼品教具",
    "price": 180,
    "qty": 0,
    "desc": "万寿节中阶贺礼，稳妥加分",
    "fx": {
      "prestige": 6
    }
  },
  {
    "id": "gift_birthday_top",
    "name": "前朝孤本名画",
    "cat": "礼品教具",
    "price": 360,
    "qty": 0,
    "desc": "万寿节顶阶贺礼，惊艳满朝（抠门帝慎送）",
    "fx": {
      "prestige": 12
    }
  },
  {
    "id": "edu_classics",
    "name": "大儒孤本策论集",
    "cat": "礼品教具",
    "price": 150,
    "qty": 0,
    "desc": "皇嗣教具：才学提升、骄纵度 -15（防猪队友！）",
    "fx": {
      "talent": 5
    }
  },
  {
    "id": "scheme_hanky",
    "name": "仿制绣帕",
    "cat": "做局嫁祸",
    "price": 60,
    "qty": 0,
    "desc": "嫁祸槽道具：降低做局暴露破绽 15%",
    "fx": {
      "cunning": 2
    }
  },
  {
    "id": "scheme_doll",
    "name": "厌胜巫蛊人偶",
    "cat": "做局嫁祸",
    "price": 160,
    "qty": 0,
    "desc": "高危做局物：一旦栽赃成功可直废高位妃嫔",
    "fx": {
      "ruthless": 7
    }
  },
  {
    "id": "scheme_ledger",
    "name": "伪造账册",
    "cat": "做局嫁祸",
    "price": 140,
    "qty": 0,
    "desc": "嫁祸/扳倒协理六宫者利器，威望提升",
    "fx": {
      "cunning": 4
    }
  },
  {
    "id": "scheme_scissors",
    "name": "特制丝刃",
    "cat": "做局嫁祸",
    "price": 85,
    "qty": 0,
    "desc": "暗中破坏政敌大考华服或琴弦",
    "fx": {
      "cunning": 3
    }
  },
  {
    "id": "scheme_fake_letter",
    "name": "仿笔伪信",
    "cat": "做局嫁祸",
    "price": 125,
    "qty": 0,
    "desc": "离间帝后或伪造私通证物，掩护值极高",
    "fx": {
      "cunning": 4
    }
  },
  {
    "id": "scheme_bribe_token",
    "name": "银票通兑凭证",
    "cat": "做局嫁祸",
    "price": 150,
    "qty": 0,
    "desc": "内务府与慎刑司打点硬通货",
    "fx": {
      "prestige": 3
    }
  },
  {
    "id": "scheme_confess_note",
    "name": "串供暗条",
    "cat": "做局嫁祸",
    "price": 110,
    "qty": 0,
    "desc": "慎刑司审讯保人或反咬一口核心道具",
    "fx": {
      "cunning": 4
    }
  },
  {
    "id": "scheme_praise_trap",
    "name": "捧杀诗集·奢靡奇玩",
    "cat": "做局嫁祸",
    "price": 135,
    "qty": 0,
    "desc": "暗中送予政敌皇子，拉高其骄纵度诱发闯祸反噬",
    "fx": {
      "cunning": 5
    }
  },
  {
    "id": "intel_rumor_pack",
    "name": "宫闱秘闻录",
    "cat": "情报出宫",
    "price": 90,
    "qty": 0,
    "desc": "随机揭晓 1 条各宫隐藏把柄，心计提升",
    "fx": {
      "cunning": 4
    }
  },
  {
    "id": "intel_palace_map",
    "name": "内廷暗哨图",
    "cat": "情报出宫",
    "price": 120,
    "qty": 0,
    "desc": "夜探冷宫与偷听墙角潜行检定成功率 +25%",
    "fx": {
      "cunning": 4
    }
  },
  {
    "id": "intel_cipher_book",
    "name": "密信密码本",
    "cat": "情报出宫",
    "price": 110,
    "qty": 0,
    "desc": "密信传书加密，即便被截获亦可免罪",
    "fx": {
      "cunning": 3
    }
  },
  {
    "id": "intel_disguise_pass",
    "name": "内务府出宫腰牌",
    "cat": "情报出宫",
    "price": 160,
    "qty": 0,
    "desc": "可重复使用的正规腰牌。每月首次出宫前验牌登记，当月通用，不重复办理。",
    "fx": {
      "prestige": 2
    }
  },
  {
    "id": "intel_makeup_kit",
    "name": "梨园易容匣",
    "cat": "情报出宫",
    "price": 145,
    "qty": 0,
    "desc": "提高乔装潜出的成功率，也可用于脱身。易容匣本身不是通行许可。",
    "fx": {
      "cunning": 3
    }
  },
  {
    "id": "intel_court_gazette",
    "name": "前朝邸报密抄",
    "cat": "情报出宫",
    "price": 95,
    "qty": 0,
    "desc": "洞察前朝政局，养心殿策论分忧加成，民望提升",
    "fx": {
      "popularity": 4,
      "cunning": 3
    }
  },
  {
    "id": "rare_snow_lotus",
    "name": "天山雪域圣莲",
    "cat": "绝版终局",
    "price": 520,
    "qty": 0,
    "desc": "起死回生级奇珍，体质 +350 或救治濒危皇嗣",
    "fx": {
      "health": 35
    }
  },
  {
    "id": "rare_talisman",
    "name": "禁军虎符残片",
    "cat": "绝版终局",
    "price": 680,
    "qty": 0,
    "desc": "宫禁兵权提升，发动铁血逼宫核心信物",
    "fx": {
      "military": 25
    }
  },
  {
    "id": "rare_edict_blank",
    "name": "空白圣旨·太后密诏",
    "cat": "绝版终局",
    "price": 750,
    "qty": 0,
    "desc": "法理大义凭证，逼宫/垂帘/登基女帝关键物",
    "fx": {
      "prestige": 18
    }
  },
  {
    "id": "rare_zither_score",
    "name": "失传广陵古谱",
    "cat": "绝版终局",
    "price": 420,
    "qty": 0,
    "desc": "才艺提升，万寿献艺绝杀曲谱",
    "fx": {
      "talent": 18
    }
  },
  {
    "id": "rare_map_escape",
    "name": "皇城密道图",
    "cat": "绝版终局",
    "price": 480,
    "qty": 0,
    "desc": "逼宫失败触发「密道余生」或携带心上人私奔必备",
    "fx": {
      "cunning": 8
    }
  },
  {
    "id": "rare_amnesty_plate",
    "name": "御赐免死金牌",
    "cat": "绝版终局",
    "price": 800,
    "qty": 0,
    "desc": "抵消一次赐死/抄家绝境，堪称护身符",
    "fx": {
      "prestige": 15
    }
  },
  {
    "id": "rare_foreign_seal",
    "name": "异邦盟约密印",
    "cat": "绝版终局",
    "price": 560,
    "qty": 0,
    "desc": "与敌国质子联手跨国权谋或远走塞外凭证",
    "fx": {
      "family": 12
    }
  },
  {
    "id": "rare_black_powder",
    "name": "火器·暗卫死士令",
    "cat": "绝版终局",
    "price": 720,
    "qty": 0,
    "desc": "宫禁兵权提升、狠辣度提升，三日宫变终极杀器",
    "fx": {
      "military": 20,
      "ruthless": 15
    }
  }
];

export const DEFAULT_PALACE_DECORS: PalaceDecor[] = [
  { id: 'decor_bamboo', name: '素雅竹轩', cost: 0, owned: true, bonus: '心境 +30 · 雅致清幽' },
  { id: 'decor_incense', name: '沉香暖阁', cost: 180, owned: false, bonus: '体质 +50 · 冬日防寒防暗算' },
  { id: 'decor_gold', name: '金玉满堂', cost: 320, owned: false, bonus: '威望提升 · 震慑同宫小主' },
  { id: 'decor_plum', name: '梅雪幽居', cost: 240, owned: false, bonus: '圣宠提升 · 文青帝王最爱' }
];

export const CRAFT_RECIPES = [
  { id: 'incense_calm', cost: 20, desc: '心境 +120 · 冷层零行动点消耗' },
  { id: 'beauty_jade_cream', cost: 35, desc: '容貌提升 · 润肤驻颜' },
  { id: 'anti_basic', cost: 35, desc: '化解常规轻毒 · 体质 +50' },
  { id: 'med_fetal_tonic', cost: 60, desc: '十月护胎 · 抵御暗算' },
  { id: 'poison_insomnia', cost: 45, desc: '做局秘药 · 令目标失眠' }
] as const;
