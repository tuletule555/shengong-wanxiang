import type { FxRecord } from '@/types/game';

/** 12 月古风月令、四时气候与应景加成 */
export interface MonthSeasonInfo {
  month: number;
  elegantName: string;
  season: 'spring' | 'summer' | 'autumn' | 'winter';
  seasonLabel: string;
  atmosphere: string;
  bonusHint: string;
}

export const MONTH_SEASONS: MonthSeasonInfo[] = [
  { month: 1, elegantName: '孟春 · 正月', season: 'spring', seasonLabel: '初春', atmosphere: '宫灯未撤，残雪初融，太液池冰面渐开，处处可见新岁红梅。', bonusHint: '新春气象：请安与结交好感微增' },
  { month: 2, elegantName: '仲春 · 杏月', season: 'spring', seasonLabel: '仲春', atmosphere: '杏雨微寒，御花园桃李含苞，各宫皆忙着裁制春衫。', bonusHint: '春衫试新：妆造与对镜习仪容貌提升' },
  { month: 3, elegantName: '季春 · 桃月', season: 'spring', seasonLabel: '暮春', atmosphere: '落英缤纷，飞絮满庭，紫禁城最易在花间偶遇故人。', bonusHint: '踏青好时节：御花园与西苑偶遇频发' },
  { month: 4, elegantName: '孟夏 · 槐月', season: 'summer', seasonLabel: '初夏', atmosphere: '绿树阴浓，御药房新采草药入库，空气里浮着淡淡药香。', bonusHint: '百草初成：药圃采药与制药效率更佳' },
  { month: 5, elegantName: '仲夏 · 榴月', season: 'summer', seasonLabel: '仲夏', atmosphere: '榴花照眼，艾草悬门，太液池龙舟鼓声渐近。', bonusHint: '端午时节：宫宴献艺与龙舟风波渐起' },
  { month: 6, elegantName: '季夏 · 荷月', season: 'summer', seasonLabel: '盛夏', atmosphere: '暑气蒸腾，各宫冰鉴供奉紧俏，荷风送香最宜纳凉。', bonusHint: '避暑清心：熏香调养心境额外+2' },
  { month: 7, elegantName: '孟秋 · 巧月', season: 'autumn', seasonLabel: '初秋', atmosphere: '新凉初至，银河清浅，六宫女红巧思皆在七夕争辉。', bonusHint: '乞巧雅集：才艺修习额外+1' },
  { month: 8, elegantName: '仲秋 · 桂月', season: 'autumn', seasonLabel: '仲秋', atmosphere: '丹桂飘香，玉露微凉，中秋月圆最牵动君王与游子心绪。', bonusHint: '桂月清辉：月下约会与飞花令最易动情' },
  { month: 9, elegantName: '季秋 · 菊月', season: 'autumn', seasonLabel: '深秋', atmosphere: '霜染红叶，菊蕊盈枝，秋狝猎场与前朝秋审暗流并起。', bonusHint: '肃杀之秋：兵权与前朝风向尤为关键' },
  { month: 10, elegantName: '孟冬 · 露月', season: 'winter', seasonLabel: '初冬', atmosphere: '朔风渐紧，万寿圣节将至，内务府银炭与贡礼暗战悄然打响。', bonusHint: '紫宸贺宴：各宫依序入席、呈上贺礼' },
  { month: 11, elegantName: '仲冬 · 冬月', season: 'winter', seasonLabel: '仲冬', atmosphere: '大雪纷飞，银装素裹，各宫门户紧闭，正是围炉密谋的好时辰。', bonusHint: '围炉夜话：密信与闭门研卷心计额外+1' },
  { month: 12, elegantName: '季冬 · 腊月', season: 'winter', seasonLabel: '隆冬', atmosphere: '腊梅破雪，红泥火炉，岁末封赏与除夕合宫夜宴一触即发。', bonusHint: '岁终大封：威望与圣宠直接影响开年格局' }
];

export function getMonthSeason(month: number): MonthSeasonInfo {
  return MONTH_SEASONS[Math.max(0, Math.min(11, (month || 1) - 1))];
}

