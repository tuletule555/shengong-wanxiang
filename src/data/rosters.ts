import type {
  CourtOfficial,
  NpcState,
  OtherHeirState,
  PalaceServant,
  RecruitableServant,
  RomanceRoute
} from '@/types/game';

export const NPCS_INIT: NpcState[] = [
  {
    "id": "emperor",
    "name": "萧景琰",
    "title": "当朝天子",
    "group": "royal",
    "sprite": "emperor",
    "unlocked": true,
    "personality": "冷漠多疑",
    "age": 24,
    "bond": 58,
    "hostility": 24,
    "loc": "loc_emperor",
    "secret": "暗中疑心先帝暴毙与太后母族有关",
    "grudges": [],
    "bio": "登基三载，深沉莫测。圣宠易变，忌惮高企时雷霆震怒。"
  },
  {
    "id": "dowager",
    "name": "周太后",
    "title": "慈宁宫太后",
    "group": "royal",
    "sprite": "dowager",
    "unlocked": true,
    "personality": "铁腕干政",
    "age": 46,
    "bond": 42,
    "hostility": 18,
    "loc": "loc_dowager",
    "secret": "手里握有先帝遗留的半枚禁军虎符",
    "grudges": [],
    "bio": "历两朝风雨，最重规矩与子嗣，亦暗中牵制前朝外戚。"
  },
  {
    "id": "queen",
    "name": "谢皇后",
    "title": "凤仪宫中宫",
    "group": "harem",
    "sprite": "queen",
    "unlocked": true,
    "personality": "狠辣老谋",
    "age": 25,
    "bond": 40,
    "hostility": 35,
    "loc": "loc_queen",
    "secret": "当年曾借太医院之手截断华贵妃头胎安胎药",
    "grudges": [
      "holds_secret"
    ],
    "bio": "世家嫡女出身，端庄持重，执掌六宫凤印与账册。"
  },
  {
    "id": "hua",
    "name": "林疏影",
    "title": "华贵妃 · 协理六宫",
    "group": "harem",
    "sprite": "hua",
    "unlocked": true,
    "personality": "嚣张跋扈",
    "age": 23,
    "bond": 18,
    "hostility": 68,
    "loc": "loc_garden",
    "secret": "私下克扣六宫炭火银两补贴母族军饷",
    "grudges": [
      "stole_favor"
    ],
    "bio": "将门出身盛宠多年，性烈如火，最容不得新人分宠。"
  },
  {
    "id": "rom_concubine",
    "name": "苏婉清",
    "title": "柔嫔 · 深宫知己",
    "group": "romance",
    "sprite": "rom_concubine",
    "unlocked": true,
    "personality": "外柔内韧",
    "age": 21,
    "bond": 66,
    "hostility": 5,
    "loc": "loc_concubines",
    "secret": "实为江南书香遗孤，暗中寻查兄长科举冤案",
    "grudges": [
      "soulmate"
    ],
    "bio": "【8大特殊攻略·深宫知己】温婉通透，互为眼线可共谋双女主或结伴私奔。"
  },
  {
    "id": "concubine_shen",
    "name": "沈知微",
    "title": "沈贵人 · 清冷才女",
    "group": "harem",
    "sprite": "hero_f9",
    "unlocked": true,
    "personality": "清高孤傲",
    "age": 22,
    "bond": 36,
    "hostility": 28,
    "loc": "loc_concubines",
    "secret": "曾与前朝翰林有旧诗往来，藏于妆匣夹层",
    "grudges": [],
    "bio": "诗书双绝，酷似帝王早逝白月光，不屑曲意逢迎。"
  },
  {
    "id": "concubine_liu",
    "name": "柳盈盈",
    "title": "柳答应 · 同届秀女",
    "group": "harem",
    "sprite": "hero_f10",
    "unlocked": true,
    "personality": "娇憨直爽",
    "age": 18,
    "bond": 54,
    "hostility": 12,
    "loc": "loc_garden",
    "secret": "无意间撞见内务府总管深夜出入冷宫",
    "grudges": [],
    "bio": "同届入宫的小姐妹，嘴快心善，极易套出各宫小道风声。"
  },
  {
    "id": "wen",
    "name": "温叙白",
    "title": "太医院院判",
    "group": "romance",
    "sprite": "wen",
    "unlocked": true,
    "personality": "温润藏锋",
    "age": 26,
    "bond": 64,
    "hostility": 0,
    "loc": "loc_hospital",
    "secret": "家族曾因宫廷旧案蒙冤，私藏百草解毒与假死古方",
    "grudges": [
      "saved_life"
    ],
    "bio": "【8大特殊攻略·太医】安胎、诊毒、炼制解药与龟息假死丸，温柔私奔首选。"
  },
  {
    "id": "lu",
    "name": "陆沉舟",
    "title": "禁军统领",
    "group": "romance",
    "sprite": "lu",
    "unlocked": true,
    "personality": "冷峻重诺",
    "age": 27,
    "bond": 52,
    "hostility": 8,
    "loc": "loc_garden",
    "secret": "暗中掌握半数宫门夜巡换防图与密道钥匙",
    "grudges": [],
    "bio": "【8大特殊攻略·禁军侍卫】护驾救命、递送密信、暗控宫禁兵权。"
  },
  {
    "id": "rom_prince",
    "name": "萧承曜",
    "title": "靖安王 · 宗室王爷",
    "group": "romance",
    "sprite": "rom_prince",
    "unlocked": true,
    "personality": "风流腹黑",
    "age": 26,
    "bond": 48,
    "hostility": 14,
    "loc": "loc_villa",
    "secret": "城郊别院实为前朝暗庄枢纽，暗蓄宗室势力",
    "grudges": [],
    "bio": "【8大特殊攻略·宗室王爷】宫外暗庄合作、宗室人脉、联手逼宫或禁忌私奔。"
  },
  {
    "id": "rom_minister",
    "name": "裴清晏",
    "title": "寒门状元 · 翰林修撰",
    "group": "romance",
    "sprite": "rom_minister",
    "unlocked": false,
    "personality": "刚正谋深",
    "age": 25,
    "bond": 40,
    "hostility": 0,
    "loc": "loc_academy",
    "secret": "手握京畿漕运贪腐密账，只缺宫内助力上达天听",
    "grudges": [],
    "bio": "【8大特殊攻略·寒门权臣】青云书院资助上位后成为前朝喉舌与朝堂暗棋。"
  },
  {
    "id": "rom_hostage",
    "name": "赫连烬",
    "title": "北狄质子",
    "group": "romance",
    "sprite": "rom_hostage",
    "unlocked": false,
    "personality": "桀骜孤狼",
    "age": 24,
    "bond": 35,
    "hostility": 20,
    "loc": "loc_villa",
    "secret": "腰间狼纹银扣藏有边疆布防与域外奇兵密印",
    "grudges": [],
    "bio": "【8大特殊攻略·敌国质子】掌握边疆密报、域外奇兵与跨国塞外退路。"
  },
  {
    "id": "rom_master",
    "name": "谢云鹤",
    "title": "钦天监国师",
    "group": "romance",
    "sprite": "rom_master",
    "unlocked": false,
    "personality": "清冷玄寂",
    "age": 28,
    "bond": 44,
    "hostility": 0,
    "loc": "loc_observatory",
    "secret": "洞悉天象谶语之术，一句话可动摇帝王与太后心神",
    "grudges": [],
    "bio": "【8大特殊攻略·国师道长】观星台夜遇，借天象造势、压制政敌或避世归隐。"
  },
  {
    "id": "rom_actor",
    "name": "柳惊鸿",
    "title": "梨园魁首 · 绝世名伶",
    "group": "romance",
    "sprite": "rom_actor",
    "unlocked": false,
    "personality": "风华绝代",
    "age": 23,
    "bond": 50,
    "hostility": 0,
    "loc": "loc_teahouse",
    "secret": "执掌京城三教九流情报网，精通梨园易容脱身术",
    "grudges": [],
    "bio": "【8大特殊攻略·戏班名伶】茶楼梨园结识，舆论战与风雅易容出逃核心助力。"
  },
  {
    "id": "maid_qingdai",
    "name": "青黛",
    "title": "贴身大宫女",
    "group": "servant",
    "sprite": "maid_qingdai",
    "unlocked": true,
    "personality": "机敏忠心",
    "age": 19,
    "bond": 84,
    "hostility": 0,
    "loc": "loc_home",
    "secret": "忠诚 88 · 机敏 82 · 野心 18（可靠心腹执行人）",
    "grudges": [
      "blood_ally"
    ],
    "bio": "主角翠微宫掌事大宫女，擅探听各宫风声与协助执行三槽连环局。"
  }
];

