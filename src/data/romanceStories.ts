import type { FxRecord, TheaterBeat } from '@/types/game';

export interface RomanceStageChoice {
  label: string;
  fx?: FxRecord;
  bondDelta?: number;
  hostilityDelta?: number;
  affairIntimate?: boolean;
  msg: string;
}

export interface RomanceStageChapter {
  stage: 1 | 2 | 3 | 4;
  title: string;
  bgKey: string;
  beats: TheaterBeat[];
  choices: RomanceStageChoice[];
}

/**
 * 9 条专属感情攻略线 × 4 阶段独立剧情章节（共 36 场多拍剧场故事）
 * 每阶段随羁绊/圣宠解锁递增，呈现完整的起承转合人物弧光
 */
export const ROMANCE_STAGE_CHAPTERS: Record<string, RomanceStageChapter[]> = {
  emperor: [
    {
      stage: 1,
      title: '御前试茶 · 帝心初探',
      bgKey: 'palace_hall',
      beats: [
        { speaker: '当朝天子 · 萧景琰', sprite: 'emperor', text: '“你泡的这盏蒙顶甘露，火候倒比御茶房稳了三分。只是这养心殿里，人人都说自己一片赤诚，朕该信你几分？”' },
        { speaker: '旁白', sprite: 'emperor', text: '他漫不经心地摩挲着玉扳指，眼神如审视前朝折子般锐利，殿内静得只听见铜漏滴水。' }
      ],
      choices: [
        { label: '“臣妾不敢求圣上轻信，只求圣上累时有一盏热茶可饮。”', fx: { favor: 5, suspicion: -5, mood: 3 }, msg: '进退有度令天子眉宇舒展（圣宠+5 · 忌惮-5）' },
        { label: '借茶汤冷暖暗喻朝堂清浊，展露锋芒', fx: { favor: 4, talent: 4, prestige: 4 }, msg: '天子眼中闪过一丝欣赏（圣宠+4 · 才艺+4 · 威望+4）' },
        { label: '故意失手微晃茶盏，娇嗔惊呼示弱', fx: { favor: 6, maskCrack: 2 }, msg: '帝王失笑替你扶稳茶托（圣宠+6）' }
      ]
    },
    {
      stage: 2,
      title: '残棋对弈 · 渐卸心防',
      bgKey: 'palace_hall',
      beats: [
        { speaker: '当朝天子 · 萧景琰', sprite: 'emperor', text: '“六宫之中，陪朕下棋的女子不少，可十个里有九个故意输棋讨好。唯独你方才那一手「断虎口」，半点没留情面。”' },
        { speaker: '当朝天子 · 萧景琰', sprite: 'emperor', text: '“（忽而低笑，倾身替你理了理滑落的鬓发）说吧，赢了朕这半目，想要什么赏赐？”' }
      ],
      choices: [
        { label: '“臣妾不要金银，只求圣上明日早朝前多睡半个时辰。”', fx: { favor: 7, suspicion: -6, mood: 4 }, msg: '一句体己话正中帝心软处（圣宠+7 · 忌惮-6）' },
        { label: '“求圣上赐臣妾一幅御笔墨宝，也好叫旁人不敢轻慢翠微宫。”', fx: { favor: 4, prestige: 8 }, msg: '天子欣然提笔赐匾，六宫皆闻其宠（威望+8 · 圣宠+4）' },
        { label: '趁机委婉为娘家与寒门说句公道话', fx: { family: 6, popularity: 4, suspicion: 3 }, msg: '天子若有所思颔首应允（势力+6 · 民望+4）' }
      ]
    },
    {
      stage: 3,
      title: '雪夜同衾 · 卸甲露心',
      bgKey: 'chamber',
      beats: [
        { speaker: '当朝天子 · 萧景琰', sprite: 'emperor', text: '“今夜外头落雪了。朝臣催朕立储，太后盯紧兵权，连枕边人都各有母族算计……唯有踏进翠微宫的门槛，朕才觉得自己不是一尊冷冰冰的泥塑龙像。”' },
        { speaker: '旁白', sprite: 'emperor', text: '他褪去明黄常服外袍，难得带着几分疲惫靠在你肩头，指节紧紧扣住你的掌心。' }
      ],
      choices: [
        { label: '反手轻覆他冰凉指尖，柔声抚平帝王眉间褶皱', fx: { favor: 9, suspicion: -8, mood: 6 }, msg: '君王长叹一声彻底卸下防备（圣宠+9 · 忌惮-8）' },
        { label: '借枕边风悄然点出政敌母族的贪墨漏洞', fx: { favor: 5, cunning: 6, prestige: 5 }, msg: '天子眼神一凛记入心中（心计+6 · 威望+5）' },
        { label: '温言试探先帝旧案与中宫格局风向', fx: { cunning: 8, favor: 3 }, msg: '你从天子只言片语间摸透了朝堂底牌（心计+8）' }
      ]
    },
    {
      stage: 4,
      title: '白首之约 · 弱水三千',
      bgKey: 'garden',
      beats: [
        { speaker: '当朝天子 · 萧景琰', sprite: 'emperor', text: '“朕曾以为，做了皇帝便注定孤家寡人。直到遇见你——若有一日江山安稳，朕愿撤去六宫繁文，只留你一人同看千秋亭的雪。”' },
        { speaker: '旁白', sprite: 'emperor', text: '他亲手将一枚随身佩戴多年的龙纹玉佩系在你腰间，目光炽烈而笃定，已达生死相许之境。' }
      ],
      choices: [
        { label: '含笑回望：“君不负妾，妾定陪圣上共守这万里山河。”', fx: { favor: 8, prestige: 8, suspicion: -10 }, msg: '情定白首！已可在详情页随时触发「白首同心 · 独宠一生」终局' },
        { label: '笑言既得圣心，不如早定中宫名分与储君之位', fx: { prestige: 12, favor: 5 }, msg: '帝王动容许诺礼部筹议大典（威望+12）' },
        { label: '将玉佩贴身收好，藏起眼底一抹深意', fx: { cunning: 6, favor: 6 }, msg: '你既握圣心，亦握退路（心计+6 · 圣宠+6）' }
      ]
    }
  ],

  wen: [
    {
      stage: 1,
      title: '御药房初诊 · 脉下藏锋',
      bgKey: 'hospital',
      beats: [
        { speaker: '太医院判 · 温叙白', sprite: 'wen', text: '“小主脉象浮滑略带寒意，近日寝殿所燃的香里，怕是被人掺了半钱冷香粉。好在发现得早，尚未伤及根本。”' },
        { speaker: '旁白', sprite: 'wen', text: '他收起丝帕，温润眉眼微抬，不动声色地将一包油纸安神草塞进你袖中。' }
      ],
      choices: [
        { label: '低声道谢，请教日常辨识寒毒与麝香的诀窍', fx: { health: 5, cunning: 4 }, bondDelta: 5, msg: '温叙白倾囊相授医理常识（羁绊+5 · 体质+5）' },
        { label: '将亲绣香囊留在药案上作为诊金回礼', fx: { mood: 5, beauty: 2 }, bondDelta: 7, msg: '温叙白微愣片刻，小心收进了药箱夹层（羁绊+7）' },
        { label: '顺势打听近日哪几宫频繁来取保胎药', fx: { cunning: 6 }, bondDelta: 3, msg: '温叙白犹豫片刻，隐晦提点了两句（心计+6 · 羁绊+3）' }
      ]
    },
    {
      stage: 2,
      title: '雨夜晒药 · 往事微澜',
      bgKey: 'hospital',
      beats: [
        { speaker: '太医院判 · 温叙白', sprite: 'wen', text: '“外头暴雨骤至，小主且在廊下躲一躲吧。我煮了一壶紫苏姜茶，去去寒气。”' },
        { speaker: '太医院判 · 温叙白', sprite: 'wen', text: '“（望着雨幕轻声叹息）温家当年若非卷入宫廷旧案，我本该在江南采药行医，何至于日日在太医院如履薄冰。”' }
      ],
      choices: [
        { label: '“若有朝一日我手握权柄，定替温家翻查当年旧卷。”', fx: { prestige: 4, mood: 4 }, bondDelta: 8, msg: '温叙白眼底泛起久违的暖意（羁绊+8）' },
        { label: '递上素帕替他拭去肩头雨水，静静陪他听雨', fx: { mood: 7, health: 3 }, bondDelta: 7, msg: '雨声潺潺，二人距离悄然拉近（羁绊+7 · 心境+7）' },
        { label: '请他秘制一瓶防身解毒丸以备不时之需', fx: { health: 6, cunning: 3 }, bondDelta: 4, msg: '温叙白连夜配好秘方交予你（体质+6 · 羁绊+4）' }
      ]
    },
    {
      stage: 3,
      title: '药庐暗夜 · 越界倾心',
      bgKey: 'hospital',
      beats: [
        { speaker: '太医院判 · 温叙白', sprite: 'wen', text: '“宫禁森严，微臣本不该有非分之想……可每回听见翠微宫传召急诊，我的手竟会抖得连药秤都握不稳。”' },
        { speaker: '旁白', sprite: 'wen', text: '药房烛火昏黄，他素来克制的指尖终究越过案几，轻轻握住了你的手腕，脉搏在指腹下急促跳动。' }
      ],
      choices: [
        { label: '任他相拥，在雨夜药香中偷得一刻温存（触发私情暗线）', fx: { mood: 10, health: 4 }, bondDelta: 10, affairIntimate: true, msg: '暗夜情动，情根深种（羁绊+10 · 须留意私情风声！）' },
        { label: '轻拍他手背约定彼此珍重，互换密信暗号', fx: { cunning: 5, mood: 6 }, bondDelta: 7, msg: '二人定下医案暗号，关键时刻可保性命（羁绊+7）' },
        { label: '向他讨教「龟息假死古方」，为未来留一条退路', fx: { cunning: 6, health: 4 }, bondDelta: 6, msg: '温叙白神色凝重却郑重点头应承（羁绊+6 · 心计+6）' }
      ]
    },
    {
      stage: 4,
      title: '杏林之诺 · 假死脱壳',
      bgKey: 'garden',
      beats: [
        { speaker: '太医院判 · 温叙白', sprite: 'wen', text: '“江南姑苏城外那座白墙黛瓦的小药庐，我已经托旧仆买下了，院里种满你喜欢的桂花与白梅。”' },
        { speaker: '太医院判 · 温叙白', sprite: 'wen', text: '“只要你点头，一丸龟息丹，一场假葬礼，从此世间再无深宫妃嫔，只有与我共度余生的意中人。”' }
      ],
      choices: [
        { label: '“好，待我了结宫中恩怨，便随你共赴江南烟雨。”', fx: { mood: 10, health: 6 }, bondDelta: 8, msg: '生死契阔！持龟息假死丸即可触发「杏林隐居 · 与太医私奔」终局' },
        { label: '“眼下还不能走，你先替我守好太医院这道关卡。”', fx: { cunning: 6, prestige: 5 }, bondDelta: 5, msg: '温叙白苦笑颔首，甘为你做最稳固的后盾（心计+6）' },
        { label: '与他在梅林下对饮一盏桂花酿，不问明日', fx: { mood: 8, beauty: 3 }, bondDelta: 6, msg: '花落肩头，偷得半生清欢（羁绊+6）' }
      ]
    }
  ],

  lu: [
    {
      stage: 1,
      title: '宫墙夜巡 · 寒甲初逢',
      bgKey: 'blackmarket',
      beats: [
        { speaker: '禁军统领 · 陆沉舟', sprite: 'lu', text: '“站住！何人夜行夹道？……原来是小主。今夜风急，冷宫那边方才似乎有黑影掠过，小主还是早些回宫为妙。”' },
        { speaker: '旁白', sprite: 'lu', text: '他按剑的手微微松开，玄铁甲胄在月光下泛着冷硬光泽，却下意识侧身替你挡住了迎面灌来的穿堂风。' }
      ],
      choices: [
        { label: '递上一盏随身暖手热茶：“陆统领守夜辛苦了。”', fx: { mood: 4, military: 3 }, bondDelta: 7, msg: '冷面统领耳根微热，郑重接过茶盏（羁绊+7 · 兵权+3）' },
        { label: '请教宫内各门换防时辰，探听夜巡规律', fx: { cunning: 5, military: 4 }, bondDelta: 4, msg: '陆沉舟虽寡言却提点了两处暗哨位置（心计+5 · 兵权+4）' },
        { label: '淡然行礼告退，留下清雅背影', fx: { prestige: 4, maskCrack: -3 }, bondDelta: 3, msg: '陆沉舟目送你安然回宫方才转身（威望+4）' }
      ]
    },
    {
      stage: 2,
      title: '校场演武 · 佩剑赠刃',
      bgKey: 'garden',
      beats: [
        { speaker: '禁军统领 · 陆沉舟', sprite: 'lu', text: '“深宫杀人不见血，但真到了刺客破帐那天，金银珠钗都救不了命。这柄鱼肠短匕削铁如泥，你贴身藏着。”' },
        { speaker: '旁白', sprite: 'lu', text: '他亲自握着你的手示范拔匕护喉的寸劲，掌心布满常年握枪留下的厚茧，温热得惊人。' }
      ],
      choices: [
        { label: '认真演练防身之术，笑称往后绝不拖陆统领后腿', fx: { health: 5, military: 6 }, bondDelta: 7, msg: '陆沉舟难得露出一抹浅笑（羁绊+7 · 兵权+6）' },
        { label: '替他包扎方才演武划破的虎口，指尖轻颤', fx: { mood: 6, beauty: 2 }, bondDelta: 8, msg: '冷峻武将骤然僵住，目光灼灼落在你脸上（羁绊+8）' },
        { label: '借机探问九门提督与镇国公的军中动向', fx: { cunning: 5, military: 5 }, bondDelta: 4, msg: '你摸清了京营与禁军的势力分野（兵权+5 · 心计+5）' }
      ]
    },
    {
      stage: 3,
      title: '密道灯影 · 铁血柔肠',
      bgKey: 'blackmarket',
      beats: [
        { speaker: '禁军统领 · 陆沉舟', sprite: 'lu', text: '“这道通往城外的先朝密道，全紫禁城只有圣上与我知道。今日我把钥匙交给你——若哪天宫里容不下你，或者你厌倦了，我拼死杀出一条血路护你走。”' },
        { speaker: '旁白', sprite: 'lu', text: '昏暗火折子映照出他坚毅的侧脸，他第一次卸下统领的克制，将你稳稳护入怀中。' }
      ],
      choices: [
        { label: '踮脚回抱住他冰冷的铠甲，在密道暗影中许下私情（触发私情暗线）', fx: { mood: 10, military: 6 }, bondDelta: 10, affairIntimate: true, msg: '铁血统领彻底为你折腰（羁绊+10 · 须谨防风声走漏！）' },
        { label: '郑重收下密道钥匙：“若真有逼宫那日，玄武门便托付给你了。”', fx: { military: 10, prestige: 5 }, bondDelta: 7, msg: '陆沉舟单膝微顿：“末将万死不辞。”（兵权+10 · 羁绊+7）' },
        { label: '叮嘱他切莫因私废公落人把柄，保重自身', fx: { cunning: 4, mood: 6 }, bondDelta: 6, msg: '陆沉舟心中一暖，更添敬重（羁绊+6）' }
      ]
    },
    {
      stage: 4,
      title: '玄武门雪 · 策马同归',
      bgKey: 'palace_hall',
      beats: [
        { speaker: '禁军统领 · 陆沉舟', sprite: 'lu', text: '“城外三十里驿站，两匹千里雪骢已经备好了干粮与路引。无论你是要踏碎金銮殿，还是要随我浪迹天涯——陆沉舟的刀，永远只为你出鞘。”' }
      ],
      choices: [
        { label: '“宫墙太高，咱们策马去看看江南塞北吧。”', fx: { mood: 10, military: 6 }, bondDelta: 8, msg: '情义已定！可随时触发「策马江湖 · 与侍卫私奔」终局' },
        { label: '“我要这紫禁城换个主人，你愿做我的开国大将军么？”', fx: { military: 12, prestige: 8 }, bondDelta: 7, msg: '陆沉舟热血沸腾，宫变倒戈已成铁板钉钉（兵权+12）' },
        { label: '替他系紧披风系带，相视一笑尽在不言中', fx: { mood: 8, health: 4 }, bondDelta: 6, msg: '此生得一知己死士，夫复何求（羁绊+6）' }
      ]
    }
  ],

  rom_concubine: [
    {
      stage: 1,
      title: '西苑焙茶 · 抱团取暖',
      bgKey: 'garden',
      beats: [
        { speaker: '柔嫔 · 苏婉清', sprite: 'rom_concubine', text: '“妹妹尝尝这盏明前龙井。昨儿华贵妃在凤仪宫指桑骂槐，我瞧妹妹忍得辛苦——这深宫里单打独斗最容易折戟，你我不如互通有无？”' }
      ],
      choices: [
        { label: '坦诚握手结盟：“姐姐所言极是，往后东西六宫风声你我共享。”', fx: { mood: 6, cunning: 4 }, bondDelta: 8, msg: '与苏婉清初结姐妹同盟（羁绊+8 · 心计+4）' },
        { label: '先送上一匣江南胭脂试探其诚意', fx: { mood: 4, beauty: 3 }, bondDelta: 6, msg: '苏婉清笑纳回赠了一份六宫主位喜好笔记（羁绊+6）' },
        { label: '悄声询问她兄长科举旧案的隐情', fx: { cunning: 6 }, bondDelta: 4, msg: '苏婉清神色微震，对你多了几分忌惮与期许（心计+6）' }
      ]
    },
    {
      stage: 2,
      title: '月下换谍 · 联手反击',
      bgKey: 'chamber',
      beats: [
        { speaker: '柔嫔 · 苏婉清', sprite: 'rom_concubine', text: '“姐姐快看我截下的这份单子！翊坤宫这个月又多报了三百斤银霜炭，偏偏克扣了咱们西苑的份例。”' },
        { speaker: '柔嫔 · 苏婉清', sprite: 'rom_concubine', text: '“单靠我一人递不进养心殿，但若由姐姐借着请安顺口点给太后，保管叫她吃个哑巴亏！”' }
      ],
      choices: [
        { label: '一拍即合，联手设局令政敌灰头土脸', fx: { prestige: 7, cunning: 6 }, bondDelta: 8, msg: '姐妹联手小试牛刀大获全胜（威望+7 · 羁绊+8）' },
        { label: '劝她先按兵不动，留作日后致命大筹码', fx: { cunning: 8, suspicion: -4 }, bondDelta: 6, msg: '苏婉清佩服你的沉稳老练（心计+8 · 羁绊+6）' },
        { label: '私下塞给她五十两体己银子补贴她宫中用度', fx: { silver: -50, mood: 8, prestige: 4 }, bondDelta: 10, msg: '雪中送炭最暖人心，苏婉清红了眼眶（羁绊+10）' }
      ]
    },
    {
      stage: 3,
      title: '雪夜吐真 · 誓雪兄冤',
      bgKey: 'chamber',
      beats: [
        { speaker: '柔嫔 · 苏婉清', sprite: 'rom_concubine', text: '“（捧着半封泛黄家书，声线微颤）当年我入宫并非贪慕虚荣，只为查清兄长江南科场舞弊冤案的幕后黑手。如今放眼六宫，我唯一敢把后背交给的人，只有姐姐。”' }
      ],
      choices: [
        { label: '执起她的手立誓：“你的仇便是我的仇，我们一起掀了那帮蛀虫。”', fx: { mood: 8, prestige: 6, cunning: 5 }, bondDelta: 10, msg: '双姝结下生死之盟，彼此彻底交付真心（羁绊+10）' },
        { label: '借前朝人脉替她暗中递交伸冤密折', fx: { popularity: 6, family: 5 }, bondDelta: 8, msg: '旧案重现转机，苏婉清视你为再生恩人（羁绊+8）' },
        { label: '替她拭去泪水，约定将来若厌倦深宫便一同远走', fx: { mood: 10 }, bondDelta: 9, msg: '深宫之中竟生出最纯粹的羁绊（羁绊+9 · 心境+10）' }
      ]
    },
    {
      stage: 4,
      title: '双姝并蒂 · 共掌凤权',
      bgKey: 'palace_hall',
      beats: [
        { speaker: '柔嫔 · 苏婉清', sprite: 'rom_concubine', text: '“从当年西苑的一盏冷茶，走到今日六宫俯首……姐姐，这紫禁城的规矩若太苛刻，不如由你我姐妹二人亲手重写！”' }
      ],
      choices: [
        { label: '“一言为定，这天下与六宫，我与你平分秋色！”', fx: { prestige: 10, cunning: 6, mood: 8 }, bondDelta: 8, msg: '双姝同心！随时可触发「双女主 · 共掌天下」专属终局' },
        { label: '相视大笑，共饮合卺般的桂花陈酿', fx: { mood: 10, talent: 4 }, bondDelta: 6, msg: '情比金坚，纵是帝王也难离间（羁绊+6）' },
        { label: '商议联手整顿六宫账册与提拔寒门秀女', fx: { popularity: 8, prestige: 6 }, bondDelta: 6, msg: '六宫气象焕然一新（民望+8 · 威望+6）' }
      ]
    }
  ],

  rom_prince: [
    {
      stage: 1,
      title: '别院棋局 · 暗庄试探',
      bgKey: 'observatory',
      beats: [
        { speaker: '靖安王 · 萧承曜', sprite: 'rom_prince', text: '“（摇扇轻笑）皇兄的后宫里竟藏着这等商道奇才？江南绸缎庄那几手暗账，连本王手下的大掌柜都赞不绝口。”' }
      ],
      choices: [
        { label: '笑接棋子：“王爷若肯让出三成京城水路，小女子便教王爷怎么翻倍生财。”', fx: { silver: 80, cunning: 5 }, bondDelta: 7, msg: '萧承曜抚掌大笑，赞你胃口与胆识俱佳（银两+80 · 羁绊+7）' },
        { label: '不动声色试探他对当朝圣上的真实态度', fx: { cunning: 6, family: 4 }, bondDelta: 5, msg: '王爷眼神骤冷一瞬又化作笑意，已将你视作同道（心计+6）' },
        { label: '谦称只是小打小闹，借机打探宗室风向', fx: { suspicion: -4, cunning: 4 }, bondDelta: 4, msg: '既保安全又探得宗室近况（忌惮-4 · 羁绊+4）' }
      ]
    },
    {
      stage: 2,
      title: '画舫密谈 · 银钱开路',
      bgKey: 'blackmarket',
      beats: [
        { speaker: '靖安王 · 萧承曜', sprite: 'rom_prince', text: '“太液池的月亮哪有城外画舫痛快？你瞧这京城繁华之下，半数钱庄与盐路都在暗中换主。跟我联手，银子与权势你要哪样？”' }
      ],
      choices: [
        { label: '“小孩子才做选择，银子与权势我全都要。”', fx: { silver: 120, family: 6 }, bondDelta: 8, msg: '王爷眼底兴味更浓，当即划出一条商路干股（银+120 · 羁绊+8）' },
        { label: '借王爷宗室名头替宫外暗庄消灾降险', fx: { cunning: 5, prestige: 5 }, bondDelta: 6, msg: '有靖安王府撑腰，外城查账风波骤缓（威望+5 · 羁绊+6）' },
        { label: '与他推杯换盏，故意留半句挑逗让他心痒难耐', fx: { beauty: 4, mood: 5 }, bondDelta: 7, msg: '风流王爷罕见地失了神（羁绊+7）' }
      ]
    },
    {
      stage: 3,
      title: '密室沙盘 · 险中偷欢',
      bgKey: 'observatory',
      beats: [
        { speaker: '靖安王 · 萧承曜', sprite: 'rom_prince', text: '“皇兄坐拥万里江山，却连你眼底的野心都看不懂，真叫本王替你可惜。这沙盘上的禁军布防图我已备齐——现在，你敢不敢赌一把大的？”' },
        { speaker: '旁白', sprite: 'rom_prince', text: '他忽然伸手扣住你的腰身将你拉至沙盘前，温热呼吸拂过耳畔，危险与致命的诱惑同时袭来。' }
      ],
      choices: [
        { label: '迎上他炽热目光，在沙盘灯影间共赴禁忌沉沦（触发私情暗线）', fx: { mood: 10, military: 6 }, bondDelta: 10, affairIntimate: true, msg: '危险而滚烫的盟约已成（羁绊+10 · 兵权+6 · 留意私情风险！）' },
        { label: '指尖点在太和殿沙盘上：“若掀棋盘，你我平分天下。”', fx: { military: 10, cunning: 6 }, bondDelta: 8, msg: '萧承曜大笑立誓共谋大计（兵权+10 · 羁绊+8）' },
        { label: '冷静抽身，要求他先交出宗室联名密约作投名状', fx: { cunning: 8, family: 6 }, bondDelta: 6, msg: '王爷愈发敬重你的铁腕手段（心计+8 · 势力+6）' }
      ]
    },
    {
      stage: 4,
      title: '掀翻棋盘 · 王图霸业',
      bgKey: 'palace_hall',
      beats: [
        { speaker: '靖安王 · 萧承曜', sprite: 'rom_prince', text: '“宗室旧部、京城商帮、城郊暗卫皆已整装待发。无论你是要我陪你共登九五，还是烧了这金丝笼双宿双飞，本王奉陪到底。”' }
      ],
      choices: [
        { label: '“今夜之后，大周史书由你我二人执笔！”', fx: { military: 10, prestige: 10 }, bondDelta: 8, msg: '霸业同心！随时可开启紫禁宫变或触发专属终局' },
        { label: '与他举杯同饮：“先拿稳眼下商脉，再图后计。”', fx: { silver: 200, family: 8 }, bondDelta: 6, msg: '私库再入巨款 200 两（羁绊+6）' },
        { label: '轻笑调侃他从前风流如今却成了裙下之臣', fx: { mood: 8, beauty: 4 }, bondDelta: 7, msg: '王爷甘之如饴俯首称臣（羁绊+7）' }
      ]
    }
  ],

  rom_minister: [
    {
      stage: 1,
      title: '青云论策 · 寒门初遇',
      bgKey: 'garden',
      beats: [
        { speaker: '寒门状元 · 裴清晏', sprite: 'rom_minister', text: '“多谢贵人匿名赠予书院的百套经史刻本。朝堂之上世家盘根错节，寒门学子若无贵人拉一把，十年寒窗也难出头。”' }
      ],
      choices: [
        { label: '与他共论江南水利与减税新策，展现经世之才', fx: { talent: 6, popularity: 5 }, bondDelta: 8, msg: '裴清晏惊为天人，引你为生平知己（才艺+6 · 民望+5 · 羁绊+8）' },
        { label: '提醒他官场险恶，切忌在漕运案上过早暴露锋芒', fx: { cunning: 5, prestige: 4 }, bondDelta: 7, msg: '裴清晏拱手深揖，铭记忠告（心计+5 · 羁绊+7）' },
        { label: '赠其一方端溪旧砚，约定常通笔墨', fx: { mood: 5, family: 4 }, bondDelta: 6, msg: '清流翰林从此多了一位深宫故人（羁绊+6）' }
      ]
    },
    {
      stage: 2,
      title: '密账惊雷 · 朝野呼应',
      bgKey: 'palace_hall',
      beats: [
        { speaker: '寒门状元 · 裴清晏', sprite: 'rom_minister', text: '“这份扬州盐运与漕运贪腐密账，我查了整整两年。可外戚把持通政司，奏折根本递不到御案前……唯有借贵人宫中之手，方能直达天听！”' }
      ],
      choices: [
        { label: '接过密账，设法巧妙呈于养心殿御案', fx: { popularity: 10, prestige: 8, cunning: 5 }, bondDelta: 9, msg: '贪官落马朝野震动，清流一派对你的声望推崇备至（民望+10 · 羁绊+9）' },
        { label: '先扣下关键一页，以此反向拿捏涉案朝臣', fx: { cunning: 9, family: 6 }, bondDelta: 5, msg: '你既帮了清流又扩充了自家筹码（心计+9 · 势力+6）' },
        { label: '叮嘱他务必先护好自身安危，莫做孤臣烈士', fx: { mood: 6, suspicion: -4 }, bondDelta: 8, msg: '刚正状元眸光一软：“有贵人牵挂，清晏不敢轻死。”（羁绊+8）' }
      ]
    },
    {
      stage: 3,
      title: '竹亭避雨 · 君子逾矩',
      bgKey: 'garden',
      beats: [
        { speaker: '寒门状元 · 裴清晏', sprite: 'rom_minister', text: '“圣贤书教我克己复礼，教我莫问宫闱之事……可每逢夜雨挑灯，案头展开的奏章字字句句，最后竟全成了你的名字。”' },
        { speaker: '旁白', sprite: 'rom_minister', text: '素来端方克制的状元郎指节攥紧青衫袖口，在寂静竹亭里颤声向你迈近半步。' }
      ],
      choices: [
        { label: '轻执他微凉衣袖，在竹雨幽香中打破礼教藩篱（触发私情暗线）', fx: { mood: 10, talent: 5 }, bondDelta: 10, affairIntimate: true, msg: '清冷君子为你破戒动情（羁绊+10 · 须防流言！）' },
        { label: '以诗寄情，约定他日助你稳控清流喉舌与垂帘大计', fx: { prestige: 8, popularity: 8 }, bondDelta: 8, msg: '清流文臣此后皆唯你马首是瞻（威望+8 · 民望+8）' },
        { label: '微笑赠他一卷手书策论，勉励他早登内阁首辅', fx: { talent: 6, family: 6 }, bondDelta: 7, msg: '裴清晏郑重珍藏，誓不负所托（羁绊+7）' }
      ]
    },
    {
      stage: 4,
      title: '清明之诺 · 执笔青史',
      bgKey: 'palace_hall',
      beats: [
        { speaker: '寒门状元 · 裴清晏', sprite: 'rom_minister', text: '“如今门生故吏遍布六部与御史台。若你欲垂帘听政、还大周一片海晏河清，清晏愿为你执笔定策；若你欲辞宫归隐，我便弃官随你耕读江南。”' }
      ],
      choices: [
        { label: '“前朝由你执笔，后宫由我掌印，咱们还天下一个盛世！”', fx: { prestige: 10, popularity: 10 }, bondDelta: 8, msg: '朝野同盟大成！随时可触发「垂帘听政」专属终局' },
        { label: '“待尘埃落定，咱们去江南办一座最自由的书院吧。”', fx: { mood: 10, talent: 6 }, bondDelta: 8, msg: '佳约已定，静待功成身退（羁绊+8）' },
        { label: '邀他一同拟定新政条陈，为膝下皇嗣铺路', fx: { family: 8, cunning: 6 }, bondDelta: 6, msg: '前朝清流全面倒向你的储位布局（势力+8）' }
      ]
    }
  ],

  rom_hostage: [
    {
      stage: 1,
      title: '暗巷烈酒 · 孤狼试锋',
      bgKey: 'blackmarket',
      beats: [
        { speaker: '北狄质子 · 赫连烬', sprite: 'rom_hostage', text: '“中原贵女连见只野猫都要惊叫，你倒是敢端着一坛马奶烧酒来找我这敌国质子？喝得下这一碗，我才认你这个朋友。”' }
      ],
      choices: [
        { label: '仰头一饮而尽，抹去唇边酒渍：“北狄的酒，倒也没比深宫的毒药烈。”', fx: { military: 6, health: 3 }, bondDelta: 9, msg: '赫连烬琥珀瞳孔骤亮，爆出一声畅快大笑（兵权+6 · 羁绊+9）' },
        { label: '以中原银针试酒一笑化解，反敬他一杯桂花酿', fx: { cunning: 5, mood: 4 }, bondDelta: 6, msg: '他欣赏你的戒心与从容（心计+5 · 羁绊+6）' },
        { label: '借酒打探北境游牧各部近年的粮草虚实', fx: { military: 5, cunning: 5 }, bondDelta: 4, msg: '一席交锋各有所得（兵权+5 · 心计+5）' }
      ]
    },
    {
      stage: 2,
      title: '城郊纵马 · 狼扣定信',
      bgKey: 'garden',
      beats: [
        { speaker: '北狄质子 · 赫连烬', sprite: 'rom_hostage', text: '“紫禁城里的轿子闷死人了！上马，我带你去城外草场跑两圈——（顺手解下腰间狼首银扣抛进你怀里）拿着，见扣如见我北狄暗部。”' }
      ],
      choices: [
        { label: '利落翻身上马与他并辔疾驰，笑声洒满原野', fx: { mood: 10, health: 5 }, bondDelta: 9, msg: '自由的长风吹散所有宫闱郁结（心境+10 · 羁绊+9）' },
        { label: '将狼纹银扣收好，约定互通边关与宫廷密报', fx: { military: 8, family: 5 }, bondDelta: 7, msg: '跨国暗棋正式落子（兵权+8 · 羁绊+7）' },
        { label: '替他包扎旧日箭伤，轻声问他何时能回草原', fx: { mood: 6, beauty: 3 }, bondDelta: 8, msg: '桀骜孤狼在你面前难得收起利爪（羁绊+8）' }
      ]
    },
    {
      stage: 3,
      title: '篝火星河 · 炙热掠夺',
      bgKey: 'blackmarket',
      beats: [
        { speaker: '北狄质子 · 赫连烬', sprite: 'rom_hostage', text: '“大周皇帝把你锁在金笼里，却不知你是能翱翔天际的雪鹰！等我重掌北狄王庭那天，我要用十万铁骑和漫天星河来娶你。”' },
        { speaker: '旁白', sprite: 'rom_hostage', text: '篝火噼啪作响，他滚烫的大掌托起你的下颌，眼底是草原烈火般毫无掩饰的占有欲。' }
      ],
      choices: [
        { label: '扯过他的狼裘衣领主动回吻，在篝火夜色中放纵沉沦（触发私情暗线）', fx: { mood: 12, military: 6 }, bondDelta: 10, affairIntimate: true, msg: '烈火焚原，孤狼彻底臣服于你（羁绊+10 · 须防风声！）' },
        { label: '笑言要他先备好「异邦盟约密印」作聘礼', fx: { military: 8, family: 8 }, bondDelta: 8, msg: '赫连烬爽快应允，已命暗使传讯塞外（兵权+8 · 势力+8）' },
        { label: '与他彻夜长谈边关互市商道，互利共赢', fx: { silver: 160, cunning: 5 }, bondDelta: 7, msg: '借北狄商路净赚 160 两银钱（银两+160 · 羁绊+7）' }
      ]
    },
    {
      stage: 4,
      title: '长河落日 · 草原王妃',
      bgKey: 'observatory',
      beats: [
        { speaker: '北狄质子 · 赫连烬', sprite: 'rom_hostage', text: '“北狄诸部已尊我为新汗，接应的铁骑就在关外三十里。你若愿随我北去，草原尊你为大妃；你若要留下来称霸中原，我的狼旗永远替你守住北境！”' }
      ],
      choices: [
        { label: '“走吧，去骑最烈的马，看最自由的星河！”', fx: { mood: 12, military: 8 }, bondDelta: 8, msg: '塞外之约已定！持异邦盟约密印可触发「大漠孤烟 · 塞外王妃」终局' },
        { label: '“待我稳坐紫禁城，你我南北通商永结盟好！”', fx: { prestige: 10, family: 10 }, bondDelta: 7, msg: '南北合盟，威震天下（威望+10 · 势力+10）' },
        { label: '再与他满饮一碗烈酒，敬不羁的岁月', fx: { mood: 8, health: 5 }, bondDelta: 6, msg: '豪气干云，快意恩仇（羁绊+6）' }
      ]
    }
  ],

  rom_master: [
    {
      stage: 1,
      title: '观星初谒 · 紫微问命',
      bgKey: 'observatory',
      beats: [
        { speaker: '钦天监国师 · 谢云鹤', sprite: 'rom_master', text: '“施主步履轻盈，眉心却隐含凤鸣破云之象。这观星台风冷露重，常人来求富贵姻缘，施主所求又是哪一桩？”' }
      ],
      choices: [
        { label: '“不求天命垂怜，只求看清迷雾，亲手改命。”', fx: { luck: 6, cunning: 4 }, bondDelta: 8, msg: '谢云鹤鹤氅轻拂，眸露赞叹：“好一个逆天改命。”（福缘+6 · 羁绊+8）' },
        { label: '请国师为翠微宫择一吉签，压制近日宫中闲话', fx: { prestige: 6, suspicion: -5 }, bondDelta: 6, msg: '国师手书平安符箓，流言顿消（威望+6 · 忌惮-5）' },
        { label: '静听国师论道星纬，洗涤深宫尘气', fx: { mood: 9, maskCrack: -6 }, bondDelta: 6, msg: '心境澄澈如镜（心境+9 · 破绽-6）' }
      ]
    },
    {
      stage: 2,
      title: '藏卷夜话 · 谶语借势',
      bgKey: 'observatory',
      beats: [
        { speaker: '钦天监国师 · 谢云鹤', sprite: 'rom_master', text: '“帝王忌讳天象，太后笃信佛道。三日后恰逢「荧惑微移」，贫道在御前奏报时只需偏转半句谶语，便足以令某个嚣张之人彻夜难眠。”' }
      ],
      choices: [
        { label: '请国师借天象美言护我，令帝后更加倚重', fx: { favor: 7, prestige: 8, luck: 5 }, bondDelta: 7, msg: '国师一言重若千钧，六宫皆惊（圣宠+7 · 威望+8）' },
        { label: '劝国师莫为我轻易涉险违背道心', fx: { mood: 8, luck: 6 }, bondDelta: 9, msg: '清冷道长微怔，素白指尖轻颤：“贫道早已入局了。”（羁绊+9）' },
        { label: '借机翻阅星宿藏卷阁中的先朝秘档', fx: { cunning: 8, talent: 4 }, bondDelta: 5, msg: '你在旧卷中查到了惊人秘辛（心计+8）' }
      ]
    },
    {
      stage: 3,
      title: '松风破戒 · 红尘一念',
      bgKey: 'observatory',
      beats: [
        { speaker: '钦天监国师 · 谢云鹤', sprite: 'rom_master', text: '“贫道修道二十八载，以为早已看淡七情六欲。可昨夜替你起卦，卦象竟显「险中生变」——那一刻我才明白，我怕的从来不是天谴，而是你出事。”' },
        { speaker: '旁白', sprite: 'rom_master', text: '漫天星辉倾泻在高台之上，一尘不染的国师缓缓摘下玉簪，俯身将额头轻抵在你眉心。' }
      ],
      choices: [
        { label: '迎着星光牵住他冰凉长指，令谪仙坠入红尘（触发私情暗线）', fx: { mood: 12, luck: 8 }, bondDelta: 10, affairIntimate: true, msg: '清冷国师为你动了凡心（羁绊+10 · 福缘+8 · 留意流言！）' },
        { label: '将亲抄佛经赠予他，约定彼此相守清欢', fx: { mood: 10, maskCrack: -8 }, bondDelta: 8, msg: '道心与真心不再相悖（心境+10 · 羁绊+8）' },
        { label: '请他算定宫中政敌命门，助你步步为营', fx: { cunning: 7, prestige: 6 }, bondDelta: 6, msg: '星盘指路，无往不利（心计+7 · 威望+6）' }
      ]
    },
    {
      stage: 4,
      title: '云游方外 · 逆天改命',
      bgKey: 'observatory',
      beats: [
        { speaker: '钦天监国师 · 谢云鹤', sprite: 'rom_master', text: '“紫微星云已散，你的命数早就不在天盘之中，而在你自己掌心。若有一日你愿抛下这红尘棋局，终南山松风明月，贫道与你共赏百年。”' }
      ],
      choices: [
        { label: '“待看尽紫禁繁华，我便随道长去寻云外青山。”', fx: { mood: 12, luck: 10 }, bondDelta: 8, msg: '方外之约已定！可随时触发专属归隐终局' },
        { label: '与他并肩观尽今夜流星雨，祈愿山河安宁', fx: { luck: 8, popularity: 6 }, bondDelta: 7, msg: '福泽绵长，万事顺遂（福缘+8 · 民望+6）' },
        { label: '请他以国师之尊为未来大典定鼎吉日', fx: { prestige: 10, favor: 5 }, bondDelta: 6, msg: '天命所归之名传遍朝野（威望+10）' }
      ]
    }
  ],

  rom_actor: [
    {
      stage: 1,
      title: '梨园后台 · 戏里乾坤',
      bgKey: 'blackmarket',
      beats: [
        { speaker: '梨园魁首 · 柳惊鸿', sprite: 'rom_actor', text: '“（执眉笔对镜勾勒眼尾朱砂，回头浅笑）哟，贵人微服溜出宫来，可别告诉我只是为了听《游园惊梦》——戏台下坐着半个京城的权贵家仆，贵人想听哪一府的八卦？”' }
      ],
      choices: [
        { label: '捧一盏花雕笑道：“戏要听，京城最辣的消息也要听。”', fx: { cunning: 6, mood: 5 }, bondDelta: 8, msg: '柳惊鸿妙语连珠爆出三条秘辛（心计+6 · 羁绊+8）' },
        { label: '请他指点易容换声与眼神戏，打磨深宫假面', fx: { beauty: 5, talent: 5, maskCrack: -8 }, bondDelta: 7, msg: '演技炉火纯青，破绽大降 -8！（羁绊+7）' },
        { label: '大方打赏五十两彩头，点一折影射政敌的新戏', fx: { silver: -50, prestige: 6, popularity: 6 }, bondDelta: 7, msg: '满堂喝彩，政敌成了京城茶余饭后笑柄（民望+6 · 羁绊+7）' }
      ]
    },
    {
      stage: 2,
      title: '水袖暗报 · 舆论翻云',
      bgKey: 'blackmarket',
      beats: [
        { speaker: '梨园魁首 · 柳惊鸿', sprite: 'rom_actor', text: '“有人出五百两买我排一出影射翠微宫的折子戏，叫我连人带银子一块轰出去了。怎么，贵人不该亲自敬我三杯？”' }
      ],
      choices: [
        { label: '欣然满斟三杯：“这份情我记下了，往后你戏班的靠山我来当。”', fx: { mood: 7, popularity: 6 }, bondDelta: 9, msg: '柳惊鸿眼波流转，笑得风华绝代（民望+6 · 羁绊+9）' },
        { label: '顺藤摸瓜问出幕后买凶之人，反排一出戏回敬', fx: { cunning: 7, prestige: 6 }, bondDelta: 7, msg: '舆论瞬间反转，政敌哑巴吃黄连（心计+7 · 威望+6）' },
        { label: '亲手替他卸去繁重戏冠，聊起京城旧年趣闻', fx: { mood: 8, beauty: 3 }, bondDelta: 8, msg: '喧嚣戏楼之后，竟有片刻极尽温柔（羁绊+8）' }
      ]
    },
    {
      stage: 3,
      title: '卸妆夜宴 · 假戏真情',
      bgKey: 'blackmarket',
      beats: [
        { speaker: '梨园魁首 · 柳惊鸿', sprite: 'rom_actor', text: '“我唱了十年戏，见过太多负心郎与薄情客，原以为这辈子绝不会把真心演进戏里……直到每次散场后，满眼都在等那顶熟悉的青布小轿。”' },
        { speaker: '旁白', sprite: 'rom_actor', text: '他褪去华丽戏服，未施粉黛的眉眼清隽动人，牵着你的手轻轻落下一吻，柔声低喃着只有两人听见的戏词。' }
      ],
      choices: [
        { label: '在满室熏香与戏服锦缎间回吻他，假戏终成真情（触发私情暗线）', fx: { mood: 12, beauty: 4 }, bondDelta: 10, affairIntimate: true, msg: '一曲定情，梨园魁首为你倾尽所有（羁绊+10 · 须防风声！）' },
        { label: '向他讨一套顶尖「梨园易容秘法」，以备金蝉脱壳', fx: { cunning: 8, suspicion: -6 }, bondDelta: 8, msg: '柳惊鸿悉心传授易容绝学（心计+8 · 忌惮-6）' },
        { label: '约定借他麾下三教九流眼线，织就全城情报网', fx: { cunning: 6, popularity: 8 }, bondDelta: 7, msg: '京城风吹草动尽入你耳（民望+8 · 羁绊+7）' }
      ]
    },
    {
      stage: 4,
      title: '戏梦江湖 · 卸妆退场',
      bgKey: 'garden',
      beats: [
        { speaker: '梨园魁首 · 柳惊鸿', sprite: 'rom_actor', text: '“贵人，戏台上的大轴唱罢总要落幕。我的江南画舫戏班已经备好新身份与路引——哪天你演够了深宫这出大戏，咱们牵手谢幕，去江南听雨看花。”' }
      ],
      choices: [
        { label: '“好，等这出深宫大戏唱到最高潮，我便随你隐姓埋名！”', fx: { mood: 12, talent: 6 }, bondDelta: 8, msg: '戏梦之约已定！随时可触发专属退隐终局' },
        { label: '“有你在戏楼坐镇舆论，这紫禁城谁也泼不了我脏水。”', fx: { popularity: 10, suspicion: -8 }, bondDelta: 7, msg: '京城口碑如虹（民望+10 · 忌惮-8）' },
        { label: '与他共唱一曲《牡丹亭》，不负韶华', fx: { talent: 8, mood: 8 }, bondDelta: 6, msg: '余音绕梁，心旷神怡（才艺+8 · 心境+8）' }
      ]
    }
  ]
};