/** 寝殿起居动作随机沉浸文案库（告别千篇一律） */
export const DAILY_FLAVOR_LOGS: Record<string, { text: string; bonusFx?: FxRecord; bonusHint?: string }[]> = {
  mirror: [
    { text: '菱花铜镜前你试了三支点翠步摇，最终择了最素雅的一枚白玉簪，眉梢眼角竟平添三分楚楚风韵。' },
    { text: '青黛替你匀开江南新贡的蔷薇脂，又细细演练了御前请安的屈膝礼，举手投足无懈可击。' },
    { text: '窗外日光斜照妆台，你对着铜镜反复揣摩「笑不露齿、眼含秋水」的分寸，假面言行愈发浑然天成。' },
    { text: '正对镜描眉时，窗棂外飞来一只衔梅雀儿，青黛笑道这是喜兆，你心头微松，气色也红润不少。', bonusFx: { mood: 2 }, bonusHint: '偶得佳兆（心境+20）' },
    { text: '你刻意将眉峰画淡半寸，又换了件月白暗纹中衣，镜中人清雅如画，纵是老辣嬷嬷也挑不出半分越制。' }
  ],
  study: [
    { text: '你掩上门扉，将近日收集的各宫炭火账目与前朝邸报逐行比对，隐约嗅出了户部与外戚勾连的端倪。' },
    { text: '灯花爆落两声，你临摹完半卷《洛神赋》又复盘了昨夜六宫局势，胸中棋路愈发清明。' },
    { text: '你在宣纸上写下六宫主位的恩怨脉络，又焚尽纸灰倒入香炉——深宫之中，留心不留字方是上策。' },
    { text: '研读前朝史鉴至《后妃传》一页，你忽有所悟，顺手在页边批了四个字，心计与文采俱进。', bonusFx: { talent: 2 }, bonusHint: '触类旁通（才艺再+2）' },
    { text: '窗外雨打芭蕉，你手执棋子自弈一局珍珑，落子间已想好下次应对政敌发难的三套说辞。' }
  ],
  incense: [
    { text: '博山炉里青烟袅袅，沉水香混着一丝陈皮雪梨的暖甜，紧绷数日的神经终于松弛下来。' },
    { text: '你亲手调配了一味安神合香，又饮了半盏温热的红枣枸杞茶，寒气散尽，夜里难得一夜无梦。' },
    { text: '小顺子新烧了上好银霜炭，暖阁内春意融融，你倚在美人榻上听风看雪，偷得浮生半日闲。' },
    { text: '静坐调息时忽听廊下宫女碎语，你不动声色记在心底，竟顺带摸清了内务府近来的采办风向。', bonusFx: { cunning: 2 }, bonusHint: '静中听风（心计提升）' },
    { text: '一炉鹅梨帐中香燃过半炷，满室清雅，连连日来因宫斗积攒的郁气都消散了大半。' }
  ],
  garden_herb: [
    { text: '后院药圃晨露未干，你亲手剪下几枝益母草与薄荷晒干入匣，又将多余的润肤花露托人换了些私房银两。' },
    { text: '你在药畦角落翻土除草，竟挖出一株年份颇足的野生黄精，既补元气又值不少体己银子。', bonusFx: { silver: 20 }, bonusHint: '偶得良药（银两再+20）' },
    { text: '指尖沾着清苦的草药香，你一边晾晒驱寒艾叶，一边细细辨识寒麝与红花的气味，防人之心更密。', bonusFx: { cunning: 1 }, bonusHint: '精进识毒（心计提升）' },
    { text: '暖阳晒得药圃草木葱茏，亲手照料花草令你眉宇舒展，顺手制的几包香囊也让宫外暗铺卖出了好价钱。' }
  ]
};

/** 曲水流觞 · 深宫飞花令 18 题诗词库 */
export interface PoetryQuestion {
  keyword: string;
  prompt: string;
  options: string[];
  answerIdx: number;
  source: string;
}