export const ROMANCE_ROUTES: Record<string, RomanceRoute> = {
      emperor:       { unlockHint: '开局已识 · 养心殿/翻牌/偶遇', like: '才艺惊艳、参汤侍疾、节庆献艺', actName: '御前献茶伴驾', actFx: { favor: 6, talent: 2 }, endId: 'end_beloved', endName: '一生一世一双人 / 贤后线', line: '朕见惯了六宫算计，唯独与你对坐饮茶时，方觉片刻安宁。' },
      wen:           { unlockHint: '开局已识 · 太医院', like: '药理医书、平安脉、清雅香囊', actName: '御药房共研药方', actFx: { health: 4, mood: 4 }, endId: 'end_elope_doc', endName: '杏林隐居 · 与太医私奔', line: '宫墙太高，若有一日你厌倦了这金丝雀笼，我备好假死药与江南药庐等你。' },
      lu:            { unlockHint: '开局已识 · 养心殿外/御花园', like: '兵法韬略、深夜热茶、赤诚信任', actName: '宫墙夜巡递热茶', actFx: { military: 4, mood: 4 }, endId: 'end_elope_guard', endName: '策马江湖 · 与侍卫私奔', line: '刀光剑影我替你挡着，皇城密道钥匙我也替你留着，只要你一句话。' },
      rom_concubine: { unlockHint: '开局已识 · 六宫西苑', like: '诗画品茗、互换密报、雪中送炭', actName: '西苑月下共品茗', actFx: { mood: 6, cunning: 3 }, endId: 'end_dual_queen', endName: '双姝并蒂 · 姐妹私奔/共掌六宫', line: '这深宫里人人都想踩着旁人往上爬，唯有你我背靠背，才不至于孤立无援。' },
      rom_prince:    { unlockHint: '开局已识 · 城郊别院/茶楼', like: '暗庄商道、朝堂博弈、棋艺对弈', actName: '别院对弈谋商道', actFx: { family: 4, cunning: 4 }, endId: 'end_emperor_female', endName: '王府双栖 / 联手谋天下', line: '皇兄守得住江山，却未必守得住你。若想掀了这棋盘，本王随时奉陪。' },
      rom_minister:  { unlockHint: '养心殿廊下偶遇 / 青云书院盲探', like: '前朝策论、资助寒门、清流气节', actName: '青云书院论政赠墨', actFx: { cunning: 4, prestige: 4 }, endId: 'end_dowager_regent', endName: '朝野同盟 · 执掌前朝喉舌', line: '寒门无根基，小主在深宫亦如履薄冰，你我联手，定能还朝野一片清明。' },
      rom_hostage:   { unlockHint: '西域商队奇遇 / 城郊别院盲探', like: '烈酒骑射、边疆密报、飒爽胆识', actName: '暗巷对饮论塞外', actFx: { military: 5, mood: 5 }, endId: 'end_elope_guard', endName: '大漠孤烟 · 远走塞外', line: '中原规矩太多，不如随我回北狄草原，骑最烈的马，看最自由的星河。' },
      rom_master:    { unlockHint: '荧惑守心奇遇 / 观星台盲探', like: '星象玄学、手抄佛经、淡泊心境', actName: '观星台夜谈天命', actFx: { luck: 6, mood: 5 }, endId: 'end_elope_other', endName: '云游方外 · 避世归隐', line: '命盘虽定，人心可变。贫道愿为你逆天改命，只盼你莫被红尘权欲吞噬。' },
      rom_actor:     { unlockHint: '宫宴献戏奇遇 / 京城茶楼盲探', like: '昆曲雅集、坊间秘闻、易容妙术', actName: '梨园后台听曲品戏', actFx: { talent: 5, mood: 5 }, endId: 'end_elope_other', endName: '戏梦江湖 · 易容远遁', line: '台上是戏，深宫何尝不是戏？哪天你想卸妆退场，我的戏班随时带你隐姓埋名。' }
    };

