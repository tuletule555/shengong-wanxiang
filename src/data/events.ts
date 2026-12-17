import type {
  EndingConfig,
  FxRecord,
  GameState,
  SpecialEventConfig,
  TheaterBeat,
  TheaterChoice
} from '@/types/game';

export interface SceneTemplate {
  location: string;
  bgKey: string;
  beats: TheaterBeat[];
  choices: TheaterChoice[];
}

export interface FixedEventChoiceRuntime {
  label: string;
  fn: (state: GameState, applyFx: (fx: FxRecord) => void) => string;
}

export interface FixedAnnualEventRuntime {
  id: string;
  year: number;
  month: number;
  tag: string;
  title: string;
  desc: string;
  choices: FixedEventChoiceRuntime[];
}

export const ENDINGS: EndingConfig[] = [
  { id:'end_imperial_confidant',cat:'帝心相知',name:'帝心知己',cond:'与天子积累不同的共同经历，经年相知、旧疑已解；可保持知己，也可继续定情。' },
  { id:'end_imperial_years',cat:'帝心相知',name:'岁岁同灯',cond:'定情后相守五年，商量过旧有责任与日后照顾，关系仍稳固，由你选择封卷。' },
  {
    "id": "end_poison",
    "cat": "中途折戟",
    "name": "香消玉殒 · 毒发身亡",
    "cond": "体质耗尽后本世结束"
  },
  {
    "id": "end_murder",
    "cat": "中途折戟",
    "name": "灯冷翠微 · 暗中遇害",
    "cond": "遭他宫暗害，病情持续恶化且未能及时救治"
  },
  {
    "id": "end_execution",
    "cat": "中途折戟",
    "name": "三尺白绫 · 满门抄斩",
    "cond": "谋逆或脉案重罪经记录核验，结案压迫达到93、证据仍相互印证，且无免死金牌"
  },
  {
    "id": "end_cold_palace",
    "cat": "中途折戟",
    "name": "冷宫残月",
    "cond": "三日审理结案压迫达到 85，处于最低位分或卷入谋逆且无免死金牌"
  },
  {
    "id": "end_tunnel",
    "cat": "险境流亡",
    "name": "密道余生",
    "cond": "宫变失败时有皇城密道图，或陆沉舟、赫连烬的交情达到 750"
  },
  {
    "id": "end_elope_doc",
    "cat": "逃离樊笼",
    "name": "杏林隐居 · 与太医私奔",
    "cond": "与温叙白定下承诺、完成药房旧签，备龟息假死丸及 550 两"
  },
  {
    "id": "end_elope_guard",
    "cat": "逃离樊笼",
    "name": "策马江湖 · 与侍卫私奔",
    "cond": "与陆沉舟定下承诺、核过夜灯值簿，备皇城密道图及 650 两"
  },
  {
    "id": "end_elope_other",
    "cat": "逃离樊笼",
    "name": "天涯并蒂 · 同赴远方",
    "cond": "赴归隐之约前，完成对方的专属事件并备皇城密道图。对方另有心境或才艺要求"
  },
  {
    "id": "end_fakedeath",
    "cat": "逃离樊笼",
    "name": "假死逍遥 · 独美江湖",
    "cond": "备龟息假死丸、皇城密道图和 3500 两，有营业商号，查账风险不高于 35、忌惮低于 450"
  },
  {
    "id": "end_beloved",
    "cat": "权倾后宫",
    "name": "白首同心 · 独宠一生",
    "cond": "双方愿意专一，妥善安排六宫责任并践约一年；圣宠至少900、忌惮不高于250，旧疑已解"
  },
  {
    "id": "end_empress",
    "cat": "权倾后宫",
    "name": "千古贤后 · 母仪天下",
    "cond": "正式执掌中宫满两年，威望至少 950、忌惮不高于 300，获两位朝臣支持"
  },
  {
    "id": "end_dowager_peace",
    "cat": "权倾后宫",
    "name": "太后 · 尊荣颐养",
    "cond": "第五年起有成年的受封皇子在储位领先，威望达到 900，帝王年迈或体弱，获两位朝臣支持"
  },
  {
    "id": "end_dowager_regent",
    "cat": "权倾后宫",
    "name": "太后 · 垂帘听政",
    "cond": "第五年起居贵妃位，待暴君失德或龙体削弱，赢下宫变；有6至14岁、体质500、德行600、储望700的在世皇子，两位交情720的朝臣支持及狠辣650"
  },
  {
    "id": "end_dual_queen",
    "cat": "特殊双线",
    "name": "双女主 · 共掌天下",
    "cond": "执掌中宫，与苏婉清定下承诺并互为照应，完成西苑炭牌，获两位朝臣支持"
  },
  {
    "id": "end_emperor_female",
    "cat": "逆天改命",
    "name": "铁血逼宫 · 登基女帝",
    "cond": "第五年起居妃位，待暴君失德或龙体削弱，兵权800、民望700，备空白圣旨，获两位交情720的在任朝臣支持并赢下宫变"
  },
  {
    "id": "end_tycoon",
    "cat": "商道传奇",
    "name": "富甲天下 · 京城暗庄首富",
    "cond": "至少四处商号营业，二十四个月有净结算记录且至少十八个月盈利，现银至少 15000 两，清偿债务且稽查风险不高于 45"
  },
  {
    "id": "end_buddha",
    "cat": "避世归隐",
    "name": "青灯古佛 · 远离尘嚣",
    "cond": "三个年份在岁末礼佛，太后交情至少 850 且敌意低，心境至少 900、忌惮不高于 300"
  },
  {
    "id": "end_steppe_queen",
    "cat": "跨国奇缘",
    "name": "大漠孤烟 · 塞外王妃",
    "cond": "与赫连烬定下承诺、核过边市回函，备异邦盟约密印与 850 两"
  },
  {
    "id": "end_shadow_broker",
    "cat": "暗流掌局",
    "name": "幕后黑手 · 紫禁无冕之王",
    "cond": "握四位在宫妃嫔把柄和三位在宫妃嫔各一份未用的暗害目证，获两位朝臣支持，心计至少 950、威望至少 800"
  },
  {
    "id": "end_master_poet",
    "cat": "风雅流芳",
    "name": "一代才女 · 传世诗画大家",
    "cond": "三个年份夺得飞花令魁首，备失传广陵古谱，才艺至少 980、民望至少 700"
  },
  {
    id: 'end_guardian', name: '顾命太后 · 珠帘听政', cat: '权倾后宫',
    cond: '第八年起，帝王满50岁或满42岁且体弱，位至皇贵妃、威望850、忌惮不高于300，三位朝臣支持。6至14岁皇子体质600、德行700、储望800，独领本宫并领先他宫50；储望950以上可凭威望900与三位朝臣支持平局承统'
  },
  {
    id: 'end_two_courts', name: '两宫议政 · 母子同心', cat: '权倾后宫',
    cond: '第十二年起满足太后颐养条件，受封的成年皇子须才学850、德行700、体质500、储望780且领先他宫50；储望950以上可凭威望900与三位朝臣支持平局承统。心计900、民望650、忌惮不高于250，三位朝臣支持'
  },
  {
    id: 'end_princess', name: '金枝执简 · 公主入阁', cat: '家国传承',
    cond: '第十二年起位至贵妃，民望700，两位朝臣支持。有年满18岁的受封公主，体质600、才学900、德行800、储望750'
  },
  {
    id: 'end_relief', name: '三仓济世 · 天下安澜', cat: '经世济民',
    cond: '第八年起，民望750，现银6000两，无欠债，查账风险不高于35，持有良田、米粮和药行各五份'
  },
  {
    "id": "end_prison_debt",
    "cat": "商海折戟",
    "name": "债台高筑 · 暗庄崩盘抄没",
    "cond": "换月时债务达到 850 两且查账风险达到 90"
  }
];

