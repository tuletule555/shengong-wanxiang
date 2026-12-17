import { XUN_RUMORS_POOL } from '@/data/rosters';
import type { GameState } from '@/types/game';
import { dowagerAlive } from '@/engine/worldIdentity';

const EMP_PERSONALITY_RUMORS: Record<string, string[]> = {
  emp_suspicious: [
    '养心殿昨夜灯亮到三更，听说圣上把内务府近半年的采买原档全调去亲自核对了。',
    '御前太监私下叮嘱各宫：近来圣上极厌空口告状，若无真凭实据千万别往枪口上撞。',
    '六宫都在传，前日某位主位多嘴打听前朝调令，隔天就被圣上冷了半个月。'
  ],
  emp_playboy: [
    '太液池连夜添了新画舫，听说圣上近来厌倦旧曲，谁能翻出新鲜花样便能独占风头。',
    '各宫都在悄悄托江南织造赶制新季轻纱，生怕慢了一步被新人抢了圣上眼球。',
    '敬事房小太监笑道，圣上这阵子翻牌全凭兴致，昨日还念叨着想找个有趣的人对弈行令。'
  ],
  emp_obsessive: [
    '听说圣上近来最忌后宫与外臣暗通书信，宫门验放比往常严了不止三成。',
    '御前总管悄悄透风：圣上眼里揉不得沙子，得宠之人切忌与旁人走得过近。',
    '紫禁城里风声紧得很，听说有位主位不过收了外家一盒点心，便被圣上盘问了半个时辰。'
  ],
  emp_kind: [
    '圣上昨日在朝堂嘉奖了捐银赈灾的清官，宫里风向大变，各宫主位都在比谁更宽厚贤淑。',
    '太医院说圣上念及宫人冬日辛苦，特旨给各宫加了两成炭火，满宫上下一片颂声。',
    '礼部私下议论，圣上最看重贤德与皇嗣教养，泼辣跋扈的做派如今最不讨喜。'
  ],
  emp_fierce: [
    '北境军报频传，圣上连日都在西苑校场试弓，满朝文官见了都绕着走。',
    '内廷风声肃杀：前日有妃嫔在御前啼哭诉苦，反被圣上斥了一句「毫无骨气」。',
    '兵部与镇国公府往来频繁，听说圣上近来极赏识敢言大事、有胆魄的聪明人。'
  ],
  emp_weak: [
    '太医院这几日煎药的炉火就没停过，前朝几派权臣都在暗中观望养心殿的脉案。',
    '暖阁外头守得铁桶一般，听说圣上最烦旁人借探病之名探听朝政虚实。',
    '各宫暗流涌动，不少高位主位都在悄悄笼络外朝重臣，以防朝局生变。'
  ],
  emp_ascetic: [
    '圣上连着半月宿在静室抄经读史，敬事房的绿头牌都快落了一层薄灰。',
    '听说国师昨日又进宫论道，宫里一时兴起素雅清修之风，浓妆艳抹反倒落了下乘。',
    '御书房小内侍透话：圣上如今只愿与读书明理之人清谈，献媚邀宠只会吃闭门羹。'
  ],
  emp_miser: [
    '圣上昨日拿着算盘把尚衣监骂了个狗血淋头，各宫吓得连夜把奢华摆设全收进了库房。',
    '听说谁能帮内库省下银子，比生得倾国倾城还容易得圣上青眼。',
    '内务府如今人人自危，采买单上多报二两银子都可能被御笔圈出来问责。'
  ],
  emp_literary: [
    '御花园新开了海棠诗社，听说圣上近来迷上了旧朝词选，得空便爱考校各宫文墨。',
    '尚书房传出消息，圣上亲笔题了一幅雨后荷风图，正琢磨着赏给哪位懂画的知音。',
    '六宫这几日书声琅琅，连素来不爱读书的几位小主都在连夜背诵古诗。'
  ],
  emp_capricious: [
    '昨日圣上才因一句俏皮话赏了整匣东珠，今晨又因茶凉了半分掀了案几，伴君真是如伴虎。',
    '敬事房老太监摇头叹气：圣上心思像六月天，唯独胆大稳重的主位才接得住。',
    '各宫主位这几日都绷紧了弦，生怕一不小心撞上圣上莫名其妙的雷霆之怒。'
  ],
  emp_filial: [
    '听说圣上每日下朝第一件事便是问慈宁宫起居，讨好太后几乎等同于直通御前。',
    '慈宁宫门庭若市，各宫主位争相送去亲手抄的佛经与温和药膳。',
    '御前总管笑道：谁能让太后展颜一笑，圣上回头必定厚赏不误。'
  ],
  emp_disguised: [
    '满朝都说圣上近来只顾逗鸟听曲，唯有老谋深算的阁老瞧出几分山雨欲来的意味。',
    '养心殿看似清闲，昨夜却有密探从偏门连夜入宫，不知哪家权贵的把柄又落到了案头。',
    '宫中老人私下提醒：越是笑得温吞的君王，越容不得底下人自作聪明。'
  ]
};

