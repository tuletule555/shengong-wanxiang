import type {
  EmperorLookItem,
  LookItem,
  OriginConfig,
  PersonalityConfig,
  TraitConfig
} from '@/types/game';

export const EMPEROR_LOOKS: EmperorLookItem[] = [
  {
    id: 'emperor',
    name: '玄金真龙',
    tag: '玄黑龙袍 · 沉稳威严',
    desc: '玄黑盘金龙袍配玉带紫冠，眉目深邃如渊，自带九五威仪。'
  },
  {
    id: 'hero_m14',
    name: '明黄御袍',
    tag: '明黄织金 · 温润清贵',
    desc: '明黄云纹常服垂翡翠玉佩，笑意温和却藏帝王衡度。'
  },
  {
    id: 'hero_m19',
    name: '白金征袍',
    tag: '龙纹战甲 · 铁血英武',
    desc: '白金龙鳞肩甲配赤红大氅，按剑而立，一派开疆拓土之气。'
  },
  {
    id: 'hero_m15',
    name: '墨枫银冠',
    tag: '玄衣枫红 · 冷冽禁欲',
    desc: '银冠束发、玄袍绣绯枫，眉眼清寒孤峭，深不可测。'
  },
  {
    id: 'hero_m18',
    name: '玄绯折扇',
    tag: '赤墨金鹤 · 风流难测',
    desc: '黑红仙鹤华服执金面折扇，桃花眼含笑，亦正亦邪。'
  },
  {
    id: 'hero_m2',
    name: '藏青云鹤',
    tag: '藏青织金 · 俊雅克己',
    desc: '藏青流云仙鹤常服配金丝玉扣，清朗沉静，风度俨然。'
  }
];

