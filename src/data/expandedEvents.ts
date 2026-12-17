import type { FxRecord, GameState, SpecialEventConfig } from '@/types/game';
import type { FixedAnnualEventRuntime, SceneTemplate } from './events';

/** 新增 8 大多拍剧场场景（与原有 8 个合并共 16 个深度剧场） */
export const EXPANDED_SCENES: Record<string, SceneTemplate> = {
  cining_tea: {
    location: '慈宁宫 · 暖阁品茗',
    bgKey: 'cining',
    beats: [
      { speaker: '慈宁宫 · 周太后', sprite: 'dowager', text: '“（慢条斯理拨着茶沫）近来六宫风声倒多，有人说你聪明通透，也有人说你心思太深。来，替哀家剥颗莲子，顺道说说你的实在话。”' },
      { speaker: '旁白', sprite: 'dowager', text: '檀香缭绕，桂嬷嬷垂手立于一旁，太后看似慈和的目光却似能一眼看穿人心。' }
    ],
    choices: [
      { label: '“臣妾愚钝，只知守规矩、护皇嗣，不敢妄议前朝。”', fx: { prestige: 5, suspicion: -6, maskCrack: -4 }, npcDelta: { id: 'dowager', bond: 8 }, msg: '太后赞你安分守礼（太后好感提升 · 忌惮-60）' },
      { label: '借剥莲子去苦心暗喻朝局，向太后递出投名状', fx: { cunning: 6, family: 5 }, npcDelta: { id: 'dowager', bond: 10 }, msg: '太后眸光一亮，视你为可造之才（太后好感提升 · 心计提升）' },
      { label: '奉上亲手抄录的佛经与江南贡茶讨喜', fx: { mood: 5, prestige: 4 }, npcDelta: { id: 'dowager', bond: 7 }, msg: '慈宁宫笑声融融，桂嬷嬷亦对你高看一眼（太后好感提升）' }
    ]
  },
  hospital_rain: {
    location: '太医院 · 梅雨药庐',
    bgKey: 'hospital',
    beats: [
      { speaker: '太医院判 · 温叙白', sprite: 'wen', text: '“连日梅雨，库房里的紫河车与当归最易受潮。小主怎么冒雨过来了？可是近日夜里又觉心悸？”' },
      { speaker: '旁白', sprite: 'wen', text: '他迅速递来一块温热的干巾，案头摊着半本前朝宫廷医案，隐约写着「寒麝伤脉」四字。' }
    ],
    choices: [
      { label: '细看案头医案，向他请教识毒与护胎之法', fx: { health: 6, cunning: 5 }, npcDelta: { id: 'wen', bond: 7 }, msg: '温叙白细致讲解解毒诀窍（体质+60 · 心计提升 · 羁绊提升）' },
      { label: '借诊脉之机悄声打听各宫近来脉象动静', fx: { cunning: 7 }, npcDelta: { id: 'wen', bond: 4 }, msg: '摸清了两处高危宫苑的暗流（心计提升）' },
      { label: '陪他分拣草药躲过一阵急雨，偷得半刻清静', fx: { mood: 8, health: 4 }, npcDelta: { id: 'wen', bond: 8 }, msg: '雨落檐铃，心境大畅（心境+80 · 羁绊提升）' }
    ]
  },
  eunuch_auction: {
    location: '掖庭暗巷 · 午夜黑拍',
    bgKey: 'blackmarket',
    beats: [
      { speaker: '旁白', sprite: 'hua', text: '三更梆子刚响，内务府偏门后巷亮起一盏昏黄油灯。几个戴斗笠的管事太监压低嗓音，正在私下竞拍一批「宫外流进来的稀罕物」。' },
      { speaker: '旁白', sprite: 'lu', text: '暗影里忽现一抹熟悉衣角——竟有他宫心腹也混在人群之中！' }
    ],
    choices: [
      { label: '不动声色压低帽檐，暗中记下哪宫心腹在买违禁药', fx: { cunning: 8, prestige: 3 }, msg: '收获珍贵情报，心计大增（心计提升 · 威望提升）' },
      { label: '掷出 60 两私房银抢拍一只匿名锦匣开盲盒', fx: { silver: -60, luck: 6, beauty: 5, talent: 4 }, msg: '开出前朝名家玉簪与古谱残页！（福缘提升 · 容貌提升 · 才艺提升）' },
      { label: '转身撤离并将此事匿名递纸条给慎刑司', fx: { suspicion: -6, ruthless: 4 }, msg: '借刀搅乱内务府浑水，自身干干净净（忌惮-60 · 狠辣提升）' }
    ]
  },
  autumn_hunt: {
    location: '木兰围场 · 霜林秋风',
    bgKey: 'garden',
    beats: [
      { speaker: '当朝天子 · 萧景琰', sprite: 'emperor', text: '“秋风起、骏马肥！六宫之中多是娇养闺秀，今日倒叫朕瞧瞧，谁敢上马开弓？”' },
      { speaker: '华贵妃 · 林疏影', sprite: 'hua', text: '“（娇笑挽弓）臣妾出身将门，先替圣上射落这只霜雁——某些只会念诗抄经的妹妹，怕是连马镫都踩不稳吧？”' }
    ],
    choices: [
      { label: '利落翻身上马引弓连珠，一箭穿叶惊艳全场！', fx: { favor: 9, prestige: 8, military: 5 }, npcDelta: { id: 'hua', hostility: 8 }, msg: '满场喝彩，天子拍案叫绝（圣宠提升 · 威望提升 · 兵权提升）' },
      { label: '笑着婉拒骑射，亲手炙烤鹿肉献茶尽显贤淑', fx: { favor: 6, mood: 5, suspicion: -4 }, msg: '以柔克刚反衬对手张扬，天子颇为受用（圣宠提升 · 忌惮-40）' },
      { label: '趁众人围观射猎，暗中与禁军统领陆沉舟核对围场布防', fx: { military: 7, cunning: 5 }, npcDelta: { id: 'lu', bond: 8 }, msg: '悄悄摸清了御林护卫换防漏洞（兵权提升 · 陆沉舟羁绊提升）' }
    ]
  },
  moon_feast: {
    location: '太液池 · 中秋水榭夜宴',
    bgKey: 'palace_hall',
    beats: [
      { speaker: '谢皇后', sprite: 'queen', text: '“今夜月圆人团圆，圣上兴致正好，命诸位妹妹以桂月为题各展所长，拔得头筹者赏南海明珠一对。”' },
      { speaker: '沈贵人 · 沈知微', sprite: 'hero_f9', text: '“（执团扇微抬下颌）宫宴喧嚣，唯愿佳作不负良宵。”' }
    ],
    choices: [
      { label: '即兴抚琴吟咏绝句，艳压群芳夺得头筹', fx: { talent: 6, favor: 8, prestige: 8, silver: 100 }, msg: '获赐南海明珠折银 100 两，满座惊叹（才艺提升 · 圣宠提升 · 威望提升）' },
      { label: '刻意留三分余地，夸赞皇后操办周全、沈贵人诗才出众', fx: { prestige: 5, suspicion: -5 }, npcDelta: { id: 'queen', bond: 7 }, msg: '滴水不漏赢得中宫与才女双重好感（皇后好感提升 · 忌惮-50）' },
      { label: '趁席间酒酣离席透气，与知己在桂花树下暗换密信', fx: { cunning: 6, mood: 6 }, npcDelta: { id: 'rom_concubine', bond: 7 }, msg: '避开修罗场又收紧了秘密同盟（心计提升 · 苏婉清好感提升）' }
    ]
  },
  lantern_night: {
    location: '京城朱雀街 · 上元花灯夜',
    bgKey: 'submap_street',
    beats: [
      { speaker: '旁白', sprite: 'rom_actor', text: '上元之夜金吾不禁，朱雀大街火树银花、鳌山灯海照亮半城。你换上轻便常服混在游人之中，糖画与桂花元宵的甜香扑面而来。' },
      { speaker: '名伶 · 柳惊鸿', sprite: 'rom_actor', text: '“（摇着一盏兔子花灯笑盈盈拦住去路）满城灯火千万盏，贵人猜猜，今夜微服出宫的贵人可不止您一位哟？”' }
    ],
    choices: [
      { label: '随柳惊鸿登上茶楼雅座猜灯谜、听民间朝政议论', fx: { popularity: 7, mood: 8, talent: 4 }, npcDelta: { id: 'rom_actor', bond: 8 }, msg: '既享人间烟火又知民心所向（民望提升 · 心境+80 · 羁绊提升）' },
      { label: '顺着他指的方向，巧遇微服散心的天子制造「命中注定」', fx: { favor: 10, luck: 5 }, msg: '灯火阑珊处惊鸿一瞥，天子龙心大悦（圣宠提升 · 福缘提升）' },
      { label: '借夜色人潮悄悄前往暗庄掌柜处核对密账', fx: { silver: 140, cunning: 5 }, msg: '趁上元灯市旺季顺手收回一笔暗庄分红（银两+140 · 心计提升）' }
    ]
  },
  snow_plum: {
    location: '翠微宫偏亭 · 雪夜煮酒',
    bgKey: 'garden',
    beats: [
      { speaker: '柔嫔 · 苏婉清', sprite: 'rom_concubine', text: '“绿蚁新醅酒，红泥小火炉。今夜大雪封路，各宫都闭门不出，总算没人来盯着咱们说话了。”' },
      { speaker: '旁白', sprite: 'rom_concubine', text: '红梅压雪落进温热的青瓷杯沿，炭火噼啪轻响，深宫难得有这样松弛而真挚的夜晚。' }
    ],
    choices: [
      { label: '与她对饮畅谈未来筹谋，约定岁末大封互为犄角', fx: { mood: 9, cunning: 5, family: 4 }, npcDelta: { id: 'rom_concubine', bond: 9 }, msg: '雪夜定策，同盟牢不可破（心境+90 · 羁绊提升）' },
      { label: '命小厨房加一份秘制羊肉暖锅，赏赐全殿宫人同乐', fx: { silver: -35, mood: 10, prestige: 4 }, msg: '翠微宫上下暖意融融，宫人归心似箭（心境+100 · 威望提升）' },
      { label: '踏雪折一枝最艳的红梅，命人送往养心殿御案', fx: { favor: 7, beauty: 3 }, msg: '一枝雪梅胜过千言万语，圣宠暗涨（圣宠提升）' }
    ]
  },
  court_storm: {
    location: '太和殿偏阁 · 前朝风波对质',
    bgKey: 'palace_hall',
    beats: [
      { speaker: '当朝天子 · 萧景琰', sprite: 'emperor', text: '“御史今日弹劾外戚干政，折子里竟影射到你宫中往来！朕且给你一炷香功夫，你作何解释？”' },
      { speaker: '旁白', sprite: 'emperor', text: '殿外寒风呼啸，满朝重臣候在丹墀之外，一言之差便是青云直上或万丈深渊。' }
    ],
    choices: [
      { label: '冷静呈上清白账目与反证，反将构陷者一军', fx: { prestige: 10, cunning: 7, suspicion: -10 }, msg: '有理有据扭转乾坤，御史灰头土脸退下（威望提升 · 忌惮-100）' },
      { label: '俯首自请闭门思过并捐私银 100 两充作边饷', fx: { silver: -100, suspicion: -14, popularity: 6, favor: 5 }, msg: '以退为进大显格局，天子反生愧意（忌惮-140 · 民望提升）' },
      { label: '泣泪陈情示弱，激发帝王怜惜之心', fx: { favor: 7, suspicion: -5, maskCrack: 3 }, msg: '天子沉吟片刻压下奏折（圣宠提升 · 忌惮-50）' }
    ]
  }
};