export const SCENES: Record<string, SceneTemplate> = {
      emperor_tea: {
        location: '养心殿 · 勤政前殿', bgKey: 'palace_hall',
        beats: [
          { speaker: '萧景琰', sprite: 'emperor', text: '这么晚还来献茶？朕倒想听听，你对近来江南漕运的折子有何见解。' },
          { speaker: '旁白', sprite: 'emperor', text: '御案烛影摇曳，天子目光沉静如墨，正等着你的回话。' }
        ],
        choices: [
          { label: '就事论事略陈浅见，点到即止', fx: { favor: 5, prestige: 4, suspicion: 2 }, msg: '言辞有度未越本分，天子颔首听罢' },
          { label: '温言奉茶示弱藏拙，不妄议朝政', fx: { favor: 4, suspicion: -5 }, msg: '进退合宜，帝王戒心稍缓' },
          { label: '顺势提一句娘家近况，探听圣意', fx: { family: 5, suspicion: 4 }, msg: '顺势替母家递了话，但御前微生警觉' }
        ]
      },
      garden_hua: {
        location: '御花园 · 千秋亭梅林', bgKey: 'garden',
        beats: [
          { speaker: '华贵妃 · 林疏影', sprite: 'hua', text: '哟，这不是新晋的小主么？园中风凉，可别学某些人动不动就托病避客。' },
          { speaker: '柔嫔 · 苏婉清', sprite: 'rom_concubine', text: '（暗中轻轻扯了扯你的衣袖，微微摇头示意莫与她正面争执）' }
        ],
        choices: [
          { label: '含笑回敬一句，绵里藏针不失礼数', fx: { prestige: 5, cunning: 4 }, npcDelta: { id: 'hua', hostility: 4 }, msg: '不卑不亢接住话锋，既立了体面也惹对方不悦' },
          { label: '垂眸依礼避让，维持温顺示弱的做派', fx: { maskCrack: -4, suspicion: -2, mood: -1 }, msg: '暂避锋芒，旁人挑不出半点礼数错处' },
          { label: '借赏花转开话头，留心记下她随行宫人的动向', fx: { cunning: 5, mood: 3 }, npcDelta: { id: 'rom_concubine', bond: 4 }, msg: '全身而退，与苏婉清默契更深' }
        ]
      },
      queen_audience: {
        location: '凤仪宫 · 正殿请安', bgKey: 'palace_hall',
        beats: [
          { speaker: '谢皇后', sprite: 'queen', text: '近来六宫份例与时节用度事务繁杂，账目总要多核几遍。你平日细心，可愿替本宫搭把手？' }
        ],
        choices: [
          { label: '欣然领命，借协理之机细看各宫用度簿册', fx: { prestige: 5, cunning: 4, silver: 40 }, npcDelta: { id: 'queen', bond: 4 }, msg: '协理宫务井井有条，得中宫赏银 40 两' },
          { label: '谦称资历尚浅，推举苏婉清一同协理分劳', fx: { mood: 5, prestige: 3 }, npcDelta: { id: 'rom_concubine', bond: 5 }, msg: '既不抢风头又卖了人情，安稳脱身' }
        ]
      },
      master_stars: {
        location: '观星台 · 浑天仪高台', bgKey: 'observatory',
        beats: [
          { speaker: '国师 · 谢云鹤', sprite: 'rom_master', text: '夜风寒重，高台清冷。施主此刻登台观星，是求心安，还是问前路？' }
        ],
        choices: [
          { label: '请国师指点一二岁时趋避之理', fx: { prestige: 5, luck: 4 }, npcDelta: { id: 'rom_master', bond: 4 }, msg: '国师赠你几句警世箴言，初识谢云鹤' },
          { label: '只与国师品茗清谈，不问俗世荣辱', fx: { mood: 7, talent: 4 }, npcDelta: { id: 'rom_master', bond: 6 }, msg: '心境澄明，与谢云鹤相谈甚契' }
        ]
      },
      actor_opera: {
        location: '京城茶楼 · 梨园后台', bgKey: 'blackmarket',
        beats: [
          { speaker: '名伶 · 柳惊鸿', sprite: 'rom_actor', text: '台上一出戏，台下百样人。贵客微服至此，是想听半折《牡丹亭》，还是打听些坊间风声？' }
        ],
        choices: [
          { label: '付银打点茶资，换几则京城坊间风声（-50两）', fx: { silver: -50, popularity: 5, cunning: 5 }, npcDelta: { id: 'rom_actor', bond: 4 }, msg: '摸清京城舆论动向，初识柳惊鸿' },
          { label: '静听一曲并请教身段仪态', fx: { beauty: 4, talent: 4, mood: 3 }, npcDelta: { id: 'rom_actor', bond: 5 }, msg: '举止仪态更见风韵，与柳惊鸿相谈甚欢' }
        ]
      },
      minister_meet: {
        location: '青云书院 · 藏书竹亭', bgKey: 'garden',
        beats: [
          { speaker: '寒门状元 · 裴清晏', sprite: 'rom_minister', text: '书院近来想刻一批寒门学子用的经史讲义，可惜束脩微薄。阁下既来访书亭，不知对时务文章可有兴趣？' }
        ],
        choices: [
          { label: '匿名捐银助印讲义，结下一份书院善缘（-60两）', fx: { silver: -60, family: 5, popularity: 6 }, npcDelta: { id: 'rom_minister', bond: 6 }, msg: '雪中送炭资助寒门刻书，初识裴清晏' },
          { label: '只就民生策论清谈半晌，不涉银钱往来', fx: { talent: 5, popularity: 4, mood: 3 }, npcDelta: { id: 'rom_minister', bond: 4 }, msg: '一番对答切中肯綮，才学与眼界皆进' }
        ]
      },
      prince_villa: {
        location: '城郊别院 · 听竹水榭', bgKey: 'observatory',
        beats: [
          { speaker: '靖安王 · 萧承曜', sprite: 'rom_prince', text: '难得宫墙外清静片刻。城郊消息灵通，本王这处别院常有各路行商与异客落脚，阁下若有兴致，不妨坐下喝盏茶。' },
          { speaker: '北狄质子 · 赫连烬', sprite: 'rom_hostage', text: '（倚在廊柱旁把玩狼首银扣，抬眸淡淡打量你一眼）大周宫里的人，倒比我想象中沉得住气。' }
        ],
        choices: [
          { label: '借茶局打听京城商路行情，顺手结识座中异客', fx: { silver: 60, cunning: 4 }, npcDelta: { id: 'rom_prince', bond: 4 }, msg: '摸清几条商路门道并顺手获利 60 两，已结识「赫连烬」' },
          { label: '不动声色旁听边疆旧事，留心京畿局势', fx: { military: 4, cunning: 5 }, npcDelta: { id: 'rom_hostage', bond: 4 }, msg: '略知北境虚实与宗室动向，已结识「赫连烬」' }
        ]
      },
      cold_palace: {
        location: '冷宫偏门 · 残月枯井', bgKey: 'blackmarket',
        beats: [
          { speaker: '禁军统领 · 陆沉舟', sprite: 'lu', text: '夜深露重，此处偏僻荒凉，并非主子久留之地。若有要事，末将只能替您守住巷口片刻。' }
        ],
        choices: [
          { label: '趁巡防间隙细查偏院旧档残迹', fx: { cunning: 6, suspicion: 1 }, npcDelta: { id: 'lu', bond: 4 }, msg: '拾得几页前朝旧宫杂记，与陆沉舟默契加深' },
          { label: '道谢后早早回宫，顺手递上一枚驱寒香囊', fx: { mood: 5, military: 3 }, npcDelta: { id: 'lu', bond: 6 }, msg: '陆沉舟微微颔首收下，夜巡时多添了几分照应' }
        ]
      }
    };