export const LOOKS: LookItem[] = [
  {
    "id": "hero_f19",
    "name": "雪月仙姿",
    "gender": "female",
    "stage": "妙龄",
    "tag": "冰蓝银月",
    "initial": true
  },
  {
    "id": "hero_f20",
    "name": "赤焰牡丹",
    "gender": "female",
    "stage": "妙龄",
    "tag": "朱金国色",
    "initial": true
  },
  {
    "id": "hero_f21",
    "name": "鲛纱碧落",
    "gender": "female",
    "stage": "妙龄",
    "tag": "碧水鲛绡",
    "initial": true
  },
  {
    "id": "hero_f22",
    "name": "幽兰墨梅",
    "gender": "female",
    "stage": "妙龄",
    "tag": "玄墨暗香",
    "initial": true
  },
  {
    "id": "hero_f23",
    "name": "敦煌飞天",
    "gender": "female",
    "stage": "妙龄",
    "tag": "青金披帛",
    "initial": true
  },
  {
    "id": "hero_f24",
    "name": "樱雪琉璃",
    "gender": "female",
    "stage": "妙龄",
    "tag": "绯樱珠玉",
    "initial": true
  },
  {
    "id": "hero_f1",
    "name": "烟雨清雅",
    "gender": "female",
    "stage": "妙龄",
    "tag": "月白青纱",
    "initial": true
  },
  {
    "id": "hero_f2",
    "name": "杏桃春娇",
    "gender": "female",
    "stage": "妙龄",
    "tag": "粉黛宫装",
    "initial": true
  },
  {
    "id": "hero_f3",
    "name": "书香青玉",
    "gender": "female",
    "stage": "妙龄",
    "tag": "清流执扇",
    "initial": true
  },
  {
    "id": "hero_f4",
    "name": "娇艳朱绯",
    "gender": "female",
    "stage": "妙龄",
    "tag": "朱红鎏金",
    "initial": true
  },
  {
    "id": "hero_f5",
    "name": "将门飒爽",
    "gender": "female",
    "stage": "妙龄",
    "tag": "青红骑装",
    "initial": true
  },
  {
    "id": "hero_f6",
    "name": "病弱怜人",
    "gender": "female",
    "stage": "妙龄",
    "tag": "紫雾白裘",
    "initial": true
  },
  {
    "id": "hero_f7",
    "name": "异域红纱",
    "gender": "female",
    "stage": "妙龄",
    "tag": "西域明珠",
    "initial": true
  },
  {
    "id": "hero_f8",
    "name": "江南温婉",
    "gender": "female",
    "stage": "妙龄",
    "tag": "杏荷香囊",
    "initial": true
  },
  {
    "id": "hero_f9",
    "name": "冷艳孤傲",
    "gender": "female",
    "stage": "妙龄",
    "tag": "墨蓝银鹤",
    "initial": true
  },
  {
    "id": "hero_f10",
    "name": "灵动少女",
    "gender": "female",
    "stage": "妙龄",
    "tag": "春桃双髻",
    "initial": true
  },
  {
    "id": "hero_f11",
    "name": "清雅玉兰",
    "gender": "female",
    "stage": "妙龄",
    "tag": "素白兰钗",
    "initial": true
  },
  {
    "id": "hero_f12",
    "name": "明艳海棠",
    "gender": "female",
    "stage": "妙龄",
    "tag": "绯红海棠",
    "initial": true
  },
  {
    "id": "hero_f13",
    "name": "碧翠兰芝",
    "gender": "female",
    "stage": "妙龄",
    "tag": "翠柳兰芝",
    "initial": true
  },
  {
    "id": "hero_f14",
    "name": "紫藤幽兰",
    "gender": "female",
    "stage": "妙龄",
    "tag": "丁香紫藤",
    "initial": true
  },
  {
    "id": "hero_f15",
    "name": "水墨青莲",
    "gender": "female",
    "stage": "妙龄",
    "tag": "水墨青莲",
    "initial": true
  },
  {
    "id": "hero_f16",
    "name": "金桂明黄",
    "gender": "female",
    "stage": "妙龄",
    "tag": "鹅黄金桂",
    "initial": true
  },
  {
    "id": "hero_f17",
    "name": "绯梅雪貂",
    "gender": "female",
    "stage": "妙龄",
    "tag": "红梅白裘",
    "initial": true
  },
  {
    "id": "hero_f18",
    "name": "烟霞绯粉",
    "gender": "female",
    "stage": "妙龄",
    "tag": "晚霞轻纱",
    "initial": true
  },
  {
    "id": "hero_f_mature",
    "name": "盛年贵妃",
    "gender": "female",
    "stage": "盛年",
    "tag": "绛紫华服",
    "initial": false
  },
  {
    "id": "hero_f_empress",
    "name": "凤主朝服",
    "gender": "female",
    "stage": "盛年",
    "tag": "凤冠翟衣",
    "initial": false
  },
  {
    "id": "hero_f_elder",
    "name": "垂帘太后",
    "gender": "female",
    "stage": "老年",
    "tag": "尊荣鹤氅",
    "initial": false
  },
  {
    "id": "hero_m17",
    "name": "白衣谪仙",
    "gender": "male",
    "stage": "妙龄",
    "tag": "素雪玉冠",
    "initial": true
  },
  {
    "id": "hero_m18",
    "name": "绯衣妖孽",
    "gender": "male",
    "stage": "妙龄",
    "tag": "赤墨金鹤",
    "initial": true
  },
  {
    "id": "hero_m19",
    "name": "金甲少年",
    "gender": "male",
    "stage": "妙龄",
    "tag": "白金战袍",
    "initial": true
  },
  {
    "id": "hero_m20",
    "name": "墨玉世子",
    "gender": "male",
    "stage": "妙龄",
    "tag": "玄墨翡翠",
    "initial": true
  },
  {
    "id": "hero_m21",
    "name": "异域金眸",
    "gender": "male",
    "stage": "妙龄",
    "tag": "靛蓝鎏金",
    "initial": true
  },
  {
    "id": "hero_m22",
    "name": "紫霄清客",
    "gender": "male",
    "stage": "妙龄",
    "tag": "紫藤玉笛",
    "initial": true
  },
  {
    "id": "hero_m1",
    "name": "清冷玉面",
    "gender": "male",
    "stage": "妙龄",
    "tag": "素白青衫",
    "initial": true
  },
  {
    "id": "hero_m3",
    "name": "温润书生",
    "gender": "male",
    "stage": "妙龄",
    "tag": "青竹执扇",
    "initial": true
  },
  {
    "id": "hero_m4",
    "name": "妖冶绛紫",
    "gender": "male",
    "stage": "妙龄",
    "tag": "紫金魅影",
    "initial": true
  },
  {
    "id": "hero_m5",
    "name": "飒爽世子",
    "gender": "male",
    "stage": "妙龄",
    "tag": "松绿佩剑",
    "initial": true
  },
  {
    "id": "hero_m6",
    "name": "病弱雪狐",
    "gender": "male",
    "stage": "妙龄",
    "tag": "霜蓝狐裘",
    "initial": true
  },
  {
    "id": "hero_m7",
    "name": "异域俊美",
    "gender": "male",
    "stage": "妙龄",
    "tag": "绯金异邦",
    "initial": true
  },
  {
    "id": "hero_m9",
    "name": "玉树临风",
    "gender": "male",
    "stage": "妙龄",
    "tag": "月白玉冠",
    "initial": true
  },
  {
    "id": "hero_m10",
    "name": "红衣少年",
    "gender": "male",
    "stage": "妙龄",
    "tag": "赤红金纹",
    "initial": true
  },
  {
    "id": "hero_m11",
    "name": "杏色温雅",
    "gender": "male",
    "stage": "妙龄",
    "tag": "暖杏儒袍",
    "initial": true
  },
  {
    "id": "hero_m12",
    "name": "青衫清逸",
    "gender": "male",
    "stage": "妙龄",
    "tag": "竹青文士",
    "initial": true
  },
  {
    "id": "hero_m13",
    "name": "霜雪白衣",
    "gender": "male",
    "stage": "妙龄",
    "tag": "素雪银纹",
    "initial": true
  },
  {
    "id": "hero_m14",
    "name": "琥珀暖褐",
    "gender": "male",
    "stage": "妙龄",
    "tag": "琥珀锦袍",
    "initial": true
  },
  {
    "id": "hero_m15",
    "name": "玄墨红枫",
    "gender": "male",
    "stage": "妙龄",
    "tag": "玄衣枫红",
    "initial": true
  },
  {
    "id": "hero_m16",
    "name": "浅紫兰亭",
    "gender": "male",
    "stage": "妙龄",
    "tag": "浅紫折扇",
    "initial": true
  },
  {
    "id": "hero_m2",
    "name": "沉稳玄衣",
    "gender": "male",
    "stage": "盛年",
    "tag": "玄墨金纹",
    "initial": false
  },
  {
    "id": "hero_m8",
    "name": "墨蓝权臣",
    "gender": "male",
    "stage": "盛年",
    "tag": "深蓝云纹",
    "initial": false
  }
];