export const DEFAULT_COURT_OFFICIALS: CourtOfficial[] = [
      { id: 'off_xie', name: '谢崇安', title: '内阁首辅', rank: '正一品', faction: '清流文臣', sprite: 'hero_m8', age: 52, power: 94, bond: 24, clanRel: 'neutral', heirMatch: { boy: '谢府长公子·谢景明', girl: '谢府嫡女·谢知意' }, bio: '三朝元老、百官之首，执掌内阁票拟，一言可定后宫风评与母族荣辱。', secret: '早年江南科场舞弊案中，曾暗中包庇门生，留有亲笔密札在民间。', dirtFound: false, perkKey: 'reputation', perkLabel: '清流美言（声望+8 · 疑心-10）' },
      { id: 'off_xiao', name: '萧振山', title: '兵部尚书 · 镇国公', rank: '正一品', faction: '军功武勋', sprite: 'hero_m14', age: 48, power: 92, bond: 14, clanRel: 'feud', heirMatch: { boy: '镇国公世子·萧凛', girl: '镇国公嫡女·萧明月' }, bio: '久经沙场的武将魁首，手握调兵实权；早年曾与你母族在边关粮草案上结下旧怨。', secret: '私下截留边关军饷两万两，用于扩充镇国公府私兵。', dirtFound: false, perkKey: 'military', perkLabel: '京营结义（兵权+12 · 宫变胜率大涨）' },
      { id: 'off_shen', name: '沈复之', title: '都察院左都御史', rank: '从一品', faction: '钱粮御史', sprite: 'hero_m11', age: 44, power: 84, bond: 16, clanRel: 'feud', heirMatch: { boy: '沈府嫡子·沈砚青', girl: '沈府嫡女·沈疏桐' }, bio: '铁面无私的御史台领袖，曾多次在朝堂上参劾你母族子弟，极难轻易收买。', secret: '其弟在扬州盐运司暗占干股，若被揭发恐累及清名。', dirtFound: false, perkKey: 'cleanse', perkLabel: '御史昭雪（疑心-18 · 威望+5）' },
      { id: 'off_gu', name: '顾长风', title: '户部右侍郎', rank: '正三品', faction: '钱粮御史', sprite: 'hero_m15', age: 39, power: 76, bond: 34, clanRel: 'ally', heirMatch: { boy: '顾府公子·顾承泽', girl: '顾府千金·顾云锦' }, bio: '精于算学与商税的钱粮实权派，与你母族素有世交，掌内库拨银与京城商税。', secret: '与京城数家大钱庄勾结放印子钱，暗账藏于城南别院。', dirtFound: false, perkKey: 'silver', perkLabel: '疏通商税（现银+180两 · 商铺免稽查）' },
      { id: 'off_su', name: '苏敬亭', title: '礼部尚书', rank: '正二品', faction: '宗室礼部', sprite: 'hero_m9', age: 50, power: 82, bond: 26, clanRel: 'neutral', heirMatch: { boy: '苏府嫡子·苏慕白', girl: '苏府嫡女·苏婉音' }, bio: '掌管大选秀、后妃册封礼制与皇嗣冠礼，位分晋升与立后大议皆须礼部拟旨。', secret: '曾在先帝大丧期间私纳藩王厚礼，改易宗庙祭仪次序。', dirtFound: false, perkKey: 'prestige', perkLabel: '礼部造势（威望+10 · 圣宠+5）' },
      { id: 'off_pei', name: '裴玄策', title: '宗室靖王', rank: '超品亲王', faction: '宗室礼部', sprite: 'hero_m18', age: 41, power: 90, bond: 18, clanRel: 'neutral', heirMatch: { boy: '靖王世子·裴无咎', girl: '靖王府郡主·裴昭宁' }, bio: '先帝胞弟、宗人府宗令，执掌皇室宗亲议罪与立储清议，位高权重。', secret: '暗中豢养江湖死士并私铸兵甲，对皇位始终心存不甘。', dirtFound: false, perkKey: 'royal_back', perkLabel: '宗室撑腰（威望+8 · 家族+8 · 宫变呼应）' },
      { id: 'off_huo', name: '霍无忌', title: '九门提督', rank: '正二品', faction: '军功武勋', sprite: 'hero_m19', age: 36, power: 86, bond: 22, clanRel: 'neutral', heirMatch: { boy: '霍府少将军·霍惊鸿', girl: '霍府嫡女·霍英姿' }, bio: '统领京城九门步军与夜禁巡防，出入宫禁与京城门禁皆在其一念之间。', secret: '曾放纵亲信在黑市私售宫中流出的禁药与兵械。', dirtFound: false, perkKey: 'gate_pass', perkLabel: '九门关照（兵权+8 · 出宫免盘查）' },
      { id: 'off_lin', name: '林修远', title: '翰林院掌院学士', rank: '从二品', faction: '清流文臣', sprite: 'hero_m10', age: 46, power: 78, bond: 36, clanRel: 'ally', heirMatch: { boy: '林府探花郎·林清晏', girl: '林府才女·林若初' }, bio: '当代大儒、皇子太傅，乃你父兄恩师与母族世交，尤重皇嗣德行与文采。', secret: '私藏前朝禁书孤本，若落入政敌之手足以兴起文字大狱。', dirtFound: false, perkKey: 'tutor', perkLabel: '太傅授业（全皇嗣才学+8 · 才艺+5）' },
      { id: 'off_cheng', name: '程怀瑾', title: '吏部尚书', rank: '正二品', faction: '清流文臣', sprite: 'hero_m3', age: 49, power: 88, bond: 32, clanRel: 'ally', heirMatch: { boy: '程府嫡子·程知节', girl: '程府嫡女·程映雪' }, bio: '执掌天下百官考绩与升迁任免，与你母族交好，一句话便可提携外戚子弟入仕。', secret: '曾暗中卖官鬻爵，将三处肥缺私授江南富商子弟。', dirtFound: false, perkKey: 'clan_boost', perkLabel: '提携母族（家族势力+12 · 威望+6）' },
      { id: 'off_wei', name: '魏无涯', title: '刑部尚书', rank: '正二品', faction: '刑律藩镇', sprite: 'hero_m5', age: 47, power: 84, bond: 15, clanRel: 'feud', heirMatch: { boy: '魏府公子·魏长风', girl: '魏府嫡女·魏青霜' }, bio: '掌三法司刑狱大案，性情冷峻严苛，曾主审过你母族旁支的旧案而结怨。', secret: '收受重金篡改京城命案卷宗，放走了真凶权贵子弟。', dirtFound: false, perkKey: 'law_shield', perkLabel: '刑部压案（疑心-16 · 化解涉毒/大案追查）' },
      { id: 'off_qin', name: '秦昭烈', title: '镇北定远大将军', rank: '从一品', faction: '军功武勋', sprite: 'hero_m12', age: 45, power: 93, bond: 20, clanRel: 'neutral', heirMatch: { boy: '定远少帅·秦烈', girl: '将军府嫡女·秦桑' }, bio: '常年镇守北境十万精锐铁骑，回京述职之际各方势力无不争相拉拢联姻。', secret: '暗中与北境商帮私通互市，以军马换取巨额白银。', dirtFound: false, perkKey: 'frontier_army', perkLabel: '北境铁骑声援（兵权+14 · 皇嗣储望+8）' },
      { id: 'off_jiang', name: '江鹤鸣', title: '大理寺卿', rank: '正三品', faction: '刑律藩镇', sprite: 'hero_m4', age: 42, power: 78, bond: 26, clanRel: 'neutral', heirMatch: { boy: '江府公子·江临川', girl: '江府嫡女·江晚晴' }, bio: '专司复核冤假错案与宫廷涉毒大狱，断案如神，在朝野素有清名。', secret: '曾为救幼妹而私自销毁一宗前朝旧臣遗孤的密档。', dirtFound: false, perkKey: 'audit_truth', perkLabel: '大理寺翻案（疑心-14 · 心计+6）' },
      { id: 'off_chu', name: '楚云舟', title: '江南织造兼盐运使', rank: '正三品', faction: '钱粮御史', sprite: 'hero_m6', age: 37, power: 80, bond: 30, clanRel: 'ally', heirMatch: { boy: '楚府少东家·楚清辞', girl: '楚府大小姐·楚凝霜' }, bio: '执掌江南盐税与皇室织造，富可敌国，与你母族有旧交，最擅以银钱开路。', secret: '在扬州暗设私盐水路，每年净赚白银逾十万两。', dirtFound: false, perkKey: 'salt_wealth', perkLabel: '江南豪赠（现银+240两 · 商铺声望大涨）' },
      { id: 'off_song', name: '宋知微', title: '工部尚书', rank: '正二品', faction: '清流文臣', sprite: 'hero_m7', age: 46, power: 77, bond: 24, clanRel: 'neutral', heirMatch: { boy: '宋府嫡子·宋子安', girl: '宋府嫡女·宋采薇' }, bio: '主管宫城营造、水利河工与神机火器监，手里握着京城密道与火器图纸。', secret: '河工修堤款项中暗中挪用三成用于私建园林。', dirtFound: false, perkKey: 'firearms', perkLabel: '工部密械（兵权+10 · 心计+5）' },
      { id: 'off_zhou', name: '周明远', title: '顺天府尹', rank: '正三品', faction: '刑律藩镇', sprite: 'hero_m13', age: 43, power: 75, bond: 28, clanRel: 'neutral', heirMatch: { boy: '周府公子·周景行', girl: '周府嫡女·周令仪' }, bio: '京兆父母官，执掌京城外城四坊治安、商铺查封与三教九流暗线。', secret: '对京城暗赌坊与画舫常年收取“平安孝敬银”。', dirtFound: false, perkKey: 'city_shield', perkLabel: '顺天府照拂（重开被封商铺免罚 · 现银+120两）' },
      { id: 'off_mu', name: '穆承志', title: '英国公 · 五军都督', rank: '超品国公', faction: '军功武勋', sprite: 'hero_m22', age: 51, power: 91, bond: 22, clanRel: 'neutral', heirMatch: { boy: '英国公世子·穆云霆', girl: '英国公嫡女·穆清瑶' }, bio: '开国世袭公爵、顶级勋贵门阀之首，若能与之结为儿女亲家，立储与中宫大局稳固大半！', secret: '暗中囤积大量京郊庄田并隐匿田税，恐遭御史清查。', dirtFound: false, perkKey: 'duke_honor', perkLabel: '国公府联署（威望+10 · 兵权+10 · 家族+8）' }
    ];

