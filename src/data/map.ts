import type { MapLocation } from '@/types/game';

export const MAP_LOCATIONS: MapLocation[] = [
  {
    "id": "loc_home",
    "zone": "inner",
    "name": "翠微宫 · 寝殿",
    "tag": "内廷后宫",
    "bg": "chamber",
    "subBg": "submap_palace",
    "x": 25,
    "y": 75,
    "rumor": "青黛备好了安神香与密匣",
    "room": "chamber",
    "subs": [
      {
        "name": "正殿内室",
        "desc": "自修才艺、换装易面与三槽做局",
        "x": 30,
        "y": 36,
        "kind": "room",
        "fxHint": "日常枢纽"
      },
      {
        "name": "后院药圃",
        "desc": "照料安胎草药、辨识寒麝香材",
        "x": 72,
        "y": 32,
        "kind": "room",
        "fxHint": "体质/药理",
        "roomKey": "herbs"
      },
      {
        "name": "东暖阁妆台",
        "desc": "整理密匣书信、打磨假面言行",
        "x": 24,
        "y": 64,
        "kind": "room",
        "fxHint": "容貌/降破绽",
        "roomKey": "wardrobe"
      },
      {
        "name": "偏殿耳房",
        "desc": "召集心腹宫人核对各宫风声",
        "x": 68,
        "y": 64,
        "kind": "room",
        "fxHint": "心计/情报",
        "roomKey": "servants"
      }
    ]
  },
  {
    "id": "loc_queen",
    "zone": "inner",
    "name": "凤仪宫",
    "tag": "内廷后宫",
    "bg": "palace_hall",
    "subBg": "submap_palace",
    "x": 45,
    "y": 35,
    "rumor": "宫门肃静，各宫管事络绎出入",
    "theater": "queen_audience",
    "subs": [
      {
        "name": "凤仪正殿",
        "desc": "早间请安交锋、拜见中宫皇后",
        "x": 48,
        "y": 28,
        "kind": "encounter",
        "fxHint": "威望/交锋",
        "visitor": "queen"
      },
      {
        "name": "西暖阁账房",
        "desc": "核查六宫月例账册与炭火份例",
        "x": 24,
        "y": 54,
        "kind": "encounter",
        "fxHint": "心计/银两"
      },
      {
        "name": "后苑海棠廊",
        "desc": "高位妃嫔散步密谈之地，偶遇频发",
        "x": 75,
        "y": 48,
        "kind": "encounter",
        "fxHint": "人脉/秘闻"
      },
      {
        "name": "中宫偏佛堂",
        "desc": "抄经祈福、借机试探皇后心腹",
        "x": 54,
        "y": 70,
        "kind": "encounter",
        "fxHint": "降敌意/心境"
      }
    ]
  },
  {
    "id": "loc_dowager",
    "zone": "inner",
    "name": "慈宁宫",
    "tag": "内廷后宫",
    "bg": "cining",
    "subBg": "submap_palace",
    "x": 25,
    "y": 38,
    "rumor": "檀香袅袅，佛堂钟声隐约",
    "room": "cining",
    "subs": [
      {
        "name": "慈宁佛堂",
        "desc": "抄经礼佛、敬献檀香稳固根基",
        "x": 34,
        "y": 34,
        "kind": "room",
        "fxHint": "太后好感/威望"
      },
      {
        "name": "寿康偏殿",
        "desc": "求太后懿旨保人或暗中递话",
        "x": 70,
        "y": 38,
        "kind": "encounter",
        "fxHint": "懿旨/前朝",
        "visitor": "dowager"
      },
      {
        "name": "慈宁长廊",
        "desc": "偶遇宗室命妇与慈宁宫掌事嬷嬷",
        "x": 48,
        "y": 66,
        "kind": "encounter",
        "fxHint": "福缘/风声"
      }
    ]
  },
  {
    "id": "loc_concubines",
    "zone": "inner",
    "name": "六宫西苑",
    "tag": "内廷后宫",
    "bg": "palace_hall",
    "subBg": "submap_palace",
    "x": 54,
    "y": 84,
    "rumor": "朱廊深处各宫主位往来频繁",
    "theater": "garden_hua",
    "subs": [
      {
        "name": "储秀宫",
        "desc": "拜访同宫姐妹苏婉清与新晋秀女",
        "x": 22,
        "y": 34,
        "kind": "encounter",
        "fxHint": "结盟/密报",
        "visitor": "rom_concubine"
      },
      {
        "name": "翊坤宫",
        "desc": "华贵妃居所，探听盛宠妃嫔动向",
        "x": 74,
        "y": 30,
        "kind": "encounter",
        "fxHint": "试探/交锋",
        "visitor": "hua"
      },
      {
        "name": "延禧宫",
        "desc": "清幽偏宫，常有失意才女独坐抚琴",
        "x": 26,
        "y": 66,
        "kind": "encounter",
        "fxHint": "才艺/结交",
        "visitor": "concubine_shen"
      },
      {
        "name": "永寿宫水榭",
        "desc": "各宫妃嫔午后茶叙、流言发源地",
        "x": 54,
        "y": 50,
        "kind": "encounter",
        "fxHint": "流言/心计"
      },
      {
        "name": "东西六宫穿堂",
        "desc": "小太监传话必经之路，极易撞见熟人",
        "x": 78,
        "y": 66,
        "kind": "encounter",
        "fxHint": "高频偶遇"
      }
    ]
  },
  {
    "id": "loc_emperor",
    "zone": "inner",
    "name": "养心殿",
    "tag": "御前禁苑",
    "bg": "palace_hall",
    "subBg": "submap_palace",
    "x": 53,
    "y": 19,
    "rumor": "御前侍卫林立，烛火彻夜未熄",
    "theater": "emperor_tea",
    "subs": [
      {
        "name": "勤政前殿",
        "desc": "递牌求见、献茶伴驾与策论分忧",
        "x": 48,
        "y": 30,
        "kind": "yangxin",
        "fxHint": "需御前通传"
      },
      {
        "name": "后寝暖阁",
        "desc": "承恩伴驾后吹枕边风、替皇嗣求情",
        "x": 74,
        "y": 46,
        "kind": "yangxin",
        "fxHint": "需御前通传"
      },
      {
        "name": "御前长廊",
        "desc": "候驾之地，常遇刚下朝的状元或禁军统领",
        "x": 24,
        "y": 54,
        "kind": "encounter",
        "fxHint": "偶遇前朝重臣"
      },
      {
        "name": "东暖阁书房外",
        "desc": "窥探奏折风向与帝王近日喜怒",
        "x": 52,
        "y": 70,
        "kind": "encounter",
        "fxHint": "降忌惮/心计"
      }
    ]
  },
  {
    "id": "loc_garden",
    "zone": "inner",
    "name": "御花园 · 梅林",
    "tag": "御前禁苑",
    "bg": "garden",
    "subBg": "garden",
    "x": 74,
    "y": 44,
    "rumor": "花影婆娑，林间小径幽深难测",
    "theater": "garden_hua",
    "subs": [
      {
        "name": "千秋亭梅林",
        "desc": "全宫最高发偶遇区，四季花开景致绝佳",
        "x": 28,
        "y": 30,
        "kind": "encounter",
        "fxHint": "高频奇遇"
      },
      {
        "name": "假山暗径",
        "desc": "潜行偷听墙角、撞破他人隐秘私语",
        "x": 74,
        "y": 32,
        "kind": "encounter",
        "fxHint": "心计/把柄"
      },
      {
        "name": "绛雪轩花廊",
        "desc": "妃嫔题诗抚琴之所，易增才艺与心境",
        "x": 24,
        "y": 64,
        "kind": "encounter",
        "fxHint": "才艺/心境"
      },
      {
        "name": "碧玉荷池",
        "desc": "临水喂鱼散心，偶遇微服散步的贵人",
        "x": 54,
        "y": 54,
        "kind": "encounter",
        "fxHint": "容貌/福缘"
      },
      {
        "name": "钦安殿外院",
        "desc": "香烟缭绕，偶遇钦天监国师驻足观云",
        "x": 78,
        "y": 66,
        "kind": "encounter",
        "fxHint": "国师/福缘"
      }
    ]
  },
  {
    "id": "loc_observatory",
    "zone": "inner",
    "name": "观星台 · 祈福殿",
    "tag": "御前禁苑",
    "bg": "observatory",
    "subBg": "submap_palace",
    "x": 82,
    "y": 26,
    "rumor": "高台风急，星象仪缓缓转动",
    "theater": "master_stars",
    "subs": [
      {
        "name": "浑天仪高台",
        "desc": "夜观天象、与国师谢云鹤论星纬谶语",
        "x": 46,
        "y": 28,
        "kind": "encounter",
        "fxHint": "国师/天象",
        "visitor": "rom_master"
      },
      {
        "name": "祈福香阁",
        "desc": "焚香祈福、求平安符压制后宫流言",
        "x": 24,
        "y": 60,
        "kind": "encounter",
        "fxHint": "福缘/心境"
      },
      {
        "name": "星宿藏卷阁",
        "desc": "翻阅前朝秘录与历代星象异变旧档",
        "x": 74,
        "y": 58,
        "kind": "encounter",
        "fxHint": "心计/秘辛"
      }
    ]
  },
  {
    "id": "loc_hospital",
    "zone": "inner",
    "name": "太医院 · 御药房",
    "tag": "内务禁区",
    "bg": "hospital",
    "subBg": "submap_palace",
    "x": 64,
    "y": 57,
    "rumor": "药香四溢，太医正核对各宫药方",
    "room": "hospital",
    "subs": [
      {
        "name": "御药房正堂",
        "desc": "请温叙白把脉安胎、查验毒物与求药",
        "x": 32,
        "y": 34,
        "kind": "room",
        "fxHint": "太医/诊疗"
      },
      {
        "name": "脉案库房",
        "desc": "暗翻各宫抓药与安胎脉案，追查幕后线索",
        "x": 72,
        "y": 36,
        "kind": "encounter",
        "fxHint": "心计/查毒",
        "visitor": "wen"
      },
      {
        "name": "煎药小院",
        "desc": "偶遇各宫取药宫女，打听谁家隐疾或有喜",
        "x": 28,
        "y": 66,
        "kind": "encounter",
        "fxHint": "风声/偶遇"
      },
      {
        "name": "百草晾晒棚",
        "desc": "辨识红花、寒麝与解毒奇草",
        "x": 70,
        "y": 66,
        "kind": "encounter",
        "fxHint": "体质/药理"
      }
    ]
  },
  {
    "id": "loc_eunuch",
    "zone": "inner",
    "name": "内务府 · 掖庭",
    "tag": "内务禁区",
    "bg": "palace_hall",
    "subBg": "submap_palace",
    "x": 76,
    "y": 77,
    "rumor": "库房车马往来，新贡稀罕物入库",
    "room": "neiwufu",
    "subs": [
      {
        "name": "珍宝采办司",
        "desc": "采买 60 种写实道具、赏赐与珍玩",
        "x": 28,
        "y": 34,
        "kind": "room",
        "fxHint": "道具商铺"
      },
      {
        "name": "掖庭暗巷",
        "desc": "收买内鬼、打探各宫秘闻与黑市渠道",
        "x": 74,
        "y": 34,
        "kind": "encounter",
        "fxHint": "密报/心计"
      },
      {
        "name": "尚衣局绣房",
        "desc": "定制华服霓裳、打听宫宴礼服风向",
        "x": 26,
        "y": 66,
        "kind": "encounter",
        "fxHint": "容貌/才艺"
      },
      {
        "name": "敬事房偏门",
        "desc": "暗中打点绿头牌风声，探听圣上今夜去向",
        "x": 72,
        "y": 66,
        "kind": "encounter",
        "fxHint": "侍寝/圣宠"
      }
    ]
  },
  {
    "id": "loc_prison",
    "zone": "inner",
    "name": "慎刑司 · 冷宫",
    "tag": "内务禁区",
    "bg": "blackmarket",
    "subBg": "submap_palace",
    "x": 19,
    "y": 22,
    "rumor": "偏门紧闭，夜半偶见微弱烛火",
    "theater": "cold_palace",
    "subs": [
      {
        "name": "慎刑司正堂",
        "desc": "审讯对质、暗递串供暗条与打点狱卒",
        "x": 30,
        "y": 34,
        "kind": "encounter",
        "fxHint": "狠辣/保人"
      },
      {
        "name": "冷宫枯井院",
        "desc": "夜探旧院废妃，套取先帝与前朝秘辛",
        "x": 72,
        "y": 34,
        "kind": "encounter",
        "fxHint": "秘辛/心计"
      },
      {
        "name": "案卷密室",
        "desc": "翻查历年宫闱罪案卷宗，寻找政敌旧柄",
        "x": 28,
        "y": 66,
        "kind": "encounter",
        "fxHint": "把柄/情报"
      },
      {
        "name": "冷宫偏门暗廊",
        "desc": "偶遇巡夜禁军或鬼祟宫人私运旧物",
        "x": 72,
        "y": 66,
        "kind": "encounter",
        "fxHint": "偶遇/银两"
      }
    ]
  },
  {
    "id": "loc_blackmarket",
    "zone": "outer",
    "name": "京城鬼市",
    "tag": "京城外城",
    "bg": "blackmarket",
    "subBg": "blackmarket",
    "x": 24,
    "y": 40,
    "rumor": "子夜灯火通明，黑市交易隐秘",
    "room": "neiwufu",
    "subs": [
      {
        "name": "灯笼暗巷",
        "desc": "绝版黑货暗拍：虎符、空白圣旨与密道图",
        "x": 28,
        "y": 34,
        "kind": "outer_hub",
        "fxHint": "绝版孤品",
        "action": "shop_rare"
      },
      {
        "name": "兵甲黑铺",
        "desc": "暗探暗卫死士令与军械渠道",
        "x": 72,
        "y": 32,
        "kind": "outer_hub",
        "fxHint": "兵权/黑货",
        "action": "casino"
      },
      {
        "name": "匿名当铺",
        "desc": "典当宫中旧藏快速套现银两",
        "x": 26,
        "y": 66,
        "kind": "outer_hub",
        "fxHint": "急银套现",
        "action": "pawn"
      },
      {
        "name": "奇毒秘药摊",
        "desc": "搜罗龙涎暗药、龟息假死丸与解毒奇药",
        "x": 72,
        "y": 66,
        "kind": "outer_hub",
        "fxHint": "黑市奇遇",
        "action": "shop_rare"
      }
    ]
  },
  {
    "id": "loc_teahouse",
    "zone": "outer",
    "name": "茶楼 · 梨园",
    "tag": "京城外城",
    "bg": "submap_street",
    "subBg": "submap_street",
    "x": 62,
    "y": 24,
    "rumor": "丝竹声起，台下座无虚席",
    "theater": "actor_opera",
    "subs": [
      {
        "name": "二楼雅座",
        "desc": "买全城行踪暗报、听民间朝政议论",
        "x": 28,
        "y": 32,
        "kind": "encounter",
        "fxHint": "全城情报",
        "visitor": "rom_actor"
      },
      {
        "name": "梨园后台",
        "desc": "拜访名伶柳惊鸿、习易容脱身之术",
        "x": 72,
        "y": 34,
        "kind": "outer_hub",
        "fxHint": "柳惊鸿线",
        "action": "actor"
      },
      {
        "name": "说书高台",
        "desc": "重金雇说书人散播六宫政敌流言",
        "x": 26,
        "y": 66,
        "kind": "outer_hub",
        "fxHint": "舆论造势",
        "action": "tea_rumor"
      },
      {
        "name": "听雨茶室",
        "desc": "品茶歇脚，偶遇微服出宫的熟面孔",
        "x": 72,
        "y": 66,
        "kind": "encounter",
        "fxHint": "茶楼偶遇"
      }
    ]
  },
  {
    "id": "loc_academy",
    "zone": "outer",
    "name": "青云书院",
    "tag": "京城外城",
    "bg": "garden",
    "subBg": "garden",
    "x": 32,
    "y": 74,
    "rumor": "书声朗朗，寒门学子论策正酣",
    "theater": "minister_meet",
    "subs": [
      {
        "name": "明伦讲堂",
        "desc": "匿名资助寒门举子，结交状元裴清晏",
        "x": 30,
        "y": 34,
        "kind": "outer_hub",
        "fxHint": "民望/裴清晏",
        "action": "sponsor_scholars"
      },
      {
        "name": "藏书竹亭",
        "desc": "清流论策、寻访前朝邸报与孤本策论",
        "x": 72,
        "y": 34,
        "kind": "encounter",
        "fxHint": "才艺/势力",
        "visitor": "rom_minister"
      },
      {
        "name": "寒门斋舍",
        "desc": "暗中资助贫寒学子换取前朝联名上书",
        "x": 28,
        "y": 66,
        "kind": "outer_hub",
        "fxHint": "联名上书",
        "action": "sponsor_scholars"
      },
      {
        "name": "石桥论道台",
        "desc": "偶遇休沐文臣与京城才子清谈",
        "x": 72,
        "y": 66,
        "kind": "encounter",
        "fxHint": "书院偶遇"
      }
    ]
  },
  {
    "id": "loc_villa",
    "zone": "outer",
    "name": "城郊别院",
    "tag": "京城外城",
    "bg": "garden",
    "subBg": "submap_street",
    "x": 74,
    "y": 66,
    "rumor": "朱门深锁，马车悄然入园",
    "theater": "prince_villa",
    "subs": [
      {
        "name": "暗庄账房",
        "desc": "现场查账抹平痕印，降查账风险并提现",
        "x": 28,
        "y": 34,
        "kind": "outer_hub",
        "fxHint": "暗庄风控",
        "action": "villa_audit"
      },
      {
        "name": "密室沙盘",
        "desc": "密会靖安王萧承曜共谋宗室与兵权",
        "x": 72,
        "y": 34,
        "kind": "encounter",
        "fxHint": "靖安王/兵权",
        "visitor": "rom_prince"
      },
      {
        "name": "后山演武场",
        "desc": "夜访北狄质子赫连烬，互通边疆暗棋",
        "x": 28,
        "y": 66,
        "kind": "encounter",
        "fxHint": "赫连烬/兵权",
        "visitor": "rom_hostage"
      },
      {
        "name": "听松水榭",
        "desc": "城郊避世清修，或密会宫外心上人",
        "x": 72,
        "y": 66,
        "kind": "encounter",
        "fxHint": "城郊偶遇"
      }
    ]
  }
];