export const ORIGINS: OriginConfig[] = [
  {
    "id": "origin_poor",
    "name": "寒门庶女",
    "maleName": "寒门庶子",
    "rankIdx": 0,
    "silver": 80,
    "family": 10,
    "desc": "帝王忌惮极低，极易结识寒门举子",
    "fx": {
      "suspicion": -8
    }
  },
  {
    "id": "origin_scholar",
    "name": "书香清流",
    "maleName": "书香清流",
    "rankIdx": 1,
    "silver": 150,
    "family": 30,
    "desc": "才艺提升，太后初始好感提升",
    "fx": {
      "talent": 15
    }
  },
  {
    "id": "origin_merchant",
    "name": "江南商贾",
    "maleName": "江南商贾",
    "rankIdx": 1,
    "silver": 450,
    "family": 20,
    "desc": "初始自带暗账绝活基础，银两充裕",
    "fx": {
      "cunning": 6
    }
  },
  {
    "id": "origin_official",
    "name": "地方官宦",
    "maleName": "地方官宦",
    "rankIdx": 1,
    "silver": 200,
    "family": 35,
    "desc": "均衡开局，无明显短板",
    "fx": {
      "prestige": 6
    }
  },
  {
    "id": "origin_general",
    "name": "武将勋贵",
    "maleName": "武将勋贵",
    "rankIdx": 2,
    "silver": 260,
    "family": 60,
    "desc": "体质 +150，兵权亲和度高，帝王初始忌惮 +150",
    "fx": {
      "health": 15,
      "military": 15,
      "suspicion": 15
    }
  },
  {
    "id": "origin_prime",
    "name": "名门嫡女",
    "maleName": "名门嫡子",
    "rankIdx": 2,
    "silver": 350,
    "family": 70,
    "desc": "威望提升，高位妃嫔初始敌意 +150",
    "fx": {
      "prestige": 20
    }
  }
];