export const DEFAULT_PALACE_SERVANTS: PalaceServant[] = [
      { id: 'ps_lidequan', name: '李德全', title: '御前大总管', palace: '乾清宫', master: '皇帝', group: '帝后宫', sprite: 'hero_m20', bribe: 15, greed: 65, isSpy: false, bio: '自潜邸起便贴身侍奉圣驾的红人太监，深谙帝心喜怒，一言可定今夜圣驾去向。', intelText: '探得圣上近来最厌奢靡争风，偏爱温婉知书之态。', perkKey: 'summon_boost', perkLabel: '御前递话（圣宠+8 · 易获翻牌）' },
      { id: 'ps_guimomo', name: '桂嬷嬷', title: '慈宁宫掌事姑姑', palace: '慈宁宫', master: '太后', group: '帝后宫', sprite: 'hero_f_elder', bribe: 12, greed: 50, isSpy: false, bio: '太后身边最得力的老嬷嬷，执掌慈宁宫内外进出与礼佛杂务。', intelText: '探得太后正暗中留意哪位嫔妃最擅调理子嗣与孝顺。', perkKey: 'dowager_praise', perkLabel: '慈宁美言（太后好感+12 · 威望+4）' },
      { id: 'ps_cuiwei', name: '翠微', title: '坤宁宫大宫女', palace: '坤宁宫', master: '皇后', group: '帝后宫', sprite: 'hero_f15', bribe: 10, greed: 55, isSpy: false, bio: '皇后陪嫁贴身宫女，经手凤印账册与六宫人事调动。', intelText: '截获坤宁宫密账：皇后正暗中克扣失宠宫苑炭火贴补母族。', perkKey: 'queen_intel', perkLabel: '截获中宫动向（心计+6 · 获皇后把柄）' },
      { id: 'ps_songzhi', name: '颂芝', title: '翊坤宫掌事宫女', palace: '翊坤宫', master: '华妃', group: '各宫心腹', sprite: 'hero_f17', bribe: 14, greed: 70, isSpy: false, bio: '华妃身边最受倚重的心腹，常代华妃传话与打点外宫事宜。', intelText: '截获翊坤宫密报：华妃近日从宫外暗购了一批烈性暖香。', perkKey: 'hua_intel', perkLabel: '截获华妃阴谋（心计+6 · 破绽-8）' },
      { id: 'ps_zhanggong', name: '张公公', title: '敬事房掌印太监', palace: '敬事房', master: '内廷六局', group: '内廷六局', sprite: 'hero_m21', bribe: 20, greed: 85, isSpy: false, bio: '掌管后宫绿头牌呈递与侍寝档案，只要银子到位，牌子总能摆在最显眼处。', intelText: '得知今旬有两位受宠嫔妃称病避宠，正是争宠良机。', perkKey: 'green_tablet', perkLabel: '暗推绿头牌（直接安排今旬翻牌侍寝！）' },
      { id: 'ps_liuzhangshan', name: '刘掌膳', title: '尚膳监副总管', palace: '尚膳监', group: '内廷六局', master: '内廷六局', sprite: 'hero_m16', bribe: 18, greed: 75, isSpy: false, bio: '总领各宫燕窝补品与药膳配伍，哪宫暗中抓安胎药或寒凉药皆瞒不过他。', intelText: '查得某宫近日暗中频频索要益母草与温补参汤，恐有暗孕。', perkKey: 'food_shield', perkLabel: '验膳护体（体质+6 · 化解潜在饮食暗毒）' },
      { id: 'ps_zhaogong', name: '赵公公', title: '慎刑司执刑太监', palace: '慎刑司', master: '内廷六局', group: '内廷六局', sprite: 'hero_m17', bribe: 15, greed: 80, isSpy: false, bio: '专司审讯犯错宫人，手里握着无数主子们见不得光的供词秘档。', intelText: '从慎刑司旧档翻出数条后宫主子私通宫外的供词线索。', perkKey: 'prison_rumor', perkLabel: '放出慎刑司黑料（心计+7 · 威望+5）' },
      { id: 'ps_zhougugu', name: '周姑姑', title: '尚衣局掌衣姑姑', palace: '尚衣局', master: '内廷六局', group: '内廷六局', sprite: 'hero_f20', bribe: 20, greed: 60, isSpy: false, bio: '执掌六宫四季衣料与宫宴压轴华服裁剪，最懂以衣冠衬托宠妃风华。', intelText: '提前得知下场宫宴太后与圣上偏爱素雅天青与金丝云锦。', perkKey: 'dress_buff', perkLabel: '私裁压轴衣料（容貌+6 · 才艺+4）' }
    ];

