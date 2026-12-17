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
      { label: '“臣妾愚钝，只知守规矩、尽本分，不敢妄议前朝。”', fx: { prestige: 4, suspicion: -5, maskCrack: -4 }, npcDelta: { id: 'dowager', bond: 6 }, msg: '太后赞你安分守礼' },
      { label: '借莲心苦甘之理婉言应对，显露几分通透', fx: { cunning: 5, family: 4 }, npcDelta: { id: 'dowager', bond: 7 }, msg: '太后微微颔首，对你多了几分器重' },
      { label: '奉上亲手抄录的佛经与清茶讨喜', fx: { mood: 5, prestige: 4 }, npcDelta: { id: 'dowager', bond: 5 }, msg: '慈宁宫气氛融融，桂嬷嬷亦对你高看一眼' }
    ]
  },
  hospital_rain: {
    location: '太医院 · 药庐清谈',
    bgKey: 'hospital',
    beats: [
      { speaker: '太医院判 · 温叙白', sprite: 'wen', text: '“药房刚晾好一批当归与茯苓，气味重了些。主子此刻过来，可是近日夜里又觉心悸乏力？”' },
      { speaker: '旁白', sprite: 'wen', text: '他迅速递来一盏温热的红枣茶，案头摊着半本前朝宫廷医案，隐约写着「寒麝伤脉」四字。' }
    ],
    choices: [
      { label: '细看案头医案，向他请教辨药与日常调养之法', fx: { health: 5, cunning: 4 }, npcDelta: { id: 'wen', bond: 6 }, msg: '温叙白细致讲解药性相克之理' },
      { label: '借问诊之机留心各宫近来请脉的风声', fx: { cunning: 6 }, npcDelta: { id: 'wen', bond: 3 }, msg: '摸清了两处宫苑近来的动静' },
      { label: '在药庐静坐片刻帮忙分拣药笺，偷得半刻安宁', fx: { mood: 7, health: 3 }, npcDelta: { id: 'wen', bond: 7 }, msg: '药香沉静，烦忧稍解' }
    ]
  },
  eunuch_auction: {
    location: '内务府偏巷 · 夜间私易',
    bgKey: 'blackmarket',
    beats: [
      { speaker: '旁白', sprite: 'hua', text: '三更梆子刚响，内务府偏门后巷亮起一盏昏黄油灯。几个压低帽檐的管事太监正低声换手一批「账外流出来的旧物」。' },
      { speaker: '旁白', sprite: 'lu', text: '暗影里忽现一抹熟悉衣角——竟有他宫心腹也混在人群之中。' }
    ],
    choices: [
      { label: '不动声色隐在暗处，记下他宫心腹采买的名目', fx: { cunning: 7, prestige: 3 }, msg: '暗中记下他宫私购线索，心计大进' },
      { label: '出银 60 两买下一只无记号的旧木匣细细验看', fx: { silver: -60, luck: 5, talent: 4, cunning: 3 }, msg: '匣中竟藏着半册旧琴谱与一枚古玉坠' },
      { label: '转身撤离并匿名递条子给慎刑司管事', fx: { suspicion: -5, ruthless: 4 }, msg: '借规矩敲打内务府私易，自身干干净净' }
    ]
  },
  autumn_hunt: {
    location: '木兰围场 · 霜林秋风',
    bgKey: 'garden',
    beats: [
      { speaker: '当朝天子 · 萧景琰', sprite: 'emperor', text: '“秋风起、骏马肥！平日里六宫多居深院，今日到围场透气，不妨各自展一展意气。”' },
      { speaker: '华贵妃 · 林疏影', sprite: 'hua', text: '“（含笑挽弓）臣妾自幼随父兄习过骑射，先替圣上讨个彩头——只怕有些妹妹连弓弦都拉不开呢。”' }
    ],
    choices: [
      { label: '从容试拉轻弓射中近靶，虽非绝技却显胆气', fx: { favor: 6, prestige: 6, military: 3 }, npcDelta: { id: 'hua', hostility: 6 }, msg: '落落大方不怯场，赢得御前赞许' },
      { label: '笑着婉辞骑射，细心备好温酒与炙鹿肉尽显周全', fx: { favor: 5, mood: 5, suspicion: -4 }, msg: '以柔克刚反衬对手张扬，天子颇为受用' },
      { label: '趁众人围观射猎，留心观察禁军在围场的换防布署', fx: { military: 5, cunning: 5 }, npcDelta: { id: 'lu', bond: 6 }, msg: '看清了围场护卫轮值的几处要害' }
    ]
  },
  moon_feast: {
    location: '太液池 · 中秋水榭夜宴',
    bgKey: 'palace_hall',
    beats: [
      { speaker: '谢皇后', sprite: 'queen', text: '“今夜中秋月圆，诸位妹妹不妨以桂月为题各抒雅意，添一添席间清兴。”' },
      { speaker: '沈贵人 · 沈知微', sprite: 'hero_f9', text: '“（执团扇微抬下颌）宫宴喧嚣，唯愿佳句不负今宵月色。”' }
    ],
    choices: [
      { label: '即兴赋诗应景，借桂月寄意得体从容', fx: { talent: 5, favor: 6, prestige: 5, silver: 50 }, msg: '诗句清雅合时宜，得御前赐赏 50 两' },
      { label: '刻意留三分余地，称赞皇后操办周全、沈贵人诗才出众', fx: { prestige: 5, suspicion: -5 }, npcDelta: { id: 'queen', bond: 6 }, msg: '滴水不漏，赢得中宫与才女双重好感' },
      { label: '趁席间酒酣离席透气，与知己在桂花树下低声叙话', fx: { cunning: 5, mood: 6 }, npcDelta: { id: 'rom_concubine', bond: 6 }, msg: '避开席间暗流，又稳固了私下情谊' }
    ]
  },
  lantern_night: {
    location: '京城朱雀街 · 上元花灯夜',
    bgKey: 'submap_street',
    beats: [
      { speaker: '旁白', sprite: 'rom_actor', text: '上元之夜金吾不禁，朱雀大街火树银花、鳌山灯海照亮半城。你换上素雅常服混在游人之中，糖画与桂花元宵的甜香扑面而来。' },
      { speaker: '名伶 · 柳惊鸿', sprite: 'rom_actor', text: '“（提着一盏兔子花灯笑盈盈驻足）满城灯火千万盏，贵客难得出门透气，不如上二楼听听市井新曲？”' }
    ],
    choices: [
      { label: '随柳惊鸿登茶楼雅座猜灯谜、听民间议论', fx: { popularity: 6, mood: 7, talent: 4 }, npcDelta: { id: 'rom_actor', bond: 7 }, msg: '既享人间烟火又知民心所向' },
      { label: '沿长街细看灯市商铺物价，留心京城民生冷暖', fx: { popularity: 5, cunning: 5, luck: 3 }, msg: '摸清了京城开年市井行情' },
      { label: '趁夜色人潮低调会见外城管事，顺手核对账目', fx: { silver: 90, cunning: 4 }, msg: '趁上元灯市旺季顺手收回一笔节庆余利 90 两' }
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
      { label: '与她对饮畅谈来日筹谋，约定岁末守望相助', fx: { mood: 8, cunning: 4, family: 3 }, npcDelta: { id: 'rom_concubine', bond: 8 }, msg: '雪夜定策，同盟更为牢固' },
      { label: '命小厨房加一份羊肉暖锅，赏赐全殿宫人驱寒', fx: { silver: -35, mood: 9, prestige: 4 }, msg: '翠微宫上下暖意融融，宫人愈发归心' },
      { label: '踏雪折一枝红梅瓶供案头，静享冬夜清欢', fx: { mood: 7, beauty: 3, talent: 3 }, msg: '雪梅暗香浮动，心境与仪态皆见从容' }
    ]
  },
  court_storm: {
    location: '太和殿偏阁 · 前朝风波对质',
    bgKey: 'palace_hall',
    beats: [
      { speaker: '当朝天子 · 萧景琰', sprite: 'emperor', text: '“御史今日弹劾外戚干政，折子里竟影射到你宫中往来。朕且给你一炷香功夫，你作何解释？”' },
      { speaker: '旁白', sprite: 'emperor', text: '殿外寒风呼啸，满朝重臣候在丹墀之外，一言之差便是安危所系。' }
    ],
    choices: [
      { label: '冷静呈上清白账目与人证，条分缕析自证清白', fx: { prestige: 8, cunning: 6, suspicion: -8 }, msg: '有理有据化解弹劾，御史无言以对' },
      { label: '俯首自请谨言慎行，并捐私银 100 两助赈抚恤', fx: { silver: -100, suspicion: -12, popularity: 6, favor: 4 }, msg: '以退为进显出格局，天子疑虑大减' },
      { label: '伏地陈情自陈疏漏，恳请御前明察', fx: { favor: 5, suspicion: -4, maskCrack: 2 }, msg: '天子沉吟片刻压下奏折' }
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
    tag: '御苑趣闻',
    title: '御猫拦驾 · 雪团叼走玉扳指',
    desc: '午后御花园暖阳正浓，一只通体雪白的胖御猫忽然从花丛窜出，一口叼走了圣上随手放在石桌上的翡翠扳指，摇着尾巴钻进你裙摆旁躲藏。',
    choices: [
      { label: '轻柔顺毛哄出扳指，笑言御猫颇通人性', fx: { favor: 6, mood: 6, luck: 3 }, log: '巧哄御猫还回御物，言辞灵秀颇得圣心。', toast: '天子含笑赞你灵秀' },
      { label: '唤宫人取些小鱼干引开御猫，从容奉还玉扳指', fx: { mood: 8, favor: 4, beauty: 2 }, log: '稳妥哄回御猫并奉还扳指，举止大方。', toast: '应对从容，惹人怜爱' },
      { label: '俯身哄猫时余光留意御案旁随侍太监的神色', fx: { cunning: 6, favor: 3 }, log: '借御猫风波留心御前随侍动静，摸清几分风向。', toast: '顺带摸清了御前几分动静' }
    ]
  },
  {
    id: 'ev_crab_pastry',
    tag: '御膳风味',
    title: '御膳房新焙 · 江南蟹粉酥',
    desc: '尚膳监老御厨今日手艺大发，烤出最后两屉江南蟹粉酥，香气飘了半条宫道。偏巧你宫中与翊坤宫的取膳太监同时抵达御膳房门口。',
    choices: [
      { label: '按旧例赏 30 两茶钱给老御厨，先领一屉回宫品尝', cost: 30, fx: { mood: 9, health: 4 }, npcHostility: { id: 'hua', delta: 4 }, log: '抢先领走限量蟹粉酥，却叫翊坤宫太监扑了个空。', toast: '蟹粉酥酥香可口，翊坤宫那边微有不满' },
      { label: '大方让出一屉并附赠一壶桂花姜茶，顺言蟹性微寒', fx: { prestige: 6, cunning: 5 }, npcHostility: { id: 'hua', delta: -5 }, log: '御膳房礼让点心既显大度又滴水不漏。', toast: '旁人皆赞你知礼通透' },
      { label: '趁机向老御厨请教一道温补药膳的火候', fx: { talent: 5, health: 4, mood: 4 }, log: '学得御厨一道温补药膳方，日常调养颇为实用。', toast: '膳食调养之道又进一层' }
    ]
  },
  {
    id: 'ev_thrush_gossip',
    tag: '深宫风声',
    title: '画眉学舌 · 廊下漏出秘语',
    desc: '西六宫廊下挂着的一只画眉鸟近日忽学会一句怪话：「三更见王爷，银票藏梅瓶！」路过的小宫女面面相觑，不知是从哪宫学来的私房话。',
    choices: [
      { label: '不动声色出银 40 两托人打听画眉旧主，暗查源头', cost: 40, fx: { cunning: 8, luck: 3 }, log: '凭一只学舌画眉顺藤摸瓜，查实某宫隐秘往来。', toast: '暗中摸清了一桩宫闱隐情' },
      { label: '笑称鸟儿胡言乱语，却暗中放任流言在各宫传开', fx: { cunning: 5, ruthless: 4 }, rumorBoost: 15, log: '借画眉学舌推波助澜，搅动六宫议论。', toast: '流言悄然在各宫传开' },
      { label: '嘱咐身旁宫人莫议是非，速速离去', fx: { suspicion: -5, maskCrack: -4 }, log: '远离口舌是非，尽显端庄本色。', toast: '明哲保身，不沾是非' }
    ]
  },
  {
    id: 'ev_charcoal_swap',
    tag: '礼制暗箭',
    title: '尚衣局新衣 · 绣纹暗藏越制',
    desc: '尚衣局今晨送来新裁的宫装，青黛细检时脸色微变——袖口暗纹竟夹杂了近乎凤尾的金线缠枝，若穿去请安，极易被坐实「僭越礼制」！',
    choices: [
      { label: '封存原衣并递呈凤仪宫验看，请中宫查明尚衣局失职', fx: { prestige: 8, cunning: 5 }, npcBond: { id: 'queen', delta: 5 }, log: '及时封存越制宫装并禀明中宫，反令栽赃者无从下手。', toast: '先发制人化解僭越之祸，中宫严查尚衣局' },
      { label: '自掏 45 两请巧手绣娘连夜改绣素雅云纹，不动声色留存拆下的金线', cost: 45, fx: { cunning: 6, mood: 4, maskCrack: -4 }, log: '暗中改好衣饰并留存证物，未打草惊蛇。', toast: '妥善改衣并暗留证物，安然无虞' },
      { label: '称衣身不合尺码径直退回尚衣局，敲打经手管事', fx: { prestige: 5, ruthless: 3 }, log: '冷面退回问题宫装，尚衣局管事自此不敢怠慢。', toast: '敲山震虎，尚衣局连夜重裁奉上' }
    ]
  },
  {
    id: 'ev_silk_imitation',
    tag: '商道风云',
    title: '江南绸缎庄 · 新花样遭同行仿冒',
    desc: '城外暗庄掌柜急递密信：京城东市一家权贵暗股的绸缎铺竟仿织了你家独创的「烟雨青莲」花样，压价抢客！',
    choices: [
      { label: '另绘新颖素雅的「松鹤延年」花样，借京城茶楼雅集暗中传扬名声', fx: { talent: 5, silver: 110, popularity: 5 }, npcBond: { id: 'rom_actor', delta: 5 }, log: '另辟蹊径推出新花样，反叫仿冒商铺滞销。', toast: '新花样广受青睐，暗庄进账 110 两' },
      { label: '查出对方货源与税契漏洞，匿名递话顺天府稽查', fx: { cunning: 7, ruthless: 4, silver: 70 }, log: '借官府稽查商税令仿冒商铺停业整顿。', toast: '对手商铺遭查封，旧客尽数回流' },
      { label: '托京城商行旧交出面调停，换取对方让出两成供货份子', fx: { family: 5, silver: 80 }, estateUp: 12, log: '化敌为利扩充京城商脉，月收微增。', toast: '谈笑间化解商战，暗庄月入提升' }
    ]
  },
  {
    id: 'ev_emperor_incognito',
    tag: '帝心难测',
    title: '夜廊驻足 · 天子微行过院',
    desc: '二更刚过，宫道上忽无仪仗喧哗——天子只带随侍太监踏夜色路过翠微宫外，见你窗前灯火未熄，驻足推门问起你案头所阅何书。',
    choices: [
      { label: '不慌不忙收起杂账，奉上一盏温热的雪梨清茶', fx: { favor: 6, cunning: 4, suspicion: -5 }, log: '从容应对天子夜访，言行妥帖颇慰圣心。', toast: '应对得体，天子坐谈片刻方回养心殿' },
      { label: '坦然请圣上指点案头民生诗集，言谈落落大方', fx: { favor: 6, talent: 5, prestige: 4 }, log: '灯下论诗切中时务，天子颇为赞许。', toast: '秉烛清谈半晌，圣心大悦' },
      { label: '依礼请安后只劝圣上夜寒保重龙体，不刻意攀留', fx: { favor: 5, suspicion: -6, maskCrack: -3 }, log: '知进退、守分寸，反令天子多留几分印象。', toast: '进退合宜，帝王戒心稍减' }
    ]
  },
  {
    id: 'ev_old_song_moonlight',
    tag: '旧曲余韵',
    title: '故人旧曲 · 凤求凰残谱',
    desc: '你在藏书阁翻出一卷前朝失传的《凤求凰》变调残谱，青黛小声提醒：听老宫人说，圣上潜邸旧人从前极爱抚此曲。',
    choices: [
      { label: '练熟此曲并于月下轻弹，借旧韵引动圣上追思', fx: { favor: 8, talent: 4, suspicion: 4 }, log: '一曲旧调引得天子驻足良久，却也添了几分审视。', toast: '旧曲动人心弦，圣宠渐增却微生疑虑' },
      { label: '改其哀婉之音为清朗新调，不作他人替身', fx: { favor: 6, prestige: 6, suspicion: -5 }, log: '借古谱谱出新声，以真我风骨赢得敬重。', toast: '清朗新声别具一格，颇获赞誉' },
      { label: '将残谱妥善装裱，转赠给擅音律的沈知微结个善缘', fx: { mood: 5, cunning: 4 }, npcBond: { id: 'concubine_shen', delta: 10 }, log: '投其所好赠古谱，与沈知微化疏为亲。', toast: '沈知微视若珍宝，二人情谊渐深' }
    ]
  },
  {
    id: 'ev_rookie_provoke',
    tag: '后宫规矩',
    title: '新晋秀女失礼 · 长廊立威',
    desc: '新近入宫的一位世家小主恃宠微骄，在长廊狭路相逢时竟不肯按位分避让行礼，身旁丫鬟还低声窃语。',
    choices: [
      { label: '端肃立住宫规，命她当场重行全礼并抄录《女诫》省身', fx: { prestige: 8, ruthless: 4, mood: 3 }, log: '当众立威惩戒失礼新人，六宫知你治下严明。', toast: '规矩立得干脆利落，威望大增' },
      { label: '温和扶起她整理钗环，只轻声提醒前头正有慈宁嬷嬷巡廊', fx: { cunning: 8, prestige: 5, maskCrack: -4 }, log: '借规矩点醒新人，既未失风度又令其自惭收敛。', toast: '柔中带刚，落得贤良体面' },
      { label: '不计较失礼反而提点她宫中忌讳，化疏为亲', fx: { family: 5, popularity: 4, mood: 4 }, log: '以礼相待提点涉世未深的新人，收获一份人情。', toast: '小主羞愧致谢，此后颇敬重于你' }
    ]
  },
  {
    id: 'ev_ghost_market_box',
    tag: '鬼市奇遇',
    title: '京城鬼市 · 无名古匣私售',
    desc: '宫外眼线传来急讯：鬼市暗巷出现一只贴着旧朝火漆封条的紫檀暗匣，摊主一口价 90 两，不许当场启封、落定离手。',
    choices: [
      { label: '凭眼力断定并非凡品，出银 90 两买下带回启封', cost: 90, fx: { cunning: 5, luck: 5 }, giveItem: ['intel_rumor_pack', 'med_ginseng', 'rare_zither_score'], log: '于鬼市购得一只旧朝紫檀暗匣，启封颇有收获。', toast: '启封验看颇为惊喜，已收入行囊' },
      { label: '细看火漆印纹辨出破绽，转告相熟朝臣免其受骗', fx: { cunning: 6, family: 4, silver: 40 }, log: '识破鬼市赝品骗局，替旧交省下一笔冤枉钱。', toast: '慧眼识珠，获赠谢礼 40 两' },
      { label: '按兵不动，只派人远远记下最终买主去向', fx: { cunning: 6, suspicion: -3 }, log: '暗中追踪鬼市买家，摸清一股隐藏势力动向。', toast: '冷静观局，收获一则线索' }
    ]
  },
  {
    id: 'ev_tea_storyteller',
    tag: '采办风波',
    title: '宫外药铺 · 采办以次充好',
    desc: '内廷采办司近来传出风声：城南某家供药老铺涉嫌用陈年次品充当上等阿胶与当归，已有两处偏殿查出药效不足。',
    choices: [
      { label: '花 40 两另托可靠药行重新核验本宫药柜，换掉可疑药材', cost: 40, fx: { health: 6, cunning: 4, mood: 4 }, log: '自查药柜并及时更换陈药，保住全宫安康。', toast: '药材核验妥当，免去隐患' },
      { label: '将本宫查出的次品凭证递交太医院与内务府公办', fx: { prestige: 7, popularity: 5, cunning: 4 }, log: '实证揭发供药铺掺假，赢得六宫与太医院称赞。', toast: '涉事药铺遭革除采办资格，威望渐增' },
      { label: '按兵不动，先暗中记下是谁在采办司替这家药铺作保', fx: { cunning: 7, ruthless: 3 }, log: '顺着供药账目摸清了内务府暗中勾连的脉络。', toast: '暗中握住一条采办司线索' }
    ]
  },
  {
    id: 'ev_nurse_pastry',
    tag: '子嗣护佑',
    title: '偏殿茶点 · 乳母神色异常',
    desc: '午后送往偏殿给小皇嗣的点心碟里多了一块精致的杏仁酪，送点心的老嬷嬷眼神躲闪、急着催孩子趁热吃，被你一眼看出了异样。',
    choices: [
      { label: '当场取银针试毒并封锁偏殿严审，揪出幕后黑手', fx: { cunning: 7, prestige: 6, ruthless: 4 }, servantLoyalty: 8, log: '当场识破偏殿点心猫腻，护住皇嗣并震慑全殿。', toast: '及时识破隐患，严惩内鬼护住皇嗣平安' },
      { label: '不动声色换下点心，派心腹暗中跟着那名嬷嬷看她回哪一宫', fx: { cunning: 9, suspicion: -3 }, log: '放长线钓大鱼，摸清了他宫安插的暗线。', toast: '顺藤摸瓜查清背后牵连' },
      { label: '请太医院温叙白验明药性并依礼禀报御前', fx: { favor: 6, health: 4 }, npcBond: { id: 'wen', delta: 6 }, log: '请太医院实锤验毒，宫中随即加严了偏殿看护。', toast: '验明证物后偏殿护卫加严' }
    ]
  },
  {
    id: 'ev_imperial_exam',
    tag: '前朝暗涌',
    title: '春闱放榜 · 寒门进士困顿',
    desc: '礼部春闱放榜，几名才学出众的寒门新科进士因囊中羞涩无力打点留京盘缠，宫外书院门人辗转递来求援风声。',
    choices: [
      { label: '匿名通过书院资助 70 两盘缠，助寒门士子安心候缺', cost: 70, fx: { family: 7, popularity: 8, prestige: 5 }, npcBond: { id: 'rom_minister', delta: 7 }, log: '匿名资助寒门新科进士，在清流士林留下善名。', toast: '雪中送炭，清流士林颇感念你的义举' },
      { label: '只将几篇确有见地的策论抄本留作自读，不涉吏部任免', fx: { talent: 5, cunning: 4, suspicion: -4 }, log: '细读新科策论长见识，又避开干政嫌疑。', toast: '既增见识又守本分' },
      { label: '严词叮嘱宫外暗线切勿插手科举任免，以免触碰忌讳', fx: { suspicion: -8, mood: 4 }, log: '严守后宫不干政祖制，安稳避祸。', toast: '恪守分寸，帝王忌惮大减' }
    ]
  },
  {
    id: 'ev_herbal_formula',
    tag: '医理秘方',
    title: '古籍夹层 · 驻颜养生旧方',
    desc: '整理翠微宫旧书架时，一本虫蛀的《千金翼方》里飘出一张工笔抄录的前朝太医旧方，注明「玉容养气，冬服驱寒」。',
    choices: [
      { label: '请太医核验无碍后配制自用，并奉一份给周太后尽孝', fx: { beauty: 5, health: 6 }, npcBond: { id: 'dowager', delta: 8 }, log: '古方养气见效，奉予慈宁宫亦深得欢心。', toast: '气色明润，太后颇为欣慰' },
      { label: '交由宫外可靠药行核方炮制，贴补私库用度', fx: { silver: 120, cunning: 4 }, estateUp: 10, log: '古方经药行改良后销路颇佳，私库进账。', toast: '药方颇受京城女眷青睐，进账 120 两' },
      { label: '带去太医院与温叙白一同考证药性君臣佐使', fx: { health: 5, talent: 5 }, npcBond: { id: 'wen', delta: 8 }, log: '与温叙白细细考证古方，相谈甚契。', toast: '医理精进，与温叙白情谊更深' }
    ]
  },
  {
    id: 'ev_snow_hotpot',
    tag: '深宫烟火',
    title: '腊月飞雪 · 炭炉暖锅小聚',
    desc: '鹅毛大雪下了一整夜，青黛与小顺子用炭炉支起一只紫铜锅，切了薄薄的鲜羊肉与白菜豆腐，满殿飘起暖融融的鲜香。',
    choices: [
      { label: '邀相熟姐妹苏婉清过殿同席，围炉驱寒闲话家常', fx: { mood: 10, health: 5 }, npcBond: { id: 'rom_concubine', delta: 7 }, log: '雪夜围炉小聚，解尽深宫寒意。', toast: '暖锅驱寒，宾主尽欢' },
      { label: '赏全殿宫人同享热汤暖菜，连扫雪小太监都有份', fx: { mood: 8, prestige: 5 }, servantLoyalty: 12, log: '雪夜厚待本宫下人，翠微宫上下愈发齐心。', toast: '全殿宫人感念厚恩，忠心大增' },
      { label: '细品热汤早早歇息，养精蓄锐抵御严寒', fx: { health: 7, mood: 6 }, log: '雪夜温补静养，气血安稳。', toast: '冬夜安眠，体质与心境俱佳' }
    ]
  },
  {
    id: 'ev_secret_letter_silk',
    tag: '宫闱暗线',
    title: '贡缎夹层 · 无署名密笺',
    desc: '尚衣局送来一匹江南进贡的藕荷云锦，裁缝展开匹头时，内衬竟滑落出一张米粒小字密笺，隐约提及「户部亏空」「城南别院」。',
    choices: [
      { label: '秘而不宣，独自顺着线索留心户部账目风声', fx: { cunning: 8, family: 4 }, log: '凭贡缎密笺摸清了户部暗账的几分端倪。', toast: '暗中掌握了一则前朝隐秘线索' },
      { label: '原封不动封呈御前，表白绝不私藏外信之心', fx: { favor: 6, suspicion: -10, prestige: 5 }, log: '谨守规矩呈报密笺，御前对你疑虑大减。', toast: '忠谨赤诚，帝王忌惮大幅缓解' },
      { label: '托人探问城郊别院口风，探明此事牵扯何方', fx: { silver: 90, cunning: 5 }, npcBond: { id: 'rom_prince', delta: 5 }, log: '借密笺试探城郊别院虚实，顺势得了些许回馈。', toast: '摸清虚实并获赠礼 90 两' }
    ]
  },
  {
    id: 'ev_casino_whale',
    tag: '坊间风波',
    title: '外城赌坊 · 神秘豪客踢馆',
    desc: '宫外眼线递来急报：城外相熟的暗赌坊今夜来了名戴狼首银戒的神秘豪客，连赢数把，管事一时不知该硬扛还是礼让，特来请示。',
    choices: [
      { label: '传话管事查验骰盅与账簿、依规封顶止损，切莫生乱', fx: { silver: 90, cunning: 7, prestige: 3 }, log: '冷静遥控管事稳住外城赌坊局面，挽回损失。', toast: '处置老练，稳住外城流水并收回 90 两' },
      { label: '辨出狼首银戒或是北狄旧人，嘱管事礼请入雅间以茶代战', fx: { military: 5, cunning: 4 }, npcBond: { id: 'rom_hostage', delta: 8 }, unlockNpc: 'rom_hostage', log: '借一枚狼首银戒化干戈为玉帛，结下北狄质子人情。', toast: '化险为夷，与赫连烬结下善缘' },
      { label: '吩咐管事爽快赔付 60 两守住字号信誉，不与生客结怨', cost: 60, fx: { popularity: 7, family: 5 }, log: '外城铺面履约守信，反赢得坊间好口碑。', toast: '守住招牌信誉，外城人脉更稳' }
    ]
  },
  {
    id: 'ev_old_maid_tale',
    tag: '旧档寻踪',
    title: '藏书阁旧档 · 前朝份例残卷',
    desc: '午后整理内廷旧档时，你在书箱底层翻出一册前朝后宫考绩与份例旧账，里头详记着历代内务府克扣与查账的惯用手法。',
    choices: [
      { label: '细细抄录要点以古鉴今，熟稔六宫账目门道', fx: { cunning: 8, talent: 4 }, log: '研读前朝份例旧账，对内廷查账与理财更添心得。', toast: '熟稔宫务门道，心计与才干俱进' },
      { label: '将残卷整理齐整呈交凤仪宫归档，以示公允', fx: { prestige: 6, suspicion: -5 }, npcBond: { id: 'queen', delta: 6 }, log: '妥善归还前朝旧档，中宫赞你处事周全。', toast: '得体归档，既避嫌疑又增体面' },
      { label: '只翻看几页便原样放回，不愿招惹旧朝是非', fx: { suspicion: -4, mood: 4 }, log: '见旧档未敢轻动，安守本分。', toast: '谨言慎行，心安理得' }
    ]
  },
  {
    id: 'ev_comet_omen',
    tag: '礼制风波',
    title: '太庙祭器 · 失修蒙尘案',
    desc: '岁时大祭将近，礼部核查太庙礼器时竟发现几尊铜爵氧化失修，朝中言官借题发挥弹劾内廷疏于敬祖，各宫一时风声鹤唳。',
    choices: [
      { label: '主动捐私银 60 两添置香烛礼器，在礼部留下贤名', cost: 60, fx: { prestige: 8, suspicion: -6, luck: 4 }, log: '出银协修祭器添香，堵住言官悠悠之口。', toast: '贤德之名传开，朝野称善' },
      { label: '闭门抄经静思三日，严束本宫上下不议此事', fx: { mood: 5, maskCrack: -6, suspicion: -6 }, log: '风波之际闭门守礼，稳稳避开是非。', toast: '进退有度，破绽与忌惮俱减' },
      { label: '暗中查访经办礼器的工部书吏，留作日后筹码', fx: { cunning: 7, family: 4 }, log: '趁太庙核查案摸清了礼工两部的几处关节。', toast: '悄然握住一则前朝线索' }
    ]
  },
  {
    id: 'ev_royal_kids_quarrel',
    tag: '上书房风波',
    title: '上书房笔墨之争 · 皇子起冲突',
    desc: '上书房散学之际，两位年长皇子因一幅习字帖互不相让、泼脏了宣纸，太傅左右为难，消息很快传到各宫。',
    choices: [
      { label: '遣人送去一方上好徽墨与温言宽慰受委屈的一方', fx: { prestige: 5, mood: 5 }, log: '温和安抚受委屈的皇子，赢得太傅与皇嗣好感。', toast: '宽厚仁和，深得人心' },
      { label: '在闲谈间以「兄友弟恭」之理从容化解，不偏不倚', fx: { prestige: 8, favor: 5, suspicion: -4 }, log: '言辞公允得体，帝后皆赞有大局观。', toast: '处置公允，颇具端庄气度' },
      { label: '暗中留心此事背后的母族牵扯，记下各派动向', fx: { cunning: 7, ruthless: 3 }, log: '借上书房小隙看清了各宫围绕储位的暗流。', toast: '洞悉暗流，心计渐长' }
    ]
  },
  {
    id: 'ev_palace_fire',
    tag: '突发险情',
    title: '西六宫走水 · 寒夜救火',
    desc: '子夜狂风大作，西六宫一处堆放冬衣的库房忽起大火，火舌蹿起丈高，宫人惊慌失措四散奔逃。',
    choices: [
      { label: '沉着命本宫宫人取湿棉被阻断回廊火势并急报禁军', fx: { prestige: 10, popularity: 6, military: 4 }, log: '火场临危不乱协力控火，获御前嘉奖。', toast: '临危不乱立功，威望与口碑齐升' },
      { label: '冒烟派人接应相邻受困的苏婉清并抢出贵重箱笼', fx: { health: -5, prestige: 7, cunning: 4 }, npcBond: { id: 'rom_concubine', delta: 12 }, log: '火海相助，与苏婉清结下患难情谊。', toast: '患难见真情，与苏婉清羁绊大增' },
      { label: '火灭后留意起火库房门锁痕迹，暗查是否人为纵火', fx: { cunning: 8, ruthless: 3 }, log: '于灰烬中察觉异样，知晓此事并非单纯失火。', toast: '悄然握住纵火幕后线索' }
    ]
  },
  {
    id: 'ev_border_letter',
    tag: '边关风声',
    title: '家书夹讯 · 北境伤兵缺药',
    desc: '母家递入宫的家书中顺带提及：北境换防将士近日急缺金疮药与御寒棉衣，户部拨款却因核账迟滞尚未发下。',
    choices: [
      { label: '托母家匿名出银 100 两购药助赈，不张扬名姓', cost: 100, fx: { military: 9, popularity: 9, prestige: 6 }, log: '托母家匿名购药驰援北境伤兵，军心民望暗增。', toast: '义举传于暗处，兵权亲和与民望齐升' },
      { label: '回信嘱母家按朝廷章程据实呈报，切莫私下越界', fx: { suspicion: -6, cunning: 6, family: 4 }, log: '谨慎约束母家循章办事，既避嫌又保稳妥。', toast: '处事周密，帝王戒心稍减' },
      { label: '借外城药行渠道平价供药，既解燃眉之急又微有薄利', fx: { silver: 70, military: 4, popularity: 5 }, log: '平价调拨药材解边关之急，名利兼得。', toast: '既助边防又保薄利，进账 70 两' }
    ]
  },
  {
    id: 'ev_portrait_painter',
    tag: '宫廷雅事',
    title: '御前画师进宫 · 丹青小像',
    desc: '圣上特召江南名画师入宫为各宫主位绘《群芳小像》，画师笔法清雅，成品将呈御案品鉴。',
    choices: [
      { label: '换上素雅青衫执卷立于梅下，气质清绝不落俗套', fx: { beauty: 6, favor: 6, talent: 4 }, log: '《梅下读书图》清雅出尘，颇得圣上称许。', toast: '小像气韵清雅，容貌与圣宠俱增' },
      { label: '赏画师 40 两润笔费并细商设色构图，力求形神兼备', cost: 40, fx: { beauty: 8, favor: 7, prestige: 4 }, log: '丹青小像设色精妙，六宫皆赞神韵逼真。', toast: '画卷形神兼备，颇得赞誉' },
      { label: '请画师另绘一幅静物小品自留案头，怡情养性', fx: { mood: 9, prestige: 3 }, log: '丹青留韵，深宫添了一抹闲雅。', toast: '静享丹青雅趣，心境大畅' }
    ]
  },
  {
    id: 'ev_secret_tunnel_map',
    tag: '隐秘探索',
    title: '冷宫砖缝 · 前朝水渠旧图',
    desc: '你在冷宫偏院避雨时无意踩松一块青砖，下面竟压着半张泛黄羊皮纸，勾勒着旧年御园通往护城河外的水渠走向。',
    choices: [
      { label: '小心拓印后将原图放回原处，留作防身应急之备', fx: { cunning: 8, luck: 5 }, giveItem: ['intel_palace_map'], log: '暗记旧年宫禁水渠图并整理成「内廷暗哨图」×1。', toast: '暗中记下地形并获「内廷暗哨图」×1' },
      { label: '悄悄递给禁军统领陆沉舟核查巡防疏漏', fx: { military: 6, cunning: 4 }, npcBond: { id: 'lu', delta: 9 }, log: '向陆沉舟提示宫禁暗渠漏洞，彼此信任倍增。', toast: '陆沉舟肃然致谢，羁绊大增' },
      { label: '为免招惹杀身之祸，当即以火折焚毁不留片纸', fx: { suspicion: -7, mood: 5 }, log: '果断焚毁烫手旧图，绝不沾染谋逆嫌疑。', toast: '稳健避祸，心安无虞' }
    ]
  },
  {
    id: 'ev_brothel_poet_night',
    tag: '文坛雅趣',
    title: '京城诗社 · 坊间传抄悬赏联',
    desc: '宫外眼线带回一张京城诗社传抄的雅帖，上联「紫禁烟深，半盏残茶藏万象」已悬赏月余，坊间文士竟一时无人对出绝佳下联。',
    choices: [
      { label: '匿名拟下联「红墙月冷，一局珍珑定乾坤」托人送去，赚个雅名', fx: { silver: 60, talent: 7, popularity: 6 }, log: '匿名对出京城诗社佳联，彩银与文名暗归囊中。', toast: '下联传遍京城文坛，托人领回彩银 60 两' },
      { label: '将原帖抄录一份转赠寒门状元裴清晏赏评', fx: { talent: 5, mood: 5 }, npcBond: { id: 'rom_minister', delta: 8 }, unlockNpc: 'rom_minister', log: '以诗联结交裴清晏，引为知音。', toast: '裴清晏击节赞叹，情谊渐深' },
      { label: '一笑置之，只留心帖中透露的京城士林风气', fx: { cunning: 5, mood: 5 }, log: '不求虚名，借诗社动向摸清京城文人议论。', toast: '静观士林风向，心计与心境俱增' }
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