export const PC_PERSONALITIES: PersonalityConfig[] = [
  {
    "id": "pc_ambitious",
    "name": "野心勃勃",
    "desc": "心计/威望成长 +10%，适配皇后/女帝/逼宫线"
  },
  {
    "id": "pc_pragmatic",
    "name": "冷静利己",
    "desc": "心境跌落慢，算账与借刀杀人成功率修正高"
  },
  {
    "id": "pc_gentle",
    "name": "外柔内韧",
    "desc": "不易拉仇恨，极易收编附庸姐妹与结交知己"
  },
  {
    "id": "pc_hedonist",
    "name": "咸鱼享乐",
    "desc": "寝宫生活心境恢复翻倍，适合搞钱/养宠/私奔"
  },
  {
    "id": "pc_vengeful",
    "name": "睚眦必报",
    "desc": "触发恩怨复仇做局时，心计与狠辣度爆发加成"
  },
  {
    "id": "pc_romantic",
    "name": "情深孤勇",
    "desc": "更善与人叙话，私下情意仍需经得起时间"
  },
  {
    "id": "pc_chaotic",
    "name": "戏精搅局",
    "desc": "最爱看后宫修罗场，造谣传播与离间计加成"
  },
  {
    "id": "pc_aloof",
    "name": "清高孤傲",
    "desc": "才艺与策论加成，但易因不屑捧场得罪世家宠妃"
  }
];

export const TRAITS: TraitConfig[] = [
  {
    "id": "trait_beauty",
    "name": "倾国倾城",
    "desc": "容貌提升，侍寝与偶遇圣宠获取 +20%"
  },
  {
    "id": "trait_herbal",
    "name": "略通药理",
    "desc": "调香与药理初始解锁，中慢毒察觉率 +30%"
  },
  {
    "id": "trait_weak",
    "name": "体弱畏寒",
    "desc": "初始体质 -120，但「病弱小白花」假面效果翻倍"
  },
  {
    "id": "trait_sharp",
    "name": "过目不忘",
    "desc": "心计提升，御前举证与飞花令胜率加成"
  },
  {
    "id": "trait_lucky",
    "name": "福泽深厚",
    "desc": "福缘提升，遭遇随机暗算时易触发贵人解围"
  },
  {
    "id": "trait_silver_tongue",
    "name": "巧舌如簧",
    "desc": "擅长言辞周旋与散播流言"
  },
  {
    "id": "trait_wealthy",
    "name": "生财有道",
    "desc": "宫外暗庄月收益 +30%"
  },
  {
    "id": "trait_cold",
    "name": "心如磐石",
    "desc": "心境郁结增长减半，狠辣度上限解锁更快"
  },
  {
    "id": "trait_martial",
    "name": "将门虎女",
    "desc": "遇刺/秋狝/逼宫生存率大增，禁军侍卫好感易涨"
  },
  {
    "id": "trait_occult",
    "name": "通晓星象",
    "desc": "佛理玄学绝活效率翻倍，国师/太后好感提升"
  },
  {
    "id": "trait_artisan",
    "name": "玲珑巧手",
    "desc": "自制万寿节贺礼与手艺礼品品质 +1 档"
  },
  {
    "id": "trait_rebirth",
    "name": "前世残梦",
    "desc": "心计提升，开局直接揭晓 1 名高位妃嫔隐藏把柄"
  }
];