export const SPECIAL_EVENTS: SpecialEventConfig[] = [
      {
        id: 'ev_mad_concubine', tag: '深宫秘辛', title: '冷宫疯妃的半枚残玉',
        desc: '暮色四合，你行经冷宫偏门时，墙角枯井旁一名疯癫废妃忽然拉住你的衣袖，颤声塞来半枚刻着前朝暗纹的羊脂残玉，口中喃喃「当年先帝并非病逝……」。',
        choices: [
          { label: '暗中收下残玉，回去细查旧案', fx: { cunning: 6, luck: 3 }, log: '暗收冷宫疯妃半枚前朝残玉，心计大进。', toast: '你悄然收起残玉（心计提升，福缘提升）' },
          { label: '将残玉原封禀报慈宁宫太后', fx: { prestige: 6, mood: 2 }, npcBond: { id: 'dowager', delta: 8 }, log: '向太后上交冷宫残玉表忠心，颇得慈宁宫赞许。', toast: '太后赞你守规懂事（威望提升，太后好感提升）' },
          { label: '拂袖抽身，装作从未听见', fx: { suspicion: -4, mood: 3 }, log: '冷宫奇遇选择明哲保身，避开前朝是非。', toast: '明哲保身，帝王忌惮 -40' }
        ]
      },
      {
        id: 'ev_pond_fall', tag: '后宫风波', title: '荷花池畔 · 低位秀女落水',
        desc: '御花园千秋亭畔忽闻惊呼，同届低位小主脚下一滑跌入冰冷池水！你余光瞥见假山后似有高位宫人匆忙闪避的裙角。',
        choices: [
          { label: '命宫人奋力下水搭救', fx: { health: -4, prestige: 6 }, npcBond: { id: 'concubine_liu', delta: 14 }, log: '于荷花池救起落水姐妹，收获死心塌地的后宫同盟。', toast: '成功救人！姐妹感激涕零（威望提升，柳盈盈好感提升）' },
          { label: '冷眼旁观，暗中记下推人者衣饰', fx: { cunning: 7, ruthless: 5 }, log: '冷眼旁观落水风波，暗中握住了推人者的把柄。', toast: '悄然握住一线把柄（心计提升，狠辣提升）' },
          { label: '高声呼救，恰好引来不远处圣驾', fx: { favor: 6, suspicion: 2 }, npcHostility: { id: 'hua', delta: 6 }, log: '荷花池畔高声呼救博得圣上垂怜，却引来宠妃侧目。', toast: '圣上赞你仁善（圣宠提升，华贵妃敌意+60）' }
        ]
      },
      {
        id: 'ev_charcoal', tag: '内务刁难', title: '内务府克扣银霜炭',
        desc: '霜寒渐重，内务府管事偏送来一筐潮湿呛人的黑炭，阴阳怪气道「各宫份例紧巴，小主先将就着」，明摆着看人下菜碟。',
        choices: [
          { label: '当众摔盆立威，直接递话凤仪宫讨公道', fx: { prestige: 7, cunning: 4 }, log: '严惩克扣炭火的内务府奴才，在六宫立住威严。', toast: '管事连连磕头换上银霜炭（威望提升，心计提升）' },
          { label: '悄悄塞四十两银票息事宁人', cost: 40, fx: { health: 6, mood: 4 }, log: '花银打点内务府换得上等银霜炭，安稳度冬。', toast: '破财消灾，换回上等银霜炭（-40两，体质+60）' },
          { label: '故作咳嗽卖惨，借机博圣上怜惜', fx: { favor: 6, maskCrack: -5 }, log: '借黑炭呛咳演了一出病弱怜人戏码，反得圣上垂怜。', toast: '圣上闻讯怒斥内务府并赐赏（圣宠提升，破绽-5）' }
        ]
      },
      {
        id: 'ev_poetry', tag: '御前雅集', title: '御前突发 · 飞花令斗诗',
        desc: '圣上晚间雅兴大发，于御花园设「月」字飞花令，众妃依次吟咏，轮到你时已近尾声，满座目光齐刷刷投来。',
        choices: [
          { label: '凝神接令对句，借典故稳妥过关', fx: { favor: 6, talent: 5, silver: 40 }, log: '御前飞花令应对得体，获御赐赏银与称许。', toast: '对句工稳得体，获赏银 40 两' },
          { label: '刻意藏拙，借机捧场让贤避锋芒', fx: { suspicion: -5, mood: 4 }, npcHostility: { id: 'hua', delta: -5 }, log: '飞花令上刻意藏拙避其锋芒，缓和了敌对妃嫔戒心。', toast: '低调避锋芒，缓和了敌意与戒心' }
        ]
      },
      {
        id: 'ev_cat_cup', tag: '修罗场', title: '雪白御猫撞翻贵妃羊脂玉盏',
        desc: '御猫忽然从廊柱跃下，径直撞碎了华贵妃案上御赐的羊脂玉盏！华贵妃柳眉倒竖，当众指责是你故意纵猫冲撞。',
        choices: [
          { label: '巧舌如簧借题发挥，反将一军', fx: { cunning: 7, prestige: 5 }, npcHostility: { id: 'hua', delta: 8 }, log: '御猫碎盏风波中巧舌反击，令华贵妃哑口无言。', toast: '言辞犀利化险为夷（心计提升，威望提升，华贵妃敌意+80）' },
          { label: '柔弱屈膝赔罪，以退为进', fx: { favor: 5, prestige: -2, mood: -2 }, log: '玉盏风波中柔弱退让，虽受委屈却博得御前同情。', toast: '众人皆觉贵妃咄咄逼人（圣宠提升，威望降低）' },
          { label: '干脆掏八十两赔礼息事', cost: 80, fx: { suspicion: -3 }, log: '赔银化解玉盏风波，未让事态扩大。', toast: '花 80 两摆平风波，相安无事' }
        ]
      },
      {
        id: 'ev_west_merchant', tag: '鬼市奇货', title: '京城鬼市 · 西域神秘商队',
        desc: '贴身宫人暗报，京城黑市今夜来了支西域胡商，兜售几匣来历不明的宫廷奇药与秘香，天亮前便要拔营离京。',
        choices: [
          { label: '豪掷百两买下神秘药匣', cost: 100, giveItem: ['anti_musk', 'poison_musk', 'med_fetal_tonic'], fx: { luck: 4 }, log: '在鬼市西域商队购得罕见宫廷秘药一匣。', toast: '开匣大喜！获得珍稀秘药 ×1' },
          { label: '不买奇货，只顺手打探边疆密闻', fx: { cunning: 5 }, unlockNpc: 'rom_hostage', log: '借西域商队打探边疆密闻，意外结识北狄质子赫连烬线索。', toast: '获边疆密闻（心计提升，已解锁「赫连烬」）' }
        ]
      },
      {
        id: 'ev_opera', tag: '梨园风雅', title: '宫宴献戏 · 梨园魁首登台',
        desc: '宫廷夜宴特召京城梨园魁首柳惊鸿登台唱《牡丹亭》，水袖翻飞间竟与你隔座遥遥对视一眼，似有深意。',
        choices: [
          { label: '散席后遣人赠玉簪暗结知己', fx: { mood: 6, talent: 3 }, unlockNpc: 'rom_actor', npcBond: { id: 'rom_actor', delta: 10 }, log: '宫宴后赠簪结交梨园魁首柳惊鸿，打通京城三教九流耳目。', toast: '结识梨园魁首「柳惊鸿」（已解锁群芳，好感提升）' },
          { label: '借戏词典故含沙射影敲打死仇', fx: { cunning: 6, prestige: 4 }, npcHostility: { id: 'hua', delta: 7 }, log: '借《牡丹亭》戏词含沙射影讽刺政敌，占尽口舌上风。', toast: '借戏敲打政敌（心计提升，威望提升）' }
        ]
      },
      {
        id: 'ev_emp_cold', tag: '御前良机', title: '圣上微恙 · 养心殿侍疾',
        desc: '天寒地冻，养心殿传出消息称圣上批折至深夜偶感风寒，各宫妃嫔纷纷绞尽脑汁想往御前凑。',
        choices: [
          { label: '请温叙白配温补参茶亲自送去', fx: { favor: 9, health: -2 }, npcBond: { id: 'wen', delta: 6 }, log: '请温叙白配制温补参茶侍疾，深得圣上感动。', toast: '圣上饮罢大赞贴心（圣宠提升，温叙白好感提升）' },
          { label: '连夜赴佛堂抄经祈福，不争近前', fx: { prestige: 7, luck: 5 }, npcBond: { id: 'dowager', delta: 8 }, log: '圣上微恙时静心礼佛祈福，深获太后与朝野好评。', toast: '太后盛赞贤德（威望提升，福缘提升，太后好感提升）' }
        ]
      },
      {
        id: 'ev_servant_bribe', tag: '内鬼暗战', title: '掖庭暗巷 · 宫人遭重金收买',
        desc: '青黛急报：方才撞见有人在掖庭暗巷塞给小顺子一袋金瓜子，似想打探你寝殿的起居饮食与香料底细！',
        choices: [
          { label: '将计就计，喂一份假情报反杀对方', fx: { cunning: 8, prestige: 5 }, log: '将计就计借假情报反算幕后眼线，大获全胜。', toast: '反间计得手（心计提升，威望提升）' },
          { label: '当即严惩立规，敲山震虎', fx: { ruthless: 5, mood: -2 }, servantLoyalty: 12, log: '严厉敲打寝殿下人，令本宫上下铁板一块。', toast: '本宫宫人凛然归心（贴身宫人忠诚+12，狠辣提升）' }
        ]
      },
      {
        id: 'ev_star_omen', tag: '天象异动', title: '钦天监夜奏 · 荧惑守心',
        desc: '观星台突传天象异动，流言称后宫有人冲撞龙脉，一时间六宫人人自危。',
        choices: [
          { label: '夜登观星台拜会国师谢云鹤', fx: { luck: 6, cunning: 4 }, unlockNpc: 'rom_master', npcBond: { id: 'rom_master', delta: 10 }, log: '天象异动之夜登台拜会国师谢云鹤，化险为夷。', toast: '结识钦天监国师「谢云鹤」（已解锁群芳，福缘提升）' },
          { label: '顺水推舟，暗中将祸水引向死仇', fx: { cunning: 6, ruthless: 6 }, rumorBoost: 18, log: '借天象流言暗中推波助澜，令政敌深陷舆论漩涡。', toast: '流言大肆发酵（舆论传播+18%，心计提升）' }
        ]
      },
      {
        id: 'ev_estate_crisis', tag: '宫外商道', title: '城郊暗庄 · 漕运商路受阻',
        desc: '城郊暗庄掌柜递来加急密信：本季度绸缎茶船在通州码头被地痞与官差联手扣留，若不尽快疏通恐亏空月息。',
        choices: [
          { label: '遣暗线砸六十两疏通官面，反吞对手商路', cost: 60, estateUp: 30, fx: { cunning: 4 }, log: '果断砸银打通通州漕运，暗庄月息永久大涨。', toast: '暗庄商路大开！月收益永久 +30 两' },
          { label: '修书托靖安王萧承曜出面压阵', fx: { family: 5 }, npcBond: { id: 'rom_prince', delta: 9 }, log: '托靖安王萧承曜出面摆平暗庄风波，彼此羁绊更深。', toast: '萧承曜一句话摆平码头（势力提升，萧承曜好感提升）' }
        ]
      },
      {
        id: 'ev_burned_letter', tag: '意外拾遗', title: '假山石缝 · 未燃尽的半截密信',
        desc: '你在御花园假山后躲风，竟发现石缝里卡着半张未烧尽的宣纸，隐约可见几行涉及前朝科举舞弊与宫闱银钱往来的字迹。',
        choices: [
          { label: '小心抄录藏好，留作日后筹码', fx: { cunning: 7, silver: 50 }, log: '于御花园假山拾得残信暗中抄录，握紧重要筹码。', toast: '暗中留存重要把柄（心计提升，银两+50）' },
          { label: '原样放回假山，静观其变避祸', fx: { luck: 6, suspicion: -4 }, log: '见残信未敢轻动，悄然退避避开一场暗战。', toast: '避开无妄之灾（福缘提升，忌惮-40）' }
        ]
      },
      {
        id: 'ev_dowager_test', tag: '慈宁考校', title: '太后午后点名 · 试探口风',
        desc: '慈宁宫请安后太后独独留下你品茶，看似闲话家常，实则试探你对前朝外戚与后宫争宠的真实心思。',
        choices: [
          { label: '滴水不漏赞太后慈明，绝口不提朝政', fx: { suspicion: -5, prestige: 5 }, npcBond: { id: 'dowager', delta: 9 }, log: '慈宁宫对答如流，深得太后欢心。', toast: '太后赞你通透（威望提升，太后好感提升，忌惮-50）' },
          { label: '借机顺水推舟，暗点华贵妃跋扈', fx: { cunning: 6 }, npcHostility: { id: 'hua', delta: 8 }, npcBond: { id: 'dowager', delta: 5 }, log: '在慈宁宫巧妙上眼药，令太后对宠妃心生不满。', toast: '太后微微颔首（心计提升，太后好感提升，贵妃敌意+80）' }
        ]
      },
      {
        id: 'ev_runaway_maid', tag: '掖庭风波', title: '小宫女欲私逃出宫被擒',
        desc: '西角门外抓获一名试图偷溜出宫的小宫女，据说家中老母病危；管事姑姑正要动用大刑打杀。',
        choices: [
          { label: '花三十两替她求情并收进本宫当差', cost: 30, fx: { prestige: 6, luck: 4 }, servantLoyalty: 8, log: '救下走投无路的宫女并收为心腹，本宫忠心大增。', toast: '收得死忠眼线（-30两，威望提升，宫人忠诚+8）' },
          { label: '冷面按宫规处置，绝不留妇人之仁', fx: { ruthless: 6, cunning: 3 }, log: '严守宫规未插手掖庭私逃案，六宫皆知你手段果决。', toast: '立住冷面威仪（狠辣提升，心计提升）' }
        ]
      },
      {
        id: 'ev_kitchen_poison', tag: '御膳暗流', title: '御膳房送来双份燕窝羹',
        desc: '晚膳时御膳房竟多送来一盅冰糖血燕，传菜小太监眼神闪烁，只说是「贵人赏的」。',
        choices: [
          { label: '先拿银针与御宠试毒，再暗查来源', fx: { cunning: 6, health: 3 }, log: '识破来路不明的燕窝羹，未着道儿反顺藤查出线索。', toast: '谨慎识破隐患（心计提升，体质+30）' },
          { label: '顺手转赠给平日爱嚼舌根的敌对宫人', fx: { ruthless: 7, mood: 4 }, log: '将可疑燕窝顺手转赠他处，借力打力看了一场好戏。', toast: '借力打力（狠辣提升，心境+40）' }
        ]
      },
      {
        id: 'ev_snow_zither', tag: '雪夜雅遇', title: '梅林深处 · 孤亭古琴声',
        desc: '雪夜漫步梅林，忽闻亭中传来一曲极清冷的《广陵散》，拨弦之人背影修长，竟似是独自避静的大人物。',
        choices: [
          { label: '以箫声轻和一曲，不问姓名只论知音', fx: { talent: 6, favor: 6, mood: 5 }, log: '梅林雪夜以箫和琴，风雅之名悄然传开。', toast: '琴箫和鸣惊艳一时（才艺提升，圣宠提升，心境+50）' },
          { label: '悄然退去，免得撞破他人私密', fx: { luck: 5, suspicion: -3 }, log: '雪夜梅林知趣退避，躲开一场无端猜忌。', toast: '进退有度（福缘提升，忌惮-30）' }
        ]
      },
      {
        id: 'ev_border_victory', tag: '前朝捷报', title: '北境大捷 · 圣上大赦六宫',
        desc: '八百里加急传来北境大捷喜讯，龙颜大悦，宣旨六宫普赏银两与绫罗绸缎。',
        choices: [
          { label: '领赏后上书捐出半数赏银犒劳将士', fx: { prestige: 10, military: 6, favor: 5 }, log: '北境大捷时慷慨捐银犒军，赢得前朝武将与圣上盛赞。', toast: '贤名传遍前朝（威望提升，兵权亲和+6，圣宠提升）' },
          { label: '安稳落袋为安，充盈私库', fx: { silver: 150, mood: 6 }, log: '北境大捷领得丰厚御赏，私库愈发充裕。', toast: '稳收御赏（银两+150，心境+60）' }
        ]
      },
      {
        id: 'ev_sister_borrow', tag: '后宫人情', title: '同宫姐妹登门借银救急',
        desc: '同宫低位小主红着眼眶登门，称家中兄长被构陷下狱急需八十两疏通，恳求你伸出援手。',
        choices: [
          { label: '慷慨解囊借出八十两，结下救命之恩', cost: 80, fx: { prestige: 7 }, npcBond: { id: 'rom_concubine', delta: 15 }, log: '雪中送炭借银相助同宫姐妹，从此多了一枚死心塌地的暗棋。', toast: '收获铁杆姐妹（-80两，威望提升，苏婉清好感提升）' },
          { label: '借银可以，但须立下字据并替你盯紧西苑', cost: 80, fx: { cunning: 6, ruthless: 4 }, log: '趁人之危借银收编眼线，掌控了六宫西苑动向。', toast: '收编宫内眼线（-80两，心计提升，狠辣提升）' },
          { label: '推说手头拮据，婉言谢绝', fx: { mood: -2 }, log: '婉拒同宫借银请求，守住私库却略损人情。', toast: '保住了银两，姐妹失望离去' }
        ]
      },
      {
        id: 'ev_queen_scold', tag: '凤仪立威', title: '早间请安 · 皇后点名敲打',
        desc: '凤仪宫请安时，皇后忽然放下茶盏，话里有话地敲打你近来衣饰过于华贵、不够节俭持重。',
        choices: [
          { label: '立刻起身谦卑认错，次日换素衣抄经', fx: { maskCrack: -8, suspicion: -4 }, npcBond: { id: 'queen', delta: 8 }, log: '在凤仪宫乖巧低头，成功安抚皇后戒心。', toast: '皇后神色缓和（破绽-8，皇后好感提升）' },
          { label: '含笑回称「皆是圣上御赐，不敢辜负天恩」', fx: { prestige: 6, favor: 4 }, npcHostility: { id: 'queen', delta: 9 }, log: '搬出圣上御赐顶回皇后敲打，虽爽快却惹来中宫敌意。', toast: '不卑不亢顶回（威望提升，圣宠提升，皇后敌意+90）' }
        ]
      },
      {
        id: 'ev_storyteller', tag: '坊间舆论', title: '京城茶楼 · 说书人暗讽后宫',
        desc: '宫外眼线密报，城南茶楼有说书人编排隐晦段子，明眼人一听便知是在影射你家族发迹旧事！',
        choices: [
          { label: '花五十两买通茶楼掌柜改词反讽政敌', cost: 50, fx: { cunning: 6 }, rumorBoost: 15, log: '重金反控京城茶楼说书人，将舆论炮火反引向政敌。', toast: '反控民间舆论（-50两，心计提升，流言+15%）' },
          { label: '托陆沉舟暗中查封造谣源头', fx: { family: 5 }, npcBond: { id: 'lu', delta: 8 }, log: '托禁军统领陆沉舟雷霆平息坊间流言，二人默契大增。', toast: '流言一夜绝迹（势力提升，陆沉舟好感提升）' }
        ]
      },
      {
        id: 'ev_night_patrol', tag: '宫禁惊魂', title: '禁军夜巡 · 宫墙黑影',
        desc: '夜半忽闻宫墙外金铁交鸣，陆沉舟率禁军追捕一名刺客，对方逃窜时竟从你院墙头掠过掉下一只黑色令牌。',
        choices: [
          { label: '第一时间将令牌亲手交予陆沉舟', fx: { military: 6, prestige: 4 }, npcBond: { id: 'lu', delta: 12 }, log: '夜巡遇刺事件中果断交出刺客令牌，与陆沉舟羁绊暴涨。', toast: '陆沉舟铭记于心（兵权亲和+6，陆沉舟好感提升）' },
          { label: '私藏令牌暗查背后主使', fx: { cunning: 8, suspicion: 3 }, log: '私自留下刺客掉落的神秘令牌，掌握了一张危险底牌。', toast: '握住危险底牌（心计提升，忌惮+30）' }
        ]
      },
      {
        id: 'ev_lost_rx', tag: '太医秘闻', title: '太医院药方遗落风波',
        desc: '你在太医院廊下拾到一页被风吹落的脉案残纸，上面赫然写着某位高位宠妃暗中长期服用「求子烈药」的方子！',
        choices: [
          { label: '不动声色收好，待日后御前发难', fx: { cunning: 8, ruthless: 4 }, log: '拾得高位宠妃暗服烈药脉案，成为日后致命把柄。', toast: '喜获致命把柄（心计提升，狠辣提升）' },
          { label: '悄悄还给温叙白，替他免去失职大罪', fx: { prestige: 4 }, npcBond: { id: 'wen', delta: 12 }, log: '归还遗落脉案替温叙白解围，太医院自此对你死心塌地。', toast: '温叙白感激不尽（威望提升，温叙白好感提升）' }
        ]
      },
      {
        id: 'ev_family_letter', tag: '家族来信', title: '母家递来加急家书',
        desc: '母家托内务府夹带家书入宫，言道家族正逢升迁关口，盼你在御前美言几句或贴补些许打点银两。',
        choices: [
          { label: '贴补一百两助家族打点前朝', cost: 100, fx: { family: 10, prestige: 5 }, log: '慷慨贴补母家百两银子，家族在前朝更进一步。', toast: '家族势力大涨（-100两，势力提升，威望提升）' },
          { label: '回信劝诫母家低调蛰伏，切莫惹帝王忌惮', fx: { suspicion: -8, cunning: 5 }, log: '修书约束母家收敛锋芒，大大缓解了圣上的戒心。', toast: '帝王忌惮大降（忌惮-80，心计提升）' }
        ]
      },
      {
        id: 'ev_pet_sachet', tag: '御宠奇缘', title: '御宠叼来陌生绣花香囊',
        desc: '寝宫御宠从御花园溜达回来，嘴里叼着一只精巧的紫罗兰香囊，里头竟藏着一张没落款的约会暗条。',
        choices: [
          { label: '按暗条时辰派人暗中盯梢，抓个现行', fx: { cunning: 7, silver: 60 }, log: '借御宠叼回的香囊顺藤摸瓜，敲了一笔封口银并握住把柄。', toast: '暗中渔利（心计提升，银两+60）' },
          { label: '烧掉暗条，赏御宠一碟小鱼干了事', fx: { mood: 8, luck: 4 }, log: '烧毁无名香囊未生事端，心情舒畅。', toast: '乐得清净（心境+80，福缘提升）' }
        ]
      },
      {
        id: 'ev_dragon_boat', tag: '节庆趣事', title: '端午彩排 · 御湖龙舟小彩',
        desc: '御湖畔太监宫女们正为端午龙舟试水，几位爱热闹的宗室与妃嫔私下设了小彩头，邀你添份雅兴。',
        choices: [
          { label: '出三十两添个小彩头，押给水势最稳的蓝旗龙舟', cost: 30, fx: { silver: 55, luck: 3, mood: 5 }, log: '御湖观龙舟试水小押一注，添了几分节庆欢喜。', toast: '蓝旗龙舟拔得彩头，净得小彩 25 两' },
          { label: '笑着陪看热闹，顺手与宗室女眷叙旧', fx: { mood: 6, family: 4 }, log: '观龙舟试水时谈笑风生，拉近了与宗室女眷的情谊。', toast: '广结善缘，心境舒畅' }
        ]
      },
      {
        id: 'ev_qixi_needle', tag: '风雅巧艺', title: '七夕乞巧 · 月下穿针斗巧',
        desc: '七夕良宵，宫中照例设月下穿针斗巧宴，胜出者可得御赐巧果与锦缎。',
        choices: [
          { label: '凝神穿针应景，针脚细密不失体面', fx: { beauty: 3, talent: 5, favor: 5, silver: 40 }, log: '七夕月下穿针手法稳妥，得赏巧果与锦缎折银。', toast: '手法娴熟得赞，获赏折银 40 两' },
          { label: '将亲手绣制的荷包悄悄赠予知己', fx: { mood: 7 }, npcBond: { id: 'wen', delta: 6 }, log: '七夕夜暗赠亲绣荷包，情意愈深。', toast: '暗传心意，情谊渐厚' }
        ]
      },
      {
        id: 'ev_old_nanny', tag: '先朝秘辛', title: '退隐老嬷嬷的临终忠告',
        desc: '曾在先帝身边伺候的老嬷嬷病重出宫前求见你一面，低声吐露了几条后宫保命铁律与先朝旧人脉。',
        choices: [
          { label: '厚赐银两安顿其晚年，恭敬聆听教诲', cost: 40, fx: { cunning: 7, health: 3, luck: 4 }, log: '礼遇退隐老嬷嬷，获赠先朝处世心得。', toast: '获先朝处世忠告，受益匪浅' },
          { label: '只礼貌致谢，不沾先朝旧事', fx: { suspicion: -4, mood: 3 }, log: '婉谢先朝旧闻，恪守本分。', toast: '安分守己，远离旧事是非' }
        ]
      },
      {
        id: 'ev_grape_wine', tag: '异域进贡', title: '西域新贡 · 冰镇葡萄酒',
        desc: '西域使臣进贡百坛葡萄酒，圣上分赐各宫，你领到两坛极珍稀的夜光杯美酒。',
        choices: [
          { label: '设小宴邀同盟姐妹与知己共饮赏月', fx: { mood: 8, prestige: 4 }, npcBond: { id: 'rom_concubine', delta: 7 }, log: '携西域美酒设月下小宴，后宫人缘大涨。', toast: '宾主尽欢，情谊更深' },
          { label: '择一坛佳酿回敬御前，聊表谢恩之意', fx: { favor: 5, beauty: 2, suspicion: -2 }, log: '借西域贡酒回敬御前，得体周全。', toast: '进退合度，圣心颇慰' }
        ]
      },
      {
        id: 'ev_rain_wall', tag: '天灾应对', title: '连夜暴雨 · 宫墙坍塌渗水',
        desc: '一场急雨冲塌了偏殿一角宫墙，湿气极重，内务府推诿人手不足迟迟不来修缮。',
        choices: [
          { label: '自掏五十两请工匠尽快补砌，免得受潮生病', cost: 50, fx: { health: 6, mood: 5 }, log: '自费速修渗水宫墙，避免染上风寒。', toast: '偏殿修缮妥当，免受潮寒之苦' },
          { label: '依宫规递单催办内务府，同时搬去东暖阁暂避湿气', fx: { prestige: 4, cunning: 4, silver: 30 }, log: '按宫规递单核验修缮账目，内务府不敢再敷衍并补发修补银。', toast: '按章办事，内务府速派人修缮并补发 30 两' }
        ]
      },
      {
        id: 'ev_draft_rumor', tag: '大选风声', title: '三年大选秀风声渐起',
        desc: '前朝礼部已开始议论新一届秀女名录，听说江南与京畿出了好几位绝色名门闺秀，六宫顿感危机。',
        choices: [
          { label: '潜心精进才艺容貌，未雨绸缪稳固圣宠', fx: { beauty: 5, talent: 5, mood: 3 }, log: '听闻选秀风声后潜心修身养性，气韵更胜往昔。', toast: '内外兼修（容貌提升，才艺提升）' },
          { label: '提前派人打探新秀底细，准备拉拢或打压', fx: { cunning: 7, family: 4 }, log: '提前布局新届秀女情报网，抢占先机。', toast: '抢占先手（心计提升，势力提升）' }
        ]
      }
    ];