export const POETRY_QUIZ_POOL: PoetryQuestion[] = [
  { keyword: '月', prompt: '今夜以「月」字为令，请接下句：春江潮水连海平，________。', options: ['海上明月共潮生', '月落乌啼霜满天', '明月几时有'], answerIdx: 0, source: '张若虚《春江花月夜》' },
  { keyword: '花', prompt: '今夜以「花」字为令，请接下句：云想衣裳花想容，________。', options: ['花落知多少', '春风拂槛露华浓', '感时花溅泪'], answerIdx: 1, source: '李白《清平调》' },
  { keyword: '梅', prompt: '今夜以「梅」字为令，请接下句：疏影横斜水清浅，________。', options: ['暗香浮动月黄昏', '凌寒独自开', '梅须逊雪三分白'], answerIdx: 0, source: '林逋《山园小梅》' },
  { keyword: '风', prompt: '今夜以「风」字为令，请接下句：夜来风雨声，________。', options: ['风吹草低见牛羊', '吹面不寒杨柳风', '花落知多少'], answerIdx: 2, source: '孟浩然《春晓》' },
  { keyword: '雪', prompt: '今夜以「雪」字为令，请接下句：忽如一夜春风来，________。', options: ['独钓寒江雪', '千树万树梨花开', '窗含西岭千秋雪'], answerIdx: 1, source: '岑参《白雪歌送武判官归京》' },
  { keyword: '酒', prompt: '今夜以「酒」字为令，请接下句：劝君更尽一杯酒，________。', options: ['西出阳关无故人', '把酒问青天', '绿蚁新醅酒'], answerIdx: 0, source: '王维《送元二使安西》' },
  { keyword: '春', prompt: '今夜以「春」字为令，请接下句：春色满园关不住，________。', options: ['春风又绿江南岸', '一枝红杏出墙来', '春眠不觉晓'], answerIdx: 1, source: '叶绍翁《游园不值》' },
  { keyword: '水', prompt: '今夜以「水」字为令，请接下句：问君能有几多愁，________。', options: ['一江春水向东流', '桃花潭水深千尺', '水光潋滟晴方好'], answerIdx: 0, source: '李煜《虞美人》' },
  { keyword: '秋', prompt: '今夜以「秋」字为令，请接下句：自古逢秋悲寂寥，________。', options: ['万里悲秋常作客', '我言秋日胜春朝', '秋风萧瑟洪波涌起'], answerIdx: 1, source: '刘禹锡《秋词》' },
  { keyword: '玉', prompt: '今夜以「玉」字为令，请接下句：沧海月明珠有泪，________。', options: ['一片冰心在玉壶', '蓝田日暖玉生烟', '昆山玉碎凤凰叫'], answerIdx: 1, source: '李商隐《锦瑟》' },
  { keyword: '心', prompt: '今夜以「心」字为令，请接下句：身无彩凤双飞翼，________。', options: ['心有灵犀一点通', '一片冰心在玉壶', '留取丹心照汗青'], answerIdx: 0, source: '李商隐《无题》' },
  { keyword: '梦', prompt: '今夜以「梦」字为令，请接下句：醉里挑灯看剑，________。', options: ['铁马冰河入梦来', '梦回吹角连营', '人生如梦'], answerIdx: 1, source: '辛弃疾《破阵子》' },
  { keyword: '山', prompt: '今夜以「山」字为令，请接下句：会当凌绝顶，________。', options: ['一览众山小', '山重水复疑无路', '空山新雨后'], answerIdx: 0, source: '杜甫《望岳》' },
  { keyword: '灯', prompt: '今夜以「灯」字为令，请接下句：众里寻他千百度，蓦然回首，________。', options: ['灯火阑珊处', '那人却在，灯火阑珊处', '挑灯看剑时'], answerIdx: 1, source: '辛弃疾《青玉案·元夕》' },
  { keyword: '琴', prompt: '今夜以「琴」字为令，请接下句：独坐幽篁里，________。', options: ['弹琴复长啸', '锦瑟无端五十弦', '大珠小珠落玉盘'], answerIdx: 0, source: '王维《竹里馆》' },
  { keyword: '云', prompt: '今夜以「云」字为令，请接下句：行到水穷处，________。', options: ['白云生处有人家', '只在此山中', '坐看云起时'], answerIdx: 2, source: '王维《终南别业》' },
  { keyword: '茶', prompt: '今夜以「茶」字为令，请接下句：寒夜客来茶当酒，________。', options: ['竹炉汤沸火初红', '赌书消得泼茶香', '且将新火试新茶'], answerIdx: 0, source: '杜耒《寒夜》' },
  { keyword: '柳', prompt: '今夜以「柳」字为令，请接下句：渭城朝雨浥轻尘，________。', options: ['两个黄鹂鸣翠柳', '客舍青青柳色新', '碧玉妆成一树高'], answerIdx: 1, source: '王维《送元二使安西》' }
];