export const EMP_PERSONALITIES: PersonalityConfig[] = [
  {
    "id": "emp_suspicious",
    "name": "冷漠多疑",
    "desc": "忌惮增长 ×1.5，极反感后宫干政与皇子结党"
  },
  {
    "id": "emp_playboy",
    "name": "风流薄情",
    "desc": "圣宠易衰，近两月伴驾或办好御前差事可缓解"
  },
  {
    "id": "emp_obsessive",
    "name": "偏执深情",
    "desc": "圣宠达 80 几乎不衰减，但发现私通直接触发极刑"
  },
  {
    "id": "emp_kind",
    "name": "宽厚守成",
    "desc": "忌惮增长 ×0.7，重贤德与子嗣，易走贤后线"
  },
  {
    "id": "emp_fierce",
    "name": "雄才暴烈",
    "desc": "重前朝策论与家世功勋，翻脸惩罚极重"
  },
  {
    "id": "emp_weak",
    "name": "病弱傀儡",
    "desc": "精力偏低，极易被太后或权臣左右，适合逼宫/垂帘"
  },
  {
    "id": "emp_ascetic",
    "name": "清冷禁欲",
    "desc": "极难翻牌侍寝，重佛理玄学与国师谶语"
  },
  {
    "id": "emp_miser",
    "name": "务实抠门",
    "desc": "厌恶奢靡铺张，最赏识会省钱、能充盈国库的妃嫔"
  },
  {
    "id": "emp_literary",
    "name": "风雅文青",
    "desc": "极重诗书才艺、飞花令与故人白月光情结"
  },
  {
    "id": "emp_capricious",
    "name": "喜怒无常",
    "desc": "赏罚全凭心情，可能连升三级也可能瞬间降位"
  },
  {
    "id": "emp_filial",
    "name": "敬母孝顺",
    "desc": "太后好感几乎等同免死金牌与晋升直通车"
  },
  {
    "id": "emp_disguised",
    "name": "腹黑隐忍",
    "desc": "表面示弱实则暗集各家把柄，贸然逼宫极易反杀"
  }
];

export const DOWAGER_PERSONALITIES: PersonalityConfig[] = [
  {
    "id": "dowager_buddhist",
    "name": "礼佛淡泊",
    "desc": "不喜血腥争斗，重手抄佛经与安分守己"
  },
  {
    "id": "dowager_iron",
    "name": "铁腕干政",
    "desc": "手握前朝后宫实权，赏识能帮她压制政敌的聪明人"
  },
  {
    "id": "dowager_clan",
    "name": "偏袒母族",
    "desc": "极度护短外戚妃嫔，替她母族挡灾便成心腹"
  },
  {
    "id": "dowager_heir",
    "name": "重规爱嗣",
    "desc": "谁生皇嗣、谁懂宫规谁就是她眼里的香饽饽"
  },
  {
    "id": "dowager_schemer",
    "name": "笑面慈姑",
    "desc": "表面赏赐不断，最爱挑拨后宫互耗、坐山观虎斗"
  },
  {
    "id": "dowager_resentful",
    "name": "怨偶遗孀",
    "desc": "极度厌恶当朝宠妃，反而偏心护着低位受欺小主"
  },
  {
    "id": "dowager_hedonist",
    "name": "贪图享乐",
    "desc": "重排场、爱听名伶戏曲与收奇珍，送礼极易收买"
  },
  {
    "id": "dowager_stepmother",
    "name": "非生母太后",
    "desc": "与皇帝非亲母子暗中防备，极易拉拢为逼宫内应"
  }
];

export const PC_SURNAMES = [
      '沈','顾','林','苏','谢','云','温','白','陆','宋','裴','江','柳','楚','宁','叶','秦','傅','唐','虞',
      '颜','阮','岑','慕','姜','穆','韩','纪','卫','程','许','乔','杜','严','霍','戚','孟','薛','姚','梁',
      '崔','卢','郑','王','韦','周','陈','徐','高','贺','钟','晏','黎','容','季','郁','商','夏','秋','池',
      '南宫','慕容','上官','司徒','欧阳','独孤'
    ];