const SEASON_RUMORS: Record<'spring' | 'summer' | 'autumn' | 'winter', string[]> = {
  spring: [
    '春风吹绿太液池，各宫忙着裁制春衫，御花园秋千架旁日日都有人借赏花偶遇圣驾。',
    '春选余韵未消，内务府新进了一批江南明前龙井，各宫管事正为份例暗暗较劲。'
  ],
  summer: [
    '暑气蒸腾，尚冰监的硝冰成了六宫紧俏物，份例薄的低位小主只能靠井水镇瓜解暑。',
    '夏夜荷香满园，听说几位高位宠妃已在筹备乞巧节的巧艺献礼。'
  ],
  autumn: [
    '秋风起、木兰围场将启，武将出身的妃嫔个个摩拳擦掌，欲在秋狝大展身手。',
    '桂香漫过朱墙，万寿圣节将近，各宫都在暗自打听彼此准备了什么压箱底贺礼。'
  ],
  winter: [
    '大雪封宫，银丝炭与红罗炭的成色一眼便看出各宫盛衰，冷清宫苑连暖炉都烧不旺。',
    '梅林初绽红梅，雪夜吹笛折梅的戏码又在六宫悄悄流行起来。'
  ]
};

function getSeason(month: number): 'spring' | 'summer' | 'autumn' | 'winter' {
  if (month >= 3 && month <= 5) return 'spring';
  if (month >= 6 && month <= 8) return 'summer';
  if (month >= 9 && month <= 11) return 'autumn';
  return 'winter';
}

export function pickContextualXunRumor(state: GameState, rng: () => number = Math.random): string {
  const contextual: string[] = [];

  const empLines = EMP_PERSONALITY_RUMORS[state.emp.persId] ?? [];
  contextual.push(...empLines);
  contextual.push(...SEASON_RUMORS[getSeason(state.month)]);

  if (state.pregnancy.active && state.pregnancy.discovered) {
    contextual.push('翠微宫传出喜脉后，太医院与尚膳监皆绷紧了神经，各宫明贺暗妒不一而足。');
  }
  if (state.queenState.status === 'vacant') {
    contextual.push('中宫凤位空悬已久，前朝清流与外戚勋贵都在暗中串联，立后大议一触即发。');
  }
  if (state.pc.favor >= 650) {
    contextual.push(`六宫上下都在议论翠微宫「${state.pc.name}」圣眷正隆，连内务府送来的份例都比往日殷勤三分。`);
  }
  if (state.pc.suspicion >= 550) {
    contextual.push('御前近来对翠微宫的往来查得格外仔细，贴身宫人私下提醒近来万事宜低调收敛。');
  }
  if ((state.estate.auditRisk ?? 0) >= 55) {
    contextual.push('宫外传风声称顺天府与户部近日正在暗查京城几处银钱流水过大的商号，宜早作防备。');
  }
  const fierceRival = state.npcs.find((n) => n.group === 'harem' && !n.deceased && (n.hostility ?? 0) >= 650);
  if (fierceRival) {
    contextual.push(`眼线暗报：${fierceRival.name}近来在宫里频频召见心腹太监，对你翠微宫颇有怨言。`);
  }
  if (!dowagerAlive(state)) {
    contextual.push('慈宁宫长明灯依旧幽微，没有太后居中弹压，六宫争锋比先朝更添几分冷冽。');
  }

  const primaryPool = rng() < 0.75 && contextual.length ? contextual : XUN_RUMORS_POOL;
  const filtered = primaryPool.filter((line) => line !== state.xunRumor);
  const pool = filtered.length ? filtered : XUN_RUMORS_POOL;
  return pool[Math.floor(rng() * pool.length)] || state.xunRumor;
}