/** 新增 7 个固定年节大典（与原有 11 个合并共 18 个，覆盖第 1–8 年） */
export const EXPANDED_FIXED_ANNUAL_EVENTS: FixedAnnualEventRuntime[] = [
  {
    id: 'fy_y1_m8',
    year: 1,
    month: 8,
    tag: '史册大事件 · 第1年中秋',
    title: '中秋太液池赏月 · 桂花宫宴飞花令',
    desc: '入宫首逢中秋佳节，太液池畔灯船如星。帝王雅兴大发，命六宫妃嫔行「桂月飞花令」，华贵妃与清冷才女沈知微皆摩拳擦掌，欲借今夜大放异彩。',
    choices: [
      {
        label: '登台接令对诗惊艳四座（才艺≥780获重赏与南海明珠）',
        fn: (state: GameState, applyFx: (fx: FxRecord) => void): string => {
          if (state.pc.talent >= 780) {
            applyFx({ favor: 14, prestige: 10, silver: 120, talent: 4 });
            return '你出口成章惊艳满座！圣上亲赐南海明珠折银 120 两（圣宠提升 · 威望提升）';
          }
          applyFx({ favor: 6, talent: 5, mood: 4 });
          return '对诗虽未夺魁却不失风雅，获赞颇多（圣宠提升 · 才艺提升）';
        }
      },
      {
        label: '亲手献上冰皮桂花月饼与润肺秋梨膏敬呈帝后太后',
        fn: (state: GameState, applyFx: (fx: FxRecord) => void): string => {
          const dw = state.npcs.find((n) => n.id === 'dowager');
          const q = state.npcs.find((n) => n.id === 'queen');
          if (dw) dw.bond = Math.min(1000, dw.bond + 32);
          if (q) q.bond = Math.min(1000, q.bond + 24);
          applyFx({ prestige: 7, suspicion: -6, mood: 6 });
          return '一份贴心秋膳深得太后与皇后欢心（太后+8 · 皇后+6 · 忌惮-60）';
        }
      },
      {
        label: '借赏月离席之机，与同届低位秀女结交打探六宫暗线',
        fn: (state: GameState, applyFx: (fx: FxRecord) => void): string => {
          const liu = state.npcs.find((n) => n.id === 'concubine_liu');
          if (liu) liu.bond = Math.min(1000, liu.bond + 48);
          applyFx({ cunning: 6, family: 5 });
          return '酒过三巡套出数条内廷风声，柳盈盈对你愈发亲近（心计提升 · 势力提升）';
        }
      }
    ]
  },
  {
    id: 'fy_y1_m12',
    year: 1,
    month: 12,
    tag: '史册大事件 · 第1年除夕',
    title: '除夕合宫夜宴 · 岁末压岁赏赐',
    desc: '爆竹声中一岁除，乾清宫张灯结彩设合宫年夜饭。戏台上正演着《百福呈祥》，内务府抬出各色压岁金锞子与银霜炭，六宫明争暗斗尽在一席之间。',
    choices: [
      {
        label: '端庄敬酒恭贺新禧，顺势替本宫宫人多请份例炭火',
        fn: (state: GameState, applyFx: (fx: FxRecord) => void): string => {
          state.servants.forEach((s) => { s.loyalty = Math.min(100, s.loyalty + 10); });
          applyFx({ prestige: 8, popularity: 4, silver: 100 });
          return '护短仁厚美名传遍翠微宫，又领岁末赏银 100 两（全宫人忠诚+10 · 威望提升）';
        }
      },
      {
        label: '暗中与戏班班主交换眼神，借机结识梨园魁首柳惊鸿',
        fn: (state: GameState, applyFx: (fx: FxRecord) => void): string => {
          const ac = state.npcs.find((n) => n.id === 'rom_actor');
          if (ac) { ac.unlocked = true; ac.bond = Math.min(1000, ac.bond + 56); }
          applyFx({ cunning: 6, mood: 6, silver: 80 });
          return '夜宴戏台后悄然结识梨园魁首柳惊鸿！（羁绊提升 · 赏银+80）';
        }
      },
      {
        label: '独辟蹊径献上一幅自绘《岁朝清供图》，独揽圣心',
        fn: (_state: GameState, applyFx: (fx: FxRecord) => void): string => {
          applyFx({ favor: 12, beauty: 3, talent: 4, silver: 90 });
          return '天子将画卷挂于养心殿东暖阁，大赏金锞子（圣宠提升 · 银两+90）';
        }
      }
    ]
  },
  {
    id: 'fy_y2_m1',
    year: 2,
    month: 1,
    tag: '史册大事件 · 第2年正月',
    title: '上元花灯夜游 · 鳌山灯海奇遇',
    desc: '正月十五上元夜，帝王特准后宫主位登午门城楼共赏万民花灯，京城朱雀街火树银花绵延十里，鼓乐喧天，亦是各路人马趁乱接头的好良宵。',
    choices: [
      {
        label: '与圣上并肩凭栏观灯，猜中全部御制灯谜',
        fn: (_state: GameState, applyFx: (fx: FxRecord) => void): string => {
          applyFx({ favor: 11, talent: 5, mood: 8 });
          return '灯影婆娑间你妙解十道奇谜，圣上亲手为你簪上一支金步摇（圣宠提升 · 才艺提升）';
        }
      },
      {
        label: '借更衣之名换装溜下城楼，在灯市密会宫外暗线',
        fn: (state: GameState, applyFx: (fx: FxRecord) => void): string => {
          state.estate.auditRisk = Math.max(0, state.estate.auditRisk - 12);
          applyFx({ silver: 180, cunning: 7 });
          return '趁上元灯市旺销完成暗庄交接，进账 180 两且查账风险-12%！';
        }
      },
      {
        label: '于城楼下匿名散财 60 两买光寒童花灯，广结民望',
        fn: (state: GameState, applyFx: (fx: FxRecord) => void): string => {
          if (state.pc.silver >= 60) state.pc.silver -= 60;
          applyFx({ popularity: 12, prestige: 7, luck: 5 });
          return '京城百姓交口称赞宫中有活菩萨，民望大涨（民望提升 · 威望提升 · 福缘提升）';
        }
      }
    ]
  },
  {
    id: 'fy_y2_m7',
    year: 2,
    month: 7,
    tag: '史册大事件 · 第2年七月',
    title: '七夕乞巧穿针 · 霓裳绣品大比',
    desc: '银汉迢迢，六宫于绛雪轩设乞巧彩棚，依古礼月下穿九孔金针、品评女红刺绣。尚衣局更备下失传云锦一匹，专赐今夜魁首。',
    choices: [
      {
        label: '静气凝神一针穿过九孔，献出双面苏绣团扇夺魁',
        fn: (_state: GameState, applyFx: (fx: FxRecord) => void): string => {
          applyFx({ beauty: 6, talent: 6, favor: 10, prestige: 8 });
          return '巧手惊绝六宫，获赐尚衣局云锦一匹！（容貌提升 · 才艺提升 · 圣宠提升）';
        }
      },
      {
        label: '将亲绣平安符悄悄托人送予心上人（全体已解锁知己好感提升）',
        fn: (state: GameState, applyFx: (fx: FxRecord) => void): string => {
          state.npcs.filter((n) => n.group === 'romance' && n.unlocked).forEach((n) => {
            n.bond = Math.min(1000, n.bond + 24);
          });
          applyFx({ mood: 10 });
          return '一针一线皆是心意，知己羁绊齐升（浪漫线好感提升 · 心境+100）';
        }
      },
      {
        label: '暗中观察谁在彩棚酒水里做手脚，反手揭发立威',
        fn: (state: GameState, applyFx: (fx: FxRecord) => void): string => {
          const hua = state.npcs.find((n) => n.id === 'hua');
          if (hua) hua.dirtHeld = true;
          applyFx({ cunning: 9, prestige: 7 });
          return '火眼金睛识破宵小诡计，顺手握住了华贵妃一桩把柄！（心计提升 · 威望提升）';
        }
      }
    ]
  },
  {
    id: 'fy_y3_m12',
    year: 3,
    month: 12,
    tag: '史册大事件 · 第3年腊月',
    title: '太液池冬日冰嬉 · 冰面裂变护驾',
    desc: '隆冬冰封，皇家照例于太液池举办盛大冰嬉大典，八旗健儿与舞姬足踏冰鞋翩若惊鸿。忽听御辇不远处冰面咔嚓作响，一名宗室小皇子脚滑跌向冰裂处！',
    choices: [
      {
        label: '疾声示警并指挥禁军铺设长木救起皇子（稳重智救）',
        fn: (state: GameState, applyFx: (fx: FxRecord) => void): string => {
          const dw = state.npcs.find((n) => n.id === 'dowager');
          if (dw) dw.bond = Math.min(1000, dw.bond + 48);
          state.otherHeirs.forEach((h) => { h.bond = Math.min(1000, h.bond + 40); });
          applyFx({ prestige: 12, favor: 8, cunning: 5 });
          return '临危不乱救下皇嗣，太后与帝王齐声嘉奖（太后+12 · 威望提升 · 圣宠提升）';
        }
      },
      {
        label: '暗查冰面为何无故薄脆，顺藤摸瓜追查工部猫腻',
        fn: (state: GameState, applyFx: (fx: FxRecord) => void): string => {
          const offSong = state.courtOfficials.find((o) => o.id === 'off_song');
          if (offSong) offSong.dirtFound = true;
          applyFx({ cunning: 10, military: 6 });
          return '查出冰嬉池暗凿猫腻，顺手握住了工部尚书宋知微的把柄！（心计提升 · 兵权提升）';
        }
      },
      {
        label: '借机扶住受惊的帝王温言压惊，趁乱拉近距离',
        fn: (_state: GameState, applyFx: (fx: FxRecord) => void): string => {
          applyFx({ favor: 14, suspicion: -6 });
          return '慌乱之中唯你寸步不离护在圣侧，帝心大慰（圣宠提升 · 忌惮-60）';
        }
      }
    ]
  },
  {
    id: 'fy_y5_m2',
    year: 5,
    month: 2,
    tag: '史册大事件 · 第5年二月',
    title: '仲春花朝节 · 百花酿与外戚试探',
    desc: '二月十二花朝节，百花仙子诞辰。六宫于御花园结红绸护花、共品百花酿，多位外戚命妇奉旨入宫觐见，席间话里话外皆在试探未来中宫与储位归属。',
    choices: [
      {
        label: '从容周旋诸府诰命夫人，展现母仪天下气度',
        fn: (state: GameState, applyFx: (fx: FxRecord) => void): string => {
          state.courtOfficials.slice(0, 5).forEach((o) => { o.bond = Math.min(1000, o.bond + 32); });
          applyFx({ prestige: 14, family: 10 });
          return '诸府命妇交口称赞你端庄大气，前朝数位重臣交情齐涨！（威望提升 · 势力提升）';
        }
      },
      {
        label: '借赏花私下与诸位皇嗣亲近谈心，稳固储君声望',
        fn: (state: GameState, applyFx: (fx: FxRecord) => void): string => {
          state.children.forEach((c) => { c.support = Math.min(1000, c.support + 36); });
          applyFx({ mood: 8, prestige: 6 });
          return '母慈子孝传为佳话，膝下皇嗣储望全线攀升+12！';
        }
      },
      {
        label: '暗中买通花匠在政敌宫苑花盆下寻获违禁香囊',
        fn: (_state: GameState, applyFx: (fx: FxRecord) => void): string => {
          applyFx({ cunning: 10, ruthless: 6, prestige: 6 });
          return '借花朝节发难令政敌当众失仪，威震东西六宫（心计提升 · 狠辣提升）';
        }
      }
    ]
  },
  {
    id: 'fy_y7_m5',
    year: 7,
    month: 5,
    tag: '史册大事件 · 第7年五月',
    title: '边关大捷凯旋宴 · 军功封赏与储位暗定',
    desc: '镇北定远大将军秦昭烈大破漠北凯旋回朝！太和殿设千人庆功宴，武将勋贵气势如虹，朝野上下皆知此番军功封赏之后，王朝继承格局将一锤定音。',
    choices: [
      {
        label: '亲斟御酒敬劳凯旋将士，高调拉拢军功勋贵集团',
        fn: (state: GameState, applyFx: (fx: FxRecord) => void): string => {
          const qin = state.courtOfficials.find((o) => o.id === 'off_qin');
          if (qin) qin.bond = Math.min(1000, qin.bond + 72);
          applyFx({ military: 18, prestige: 10 });
          return '秦昭烈等军功宿将对你刮目相看（秦昭烈交情提升 · 兵权提升 · 威望提升）';
        }
      },
      {
        label: '当殿建言抚恤阵亡将士遗孤，赢得满朝与天下民心',
        fn: (_state: GameState, applyFx: (fx: FxRecord) => void): string => {
          applyFx({ popularity: 18, prestige: 14, favor: 10, suspicion: -8 });
          return '一言仁心感动三军与百姓，贤名播于四海（民望提升 · 威望提升 · 圣宠提升）';
        }
      },
      {
        label: '趁满朝欢庆，私下以 200 两从边军商队购入火器死士渠道',
        fn: (state: GameState, applyFx: (fx: FxRecord) => void): string => {
          if (state.pc.silver >= 200) state.pc.silver -= 200;
          const it = state.items.find((x) => x.id === 'rare_black_powder');
          if (it) it.qty += 1;
          applyFx({ military: 14, cunning: 8 });
          return '神不知鬼不觉入手绝版终局物「火器·暗卫死士令」×1！（兵权提升）';
        }
      }
    ]
  }
];

