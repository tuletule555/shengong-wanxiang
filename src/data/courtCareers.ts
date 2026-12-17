import type { FxRecord } from '@/types/game';

export type CourtSkill = 'talent' | 'cunning' | 'health';
export const skillName = { talent: '才艺', cunning: '心计', health: '体质' };

type Brief = [title: string, problem: string, privateAnswer: string, publicAnswer: string];
type Office = { skill: CourtSkill; letter: string; reward: FxRecord; benefit: string; briefs: Brief[] };

export const offices: Record<string, Office> = {
  清流文臣: {
    skill: 'talent', letter: '评点策论', reward: { talent: 5 }, benefit: '才艺',
    briefs: [
      ['朱卷失名', '榜尾的卷子没有署名，却留着首辅的批语。', '请主考另封重阅', '将原卷送交御史'],
      ['乡塾闭门', '官学只肯留十席，城南的孩子全落了选。', '借族学空屋授课', '上书增设寒门席'],
      ['旧书禁刻', '书坊接了禁令，学官却在私下传抄。', '请学官校去讹字', '呈两本异文请公议']
    ]
  },
  军功武勋: {
    skill: 'health', letter: '誊写操典', reward: { military: 5 }, benefit: '兵权',
    briefs: [
      ['空饷', '一营人分两营饷，老将说多的银子养着遗孤。', '另造抚恤册补缺', '呈实数，请朝廷发恤银'],
      ['雪夜换防', '边营棉袄未到，军令却催着明日动身。', '与邻营调换行装', '请主将具名缓行'],
      ['渡口失马', '三匹军马不见了，渡口却多了运伤兵的车。', '查伤兵名册销账', '请验马场余数']
    ]
  },
  钱粮御史: {
    skill: 'cunning', letter: '校算税簿', reward: { silver: 35 }, benefit: '办差银 35 两',
    briefs: [
      ['两本粮簿', '官仓记着丰收，粥棚却只剩半袋陈米。', '请仓官补足亏空', '当街开仓复秤'],
      ['盐票重号', '同一张盐票，竟在南北两处关卡都盖过印。', '封存旧印换票', '请两关当堂对票'],
      ['堤下浮银', '水退之后，堤基露出一排未烧透的砖。', '责工匠限期返修', '把样砖送到都察院']
    ]
  },
  宗室礼部: {
    skill: 'talent', letter: '考订典仪', reward: { prestige: 5 }, benefit: '威望',
    briefs: [
      ['席次之争', '两府争一张上席，连掌礼的小吏都遭了殃。', '援旧例另开一席', '请礼部重定长幼次序'],
      ['失名玉牒', '一名宗女的名字被刮去，生母还留着满月帖。', '请族老代为补录', '携帖请宗人府重勘'],
      ['赐宴余膳', '宴后余膳照例归管事，宫门外却排满了饥民。', '请管事分送粥棚', '请立散膳新例']
    ]
  },
  刑律藩镇: {
    skill: 'cunning', letter: '辨析旧案', reward: { suspicion: -4 }, benefit: '平息忌惮',
    briefs: [
      ['翻供', '狱中两份口供一字不差，连错字都在同一行。', '请原审分开重问', '请三司调卷复审'],
      ['夜禁', '巡夜人扣住一辆药车，车上的病人等不起。', '请医官具保放行', '请明定急症通行令'],
      ['失印', '案卷上少了一枚印，经手的老吏已告老还乡。', '寻旧吏核对底稿', '呈报封库验印']
    ]
  }
};

export const prospects = [
  {
    id: 'pupil_wen', name: '许照临', start: '寒门书生', age: 19, sprite: 'hero_m10', faction: '清流文臣',
    lesson: '批阅策论', steps: [
      ['县试', '试前有人送来一份押题卷，落款是县令的幕僚。', '原封退卷，另作一篇', '拿题向县令门生求教'],
      ['乡试', '同窗病倒，替他誊卷会误了自己的行期。', '借车送同窗赴试', '先赴主考的诗会'],
      ['殿试', '策问谈及灾税，正好问到举荐人的故乡。', '据实写下逃户数目', '照府里送来的数目写']
    ],
    returnLabel: '母族势力提升', returnFx: { family: 15 },
    title: '翰林院编修', perkKey: 'tutor', perkLabel: '代拟讲章 · 提升才艺、威望与皇嗣才学',
    secret: '旧年替乡绅代拟过一份讼状。'
  },
  {
    id: 'pupil_guard', name: '褚望川', start: '宫门小侍卫', age: 20, sprite: 'hero_m15', faction: '军功武勋',
    lesson: '陪练弓马', steps: [
      ['校场比武', '同队新兵伤了手，领队要他独自夺旗。', '带伤员一道归营', '只取头旗'],
      ['边关立功', '夜巡撞见走失的粮队，敌营就在山后。', '护粮队先退', '抢先递出斥候军报'],
      ['论功授职', '军报漏了两名阵亡同袍，补报就要重排功次。', '补上亡者姓名', '请主将即日保奏']
    ],
    returnLabel: '兵权提升', returnFx: { military: 12 },
    title: '骁骑校尉', perkKey: 'military', perkLabel: '引见营中故旧 · 增兵权与威望',
    secret: '曾私下放行一辆无牌药车。'
  },
  {
    id: 'pupil_abacus', name: '邵逢春', start: '粮行学徒', age: 21, sprite: 'hero_m18', faction: '钱粮御史',
    lesson: '教核仓账', steps: [
      ['入仓', '师父的秤偏了三钱，买粮的老妇还在柜前。', '重秤补足', '替师父圆场'],
      ['押运', '河冰将合，水路便宜，陆路更稳。', '护送赈粮走陆路', '替东家省下运费'],
      ['户部核账', '最后一箱账本藏着东家欠下的旧税。', '如数入册追缴', '递给东家自行补报']
    ],
    returnLabel: '现银 160 两', returnFx: { silver: 160 },
    title: '户部主事', perkKey: 'silver', perkLabel: '厘清税款 · 收回现银 180 两',
    secret: '账房里还藏着一张未经核销的运单。'
  }
] as const;