export const RECRUITABLE_SERVANTS: RecruitableServant[] = [
      { id: 'sv_bitao', name: '碧桃', role: '膳房二等宫女 · 验膳防毒', sprite: 'hero_f12', cost: 80, loyalty: 76, clever: 74, ambition: 18, perk: '在岗自动抵御克扣与下毒；派差扫除隐患+体质4' },
      { id: 'sv_wanqing', name: '晚晴', role: '尚衣局绣娘 · 巧手仿绣', sprite: 'hero_f14', cost: 90, loyalty: 80, clever: 78, ambition: 15, perk: '每月自动容貌+2；派差免费缝制「仿制绣帕」' },
      { id: 'sv_fuan', name: '福安', role: '敬事房小太监 · 绿头牌暗线', sprite: 'hero_m10', cost: 110, loyalty: 68, clever: 84, ambition: 42, perk: '在岗永久提升翻牌侍寝率 +15%；派差探听圣驾+圣宠4' },
      { id: 'sv_weisan', name: '魏三', role: '慎刑司杂役太监 · 暗线狠手', sprite: 'hero_m12', cost: 120, loyalty: 55, clever: 88, ambition: 68, perk: '极善查探秘闻（派差心计+7）；野心高须防忠诚<45反噬' }
    ];

export const DEFAULT_OTHER_HEIRS: OtherHeirState[] = [
      { id: 'oh_p1', name: '萧景珩', gender: 'male', title: '大皇子 · 嫡长子', motherName: '中宫皇后', motherNpcId: 'queen', sprite: 'child_boy', age: 6, personality: '温润守礼', talent: 74, favor: 78, support: 72, bond: 22, adoptable: false, bio: '皇后所出嫡长子，自幼由翰林大儒开蒙，举止端方，乃储位头号热门。' },
      { id: 'oh_p2', name: '萧景煜', gender: 'male', title: '二皇子 · 庶次子', motherName: '翊坤宫华妃', motherNpcId: 'hua', sprite: 'child_boy', age: 5, personality: '骄纵尚武', talent: 66, favor: 70, support: 60, bond: 15, adoptable: false, bio: '华妃所出次子，眉眼酷似帝王，喜骑射好胜，深得军功外戚一派拥戴。' },
      { id: 'oh_g3', name: '明昭公主', gender: 'female', title: '三公主 · 皇长女', motherName: '景仁宫贤妃', motherNpcId: '', sprite: 'child_girl', age: 7, personality: '聪慧端庄', talent: 76, favor: 68, support: 45, bond: 30, adoptable: false, bio: '宫中长姐，擅诗画抚琴，最得太后怜爱，常伴太后左右诵经品茗。' },
      { id: 'oh_p4', name: '萧景宁', gender: 'male', title: '四皇子 · 失恃庶子', motherName: '已故先淑妃（无母可依）', motherNpcId: '', sprite: 'child_boy', age: 4, personality: '沉静早慧', talent: 78, favor: 46, support: 28, bond: 35, adoptable: true, bio: '先淑妃难产早逝后留下的幼子，寄养于偏殿颇受冷落，却天资极高。若你位分够高且待其亲厚，可奏请过继入膝下抚养！' },
      { id: 'oh_g5', name: '永宁公主', gender: 'female', title: '五公主 · 娇憨幼女', motherName: '延禧宫柔嫔', motherNpcId: '', sprite: 'child_girl', age: 3, personality: '天真烂漫', talent: 58, favor: 62, support: 30, bond: 36, adoptable: true, bio: '柔嫔位卑体弱，小公主常在御花园追蝶嬉戏，对温言相待之人极易产生依赖。' }
    ];