/** 新增 24 个高趣味与高戏剧张力随机奇遇事件（与原有 18 个合并共 42 个！） */
export const EXPANDED_SPECIAL_EVENTS: SpecialEventConfig[] = [
  {
    id: 'ev_cat_emperor',
    tag: '萌宠趣闻',
    title: '御猫拦驾 · 团子抢走玉扳指',
    desc: '午后御花园暖阳正浓，一只通体雪白的胖御猫忽然从花丛窜出，一口叼走了圣上随手放在石桌上的翡翠扳指，摇着尾巴直奔你裙摆下躲藏！',
    choices: [
      { label: '轻柔顺毛哄出扳指，笑言「连御猫也知圣上最仁厚」', fx: { favor: 9, mood: 6, luck: 3 }, log: '巧哄御猫还回御物，惹得龙颜大悦。', toast: '天子大笑赞你灵秀（圣宠提升 · 心境+60）' },
      { label: '掏出小鱼干喂猫，顺手撸个痛快再奉还', fx: { mood: 10, favor: 5, beauty: 2 }, log: '与御猫互动灵动娇俏，圣上看得目不转睛。', toast: '憨态可掬惹人怜爱（心境+100 · 圣宠提升）' },
      { label: '趁圣上弯腰寻猫时，余光扫见御案奏折一角密字', fx: { cunning: 8, favor: 3 }, log: '借御猫闹剧意外瞥见前朝密折风向。', toast: '收获意外朝堂情报（心计提升 · 圣宠提升）' }
    ]
  },
  {
    id: 'ev_crab_pastry',
    tag: '御膳风味',
    title: '御膳房秘制 · 失传蟹粉酥',
    desc: '尚膳监老御厨今日手艺大发，烤出最后两屉江南蟹粉酥，香气飘了半条宫道。偏巧你与翊坤宫的取膳太监同时抵达御膳房门口！',
    choices: [
      { label: '抢先塞 30 两赏钱给老御厨，整屉端回翠微宫独享', cost: 30, fx: { mood: 12, health: 5 }, npcHostility: { id: 'hua', delta: 5 }, log: '力压翊坤宫拿下限量蟹粉酥，大快朵颐。', toast: '蟹粉酥香酥掉渣，气坏翊坤宫太监（心境+120 · 体质+50）' },
      { label: '大方让出一屉并附赠一壶桂花姜茶，顺手提醒「蟹性寒凉」', fx: { prestige: 7, cunning: 5 }, npcHostility: { id: 'hua', delta: -6 }, log: '御膳房礼让点心既显大度又绵里藏针。', toast: '合宫称赞你知礼通透（威望提升 · 华妃敌意-60）' },
      { label: '趁机向老御厨请教一道温补药膳方子', fx: { talent: 5, health: 4, favor: 4 }, log: '学得御厨秘传药膳方，来日正好献给御前。', toast: '厨艺药理双精进（才艺提升 · 体质+40 · 圣宠提升）' }
    ]
  },
  {
    id: 'ev_thrush_gossip',
    tag: '深宫吃瓜',
    title: '画眉学舌 · 爆出惊天大瓜',
    desc: '延禧宫廊下挂着的一只画眉鸟近日忽学会一句怪话：「三更见王爷，银票藏梅瓶！」路过的小宫女面面相觑，正不知是哪宫的私房话。',
    choices: [
      { label: '不动声色买下画眉细查源头，握住一桩大把柄', cost: 40, fx: { cunning: 10, luck: 4 }, log: '凭一只学舌画眉查实某宫隐秘往来。', toast: '深宫吃瓜吃到真金白银！（心计提升 · 福缘提升）' },
      { label: '笑称鸟儿胡言乱语，顺手添把柴让流言传遍六宫', fx: { cunning: 5, ruthless: 4 }, rumorBoost: 18, log: '借画眉学舌推波助澜，搅浑六宫池水。', toast: '六宫吃瓜热情瞬间点燃（流言扩散+18% · 心计提升）' },
      { label: '提醒身旁姐妹莫议是非，速速离去', fx: { suspicion: -6, maskCrack: -5 }, log: '远离口舌是非，尽显端庄本色。', toast: '明哲保身（忌惮-60 · 破绽-5）' }
    ]
  },
  {
    id: 'ev_charcoal_swap',
    tag: '宫斗交锋',
    title: '银霜炭被调包 · 满屋呛烟',
    desc: '寒潮来袭，内务府今晨送来的例炭刚一点燃便黑烟滚滚、刺鼻呛人——分明是有人把上等银霜炭换成了劣质湿柴炭！',
    choices: [
      { label: '封存劣炭直闯凤仪宫请皇后做主，杀鸡儆猴', fx: { prestige: 9, cunning: 5 }, npcBond: { id: 'queen', delta: 5 }, log: '拿劣炭当庭对质，令克扣份例的管事挨了二十板子。', toast: '中宫震怒严惩内务府，再无人敢克扣翠微宫（威望提升 · 心计提升）' },
      { label: '自掏 45 两从暗庄购入上等红萝炭，反将湿炭悄悄退给造谣小太监', cost: 45, fx: { health: 6, mood: 6, cunning: 4 }, log: '不声张却稳稳保住暖阁体面。', toast: '暖阁如春且未打草惊蛇（体质+60 · 心境+60）' },
      { label: '故意咳得梨花带雨，恰在御驾途经廊下时晕倒博怜', fx: { favor: 11, health: -4, maskCrack: 3 }, log: '一场「烟熏病弱戏」引来天子亲自探望并重罚内务府。', toast: '戏精大胜利！圣上心疼不已连赏十筐银霜炭（圣宠提升）' }
    ]
  },
  {
    id: 'ev_silk_imitation',
    tag: '商道风云',
    title: '江南绸缎庄 · 新花样遭同行仿冒',
    desc: '城外暗庄掌柜急递密信：京城东市一家权贵暗股的绸缎铺竟盗用你家独创的「烟雨青莲」织金花样，低价抢客！',
    choices: [
      { label: '连夜绘制更绝妙的「敦煌飞天」新款并请名伶柳惊鸿上台穿戴带货！', fx: { talent: 6, silver: 160, popularity: 6 }, npcBond: { id: 'rom_actor', delta: 7 }, log: '借梨园名伶带货绝地反杀，新花样卖到断货！', toast: '名伶带货爆火全京城！净赚 +160 两（民望提升）' },
      { label: '查出对方靠山把柄，匿名举报其偷漏商税', fx: { cunning: 7, ruthless: 5, silver: 90 }, log: '借官府稽查令仿冒商铺关门大吉。', toast: '对手商铺遭查封，顾客尽数回流（银+90 · 心计提升）' },
      { label: '借顺天府与钱粮旧交出面调停，反吞对方两成干股', fx: { family: 6, silver: 120 }, estateUp: 15, log: '化敌为利扩充京城商脉。', toast: '谈笑间收编对手干股（银+120 · 势力提升）' }
    ]
  },
  {
    id: 'ev_emperor_incognito',
    tag: '帝心难测',
    title: '御书房残棋 · 天子深夜突访',
    desc: '二更天刚过，翠微宫外忽然未传仪仗——天子竟只带李德全一人踏雪而来，推门见你灯下未眠，目光落在你案头的诗卷与账本上。',
    choices: [
      { label: '速以茶盘盖住暗账，温言奉上一碗刚炖好的雪梨燕窝', fx: { favor: 10, cunning: 4, suspicion: -5 }, log: '机智化解深夜突访，反添一段温情佳话。', toast: '帝王赞你贴心周到，留宿翠微宫（圣宠提升 · 忌惮-50）' },
      { label: '坦然请圣上指点案头民生诗作，展露胸怀', fx: { favor: 8, talent: 5, prestige: 5 }, log: '深夜论诗切中帝心，圣宠大增。', toast: '天子兴起与你秉烛夜谈至三更（圣宠提升 · 才艺提升）' },
      { label: '故意打了个哈欠揉眼嘟囔「圣上怎么专挑臣妾卸妆时来」', fx: { favor: 12, mood: 6 }, log: '难得的鲜活娇态令帝王开怀大笑。', toast: '反差娇憨正中圣心（圣宠提升 · 心境+60）' }
    ]
  },
  {
    id: 'ev_old_song_moonlight',
    tag: '白月光情结',
    title: '故人旧曲 · 凤求凰遗韵',
    desc: '你在藏书阁翻出一卷前朝失传的《凤求凰》变调残谱，青黛小声提醒：听老宫人说，先帝爷那会儿，圣上潜邸里的白月光生前最爱抚此曲。',
    choices: [
      { label: '刻意练熟并在月夜临水轻弹，精准触发天子追忆', fx: { favor: 14, talent: 4, suspicion: 4 }, log: '一曲旧调引得天子驻足良久，恩宠骤盛。', toast: '白月光杀招奏效！圣宠暴涨 +14（微增忌惮+40）' },
      { label: '偏改其哀婉曲调为昂扬新声：「旧梦虽美，臣妾只做圣上眼前人」', fx: { favor: 10, prestige: 8, suspicion: -6 }, log: '破除白月光魔咒，以真我赢得帝王敬重。', toast: '天子震动良久，对你刮目相看（圣宠提升 · 威望提升 · 忌惮-60）' },
      { label: '将残谱收好转赠给风雅才女沈知微结个善缘', fx: { mood: 5, cunning: 4 }, npcBond: { id: 'concubine_shen', delta: 14 }, log: '投其所好赠古谱，与沈知微化疏为亲。', toast: '沈知微视若珍宝（沈知微好感提升 · 心计提升）' }
    ]
  },
  {
    id: 'ev_rookie_provoke',
    tag: '后宫修罗场',
    title: '新晋秀女当众失礼 · 借势立威',
    desc: '刚入宫的一位世家小主仗着圣上多看了两眼，竟在长廊狭路相逢时昂首不肯避让行礼，身旁贴身丫鬟还捂嘴窃笑你宫中冷清。',
    choices: [
      { label: '笑吟吟罚她在烈日下背诵《女诫》三遍，立稳主位规矩', fx: { prestige: 10, ruthless: 5, mood: 4 }, log: '当众立威惩戒失礼新人，六宫再无人敢轻视。', toast: '杀威棒打得干脆利落！（威望提升 · 狠辣提升）' },
      { label: '温和扶起她并亲手整理发钗，暗中却让她撞见巡视的慈宁嬷嬷', fx: { cunning: 9, prestige: 6, maskCrack: -5 }, log: '笑面借刀令新人自食其果，自己反落个贤良美名。', toast: '高级绿茶操作满分！（心计提升 · 威望提升 · 破绽-5）' },
      { label: '不计较失礼反而提点她宫中忌讳，化敌为己用', fx: { family: 6, popularity: 4, mood: 5 }, log: '以德报怨收服了涉世未深的世家新人。', toast: '小主羞愧拜服，甘为你传话眼线（势力提升 · 民望提升）' }
    ]
  },
  {
    id: 'ev_ghost_market_box',
    tag: '鬼市奇遇',
    title: '京城鬼市 · 无名古匣盲拍',
    desc: '宫外眼线传来急讯：鬼市灯笼暗巷出现一只贴着先朝火漆封条的紫檀暗匣，摊主一口价 90 两，不许开验、落定离手！',
    choices: [
      { label: '赌一把眼力！出银 90 两拍下带回密室启封', cost: 90, fx: { cunning: 6, luck: 6 }, giveItem: ['intel_rumor_pack', 'med_ginseng', 'rare_zither_score'], log: '鬼市豪赌拍下先朝紫檀暗匣，意外收获珍品！', toast: '开箱大吉！获得一件稀世珍宝并收入行囊！' },
      { label: '细看火漆印纹辨出是赝品，反手转告相熟朝臣赚笔人情', fx: { cunning: 7, family: 5, silver: 50 }, log: '一眼识破鬼市做局，替前朝旧交省下一笔冤枉钱。', toast: '慧眼识珠获谢礼 50 两（心计提升 · 势力提升）' },
      { label: '按兵不动，只派人盯梢看最后落入谁家之手', fx: { cunning: 6, suspicion: -3 }, log: '暗中追踪鬼市买家，摸清某股隐藏势力动向。', toast: '渔翁观局稳赚情报（心计提升）' }
    ]
  },
  {
    id: 'ev_tea_storyteller',
    tag: '坊间奇谈',
    title: '听雨茶楼 · 说书人影射宫闱',
    desc: '京城听雨茶楼今日座无虚席，说书先生惊堂木一拍，竟编了段《红梅宫斗记》，里头那位「工于心计的青衣才人」字字句句隐约影射着你！',
    choices: [
      { label: '花 60 两重金让说书人明日加更续集，把你写成「智斗贪官的巾帼奇女」', cost: 60, fx: { popularity: 12, prestige: 6, suspicion: -5 }, log: '高明公关扭转坊间口碑，满城百姓为你喝彩。', toast: '舆情大逆转！民望暴涨 +12（威望提升）' },
      { label: '不动声色派暗线查出买通说书人的幕后黑手', fx: { cunning: 8, ruthless: 4 }, log: '顺着茶楼茶资账本揪出了幕后造谣者。', toast: '幕后黑手浮出水面（心计提升 · 狠辣提升）' },
      { label: '一笑置之，在茶楼二楼雅座听完还赏了一吊铜钱', fx: { mood: 8, maskCrack: -6 }, log: '豁达自嘲反叫造谣者一拳打在棉花上。', toast: '心态稳如泰山（心境+80 · 破绽-6）' }
    ]
  },
  {
    id: 'ev_nurse_pastry',
    tag: '子嗣护佑',
    title: '偏殿茶点 · 乳母神色异常',
    desc: '午后送往偏殿给小皇嗣的点心碟里多了一块精致的杏仁酪，送点心的老嬷嬷眼神躲闪、急着催孩子趁热吃，被你一眼看出了异样。',
    choices: [
      { label: '当场掏出银针一试并封锁偏殿严审，揪出幕后黑手！', fx: { cunning: 8, prestige: 7, ruthless: 5 }, servantLoyalty: 8, log: '当场识破偏殿点心猫腻，护住皇嗣并震慑全殿。', toast: '银针发黑！严惩内鬼护住皇嗣平安（心计提升 · 威望提升）' },
      { label: '不动声色换下点心，派心腹反跟踪那名嬷嬷回哪一宫', fx: { cunning: 10, suspicion: -4 }, log: '放长线钓大鱼，摸清了他宫安插的整条暗线。', toast: '顺藤摸瓜挖出整条暗线（心计提升 · 忌惮-40）' },
      { label: '直接请太医院温叙白验毒并借机禀报御前', fx: { favor: 7, health: 4 }, npcBond: { id: 'wen', delta: 7 }, log: '请太医院实锤验毒，天子下旨加派护卫。', toast: '御前震怒加派护卫（圣宠提升 · 温叙白好感提升）' }
    ]
  },
  {
    id: 'ev_imperial_exam',
    tag: '前朝暗涌',
    title: '春闱放榜 · 寒门进士暗中求助',
    desc: '礼部春闱放榜，几名才华横溢的寒门新科进士因无银打点，眼看要被吏部发配去极苦的边陲县衙，托人辗转向你的青云书院暗线递来拜帖。',
    choices: [
      { label: '匿名资助 70 两并托清流官员美言，将他们留在京畿要职', cost: 70, fx: { family: 10, popularity: 10, prestige: 6 }, npcBond: { id: 'rom_minister', delta: 8 }, log: '雪中送炭提拔寒门进士，在六部埋下忠实羽翼。', toast: '数年后他们皆成朝堂砥柱（势力提升 · 民望提升 · 裴清晏+8）' },
      { label: '只收下他们的策论文稿呈给圣上，借花献佛博贤名', fx: { favor: 8, talent: 4, prestige: 6 }, log: '向御前荐才获天子盛赞有识人之明。', toast: '天子赞你颇具贤后眼光（圣宠提升 · 威望提升）' },
      { label: '婉拒插手前朝科举任免，以免触碰帝王忌讳', fx: { suspicion: -9, mood: 4 }, log: '严守后宫不干政祖制，帝王暗自松气。', toast: '帝王忌惮大幅下降 -9' }
    ]
  },
  {
    id: 'ev_herbal_formula',
    tag: '医理秘方',
    title: '古籍夹层 · 失传驻颜养生方',
    desc: '整理翠微宫旧书架时，一本虫蛀的《千金翼方》里飘出一张工笔抄录的前朝太医秘方，注明「玉容养气，冬服驱寒」。',
    choices: [
      { label: '按方配药自用，并赠一份给周太后尽孝', fx: { beauty: 7, health: 7 }, npcBond: { id: 'dowager', delta: 9 }, log: '古方驻颜养气大显神效，慈宁宫亦赞不绝口。', toast: '气色明艳如玉，太后大喜（容貌提升 · 体质+70 · 太后+9）' },
      { label: '交由宫外暗庄药行改良成「宫廷玉容膏」高价发售！', fx: { silver: 220, cunning: 4 }, estateUp: 18, log: '秘方量产风靡京城贵妇圈，财源滚滚！', toast: '京城贵妇抢破头！进账 +220 两（暗庄月收提升）' },
      { label: '带去太医院与温叙白一同考证药性君臣佐使', fx: { health: 6, talent: 5 }, npcBond: { id: 'wen', delta: 10 }, log: '与温叙白彻夜考证古方，相谈甚欢。', toast: '医理精进且情意更浓（温叙白羁绊提升 · 体质+60）' }
    ]
  },
  {
    id: 'ev_snow_hotpot',
    tag: '深宫烟火',
    title: '腊月飞雪 · 偷偷围炉涮暖锅',
    desc: '鹅毛大雪下了一整夜，青黛与小顺子偷偷用炭炉支起一只紫铜锅，切了薄如蝉翼的鲜羊肉与白菜豆腐，满殿飘起勾人的鲜香！',
    choices: [
      { label: '拉上同宫柳盈盈与苏婉清一起大吃一顿，管他宫规几条！', fx: { mood: 14, health: 6 }, npcBond: { id: 'rom_concubine', delta: 7 }, log: '雪夜翠微宫笑声阵阵，暖锅解尽深宫寒意。', toast: '人生得意须尽欢！（心境+140 · 体质+60 · 苏婉清+7）' },
      { label: '赏全殿宫人同桌共食，连扫雪小太监都有份', fx: { mood: 10, prestige: 5 }, servantLoyalty: 14, log: '雪夜暖锅收尽人心，翠微宫上下铁板一块。', toast: '全殿宫人感动落泪（全宫人忠诚+14 · 心境+100）' },
      { label: '盛出一盅最鲜的清汤命人送去御前「请圣上尝鲜」', fx: { favor: 9, mood: 5 }, log: '烟火气十足的一碗羊肉汤竟深合天子胃口。', toast: '圣上笑着喝完两碗，次日翻牌意浓（圣宠提升）' }
    ]
  },
  {
    id: 'ev_secret_letter_silk',
    tag: '宫闱暗线',
    title: '贡缎夹层 · 无署名密信',
    desc: '尚衣局送来一匹江南进贡的藕荷云锦，裁缝展开匹头时，内衬竟滑落出一张米粒小字密笺，隐约提及「户部亏空」「城南别院」。',
    choices: [
      { label: '秘而不宣，独自顺着线索查出涉案朝臣把柄', fx: { cunning: 10, family: 5 }, log: '凭贡缎密笺摸清了户部暗账链条。', toast: '握住前朝大秘密（心计提升 · 势力提升）' },
      { label: '原封不动密呈养心殿，换取天子绝对信任', fx: { favor: 8, suspicion: -12, prestige: 6 }, log: '忠心呈报密笺，天子对你疑虑烟消云散。', toast: '帝王赞你忠谨赤诚（忌惮-120 · 圣宠提升 · 威望提升）' },
      { label: '拿密笺去城郊别院找靖安王对质换取厚利', fx: { silver: 190, military: 5 }, npcBond: { id: 'rom_prince', delta: 8 }, log: '拿密笺与靖安王谈成一笔大买卖。', toast: '靖安王爽快封口赠银 190 两（兵权提升 · 羁绊提升）' }
    ]
  },
  {
    id: 'ev_casino_whale',
    tag: '赌坊奇闻',
    title: '聚宝暗赌坊 · 神秘蒙面豪客踢馆',
    desc: '城外暗赌坊管事火急来报：今夜来了一名戴狼首银戒的神秘蒙面豪客，连赢十二把豹子，眼看就要把赌坊半月流水卷走！',
    choices: [
      { label: '亲自微服坐镇，凭过目不忘与心计听骰逆转赌局！', fx: { silver: 240, cunning: 8, prestige: 4 }, log: '亲赴赌坊力挽狂澜，赢回巨银且威震外城。', toast: '三把定乾坤赢回 +240 两！（心计提升 · 威望提升）' },
      { label: '一眼认出那是北狄质子赫连烬，笑请他进雅间喝烈酒化干戈', fx: { military: 8, silver: 80 }, npcBond: { id: 'rom_hostage', delta: 12 }, unlockNpc: 'rom_hostage', log: '揭穿蒙面豪客身份，与赫连烬把酒言欢。', toast: '不打不相识！赫连烬退还筹码（羁绊提升 · 兵权提升）' },
      { label: '果断见好就收赔银 80 两保招牌，顺便借势宣传赌坊信誉', cost: 80, fx: { popularity: 8, family: 6 }, log: '豪爽履约赢得京城赌客赞誉，客源倍增。', toast: '诚信金字招牌打响（民望提升 · 势力提升）' }
    ]
  },
  {
    id: 'ev_old_maid_tale',
    tag: '前朝秘辛',
    title: '慈宁老嬷嬷的酒后真言',
    desc: '重阳登高后，慈宁宫一名退养的老嬷嬷多饮了两杯菊花酒，拉着你的衣袖絮絮叨叨讲起先帝末年的夺嫡秘闻与半枚虎符下落。',
    choices: [
      { label: '温言哄着细细听完，悄然记下先帝密诏与虎符线索', fx: { cunning: 9, military: 6 }, log: '从老嬷嬷酒后真言中拼出先帝遗诏关键碎片。', toast: '掌握先朝大秘！（心计提升 · 兵权提升）' },
      { label: '赶紧送碗醒酒汤扶她歇下，替太后守住慈宁宫体面', fx: { prestige: 6, suspicion: -5 }, npcBond: { id: 'dowager', delta: 10 }, log: '妥善遮掩老嬷嬷失言，深得周太后感念。', toast: '太后暗赞你知分寸（太后好感提升 · 忌惮-50）' },
      { label: '顺手赏老嬷嬷 30 两养老银，收为慈宁宫长期耳目', cost: 30, fx: { cunning: 5, luck: 5 }, log: '善待旧人，在慈宁宫外围多了一双眼睛。', toast: '老嬷嬷感激涕零（心计提升 · 福缘提升）' }
    ]
  },
  {
    id: 'ev_comet_omen',
    tag: '天象异动',
    title: '钦天监急奏 · 客星犯紫微',
    desc: '昨夜长空划过一道赤红流星，朝野谣言四起，有言官暗指「后宫阴盛致天象示警」，隐隐把矛头指向近日最得圣宠之人。',
    choices: [
      { label: '连夜登观星台求国师谢云鹤出面释疑，将凶兆解作「祥瑞护国」', fx: { prestige: 10, suspicion: -10, luck: 6 }, npcBond: { id: 'rom_master', delta: 10 }, unlockNpc: 'rom_master', log: '联手国师巧妙化解天象流言，反借祥瑞立威。', toast: '国师一言定乾坤！（威望提升 · 忌惮-100 · 谢云鹤+10）' },
      { label: '主动抄写十卷《金刚经》赴慈宁宫祈福斋戒三日', fx: { mood: 6, maskCrack: -10, suspicion: -8 }, npcBond: { id: 'dowager', delta: 8 }, log: '以礼佛虔诚姿态堵住言官悠悠之口。', toast: '贤德美名传遍朝野（破绽-10 · 忌惮-80 · 太后+8）' },
      { label: '顺势把「妖星」祸水暗暗引向高敌意政敌', fx: { cunning: 7, ruthless: 7, prestige: 5 }, npcHostility: { id: 'hua', delta: 10 }, log: '借天象异动反手打压政敌气焰。', toast: '祸水东引大获成功（心计提升 · 狠辣提升）' }
    ]
  },
  {
    id: 'ev_royal_kids_quarrel',
    tag: '上书房风波',
    title: '上书房笔墨之争 · 皇子起冲突',
    desc: '上书房散学之际，二皇子萧景煜嫌四皇子萧景宁墨宝抢了风头，一怒之下泼脏了对方的宣纸，太傅左右为难，消息传到各宫。',
    choices: [
      { label: '柔声安抚受委屈的四皇子，赠他一方上好徽墨与点心', fx: { prestige: 6, mood: 5 }, log: '雪中送炭护佑失恃四皇子，赢得太傅与四皇子真心。', toast: '四皇子眼眶微红牢记恩情（威望提升 · 心境+50）' },
      { label: '不偏不倚罚两位皇子合写一篇《兄弟恭友赋》，大显中宫气度', fx: { prestige: 11, favor: 6, suspicion: -4 }, log: '处置上书房风波公允得体，天子赞有母仪风范。', toast: '帝后交口称赞公允大度（威望提升 · 圣宠提升）' },
      { label: '暗中推波助澜放大二皇子骄纵名声，动摇其储望', fx: { cunning: 8, ruthless: 5 }, npcHostility: { id: 'hua', delta: 8 }, log: '借上书房风波削弱竞争对手储位声望。', toast: '朝臣对二皇子微生不满（心计提升 · 狠辣提升）' }
    ]
  },
  {
    id: 'ev_palace_fire',
    tag: '突发险情',
    title: '西六宫走水 · 寒夜救火立功',
    desc: '子夜狂风大作，西六宫一处堆放冬衣的库房忽起大火，火舌蹿起丈高，宫人惊慌失措四散奔逃！',
    choices: [
      { label: '沉着命人就近拆隔断、湿棉被堵门，有条不紊稳住火势', fx: { prestige: 12, popularity: 8, military: 5 }, log: '火场临危不乱指挥扑救，立下大功获帝王嘉奖。', toast: '御前重赏你的决断胆识！（威望提升 · 民望提升 · 兵权提升）' },
      { label: '趁混乱冲入火场边缘救出受困的苏婉清与重要卷宗', fx: { health: -6, prestige: 8, cunning: 6 }, npcBond: { id: 'rom_concubine', delta: 14 }, log: '火海相救，与苏婉清结下过命交情。', toast: '过命之交情比金坚！（苏婉清羁绊提升 · 威望提升）' },
      { label: '火灭后细查起火点，发觉竟有火油残留痕迹', fx: { cunning: 10, ruthless: 4 }, log: '暗藏火油残证，知晓这是一场蓄意纵火。', toast: '握住纵火幕后线索（心计提升）' }
    ]
  },
  {
    id: 'ev_border_letter',
    tag: '边关秘信',
    title: '信鸽传书 · 边关缺药急报',
    desc: '一只脚绑红绳的雪白信鸽落在翠微宫窗台，纸卷上竟是北境伤兵急缺金疮药与御寒棉衣的密报，朝廷拨款却卡在户部迟迟未发。',
    choices: [
      { label: '慷慨拿出 120 两私房银匿名购药驰援边关！', cost: 120, fx: { military: 14, popularity: 12, prestige: 8 }, log: '匿名解囊救济北境伤兵，军心民心齐归。', toast: '北境三军感念无名义士！（兵权提升 · 民望提升 · 威望提升）' },
      { label: '将户部压款线索巧妙递至养心殿御案', fx: { favor: 9, cunning: 7, suspicion: -5 }, log: '借边关急报替圣上揪出户部蠹虫。', toast: '天子震怒彻查户部，赞你忧国忧民（圣宠提升 · 心计提升）' },
      { label: '以药材商行名义平价供药，既赚军功口碑又小赚一笔', fx: { silver: 110, military: 6, popularity: 6 }, log: '借暗庄药行救急边关，名利双收。', toast: '名利双收！（银两+110 · 兵权提升 · 民望提升）' }
    ]
  },
  {
    id: 'ev_portrait_painter',
    tag: '宫廷雅事',
    title: '御前画师进宫 · 丹青小像',
    desc: '圣上特召江南名画师入宫为各宫主位绘《群芳百美图》，画师笔下三分写实七分神韵，画卷将直呈御案品评！',
    choices: [
      { label: '换上最雅致的青衫执书立于梅下，气质独绝群芳', fx: { beauty: 8, favor: 8, talent: 4 }, log: '《梅下读书图》脱俗出尘，圣上赞不绝口。', toast: '小像高悬御书房（容貌提升 · 圣宠提升 · 才艺提升）' },
      { label: '私下赏画师 40 两润笔费并指点光影构图，美出新高度', cost: 40, fx: { beauty: 10, favor: 10, prestige: 5 }, log: '精修小像惊艳六宫，惹得群芳羡慕嫉妒。', toast: '画中仙姿艳压全场！（容貌提升 · 圣宠提升）' },
      { label: '请画师顺手替自己与皇嗣/知己合绘一幅珍藏纪念', fx: { mood: 12, prestige: 4 }, log: '丹青留影，珍藏深宫难得的温情岁月。', toast: '岁月静好（心境+120 · 威望提升）' }
    ]
  },
  {
    id: 'ev_secret_tunnel_map',
    tag: '隐秘探索',
    title: '冷宫砖缝 · 先朝工匠血图',
    desc: '你在冷宫偏院躲雨时，无意间踩松一块青砖，下面竟藏着半张泛黄羊皮纸，勾勒着御花园假山通往护城河外的隐秘水道！',
    choices: [
      { label: '小心拓印熟记于心后将原图还原，留作绝境保命底牌', fx: { cunning: 10, luck: 6 }, giveItem: ['intel_palace_map'], log: '暗记先朝密道图并获「内廷暗哨图」×1。', toast: '收获潜行利器「内廷暗哨图」×1！（心计提升）' },
      { label: '悄悄拿去给禁军统领陆沉舟核对暗哨与钥匙', fx: { military: 8, cunning: 5 }, npcBond: { id: 'lu', delta: 10 }, log: '与陆沉舟共享密道线索，彼此信任倍增。', toast: '陆沉舟大为震动（陆沉舟羁绊提升 · 兵权提升）' },
      { label: '为免惹杀身之祸，当场以火折焚毁不留片纸', fx: { suspicion: -8, mood: 5 }, log: '毁掉烫手山芋，绝不沾染谋逆嫌疑。', toast: '稳健保平安（忌惮-80 · 心境+50）' }
    ]
  },
  {
    id: 'ev_brothel_poet_night',
    tag: '风月奇谈',
    title: '醉月画舫 · 神秘才子高价悬赏下联',
    desc: '画舫花魁今夜挂出一副绝妙上联「紫禁烟深，半盏残茶藏万象」，悬赏白银百两征下联，席间文人墨客竟无人对得出！',
    choices: [
      { label: '隔帘提笔写下「红墙月冷，一局珍珑定乾坤」，满舫震动！', fx: { silver: 120, talent: 8, popularity: 8 }, log: '隔帘对绝联名动京城文坛，赢得百两彩头！', toast: '满座轰然叫绝！赢彩银 +120 两（才艺提升 · 民望提升）' },
      { label: '顺势把这副对联抄给寒门状元裴清晏赏评', fx: { talent: 5, mood: 6 }, npcBond: { id: 'rom_minister', delta: 10 }, unlockNpc: 'rom_minister', log: '以联会友，与裴清晏畅谈通宵。', toast: '裴清晏击节赞叹（裴清晏羁绊提升 · 才艺提升）' },
      { label: '趁众人围观题联，在二楼包间低价谈下一笔绸缎大单', fx: { silver: 150, cunning: 5 }, log: '不争虚名只赚实银，谈成一笔大买卖。', toast: '商道老手稳赚 +150 两（心计提升）' }
    ]
  }
];