export const FIXED_ANNUAL_EVENTS: FixedAnnualEventRuntime[] = [
      {
        id: 'fy_y1_m5', year: 1, month: 5, tag: '史册大事件 · 第1年五月', title: '端午龙舟宫宴 · 新人初试锋芒',
        desc: '入宫首场大型宫宴在太液池畔举行，帝王、太后与六宫高位齐聚。哪怕是最低位的答应也有资格在末席献艺，华贵妃正欲压你一头，满座目光皆投向席间。',
        choices: [
          { label: '末席登台献艺 · 一舞惊鸿破冰（才艺≥450惊艳龙颜并挪绿头牌至头排）', fn: (state: GameState, applyFx: (fx: FxRecord) => void): string => {
            const ok = state.pc.talent >= 450;
            const modest = state.pc.talent >= 320;
            if (ok || modest) state.consort.frontRowTablet = true;
            applyFx(ok ? { favor: 12, prestige: 8, mood: 6 } : modest ? { favor: 7, prestige: 3, talent: 3 } : { favor: 4, talent: 4 });
            return ok
              ? '一舞惊鸿满座喝彩！天子龙颜大悦，敬事房即刻将你的绿头牌挪至头排！（圣宠大涨，威望提升）'
              : modest
                ? '虽未夺魁却清雅出尘，御前记住了你的名号，下旬绿头牌已挪至头排！（圣宠提升）'
                : '虽未拔得头筹亦落落大方（圣宠提升，才艺提升）';
          } },
          { label: '低调伴驾奉茶，借机观察各宫暗流', fn: (state: GameState, applyFx: (fx: FxRecord) => void): string => { applyFx({ cunning: 8, suspicion: -5, favor: 4 }); return '藏锋守拙赢得圣上安心，顺手摸清各宫派系（心计提升，忌惮-50）'; } },
          { label: '暗中向苏婉清递话，联手探查华贵妃账目', fn: (state: GameState, applyFx: (fx: FxRecord) => void): string => { const s = state.npcs.find(n => n.id === 'rom_concubine'); if (s) s.bond = Math.min(1000, s.bond + 40); applyFx({ cunning: 6, silver: 80 }); return '与苏婉清结成深宫同盟，顺手截获一份份例线索（苏婉清羁绊提升，心计提升）'; } }
        ]
      },
      {
        id: 'fy_y1_m10', year: 1, month: 10, tag: '史册大事件 · 第1年十月', title: '万寿圣节 · 紫宸贺宴',
        desc: '十月万寿，殿上钟磬相应。前朝后宫依礼入席，哪怕低位新秀也可在末席献艺或呈上自制贺礼，一礼动龙颜。',
        choices: [
          { label: '耗银 120 两进献孤本珍玩贺寿', fn: (state: GameState, applyFx: (fx: FxRecord) => void): string => { if (state.pc.silver < 120) { applyFx({ favor: 3, mood: 2 }); return '银两不足改献清茶，略表心意（圣宠提升）'; } state.pc.silver -= 120; state.consort.frontRowTablet = true; applyFx({ favor: 12, prestige: 10 }); return '贺礼深合圣心，满殿称赞，绿头牌已挪至头排！（圣宠提升，威望提升）'; } },
          { label: '末席献艺 / 献亲绣香囊自制贺礼 · 一礼动龙颜（才艺≥480或持香囊/屏风破冰）', fn: (state: GameState, applyFx: (fx: FxRecord) => void): string => {
            const gift = state.items.find((it) => ['gift_birthday_top', 'gift_birthday_mid', 'gift_sachet'].includes(it.id) && it.qty > 0);
            const ok = state.pc.talent >= 480 || Boolean(gift);
            if (gift && state.pc.talent < 480) gift.qty--;
            if (ok) {
              state.consort.frontRowTablet = true;
              applyFx({ favor: 11, prestige: 6, mood: 5 });
              return `你在末席凭${gift && state.pc.talent < 480 ? `亲制「${gift.name}」` : '一曲惊鸿才艺'}动了龙颜！天子当场垂询名号，绿头牌直挪头排！`;
            }
            applyFx({ favor: 4, talent: 4 });
            return '末席献礼虽略显青涩，仍博得御前一眼垂顾（圣宠提升，才艺提升）。';
          } },
          { label: '手抄祈福长卷敬呈帝后太后', fn: (state: GameState, applyFx: (fx: FxRecord) => void): string => { const d = state.npcs.find(n => n.id === 'dowager'); if (d) d.bond = Math.min(1000, d.bond + 40); applyFx({ prestige: 8, suspicion: -6, maskCrack: -8 }); return '太后赞你纯孝端庄，破绽顿消（威望提升，太后好感提升，忌惮-60）'; } },
          { label: '宴间巧施才辩，替前朝减税建言', fn: (state: GameState, applyFx: (fx: FxRecord) => void): string => { applyFx({ popularity: 10, family: 6, cunning: 5 }); return '一席仁政之言传出宫外，民望与势力齐升（民望提升，势力提升）'; } }
        ]
      },
      {
        id: 'fy_y2_m3', year: 2, month: 3, tag: '史册大事件 · 第2年三月', title: '京畿春旱 · 慈宁宫祈雨大典',
        desc: '开春三月京畿久旱不雨，民间流言渐起。周太后命钦天监国师谢云鹤设坛祈雨，后宫诸妃须随驾斋戒祈福。',
        choices: [
          { label: '捐出私房 100 两于城郊施粥赈灾', fn: (state: GameState, applyFx: (fx: FxRecord) => void): string => { const cost = Math.min(100, state.pc.silver); state.pc.silver -= cost; applyFx({ popularity: 14, prestige: 8, luck: 4 }); return '京城百姓感念活命之恩，善名远播！（民望提升，威望提升）'; } },
          { label: '夜访祈雨坛与国师谢云鹤密谈天象', fn: (state: GameState, applyFx: (fx: FxRecord) => void): string => { const m = state.npcs.find(n => n.id === 'rom_master'); if (m) { m.unlocked = true; m.bond = Math.min(1000, m.bond + 48); } applyFx({ cunning: 7, luck: 6 }); return '解锁/深交钦天监国师谢云鹤，得天象吉言庇护（羁绊提升，福缘提升）'; } },
          { label: '暗中散播「妖妃干政致旱」谣言打击政敌', fn: (state: GameState, applyFx: (fx: FxRecord) => void): string => { const h = state.npcs.find(n => n.id === 'hua'); if (h) h.hostility = Math.min(1000, h.hostility + 100); applyFx({ ruthless: 8, cunning: 8, prestige: 6 }); return '流言直指华贵妃，逼其闭门思过半月（心计提升，威望提升，狠辣提升）'; } }
        ]
      },
      {
        id: 'fy_y2_m9', year: 2, month: 9, tag: '史册大事件 · 第2年九月', title: '木兰秋狝 · 御林夜袭遇刺',
        desc: '秋狝行宫夜半忽起杀声！数名黑衣刺客冲破外围直扑御帐，禁军统领陆沉舟率部浴血格杀，混乱中生死一线。',
        choices: [
          { label: '护着御帐旁的女眷退入内帐，并传话稳住人心（略损体质）', fn: (state: GameState, applyFx: (fx: FxRecord) => void): string => { applyFx({ health: -6, favor: 10, prestige: 6, suspicion: -4 }); return '你在混乱中镇定调度，护住了身边的人，事后圣上温言抚慰（圣宠提升，威望提升）'; } },
          { label: '协助陆沉舟安置侧营伤员与家眷', fn: (state: GameState, applyFx: (fx: FxRecord) => void): string => { const lu = state.npcs.find(n => n.id === 'lu'); if (lu) lu.bond = Math.min(1000, lu.bond + 60); applyFx({ military: 4, cunning: 5 }); return '你协助内侍安置伤员，陆沉舟记下这份镇定（陆沉舟羁绊提升）'; } },
          { label: '事后向陆沉舟如实禀报所见可疑之处，协助查案', fn: (state: GameState, applyFx: (fx: FxRecord) => void): string => { applyFx({ cunning: 8, prestige: 4, family: 3 }); return '你所述细节被记入卷宗，陆沉舟对你另眼相看（心计提升，威望提升）'; } }
        ]
      },
      {
        id: 'fy_y3_m3', year: 3, month: 3, tag: '史册大事件 · 第3年三月', title: '三年一度 · 六宫大选秀',
        desc: '紫禁城迎来三年一度大选秀，数十名妙龄世家与寒门秀女入宫待选，后宫格局即将迎来新一轮洗牌！',
        choices: [
          { label: '对一名出身寒微的秀女多加照拂', fn: (state: GameState, applyFx: (fx: FxRecord) => void): string => { applyFx({ family: 4, prestige: 4, cunning: 3 }); return '秀女感念你的照拂，此后在宫中多有走动（势力提升，威望提升）'; } },
          { label: '借端庄大度之态主动让贤迎新（假面光环拉满）', fn: (state: GameState, applyFx: (fx: FxRecord) => void): string => { applyFx({ favor: 8, suspicion: -8, maskCrack: -10, prestige: 6 }); return '圣上赞你贤德不妒，反更常来翠微宫歇息（圣宠提升，忌惮-80）'; } },
          { label: '在殿选前向掌事嬷嬷进言，建议依规矩细审各家出身', fn: (state: GameState, applyFx: (fx: FxRecord) => void): string => { applyFx({ cunning: 6, prestige: 3, favor: 2 }); return '最耀眼的世家秀女临场失仪被撂牌子（心计提升，狠辣提升）'; } }
        ]
      },
      {
        id: 'fy_y3_m8', year: 3, month: 8, tag: '史册大事件 · 第3年八月', title: '北狄使团来朝 · 鸿胪寺夜宴',
        desc: '北狄王庭派使团携骏马珍宝入京觐见，实则暗探大军虚实。席间北狄质子赫连烬冷眼旁观，酒酣耳热之际暗流涌动。',
        choices: [
          { label: '席间与赫连烬谈论边地风物', fn: (state: GameState, applyFx: (fx: FxRecord) => void): string => { const h = state.npcs.find(n => n.id === 'rom_hostage'); if (h) { h.unlocked = true; h.bond = Math.min(1000, h.bond + 60); } applyFx({ cunning: 6 }); return '席间闲谈中探得些边地风物与人情，赫连烬对你多了几分留意（羁绊提升，心计提升）'; } },
          { label: '以诗画才情折服北狄使臣，扬大朝国威', fn: (state: GameState, applyFx: (fx: FxRecord) => void): string => { applyFx({ prestige: 14, favor: 10, popularity: 8 }); return '满座藩使拜服，天子龙颜大悦（威望提升，圣宠提升，民望提升）'; } },
          { label: '借外使贡品之机暗置一批宫外暗庄奇货', fn: (state: GameState, applyFx: (fx: FxRecord) => void): string => { applyFx({ silver: 240, family: 6 }); return '借使团商队转手倒卖珍货，大赚一笔（银两+240，势力提升）'; } }
        ]
      },
      {
        id: 'fy_y4_m4', year: 4, month: 4, tag: '史册大事件 · 第4年四月', title: '江南漕运贪腐大案 · 前朝地震',
        desc: '寒门状元裴清晏冒死弹劾江南漕运总督，牵连数位外戚重臣，朝堂风云突变，后宫娘家与暗庄亦被卷入漩涡！',
        choices: [
          { label: '暗中向裴清晏递出关键账册，力挺清流', fn: (state: GameState, applyFx: (fx: FxRecord) => void): string => { const m = state.npcs.find(n => n.id === 'rom_minister'); if (m) { m.unlocked = true; m.bond = Math.min(1000, m.bond + 60); } applyFx({ popularity: 16, prestige: 10, family: 8 }); return '贪官伏法，清流奉你为深宫明主（裴清晏羁绊提升，民望提升）'; } },
          { label: '趁机吞并倒台外戚的江南绸缎商路', fn: (state: GameState, applyFx: (fx: FxRecord) => void): string => { applyFx({ silver: 320, family: 10, ruthless: 6 }); state.estate.auditRisk = Math.min(100, (state.estate.auditRisk || 0) + 10); return '宫外暗庄版图暴涨，现银滚滚而来（银两+320，势力提升）'; } },
          { label: '向帝王密陈折中之策，既保国库又免株连', fn: (state: GameState, applyFx: (fx: FxRecord) => void): string => { applyFx({ favor: 10, suspicion: -10, cunning: 8 }); return '天子赞你颇有大局观，对你戒心大减（圣宠提升，忌惮-100）'; } }
        ]
      },
      {
        id: 'fy_y4_m11', year: 4, month: 11, tag: '史册大事件 · 第4年冬月', title: '深宫巫蛊大案 · 慎刑司全宫清查',
        desc: '寒冬腊月，御花园枯树下惊现扎满银针的巫蛊厌胜人偶！天子震怒，命慎刑司彻查六宫，人人自危。',
        choices: [
          { label: '先发制人将线索引向高敌意政敌', fn: (state: GameState, applyFx: (fx: FxRecord) => void): string => { applyFx({ cunning: 10, ruthless: 10, prestige: 10 }); return '借刀杀人令政敌百口莫辩，后宫威势更盛（心计提升，威望提升）'; } },
          { label: '坦然请太医院与慎刑司入翠微宫自证清白', fn: (state: GameState, applyFx: (fx: FxRecord) => void): string => { applyFx({ suspicion: -12, maskCrack: -12, prestige: 8 }); return '身正不怕影子斜，反赢得帝后一致信任（忌惮-120，破绽-12）'; } },
          { label: '暗中搭救被无辜牵连的低位嫔妃收为死忠', fn: (state: GameState, applyFx: (fx: FxRecord) => void): string => { applyFx({ popularity: 8, family: 10, mood: 6 }); return '雪中送炭收服数宫眼线，情报网密不透风（势力提升，民望提升）'; } }
        ]
      },
      {
        id: 'fy_y5_m6', year: 5, month: 6, tag: '史册大事件 · 第5年六月', title: '宗室藩王入京朝觐 · 兵权暗涌',
        desc: '盛夏六月，各路宗室藩王奉旨入京述职，靖安王萧承曜手握京畿宗室旧部，暗中派人向你递来密信邀约。',
        choices: [
          { label: '回信婉谢，只以问候宗室长辈的名义往来', fn: (state: GameState, applyFx: (fx: FxRecord) => void): string => { const p = state.npcs.find(n => n.id === 'rom_prince'); if (p) { p.unlocked = true; p.bond = Math.min(1000, p.bond + 60); } applyFx({ family: 4, suspicion: 5 }); return '靖安王收到回信颇为客气，但此事难免传入圣上耳中（靖安王羁绊提升，忌惮上升）'; } },
          { label: '将藩王动向择要密报御前，换取中宫恩典', fn: (state: GameState, applyFx: (fx: FxRecord) => void): string => { applyFx({ favor: 14, prestige: 12, suspicion: -10 }); return '天子视你为心腹肱股，圣宠与位分根基稳如泰山（圣宠提升，威望提升）'; } },
          { label: '趁群王云集，花银子结交宗室府中的管事', fn: (state: GameState, applyFx: (fx: FxRecord) => void): string => { applyFx({ cunning: 6, silver: -120, family: 3 }); return '几份厚礼换来宗室府中几句口风，对朝局多了些了解（心计提升）'; } }
        ]
      },
      {
        id: 'fy_y5_m12', year: 5, month: 12, tag: '史册大事件 · 第5年腊月', title: '岁末大封六宫 · 凤印与储君之争',
        desc: '入宫五载，岁末大封六宫在即！朝野上下关于凤印归属与储君人选争论不休，今夜便是决定后宫格局的分水岭。',
        choices: [
          { label: '呈上功簿，请礼部记功（本阶考核威望要求减 40）', fn: (state: GameState, applyFx: (fx: FxRecord) => void): string => {
            if (state.pc.rankIdx < 6) state.pc.merit = true;
            applyFx({ prestige: 10, favor: 4 });
            return state.pc.rankIdx < 6 ? '礼部朱笔记功，待月考时一并核算，不重复抵扣。' : '礼部宣读功簿，六宫称贺。';
          } },
          { label: '全力为己出皇嗣造势争储（全部皇嗣势力提升）', fn: (state: GameState, applyFx: (fx: FxRecord) => void): string => { state.children.forEach(c => { c.support = Math.min(1000, (c.support ?? 300) + 25); }); applyFx({ prestige: 5, family: 5, suspicion: 4 }); return '外戚与老臣对你膝下皇嗣多有称许，却也引来非议。'; } },
          { label: '安心抚育皇嗣、善待宫人，静观朝局', fn: (state: GameState, applyFx: (fx: FxRecord) => void): string => { applyFx({ popularity: 6, suspicion: -6 }); return '不争虚名只握实权，兵权提升、民望提升、忌惮-80！'; } }
        ]
      },
      {
        id: 'fy_y6_m9', year: 6, month: 9, tag: '史册大事件 · 第6年九月', title: '先帝旧案重提 · 帝后太后三方摊牌',
        desc: '尘封多年的先帝暴毙密卷突现朝堂！帝王与慈宁宫太后彻底撕破脸，紫禁城剑拔弩张，你的抉择将改写王朝命运。',
        choices: [
          { label: '站到太后一边，陪侍慈宁宫、不言前朝', fn: (state: GameState, applyFx: (fx: FxRecord) => void): string => { const d = state.npcs.find(n => n.id === 'dowager'); if (d) d.bond = Math.min(1000, d.bond + 72); applyFx({ prestige: 8, suspicion: 4 }); return '太后太后留你说了许多体己话，对你多了几分信任（威望提升）'; } },
          { label: '谨守本分，只向圣上表明不涉旧案', fn: (state: GameState, applyFx: (fx: FxRecord) => void): string => { applyFx({ favor: 10, prestige: 6, suspicion: -8 }); return '风波平息后，天子记下你的分寸（圣宠提升，忌惮降低）'; } },
          { label: '闭门不出，称病避开这场风波', fn: (state: GameState, applyFx: (fx: FxRecord) => void): string => { applyFx({ cunning: 6, suspicion: -4, health: -2 }); return '你称病闭宫，风波过后两边都未迁怒于你（心计提升）'; } }
        ]
      }
    ];

import {
  EXPANDED_FIXED_ANNUAL_EVENTS,
  EXPANDED_SCENES,
  EXPANDED_SPECIAL_EVENTS
} from './expandedEvents';
import {
  EMPEROR_PERSONALITY_SPECIAL_EVENTS,
  EXTENDED_CONDITIONAL_EVENTS
} from './emperorPersonalityEvents';

Object.assign(SCENES, EXPANDED_SCENES);
SPECIAL_EVENTS.push(
  ...EXPANDED_SPECIAL_EVENTS,
  ...EMPEROR_PERSONALITY_SPECIAL_EVENTS,
  ...EXTENDED_CONDITIONAL_EVENTS
);
FIXED_ANNUAL_EVENTS.push(...EXPANDED_FIXED_ANNUAL_EVENTS);
FIXED_ANNUAL_EVENTS.sort((a, b) => a.year * 12 + a.month - (b.year * 12 + b.month));