export const NPC_SCHEDULES: Record<string, string[]> = {
      emperor: ['loc_emperor', 'loc_emperor', 'loc_garden', 'loc_queen', 'loc_dowager', 'loc_observatory'],
      dowager: ['loc_dowager', 'loc_dowager', 'loc_garden', 'loc_observatory'],
      queen: ['loc_queen', 'loc_queen', 'loc_dowager', 'loc_garden', 'loc_emperor'],
      hua: ['loc_concubines', 'loc_garden', 'loc_emperor', 'loc_eunuch', 'loc_queen'],
      rom_concubine: ['loc_concubines', 'loc_garden', 'loc_home', 'loc_hospital'],
      concubine_shen: ['loc_concubines', 'loc_garden', 'loc_observatory', 'loc_academy'],
      concubine_liu: ['loc_concubines', 'loc_garden', 'loc_eunuch', 'loc_home'],
      wen: ['loc_hospital', 'loc_hospital', 'loc_garden', 'loc_prison', 'loc_home'],
      lu: ['loc_emperor', 'loc_garden', 'loc_prison', 'loc_teahouse', 'loc_eunuch'],
      rom_prince: ['loc_villa', 'loc_teahouse', 'loc_emperor', 'loc_garden'],
      rom_minister: ['loc_academy', 'loc_emperor', 'loc_teahouse'],
      rom_hostage: ['loc_villa', 'loc_blackmarket', 'loc_garden'],
      rom_master: ['loc_observatory', 'loc_observatory', 'loc_dowager', 'loc_emperor'],
      rom_actor: ['loc_teahouse', 'loc_blackmarket', 'loc_garden'],
      maid_qingdai: ['loc_home', 'loc_eunuch', 'loc_garden']
    };