/** 扩充版六宫风声（28 条新增，与原有 8 条合并共 36 条活态宫廷风声） */
export const EXPANDED_XUN_RUMORS: string[] = [
  '听闻翊坤宫昨夜又摔了一套前朝官窑茶盏，怕是因圣上近日冷落了些。',
  '尚膳监新进了江南鲜笋与东海大黄鱼，各宫小太监都在暗地里塞银子抢头汤。',
  '御花园假山后昨夜掉了一方绣着青竹的丝帕，不知是哪位小主私下会见了谁。',
  '前朝礼部近日频频议及后妃晋封资历，有子嗣傍身的娘娘腰杆硬了不少。',
  '城外听雨茶楼新上了江南碧螺春，连几位休沐的翰林学士都爱去那儿针砭时弊。',
  '尚衣局周姑姑连夜赶制三套鎏金大礼服，看来下场宫宴又是一场霓裳修罗场。',
  '太医院近来益母草与红花的出入账目被查得极严，张院正连发三道戒令。',
  '京城聚宝暗赌坊昨夜有人一掷千金押中豹子，顺天府的捕快在巷口转悠了好几圈。',
  '敬事房张公公换了双新缎面靴子，看来这旬又收了不少各宫孝敬银。',
  '慈宁宫佛堂连日诵经祈福，周太后夸赞了两位抄经最工整的低位小主。',
  '北境刚传来八百里加急捷报，镇北定远大将军在朝堂上的话语权愈发吃重。',
  '听说冷宫偏门那棵老枯梅今年竟反常开了满树红花，老宫人都说主大变之兆。',
  '醉月画舫新来一位善弹琵琶的江南花魁，把京城半数世家公子的魂都勾走了。',
  '内阁首辅谢崇安近日在早朝上力保清流，与军功勋贵一派唇枪舌剑互不相让。',
  '御猫雪团昨晚蹿进了养心殿御书房，把圣上刚批完的折子踩出了一排梅花印。',
  '慎刑司昨儿提审了一名私递宫外密信的杂役，各宫主位今天都格外谨言慎行。',
  '青云书院数十名寒门举子联名上书论江南漕运，引得圣上深夜召见裴清晏。',
  '鬼市灯笼暗巷近日流出几枚前朝兵符残片，不知真假，却引得各方暗探云集。',
  '延禧宫每逢月圆总传出清幽琴音，路过的宫女说听得人心头酸软。',
  '户部右侍郎顾长风近日忙着清查京城商税，各家暗庄掌柜都在连夜平账。',
  '听闻某宫新得了一盒西域玫瑰香露，擦在耳后三步之内暗香浮动、经久不散。',
  '上书房太傅林修远夸赞四皇子沉静早慧，却私下叹息其生母早逝无人照拂。',
  '西华门夜巡换防比上月严了三成，禁军统领陆沉舟亲自在城楼巡视至五更。',
  '京城南市绸缎价涨了两成，手握江南绸缎庄的东家这个月怕是要笑醒了。',
  '钦天监国师谢云鹤闭关三日后出关，只留下一句「满招损，谦受益」令满朝琢磨。',
  '听说有位高位主位私下找人仿制了翟衣纹样，这等越制之举若是传扬出去可不得了。',
  '御膳房今旬推出冰镇酸梅汤与桂花糖藕，圣上喝得痛快，连带赏了半个后宫。',
  '城郊别院昨夜灯火通明直至黎明，隐约可见靖安王府与北狄使者的暗记马车。'
];