export const PC_F_GIVEN = [
      '清辞','明珠','晚照','念安','知韵','舒窈','如玉','清欢','青黛','景宁','若水','徽音','婉宁','云锦','昭华','月明',
      '拂衣','凝霜','疏影','寒酥','岁安','知夏','明月','流萤','清漪','微澜','初霁','揽月','书瑶','含章','令仪','嘉言',
      '柔嘉','静姝','芷兰','采薇','青鸾','玉壶','惊鸿','照夜','折枝','听雪','云岫','挽星','栖月','清商','素问','南枝',
      '北棠','映雪','画屏','瑶光','璇玑','扶摇','凌波','朝露','夕颜','念慈','怀玉','蕴秀','琼华','沉香','墨染','梨落',
      '锦瑟','绯烟','绛雪','青梧','疏桐','烟波','云栖','明婳','昭然','知意','晚晴','思齐','若兰','书昀','辞盈','安澜',
      '清晏','凝烟','枕书','望舒','知微','岁寒','明微','灼华','桃夭','星河','霜降','白露','清秋','辞镜','婉清','舒怀',
      '霁月','景明','如画','画扇','兰因','清徽','婉容','书意','明舒','令姿','柔惠','嘉禾','云裳','照影','清歌','初见',
      '思宁','蕴瑶','明姝','知画','挽月','霜华','疏月','晚棠','清','辞','昭','宁','澜','舒','瑾','晏','昀','知','明','月'
    ];
export const PC_M_GIVEN = [
      '清宴','辞修','景行','临渊','玉衡','故知','怀瑾','明澈','云深','子瑜','晏清','长卿','青衫','扶苏','知远','君泽',
      '墨白','行舟','归鸿','无咎','不疑','既明','承志','文修','景和','明轩','疏狂','乘风','听澜','泊远','清河','玉书',
      '含光','照临','见微','望舒','云起','沧澜','松年','鹤龄','知节','明远','彦辰','嘉树','伯言','子谦','思远','玄度',
      '清川','问津','兰亭','栖迟','慕白','凌霜','折桂','问策','惊鸿','玄机','止戈','承恩','怀安','景曜','清越','玉堂',
      '长风','星野','浮舟','寒山','青崖','书白','辞忧','安之','若虚','守拙','致远','修竹','朗月','清风','霁川','明昭',
      '景澄','怀霜','砚辞','长庚','启明','南星','北辰','墨池','云归','清源','静安','知礼','承影','玄清','佩弦','景淮',
      '书恒','温良','子墨','青云','明夷','既白','临川','泊宁','清远','怀远','嘉言','时雨','观澜','听松','醉墨','清晏',
      '珩','衡','砚','澈','渊','宸','熙','曜','珣','瑾','晏','昀','辞','昭','宁','澜','遥','溪'
    ];
export const EMP_SURNAMES = [
      '萧','赵','李','周','楚','慕容','宇文','司马','刘','朱','杨','陈','秦','魏','齐','宋','谢','裴','元','段','姬','拓跋','陆','沈'
    ];
export const EMP_GIVEN = [
      '景琰','珩','承泽','明熙','君临','煜','景渊','承乾','昭明','元启','景明','承业','景和','延昭','肃','凛','珏','璟',
      '琛','衡','渊','宸','熙','曜','煊','珣','瑾','晏','彻','钧','泽','铭','昊','昭','景行','承宇','君屹','玄胤','明昭',
      '承天','景曜','元祯','崇光','熙宁','永安','景澄','承祚','明轩','君辞','玄策','景淮','承志','昭远','元嘉','景焕','承徽',
      '明德','君陌','玄度','景融','承钧','昭衡','元彻','景宣','承启','明远','君尧','玄明','景宁','承恩','昭烈','元朗','景熙',
      '承平','明睿','君澜','玄机','景瑞','承光','昭文','元贞','景泰','承勋','明允','君衡','玄逸','景佑','承霄','明澈','君曜',
      '玄昭','景琛','承晏','昭宁','元熙'
    ];
export const RAND_ERAS = [
      '乾元','承平','景和','太安','永嘉','宣德','贞观','开元','建安','永乐','天启','咸平','熙宁','元丰','政和','绍兴',
      '淳熙','景定','正统','成化','弘治','隆庆','泰昌','天宝','元和','长庆','大中','光启','显德','建隆','端拱','淳化',
      '景德','天圣','明道','景祐','庆历','至和','嘉祐','治平','元祐','崇宁','宣和','建炎','隆兴','乾道','庆元','嘉泰',
      '开禧','嘉定','宝庆','端平','嘉熙','淳祐','宝祐','景炎','大德','永熙','昭宁','承天','明德','太和','景明','元嘉'
    ];