export const NPC_ACTIVITIES: string[] = [
      '独坐品茗，神色莫测', '与心腹低声商议旧事', '漫步廊下赏景散心',
      '翻阅手中密笺若有所思', '命宫人核对本月账目', '似在等候某位要客',
      '驻足观花，眉宇微蹙', '借故巡视，暗察四周动静'
    ];

export const XUN_RUMORS_POOL: string[] = [
      '御花园梅林近日花开极盛，各宫妃嫔午后多往彼处偶遇。',
      '太医院今晨急调几味安神珍药，似有高位主位夜不能寐。',
      '内务府新进一批江南苏绣与贡茶，掖庭暗巷风声频传。',
      '听说寒门状元近日常赴青云书院与清流学子论策。',
      '城郊别院昨夜有青篷马车悄然驶入，不知在密议何事。',
      '慎刑司近日案卷频动，冷宫偏门夜半偶见灯火摇曳。',
      '观星台国师昨夜夜观天象，言称紫微星旁有异光浮动。',
      '茶楼梨园新排了一折影射前朝旧事的戏目，京城议论纷纷。'
    ];

export const NPC_DYNAMIC_LINES: Record<string, string[]> = {
      queen: [
        '“{sub}今日倒是清静。妹妹既行至此间，可知六宫账册最忌账实不符？”',
        '“本宫方才在{sub}瞧见几株新梅开得正好，只是花无百日红，妹妹以为呢？”',
        '“{pc}来得巧，这{sub}风大，莫要听信旁人几句闲言碎语便乱了分寸。”'
      ],
      hua: [
        '“哟，这不是{pc}么？{sub}这等去处，妹妹竟也敢独自乱闯？”',
        '“本宫在{sub}散个步也能撞见你，倒真是冤家路窄。这身衣裳是新裁的？”',
        '“哼，{sub}虽大，可不是谁都能在此处站稳脚跟的，妹妹好自为之！”'
      ],
      dowager: [
        '“{pc}也在{sub}？哀家念了半卷经，正觉清静，陪哀家说几句体己话吧。”',
        '“深宫里人心浮动，你能得空来{sub}走走，倒比那些整日争风吃醋的省心些。”',
        '“哀家看你近日气色尚可，在{sub}若见着什么不合礼数的事，尽管来慈宁宫回话。”'
      ],
      rom_concubine: [
        '“姐姐竟也在{sub}！我刚听闻一桩紧要风声，正愁寻不着机会与你细说。”',
        '“{sub}四下无人，姐姐快过来坐。我亲手焙了些雨前茶，正好替你解解乏。”',
        '“深宫步步惊心，唯独在{sub}偶遇姐姐时，我心里才觉得踏实几分。”'
      ],
      concubine_shen: [
        '“{sub}清幽无尘，我正拟了一首咏梅小令，妹妹若有兴致，不妨评点一二。”',
        '“旁人皆爱凑热闹，倒不想妹妹也喜独自来{sub}寻一份清净。”',
        '“方才在{sub}拾得一页旧诗笺，字迹竟与前朝翰林有几分相似……”'
      ],
      concubine_liu: [
        '“哎呀姐姐！可算在{sub}撞见你了！我方才路过偏殿，听见一件天大的新鲜事！”',
        '“姐姐快来瞧，{sub}这边的点心比别处香多了，我偷偷藏了两块给你留着！”',
        '“嘘——小声些！方才有人匆匆从{sub}过去，神色慌张得很呢！”'
      ],
      wen: [
        '“小主怎会独自来{sub}？近日早晚寒凉，容微臣替您瞧瞧气色，切莫着了凉。”',
        '“微臣刚在{sub}辨认几味新采的药草，恰好有一味安神方子极适合小主。”',
        '“{sub}人迹稀少，微臣有几句关于各宫近来药方异动的话，正想暗中提醒小主。”'
      ],
      lu: [
        '“末将正在{sub}巡查宫禁，小主此行若遇异常，只管朝暗哨处轻叩三声。”',
        '“{sub}夜色将沉，宫门换防在即。小主早些回宫，末将在廊外护送一程。”',
        '“此处虽偏，却最易藏匿眼线。小主收好这枚暗记，日后出入西华门或许用得上。”'
      ],
      rom_prince: [
        '“本王在{sub}饮茶听风，倒没料到能在此偶遇佳人，真是今日头一桩乐事。”',
        '“{sub}之外皆是耳目，唯有此处可放心对弈一局。不知佳人敢不敢与本王赌上一注？”',
        '“宫中近日暗流汹涌，你能在{sub}稳坐钓鱼台，倒比许多前朝老臣更有胆识。”'
      ],
      rom_minister: [
        '“微臣正在{sub}整理前朝奏议，不想竟遇贵人。若论时政得失，愿闻高见。”',
        '“{sub}书声清朗，然京畿漕运与民生疾苦却非纸上谈兵可解，多谢贵人暗中相助。”',
        '“朝堂如棋，能于{sub}得遇知音共论策问，实乃清晏三生之幸。”'
      ],
      rom_hostage: [
        '“这紫禁城与京城处处是笼子，也就{sub}的风，还带点草原上的冷冽气。”',
        '“你胆子倒不小，竟敢独自在{sub}靠近我这北狄质子，不怕御前怪罪？”',
        '“若哪天你在深宫待腻了，凭我腰间这枚狼纹银扣，随时带你踏破边关。”'
      ],
      rom_master: [
        '“贫道方才在{sub}观云气，便算到今日本有一位命格贵重之人踏足此处。”',
        '“天象无常，人心更甚。小主在{sub}所求为何？贫道或可赠你半句谶语。”',
        '“紫微星旁云雾渐散，小主近日若有大事决断，顺心而为即可。”'
      ],
      rom_actor: [
        '“台上是戏，台下亦是戏。贵人来{sub}听这一折，是想看戏，还是想听京城真消息？”',
        '“惊鸿方才在{sub}卸了油彩，倒叫贵人见笑了。这一盏桂花酿，敬贵人步步高升。”',
        '“三教九流的消息我都收拢在这{sub}里了，贵人今日想打听哪一宫的动静？”'
      ],
      emperor: [
        '“朕批折子乏了，信步来{sub}透透气，倒巧遇你在此。近来宫中可还安稳？”',
        '“难得在{sub}见着你，不必多礼了。陪朕走几步，说说你对近日宫中风闻的看法。”'
      ]
    };

import { EXPANDED_NPC_ACTIVITIES, EXPANDED_XUN_RUMORS } from './expandedEvents';

NPC_ACTIVITIES.push(...EXPANDED_NPC_ACTIVITIES);
XUN_RUMORS_POOL.push(...EXPANDED_XUN_RUMORS);