/** 扩充版 NPC 实时动态动作（新增 20 条，共 28 条） */
export const EXPANDED_NPC_ACTIVITIES: string[] = [
  '倚栏折梅，神情若有所思',
  '轻摇团扇，与宫女低声窃语',
  '正细细核对一叠烫金礼单',
  '手执狼毫在石桌上试笔题诗',
  '俯身逗弄花丛中钻出的御猫',
  '闭目养神，袖中似藏着一封密笺',
  '借赏景之名，不动声色打量四周暗哨',
  '正接过心腹递来的温热参茶',
  '对着荷池倒影整理步摇钗环',
  '驻足廊角，似在听墙外动静',
  '低头摩挲腰间一枚旧玉佩',
  '吩咐小太监将一只锦匣送往他处',
  '手持佛珠缓步踱行，神色沉静',
  '展开一卷前朝旧图细细端详',
  '轻笑翻看坊间传进来的新戏本',
  '正与路过的管事嬷嬷寒暄几句',
  '望向养心殿方向，眉梢微蹙',
  '在竹荫下独弈一局黑白残棋',
  '慢条斯理品着刚沏好的雨前龙井',
  '神色匆匆似刚处理完一桩要事'
];

/** 高好感(>=65)与高敌意(>=55)差异化偶遇台词（千人千面、因情变调！） */
export const NPC_MOOD_LINES: Record<string, { warm: string[]; cold: string[] }> = {
  emperor: {
    warm: [
      '“（见你走近，挥退左右太监，眉眼顿时柔和下来）朕正想着去翠微宫寻你，倒巧在{sub}遇上了。手怎的这样凉？”',
      '“满宫里也就你在{sub}见着朕不急着哭诉争宠。来，陪朕多走几步，说说你今儿开心事。”'
    ],
    cold: [
      '“（目光沉沉扫过你）{pc}？{sub}并非闲逛之地，近来朝野风声杂乱，你还是回宫安分抄经为好。”'
    ]
  },
  dowager: {
    warm: [
      '“好孩子，快来哀家身旁坐！哀家刚得了一匣贡品血燕，正想着待会儿叫桂嬷嬷送去翠微宫给你补身子呢。”',
      '“在{sub}瞧见你气色红润，哀家心里就踏实。宫里若有哪个不开眼的欺负你，只管来慈宁宫说。”'
    ],
    cold: [
      '“哼，哀家老了，眼神可还没花。{pc}近来在宫里手伸得太长了些，在{sub}遇上正好提点你一句——过刚易折。”'
    ]
  },
  queen: {
    warm: [
      '“（温声拉过你的手）妹妹也在{sub}？如今六宫琐事繁杂，幸好有你这般明事理的人替本宫分担，本宫省心不少。”',
      '“{sub}风清花好，难得与妹妹偷闲半刻。回头本宫让人把今年新贡的苏绣挑两匹送去你宫里。”'
    ],
    cold: [
      '“（唇边噙着一抹冷笑）妹妹倒是好兴致，竟有闲情在{sub}抛头露面。可别忘了，这紫禁城里谁才是真正执掌凤印的中宫！”',
      '“本宫劝{pc}一句，有些不该动的心思趁早收起来，免得竹篮打水一场空。”'
    ]
  },
  hua: {
    warm: [
      '“（轻哼一声却别过脸把一盒上好胭脂塞进你手里）别误会！这颜色本宫嫌素净用不上，在{sub}撞见顺手赏你的，可比内务府那些次货强多了！”'
    ],
    cold: [
      '“真是晦气！本宫走到{sub}都能撞见你这副装腔作势的模样。怎么，又想演哪一出梨花带雨去惑圣心？”',
      '“{pc}，你给本宫竖起耳朵听好了——这六宫里敢跟翊坤宫抢风头的，从来没有好下场！”'
    ]
  },
  rom_concubine: {
    warm: [
      '“（眼睛一亮快步迎上来挽住你）姐姐！我刚替你拦下一句嚼舌根的闲话，正想在{sub}等你呢！咱们回宫喝热茶去！”',
      '“只要有姐姐在{sub}，连这深宫高墙都显得没那么冷冰冰了。”'
    ],
    cold: [
      '“……原来是{pc}。{sub}路窄，妹妹还有事要回延禧宫，就不耽误姐姐步步高升了。”'
    ]
  },
  wen: {
    warm: [
      '“（眼底藏不住柔意，不动声色递过一包温热的桂圆红枣茶）我猜你这个时辰会路过{sub}，特意温着呢。趁热喝，别叫旁人瞧见。”',
      '“小主近日气色比上月好了许多，微臣悬着的心总算放下了一半。”'
    ],
    cold: [
      '“微臣参见小主。太医院药务繁忙，若无急症，微臣先行告退。”'
    ]
  },
  lu: {
    warm: [
      '“（下意识放缓脚步挡在你身侧）{sub}风口冷，披风系紧些。方才我已清过这一带闲杂人等，你尽管安心走。”',
      '“无论白日黑夜，只要你在宫里，我的巡防路线总会绕过翠微宫外那条长廊。”'
    ],
    cold: [
      '“末将奉命巡查宫禁，请小主按规矩避让仪仗。”'
    ]
  },
  rom_prince: {
    warm: [
      '“（合扇轻敲掌心，笑意宠溺）满京城都在找本王，唯有你知道我在{sub}等你。说吧，今日想赢本王几百两，还是想共谋哪一局？”'
    ],
    cold: [
      '“小主倒是有趣，可惜本王向来只与足够聪明且守信的人做生意。”'
    ]
  },
  rom_minister: {
    warm: [
      '“（欣然拱手，眸中清光流转）方才在{sub}读到一句好诗，第一个便想念给贵人听。朝堂虽浊，幸有知音相伴。”'
    ],
    cold: [
      '“男女有别、内外有防，贵人请自重，微臣告辞。”'
    ]
  },
  rom_hostage: {
    warm: [
      '“（嘴角扬起桀骜又纵容的笑，将一枚烤得焦香的塞外酥饼塞给你）专门给你留的！在{sub}可别跟我客气，吃完了陪我聊会儿草原上的事。”'
    ],
    cold: [
      '“大周深宫的女人果然个个嘴甜心冷，别挡着我看雪。”'
    ]
  },
  rom_master: {
    warm: [
      '“（拂尘轻扫，清冷眉眼泛起罕见笑意）卦象说今日{sub}有佳客临门，贫道特意烹好了雪水清茶，等的就是你。”'
    ],
    cold: [
      '“尘缘未定，施主心火太盛，还是早些回宫静思吧。”'
    ]
  },
  rom_actor: {
    warm: [
      '“（桃花眼弯成月牙，压低声音笑）贵人来了？戏楼里刚截获两条顶绝的京城秘闻，只讲给您一个人听，不收银子，只求贵人陪惊鸿喝一盏酒。”'
    ],
    cold: [
      '“戏已散场，贵人请回吧，小人不过一介戏子，可担待不起宫里的雷霆。”'
    ]
  }
};