/** 终局专属判词与后记，与公开、隐藏终局共用完整覆盖校验。 */
export const ENDING_EPILOGUES: Record<string, { poem: string; chronicle: string }> = {
  end_natural: { poem:'「一灯阅尽人间事，半卷犹留故旧温。」', chronicle:'岁月并未依某个年份截断你的一生。直到此夜，旧人收好你用过的杯盏，将未写完的小事另续一页。' },
  end_unveil: { poem:'「亲撤珠帘还玉印，春风从此不垂帷。」', chronicle:'幼时护持的孩子终于能独自承担廷议。你依旧看得懂奏章，却将最后一枚御印亲手交还。' },
  end_twin_ink: { poem:'「旧笺并入新刊里，一卷春光两姓名。」', chronicle:'书坊的样书送到江南时，沈知微先核过每一处异文。你在末页署名，她在旁边留下自己的印。' },
  end_kites: { poem:'「宫墙旧线随风解，双燕衔春过水乡。」', chronicle:'柳盈盈不再急着把好消息藏在袖中。你们沿水而居，春日放纸鸢，冬日修补那根总也舍不得换的细线。' },
  end_open_granary: { poem:'「不将仓粟题私姓，长使寒灯照渡人。」', chronicle:'义仓不以你的生辰开门，也不等谁谢恩。领簿上只有各家所需的米数，一页接一页续过许多个冬天。' },
  end_winter_lanterns: { poem:'「旧怨渐随霜雪散，六宫灯火一般温。」', chronicle:'份例与冬炭终于有了公开的核验簿。那些从未在大宴上报过名字的人，也能领到不必求情的暖意。' },
  end_open_stage: { poem:'「戏台不系朱门契，一曲同酬座上人。」', chronicle:'柳惊鸿把旧契封进匣底。台上的人轮流记账、分酬与收徒，新来的学徒终于可以先问自己愿不愿唱。' },
  end_school: { poem:'「一院书声无贵贱，千门桃李各成春。」', chronicle:'学堂的门槛一次次磨低，名册却一年比一年厚。你留下的银与章程，使门外的孩子不用先证明出身。' },
  end_scholars: { poem:'「朱笔不从门第落，春榜初题陋巷名。」', chronicle:'糊名、复核与同卷异评成了定例。有人仍会试探旧门路，然而第一张红榜已写下不依附门阀的名字。' },
  end_ferry: { poem:'「两岸潮生舟自往，过江不问袖中钱。」', chronicle:'船娘按新章交班，修船的银与摆渡的工钱各自有着落。穷苦人到了岸边，再不必先在雨里摸索铜钱。' },
  end_fleet: { poem:'「万帆不载一门利，潮到千家共启航。」', chronicle:'各号共订船约，盈亏与抚恤照章入账。第一艘远归的海船靠岸时，船户的家人同掌柜一起等在码头。' },
  end_names: { poem:'「不使微名埋禁掖，一编灯下记平生。」', chronicle:'新刻列传写工艺、乡贯、喜好与生平，不只写谁曾侍奉过谁。宫里那些细小的名字，终于有了独立的一行。' },
  end_letters: { poem:'「尺素穿墙归故里，梅花一瓣报平安。」', chronicle:'归信与探亲的路慢慢走通。有人第一次见到家中新添的孩子，也有人在信末，终于等到一声迟来的原谅。' },
  end_royal_vow: { poem:'「旧牒合时辞禁阙，同看山水到天涯。」', chronicle:'身份与旧约逐一厘清，愿意同行的人自己迈过宫门。你们并未抹去来处，只是不再由旧名决定余下的一生。' },
  end_guardian: { poem: '「隔帘先问民间事，莫使童心惯听谀。」', chronicle: '奉诏临朝，太后与新君共决国事。' },
  end_two_courts: { poem: '「一案分陈双笔墨，两宫同听九州声。」', chronicle: '两宫各执议帖，母子共商政务。' },
  end_princess: { poem: '「金枝也解量田事，朝笏初添女儿名。」', chronicle: '公主凭政绩入阁，后继者自有其路。' },
  end_relief: { poem: '「丰年收得三仓满，雪夜千门有粥香。」', chronicle: '三仓长设，田药米粮惠及四方。' },
  end_poison: {
    poem: '「一盏残茶销玉骨，半帘冷月葬芳魂。」',
    chronicle: '深宫毒计防不胜防，太医院倾尽良药终究回天乏术。翠微宫白绫高悬那日，御花园梅花正好，却再无人驻足折枝。'
  },
  end_murder: {
    poem: '「檐下余灯在，深宫旧案长。」',
    chronicle: '宫门已阖，旧案从此无人当面作证。'
  },
  end_execution: {
    poem: '「朱门一夕霜雪满，白绫三尺断红尘。」',
    chronicle: '圣心猜忌终成滔天大祸，慎刑司铁卷定案，三尺白绫赐下之时，往日荣宠尽数化作过眼云烟，唯留宫人口中几声唏嘘。'
  },
  end_cold_palace: {
    poem: '「长门深锁春风老，孤灯残月照霜华。」',
    chronicle: '凤冠被摘、锦缎尽褪，冷宫斑驳的朱漆门缓缓合拢。四季更迭，枯井边草木枯荣，再无人记得当年翠微宫的惊鸿一瞥。'
  },
  end_tunnel: {
    poem: '「火光映雪辞金阙，残月扁舟入江湖。」',
    chronicle: '紫禁城一夜惊变功败垂成，万幸密道暗门在火光中为你留下一线生机。脱去宫装换作布衣，从此山高水长，往事尽付东流。'
  },
  end_elope_doc: {
    poem: '「假死脱壳辞金笼，杏林烟雨共白头。」',
    chronicle: '一丸龟息假死骗过六宫耳目，再睁眼时已是江南烟雨小筑。温叙白在廊下晒药煎茶，笑称从此只医你一人心病，不问九重是非。'
  },
  end_elope_guard: {
    poem: '「银枪挑破宫墙雪，快马并辔看星河。」',
    chronicle: '子夜玄武门悄然开启一缝，陆沉舟弃了三品统领腰牌，执手带你策马奔出京城。红墙高瓦甩在身后，眼前是无边山河与自由长风。'
  },
  end_elope_other: {
    poem: '「卸却繁华红粉妆，天涯并蒂两相忘。」',
    chronicle: '世人皆叹某宫娘娘暴病香消，却不知江南画舫、塞外长风或青云竹舍之间，多了一双笑看风云的璧人，从此天高海阔。'
  },
  end_fakedeath: {
    poem: '「金蝉脱壳散千金，独美江湖自在身。」',
    chronicle: '你以龟息假死丸亲手画下深宫句点，凭借早年暗中攒下的万贯商号银钱，在姑苏买下百亩园林，养花听戏，活成了世间最潇洒的隐形富豪。'
  },
  end_imperial_confidant: {
    poem:'「御案双笺存异议，灯前一诺见同心。」',
    chronicle:'你与天子并未抹平彼此的立场。经年的共事、守密与坦诚，让两份不同的意见得以放在同一张案上。你选择将此生记作帝心知己。'
  },
  end_imperial_years: {
    poem:'「旧盏添茶知冷暖，岁岁同灯话短长。」',
    chronicle:'定情以后，仍有家事、公务与不同的主张。你们记住彼此的偏好，也在岁月中照顾渐慢的脚步。此处封卷，留下的是相守多年的生活。'
  },
  end_beloved: {
    poem: '「弱水三千独一瓢，白首同心不负卿。」',
    chronicle: '史书工笔浓墨记下这一段佳话：双方说清独处的意愿，妥善安排六宫旧有责任。此后不再召幸他宫，旧约经年践行，翠微宫灯火长明。'
  },
  end_empress: {
    poem: '「凤印垂光安六宫，贤德清名垂青史。」',
    chronicle: '你执掌中宫凤印数十年，裁冗费、安六宫、教皇嗣、抚朝臣，前朝后宫无不心悦诚服。百年之后谥号「孝端仁圣」，名列千古贤后之首。'
  },
  end_dowager_peace: {
    poem: '「慈宁香暖松鹤寿，紫禁风云笑谈中。」',
    chronicle: '膝下皇嗣顺利御极登基，你晋尊圣母皇太后移居慈宁宫。晨起礼佛品茗，午后听新帝请安奏事，享尽世间最尊荣安稳的颐养天年。'
  },
  end_dowager_regent: {
    poem: '「珠帘半卷定乾坤，一言可令百官伏。」',
    chronicle: '幼帝坐于龙椅之上，你坐于珠帘之后，批红拟旨、进退公卿、总揽兵权。天下人皆知，大周真正的定海神针，就在慈宁宫那道素雅珠帘之后。'
  },
  end_dual_queen: {
    poem: '「双姝并蒂破樊笼，红墙内外共江山。」',
    chronicle: '深宫本是最易让人反目之地，你与苏婉清却背靠背走到了权力之巅。一人执掌凤印、一人统筹内外暗线，改写了整座紫禁城的规矩。'
  },
  end_emperor_female: {
    poem: '「十二章纹临丹陛，万世青史第一人。」',
    chronicle: '太和殿钟鼓齐鸣，百官山呼万岁。你身着十二章玄金龙袍踏上九重御阶，亲手推翻旧日桎梏，以一代女帝之尊开启盛世新纪元！'
  },
  end_tycoon: {
    poem: '「算盘拨动半京财，朱门未及暗庄深。」',
    chronicle: '江南绸缎庄、听雨茶楼、鬼市药行与画舫暗账连成一张遍布大周的黄金巨网。朝廷拨饷尚需仰仗你的商号周转，谁还稀罕那一纸虚名位分？'
  },
  end_buddha: {
    poem: '「青灯古佛照禅心，从此红尘两不侵。」',
    chronicle: '看透了紫禁城里的起落荣辱，你主动交还协理之权，与周太后一同长伴慈宁古佛。晨钟暮鼓之间心境澄明，反而成了全宫活得最长久自在的人。'
  },
  end_steppe_queen: {
    poem: '「大漠孤烟长河落，狼旗并肩定塞北。」',
    chronicle: '你持异邦盟约密印随赫连烬重返北狄王庭。塞外烈风吹散了深宫脂粉气，你以中原谋略助他平定诸部，成为草原万民敬仰的一代王妃。'
  },
  end_shadow_broker: {
    poem: '「不争凤位争棋局，翻手为云覆手雨。」',
    chronicle: '你从不急于站到风口浪尖，却悄然握住了六宫主位与半数朝臣的命门。废立中宫、起复权臣，皆在你案头一封无署名的密信之间。'
  },
  end_master_poet: {
    poem: '「广陵绝响动京华，词卷长留百世芳。」',
    chronicle: '一曲失传广陵古谱惊艳满朝，几卷深宫诗画传抄天下。数百年后，帝王将相多半湮没尘埃，唯有你的诗篇与曲谱仍在文人口中代代传唱。'
  },
  end_prison_debt: {
    poem: '「利滚利催朱门塌，暗账一朝化飞灰。」',
    chronicle: '地下钱庄的印子钱如雪球般失控，御史台突击查封京城全部暗庄并顺藤摸瓜查至宫中。繁华一梦骤然碎裂，徒留满纸亏空账簿。'
  }
};
