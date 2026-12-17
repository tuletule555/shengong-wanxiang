import type { ImperialReply } from '@/engine/emperorBond';
import type { SpecialEventConfig } from '@/types/game';

/** 按皇帝性格定制御前奏对按钮文案，避免十二种帝王用同一套千篇一律的话术 */
export const EMPEROR_AUDIENCE_LABELS: Record<string, Partial<Record<ImperialReply, { label: string; tag: string }>>> = {
  emp_suspicious: {
    tea: { label: '奉清茶 · 简言回话', tag: '日常' },
    counsel: { label: '以实据析奏折 · 替圣上拆局', tag: '政务' },
    review: { label: '呈往来原档 · 逐项核清疑处（20两）', tag: '释疑' },
    remonstrate: { label: '执证直言 · 陈述不同判断', tag: '进谏' }
  },
  emp_playboy: {
    tea: { label: '斟新茶 · 说一桩宫中趣闻', tag: '日常' },
    poetry: { label: '行令对诗 · 逗圣上解闷', tag: '雅谈' },
    counsel: { label: '化繁为简 · 轻巧替圣上分忧', tag: '政务' }
  },
  emp_obsessive: {
    tea: { label: '亲手奉茶 · 静陪片刻', tag: '日常' },
    review: { label: '敞明外宫往来 · 消解猜忌（20两）', tag: '释疑' },
    poetry: { label: '灯下闲谈 · 只说彼此心事', tag: '雅谈' }
  },
  emp_kind: {
    tea: { label: '奉安神茶 · 问圣上起居', tag: '日常' },
    counsel: { label: '议赈济安民 · 替圣上分忧', tag: '政务' },
    remonstrate: { label: '以仁德进言 · 婉劝宽恕', tag: '进谏' }
  },
  emp_fierce: {
    tea: { label: '奉浓茶 · 干净利落问安', tag: '日常' },
    counsel: { label: '直陈破局奇策 · 论兵议政', tag: '政务' },
    remonstrate: { label: '犯颜直谏 · 赌圣上赏识胆识', tag: '进谏' }
  },
  emp_weak: {
    tea: { label: '奉温茶 · 不问朝事只陪坐', tag: '日常' },
    care: { label: '先询太医医嘱 · 温言伴疾', tag: '侍疾' },
    counsel: { label: '轻声献策 · 替圣上挡去掣肘', tag: '政务' }
  },
  emp_ascetic: {
    tea: { label: '奉清茗 · 静坐不扰', tag: '日常' },
    poetry: { label: '共读史卷佛理 · 淡泊清谈', tag: '雅谈' },
    remonstrate: { label: '引古论今 · 清言直谏', tag: '进谏' }
  },
  emp_miser: {
    tea: { label: '奉素茶 · 简朴问安', tag: '日常' },
    counsel: { label: '呈省费开源之策 · 帮内库节流', tag: '政务' },
    review: { label: '呈清白账册 · 证无奢靡虚耗（20两）', tag: '释疑' }
  },
  emp_literary: {
    tea: { label: '奉雨前龙井 · 陪赏御墨', tag: '日常' },
    poetry: { label: '品评诗画 · 斗胆提一字之见', tag: '雅谈' },
    remonstrate: { label: '引诗经史典 · 婉言进谏', tag: '进谏' }
  },
  emp_capricious: {
    tea: { label: '看色奉茶 · 稳住阵脚问安', tag: '日常' },
    poetry: { label: '接住圣上怪话 · 巧言逗趣', tag: '雅谈' },
    remonstrate: { label: '不卑不亢 · 迎着锋芒直言', tag: '进谏' }
  },
  emp_filial: {
    tea: { label: '奉茶问安 · 顺禀慈宁近况', tag: '日常' },
    counsel: { label: '议宗室礼制与侍奉慈宁之道', tag: '政务' },
    family: { label: '循家礼婉请 · 顾全母族情面', tag: '私请' }
  },
  emp_disguised: {
    tea: { label: '奉茶闲话 · 看破不说破', tag: '日常' },
    counsel: { label: '暗渡陈仓 · 轻点破局要害', tag: '政务' },
    review: { label: '交底暗线往来 · 表明同路之心（20两）', tag: '释疑' }
  }
};

/** 12 种皇帝性格专属条件事件：仅当本局皇帝性格匹配时才可能触发 */
export const EMPEROR_PERSONALITY_SPECIAL_EVENTS: SpecialEventConfig[] = [
  {
    id: 'ev_emp_suspicious_ledger',
    tag: '帝王心术 · 多疑',
    title: '养心殿密查旧账',
    desc: '深夜忽有御前太监传话，称圣上在查上月内务府炭火与药材的对账，连你宫里经手的份例单也一并调去了养心殿。',
    choices: [
      { label: '立刻翻出翠微宫原底单亲自呈上，连半两碎银的去向都标得清清楚楚', fx: { favor: 5, suspicion: -8, cunning: 4 }, log: '主动呈上清晰底账，反得猜忌天子赞一句「行事干净」。', toast: '以明账破疑心（圣宠提升，忌惮大降）' },
      { label: '花 40 两托敬事房熟人先打听是谁在背后递话', cost: 40, fx: { cunning: 5, suspicion: 3 }, log: '暗查御前风向，摸清了有人借对账试探的底细。', toast: '查得风声但留了些许痕迹（-40两，心计提升）' },
      { label: '闭门不出静候核查，绝不画蛇添足', fx: { mood: 3, suspicion: -3 }, log: '沉住气任由内廷核查，倒叫圣上觉得你坦荡无私。', toast: '以静制动（忌惮小降，心境提升）' }
    ]
  },
  {
    id: 'ev_emp_playboy_lantern',
    tag: '御苑风月 · 风流',
    title: '画舫夜游突兴起',
    desc: '圣上忽发雅兴，命太液池连夜点起百盏荷花灯，邀几位有眼缘的嫔妃同乘画舫听曲，席间正缺个能接住话头的人。',
    choices: [
      { label: '换一身鲜亮衣裙登舫，即兴改两句江南小调博圣上开怀', fx: { favor: 7, beauty: 4, talent: 3 }, log: '太液池画舫即兴翻新曲，风流天子大喜过望，当夜留宿翠微宫。', toast: '画舫惊鸿（圣宠大涨，容貌与才艺提升）' },
      { label: '趁圣上兴致正浓，笑着设一局投壶彩头带动全场气氛', fx: { favor: 5, prestige: 4, popularity: 3 }, log: '巧设投壶彩头令满舫尽欢，圣上夸你最会解闷。', toast: '满舫尽欢（圣宠与威望提升）' },
      { label: '借口夜风寒凉辞席回宫，免得卷入妃嫔争宠口舌', fx: { health: 4, mood: 4, favor: -2 }, log: '婉拒画舫夜游，保了清静却略失圣上兴致。', toast: '避开风头（体质与心境提升，圣宠略降）' }
    ]
  },
  {
    id: 'ev_emp_obsessive_jade',
    tag: '深宫锁月 · 偏执',
    title: '御赐锁心步摇',
    desc: '圣上亲派大总管送来一支极贵重的赤金嵌红宝步摇，话里话外叮嘱你往后去哪里都须戴着，叫各宫一眼便知你是他的人。',
    choices: [
      { label: '欣然簪上并亲手回赠一枚绣着他私印纹样的香囊，大方回应他的占有欲', fx: { favor: 8, suspicion: -6, mood: 2 }, log: '以亲绣香囊回礼，偏执天子眸色骤暖，圣宠稳步攀升。', toast: '寸心相印（圣宠大涨，忌惮下降）' },
      { label: '收下步摇谢恩，却托辞太贵重只敢在伴驾时佩戴，替自己留三分余地', fx: { favor: 3, cunning: 4, prestige: 3 }, log: '进退有度接下恩赏，既安抚帝心又未引六宫群起而攻。', toast: '进退得宜（圣宠与心计提升）' },
      { label: '婉言推辞称位分低微不敢僭越，原封退回内务府', fx: { favor: -6, suspicion: 8, mood: -3 }, log: '退回御赐步摇彻底惹怒偏执天子，殿内寒意逼人。', toast: '逆鳞遭触（圣宠下降，忌惮大增）' }
    ]
  },
  {
    id: 'ev_emp_kind_relief',
    tag: '仁君佳话 · 宽厚',
    title: '城外施粥遇圣驾',
    desc: '今春城外流民渐多，宽厚天子素来忧心民瘼，内廷正传宫中若有主位愿捐出私银设粥棚，圣上定会记上一笔贤德。',
    choices: [
      { label: '捐出 60 两私银托人以皇家名义施粥，绝不张扬自己名号', cost: 60, fx: { favor: 6, prestige: 7, popularity: 8, suspicion: -5 }, log: '匿名捐银替圣上积福，宽厚天子闻讯大为动容，亲颁贤德嘉奖。', toast: '贤名远播（-60两，圣宠、威望、民望齐升）' },
      { label: '整理宫中闲置旧衣冬被捐出，花小钱办实事', fx: { favor: 3, prestige: 4, popularity: 4 }, log: '捐出闲置棉衣冬被，博得宽厚天子一句「体恤下情」。', toast: '仁心见赞（圣宠与民望提升）' },
      { label: '只口头在御前附和几句哀叹，银子一文不出', fx: { cunning: 2, favor: -1 }, log: '保全私库未动分毫，却也错过了在仁君面前赚贤名的良机。', toast: '明哲保身（心计微升）' }
    ]
  },
  {
    id: 'ev_emp_fierce_hunt',
    tag: '铁血校场 · 暴烈',
    title: '御苑试箭惊四座',
    desc: '圣上因边报焦灼，午后在西苑校场连拉三石强弓泄愤，随行文官与妃嫔吓得大气不敢出，圣上却忽然点名问你这箭射得如何。',
    choices: [
      { label: '迎着锋芒直言箭势虽猛却略偏半寸，顺势递上新拭好的护指请圣上再试一箭', fx: { favor: 7, prestige: 6, military: 5 }, log: '西苑校场敢言敢担，铁血天子大笑称赞「不愧有胆色」。', toast: '胆识折服龙颜（圣宠、威望、兵权齐升）' },
      { label: '亲自上马跑了半圈助兴，飒爽英姿颇合雄主心意', fx: { favor: 5, health: 4, beauty: 3 }, log: '校场策马助兴，英武天子龙颜大悦。', toast: '飒爽合意（圣宠与体质提升）' },
      { label: '低眉顺眼连呼陛下神威，大气也不敢喘', fx: { favor: -2, mood: -2 }, log: '唯唯诺诺反叫暴烈君王觉得扫兴。', toast: '略失帝心（圣宠微降）' }
    ]
  },
  {
    id: 'ev_emp_weak_medicine',
    tag: '暖阁药香 · 病弱',
    title: '权臣截药暗试探',
    desc: '听说圣上近来咳疾反复，太医院本该送往养心殿的上等雪蛤竟被内阁某位老臣的门生以「复核药性」为由扣了半日。',
    choices: [
      { label: '悄悄把自家私藏的一份上好川贝冰糖炖好送去，只字不提权臣阻拦之事', fx: { favor: 7, suspicion: -6, mood: 4 }, log: '雪中送炭却顾全天子颜面，病弱君王动容铭记。', toast: '润物无声（圣宠大涨，忌惮下降）' },
      { label: '借慈宁宫或清流御史的口风悄悄敲打太医院，把雪蛤追了回来', fx: { favor: 4, cunning: 6, prestige: 5 }, log: '暗中替圣上撑腰追回御药，手段老辣不留话柄。', toast: '暗助龙体（心计与威望大涨）' },
      { label: '趁机把此事写成密折记入暗档，留待日后朝局翻盘用', fx: { cunning: 5, ruthless: 4 }, log: '冷静收下权臣僭越的实据，暗自布局。', toast: '暗攒筹码（心计与狠辣提升）' }
    ]
  },
  {
    id: 'ev_emp_ascetic_sutra',
    tag: '静室禅机 · 禁欲',
    title: '寒山孤本佛经',
    desc: '内廷书库整理出一部残缺的唐人写经，清冷禁欲的圣上亲自在静室校勘，连三日未翻六宫绿头牌。',
    choices: [
      { label: '静心抄录三页补阙文字托内侍呈上，附言不求召见只愿共赏墨韵', fx: { favor: 7, talent: 6, mood: 5, suspicion: -4 }, log: '一手清隽小楷与不争不抢的风骨，竟令清冷天子主动步入翠微宫。', toast: '清骨动帝心（圣宠、才艺与心境齐升）' },
      { label: '备一炉清淡鹅梨帐中香送至书斋门外，放下即走绝不纠缠', fx: { favor: 4, mood: 3 }, log: '懂分寸不打扰，反倒在禁欲天子心里留了印象。', toast: '知趣留香（圣宠提升）' },
      { label: '刻意浓妆艳抹守在静室必经长廊，想借机偶遇', fx: { favor: -4, suspicion: 4 }, log: '脂粉气太重惊扰圣上清修，反遭冷眼。', toast: '适得其反（圣宠下降，忌惮微升）' }
    ]
  },
  {
    id: 'ev_emp_miser_audit',
    tag: '内库算盘 · 抠门',
    title: '六宫裁冗省银策',
    desc: '圣上看着内务府呈上来的夏季冰鉴花销气得直拍桌子，下令各宫主位皆须交一份「省银条陈」，谁的法子最实在便有重赏。',
    choices: [
      { label: '细算采冰、运冰与损耗三笔账，提出「宫苑合窖共用」之法，立省四成开支', fx: { favor: 8, cunning: 5, silver: 80, prestige: 4 }, log: '省银条陈深合务实天子心意，圣上大喜之下竟破例赏银八十两！', toast: '圣心大悦赏银（圣宠大涨，银两+80）' },
      { label: '带头裁减翠微宫两成摆设用度，以身作则博个俭朴名声', fx: { favor: 4, prestige: 4, suspicion: -4 }, log: '以俭朴表率赢得圣上嘉许。', toast: '俭德受赞（圣宠与威望提升）' },
      { label: '敷衍写几句节俭空话交差，免得真砍到自己份例', fx: { mood: 2, favor: -2 }, log: '敷衍条陈未能过关，圣上冷哼一声搁在一旁。', toast: '敷衍遭冷（圣宠略降）' }
    ]
  },
  {
    id: 'ev_emp_literary_poem',
    tag: '御苑诗兴 · 文青',
    title: '残荷听雨觅知音',
    desc: '秋雨初歇，风雅天子独坐澄瑞亭看残荷听雨，兴起写下上阕却迟迟难续下阕，命内侍传话六宫：谁能续得合他心意，便赐御墨一幅。',
    choices: [
      { label: '不写凄苦哀怨，反以「留得枯荷听雨声」的旷达意境续完下阕', fx: { favor: 8, talent: 7, prestige: 5 }, log: '一阕旷达词深得风雅天子青眼，御赐端砚并亲临翠微宫品茗。', toast: '一词惊艳御前（圣宠、才艺大涨）' },
      { label: '虽不擅词律，却亲手画一幅水墨残荷小品相配，以画代诗', fx: { favor: 5, beauty: 3, talent: 4 }, log: '以画和诗别具匠心，博得圣上连声称妙。', toast: '画意合心（圣宠与才艺提升）' },
      { label: '花 30 两悄悄请翰林旧友代笔润色再呈上', cost: 30, fx: { favor: 3, cunning: 4, suspicion: 3 }, log: '借人代笔虽得嘉奖，心里却始终悬着露馅的念头。', toast: '借墨过关（-30两，圣宠微升，忌惮略增）' }
    ]
  },
  {
    id: 'ev_emp_capricious_feast',
    tag: '晴雨难测 · 无常',
    title: '子夜突传御膳令',
    desc: '三更天刚过，喜怒无常的圣上忽然传旨要吃江南桂花糖藕，御膳房急得团团转，偏偏你的翠微宫小厨房今夜还温着半锅甜藕。',
    choices: [
      { label: '亲手切片淋桂花蜜，端去养心殿笑道：「陛下这顿宵夜，臣妾替御膳房救场，回头得记臣妾一功」', fx: { favor: 8, luck: 5, mood: 4 }, log: '子夜救场还不忘俏皮讨赏，反倒把喜怒无常的君王逗得龙颜大悦。', toast: '险中搏大宠（圣宠大涨，福缘提升）' },
      { label: '命青黛送去即可，自己不去御前触这阵莫名其妙的霉头', fx: { favor: 3, suspicion: -3, health: 3 }, log: '稳妥递上糖藕却不争功，圣上吃得舒心，顺手记了你一份好。', toast: '稳中取巧（圣宠微升，忌惮下降）' },
      { label: '装作已歇下闭门不理，谁爱去伺候这怪脾气谁去', fx: { mood: 5, favor: -3 }, log: '一觉睡到天亮，虽痛快却被御前记了一笔怠慢。', toast: '图个清静（心境提升，圣宠微降）' }
    ]
  },
  {
    id: 'ev_emp_filial_longevity',
    tag: '慈宁孝道 · 孝顺',
    title: '代帝祈福慈宁香',
    desc: '太后偶感风寒，圣上因前朝急务脱不开身，听说正打算选一位妥帖妃嫔替自己去慈宁佛堂燃一炷长寿安康香。',
    choices: [
      { label: '主动请缨前往慈宁宫侍奉汤药并手抄《药师经》，事毕将太后起居细细禀明圣上', fx: { favor: 7, prestige: 6, mood: 3 }, npcBond: { id: 'dowager', delta: 45 }, log: '替天子尽孝深得帝后两宫欢心，太后更是拉着你的手夸个不停。', toast: '帝太后双双垂青（圣宠与太后好感齐升）' },
      { label: '花 40 两购置上等老山檀香送往慈宁宫，礼数周全不越矩', cost: 40, fx: { favor: 3, prestige: 3 }, npcBond: { id: 'dowager', delta: 25 }, log: '礼数到位赢得慈宁宫一句赞誉。', toast: '礼数周全（-40两，圣宠与太后好感微升）' },
      { label: '推说近来身子亦欠安，不便过病气给太后', fx: { health: 3, favor: -2 }, log: '避开侍疾苦差，圣上虽未责怪，心里却淡了半分。', toast: '避开烦务（体质微升，圣宠微降）' }
    ]
  },
  {
    id: 'ev_emp_disguised_chess',
    tag: '暗棋藏锋 · 腹黑',
    title: '闲亭残局藏玄机',
    desc: '圣上邀你在湖心亭下闲棋，看似随手落子闲聊家常，却在提到某位手握盐运的勋贵时，似笑非笑地问你觉得这颗白子该弃还是该留。',
    choices: [
      { label: '只谈棋局不涉朝臣，笑答「外势已成时，留着这颗废子反倒能诱敌深入」', fx: { favor: 8, cunning: 7, suspicion: -5 }, log: '以棋喻政却半句不越界，腹黑天子眸光微亮，视为可交心的明白人。', toast: '棋逢对手（圣宠与心计大涨，忌惮下降）' },
      { label: '装作看不懂深意，只认真把眼前这盘棋下完', fx: { favor: 3, suspicion: -4, talent: 3 }, log: '守拙藏锋不露痕迹，圣上笑称你是个难得的安分人。', toast: '大智若愚（忌惮下降，圣宠微升）' },
      { label: '急于献策直指那位勋贵贪墨盐税，劝圣上速速拿人', fx: { favor: -4, suspicion: 7, cunning: 2 }, log: '话说得太满太露，腹黑天子笑意不减，眼底却已起了戒心。', toast: '锋芒太露（圣宠下降，忌惮上升）' }
    ]
  }
];

/** 扩展条件事件：覆盖太后、后宫嫔妃、前朝朝臣、攻略对象、宫人侍卫、季节与流言局势 */
export const EXTENDED_CONDITIONAL_EVENTS: SpecialEventConfig[] = [
  {
    id: 'ev_dowager_iron_test',
    tag: '慈宁权衡 · 铁腕太后',
    title: '太后借茶试锋芒',
    desc: '慈宁宫请安后，周太后独独留你喝了一盏浓茶，忽然问起「若后宫有人仗着母族军功不把中宫放眼里，该当如何」。',
    choices: [
      { label: '不卑不亢答「先明宫规再断羽翼，既全皇室体面，也不寒边将之心」', fx: { prestige: 6, cunning: 6 }, npcBond: { id: 'dowager', delta: 50 }, log: '慈宁宫一番对答老辣周全，深得铁腕太后赏识。', toast: '太后青眼相加（威望与心计提升，太后好感+50）' },
      { label: '顺着太后话风猛批外戚骄纵，表态愿替慈宁宫冲锋陷阵', fx: { ruthless: 5, suspicion: 4 }, npcBond: { id: 'dowager', delta: 25 }, npcHostility: { id: 'hua', delta: 40 }, log: '虽讨得太后一笑，却也隐隐惹恼了翊坤宫一派。', toast: '表忠险棋（太后好感+25，华贵妃敌意上升）' },
      { label: '低眉垂目称自己位分尚浅，不敢妄议高位主位是非', fx: { mood: 3, suspicion: -3 }, npcBond: { id: 'dowager', delta: 10 }, log: '谨守本分未落把柄，太后淡淡挥手让你退下。', toast: '谨言慎行（忌惮微降）' }
    ]
  },
  {
    id: 'ev_queen_chess_invite',
    tag: '凤仪暗棋 · 谢皇后',
    title: '凤仪宫夜审账目',
    desc: '谢皇后忽然派贴身姑姑请你去凤仪宫「帮忙核对中秋宫宴礼单」，桌角却悄悄压着一页翊坤宫克扣份例的账脚。',
    choices: [
      { label: '装作只看见礼单错漏，却在告退前轻声提点皇后「西六宫炭火单也该顺道一并核了」', fx: { cunning: 6, prestige: 5 }, npcBond: { id: 'queen', delta: 45 }, log: '替谢皇后递了一把隐蔽的刀，中宫对你刮目相看。', toast: '获中宫默契（心计与威望提升，皇后好感+45）' },
      { label: '把那页账脚暗暗记下，回头转告给翊坤宫换一个人情', fx: { cunning: 5, silver: 60 }, npcBond: { id: 'hua', delta: 40 }, npcHostility: { id: 'queen', delta: 60 }, log: '暗中向翊坤宫卖了个人情，换来一笔厚礼却也埋下中宫之恨。', toast: '两头押注（+60两，华贵妃好感+40，皇后敌意上升）' },
      { label: '老老实实核完礼单便行礼告退，装作什么也没看见', fx: { suspicion: -3, mood: 3 }, npcBond: { id: 'queen', delta: 15 }, log: '不掺和帝后与贵妃之争，落得一身清净。', toast: '独善其身（忌惮小降）' }
    ]
  },
  {
    id: 'ev_hua_silk_clash',
    tag: '翊坤锋芒 · 林疏影',
    title: '御花园撞衫风波',
    desc: '御花园赏花途中，华贵妃林疏影见你身上那匹新裁的烟霞蜀锦竟与她昨日才赏下的衣料同色，当即挑眉冷笑：「倒不知翠微宫如今也能与本宫平起平坐了。」',
    choices: [
      { label: '含笑行礼称「正是仰慕贵妃娘娘风姿才学了一二分，不想东施效颦叫娘娘见笑了」', fx: { cunning: 5, prestige: 4, mood: 2 }, npcBond: { id: 'hua', delta: 30 }, npcHostility: { id: 'hua', delta: -35 }, log: '一句软中带巧的捧杀顺了华贵妃的毛，反而化干戈为玉帛。', toast: '四两拨千斤（华贵妃敌意下降，心计提升）' },
      { label: '不卑不亢道「这匹锦缎乃是内务府按份例所发，若娘娘不喜，臣妾回去便拆了改做靠枕」', fx: { prestige: 6, ruthless: 4 }, npcHostility: { id: 'hua', delta: 45 }, log: '寸步不让顶回翊坤宫，各宫低位私下暗暗佩服你的骨气。', toast: '硬刚立威（威望大涨，华贵妃敌意上升）' },
      { label: '顺手把腰间一枚精巧玉坠解下赔礼，笑请娘娘息怒', fx: { silver: -35, popularity: 3 }, npcHostility: { id: 'hua', delta: -20 }, log: '破财消灾息了眼前口角。', toast: '破财消灾（-35两，敌意缓和）' }
    ]
  },
  {
    id: 'ev_su_wanqing_secret',
    tag: '盟友密报 · 苏婉清',
    title: '玉兰树下递暗笺',
    desc: '苏婉清借送桂花糕之名来访，趁宫人退下时从食盒夹层摸出一张字条——上头记着下月御膳房要换总管的绝密风声。',
    choices: [
      { label: '收下密报并回赠她一盒自己备好的安神药枕，约定彼此互为耳目', fx: { cunning: 6, luck: 4 }, npcBond: { id: 'rom_concubine', delta: 45 }, log: '与苏婉清结成稳固暗盟，提前掌握内廷人事变动。', toast: '同盟更固（心计与福缘提升，苏婉清好感+45）' },
      { label: '花 50 两趁早托人给即将上任的新总管送份见面礼，抢占先机', cost: 50, fx: { health: 6, prestige: 5, cunning: 4 }, npcBond: { id: 'rom_concubine', delta: 20 }, log: '借苏婉清密报抢先铺路御膳房，往后饮食更添一层保障。', toast: '先手布局（-50两，体质与威望提升）' },
      { label: '婉谢她的好意，提醒她这种风声少碰为妙，免得引火烧身', fx: { mood: 3, suspicion: -3 }, npcBond: { id: 'rom_concubine', delta: 15 }, log: '谨慎辞谢，苏婉清轻叹一声却也赞你稳重。', toast: '稳妥行事（忌惮微降）' }
    ]
  },
  {
    id: 'ev_shen_liu_poetry',
    tag: '六宫百态 · 沈知微与柳盈盈',
    title: '兰亭雅集小交锋',
    desc: '沈知微在凉亭吟诗自赏，偏偏直肠子的柳盈盈路过听岔了典故，当场脱口而出笑话了一句，眼看两位性格迥异的姐妹就要僵住。',
    choices: [
      { label: '笑着借用两句谐音典故替柳盈盈解围，又夸沈知微诗骨清绝', fx: { talent: 5, popularity: 6, prestige: 4 }, npcBond: { id: 'concubine_shen', delta: 30 }, log: '一语化解尴尬，清高与娇憨两位姐妹皆对你心生好感。', toast: '八面玲珑（才艺、民望与沈知微好感齐升）' },
      { label: '顺着沈知微的孤傲劲儿品评诗句，与她结为清流诗友', fx: { talent: 6, mood: 3 }, npcBond: { id: 'concubine_shen', delta: 45 }, npcHostility: { id: 'concubine_liu', delta: 20 }, log: '与沈知微相谈甚欢，却略冷落了柳盈盈。', toast: '清流知音（才艺提升，沈知微好感+45）' },
      { label: '拉着柳盈盈去御花园摘果子吃，笑称「那些酸诗咱们不听也罢」', fx: { mood: 5, health: 3 }, npcBond: { id: 'concubine_liu', delta: 45 }, npcHostility: { id: 'concubine_shen', delta: 20 }, log: '哄得柳盈盈眉开眼笑，直说往后有热闹一定先叫你。', toast: '直爽投缘（心境提升，柳盈盈好感+45）' }
    ]
  },
  {
    id: 'ev_official_court_letter',
    tag: '前朝风向 · 朝臣密函',
    title: '前朝折子暗风声',
    desc: '宫外商号掌柜托人夹带进来一封无署名的炭笔小笺，言及内阁清流与镇国公府近日为北境军饷在金銮殿上剑拔弩张，恐会波及后宫外戚。',
    choices: [
      { label: '花 45 两请暗线抄一份廷议原委，提前摸清各方底牌', cost: 45, fx: { cunning: 7, family: 5, prestige: 4 }, log: '掌握前朝两派争锋的真实底牌，胸中更有成算。', toast: '洞悉前朝（-45两，心计与势力大涨）' },
      { label: '立刻修书一封嘱咐母族切莫站队，先按兵不动观望风向', fx: { family: 4, suspicion: -6 }, log: '及时按住母族避免卷入党争漩涡，帝王疑心大减。', toast: '明哲保族（势力提升，忌惮下降）' },
      { label: '顺手把这则风声透给与自己交好的妃嫔，借此换一份厚礼', fx: { silver: 70, cunning: 4 }, log: '一纸风声换来七十两真金白银。', toast: '消息变现（银两+70，心计提升）' }
    ]
  },
  {
    id: 'ev_wen_herb_night',
    tag: '杏林暗香 · 温叙白',
    title: '太医院夜配安神方',
    desc: '你偶感风寒去太医院抓药，恰逢温叙白值夜，见你指尖冰凉，他低声提醒近来内务府送来的当归里有几批陈货掺了湿毒。',
    choices: [
      { label: '认真记下辨药之法，留下来替他一起把药柜里的陈货挑拣出来', fx: { health: 7, talent: 4, mood: 4 }, npcBond: { id: 'wen', delta: 45 }, log: '灯下共辨药材，温叙白温润眼底满是关切，亲手替你配了一服调养方。', toast: '杏林温情（体质与才艺提升，温叙白好感+45）' },
      { label: '顺藤摸瓜问清是哪家药商供的货，记下这份拿捏内务府的把柄', fx: { cunning: 6, health: 4 }, npcBond: { id: 'wen', delta: 25 }, log: '既保了安康，又攥住了内务府采买以次充好的证据。', toast: '顺手攥把柄（心计与体质提升）' },
      { label: '谢过温太医提醒，拿了平安方子便早早回宫避嫌', fx: { health: 5, suspicion: -3 }, npcBond: { id: 'wen', delta: 15 }, log: '进退有度未留闲话。', toast: '稳妥避嫌（体质提升，忌惮微降）' }
    ]
  },
  {
    id: 'ev_lu_night_patrol',
    tag: '寒甲夜巡 · 陆沉舟',
    title: '朱廊夜雨遇暗影',
    desc: '晚归翠微宫时忽起大风吹灭宫灯，转角似有黑影一闪而过，千钧一发之际一柄寒刀横挡身前——竟是巡夜的禁军统领陆沉舟。',
    choices: [
      { label: '镇定谢过护驾，顺手递上一块干净帕子替他拭去肩头雨水', fx: { mood: 5, military: 5, luck: 4 }, npcBond: { id: 'lu', delta: 45 }, log: '冷峻统领耳根微红，沉声道往后翠微宫外夜巡定会多加一班岗哨。', toast: '禁军暗护（兵权与心境提升，陆沉舟好感+45）' },
      { label: '请他帮忙查清方才黑影去向，看看究竟是哪个宫里派来的探子', fx: { cunning: 6, suspicion: -4 }, npcBond: { id: 'lu', delta: 25 }, log: '陆沉舟雷厉风行查出探子落脚处，替你拔掉一根暗钉。', toast: '揪出暗桩（心计提升，忌惮下降）' },
      { label: '依礼道谢后急步回宫，免得夜半与外臣共处惹出流言', fx: { suspicion: -5, health: 2 }, npcBond: { id: 'lu', delta: 10 }, log: '严守男女宫禁，未留半点话柄。', toast: '严守宫禁（忌惮下降）' }
    ]
  },
  {
    id: 'ev_prince_tea_whisper',
    tag: '王府暗弈 · 萧承曜',
    title: '听雨茶楼隔帘语',
    desc: '你派去宫外查账的管事带回一枚描金折扇坠——靖安王萧承曜竟托人传话，说户部下月要抽查城南几家商号，问你需不需要他替你挡一挡。',
    choices: [
      { label: '借礼尚往来之名回赠一罐宫中贡茶，默许他替暗庄遮风挡雨', fx: { silver: 75, cunning: 5 }, npcBond: { id: 'rom_prince', delta: 45 }, log: '靖安王笑纳贡茶并暗中压下查账风波，暗庄安然无恙。', toast: '王爷暗助（银两+75，萧承曜好感+45）' },
      { label: '谢过好意却坚持自己连夜做平明账，不欠这位腹黑王爷人情', fx: { cunning: 6, suspicion: -5 }, npcBond: { id: 'rom_prince', delta: 20 }, log: '独立平账滴水不漏，萧承曜听闻反倒对你高看一眼。', toast: '不落人情（心计提升，忌惮下降）' },
      { label: '反手将靖安王插手商号的风声匿名递给御史台，借刀试探深浅', fx: { ruthless: 6, cunning: 5 }, npcHostility: { id: 'rom_prince', delta: 65 }, log: '狠辣反制令靖安王吃了个暗亏，但也彻底惹上了这位笑面狐狸。', toast: '反手试锋（心计与狠辣大涨，萧承曜敌意上升）' }
    ]
  },
  {
    id: 'ev_minister_hostage_echo',
    tag: '京华风云 · 裴清晏与赫连烬',
    title: '西市偶闻清流与北狄',
    desc: '出宫办差归来听闻：翰林清流裴清晏与北狄质子赫连烬竟在茶楼为一局边关兵棋隔座对弈，引得满城书生勋贵议论纷纷。',
    choices: [
      { label: '托人给裴清晏送去一卷古本兵志，结个清流雅交', fx: { talent: 5, popularity: 6 }, npcBond: { id: 'rom_minister', delta: 40 }, log: '裴清晏见书如见知音，在清流圈里对你赞不绝口。', toast: '清流雅誉（才艺与民望提升，裴清晏好感+40）' },
      { label: '托人给赫连烬捎去两坛烈酒与一张手绘骏马图，合他豪迈性子', fx: { military: 5, luck: 4 }, npcBond: { id: 'rom_hostage', delta: 40 }, log: '桀骜质子大笑收下烈酒，直言紫禁城里总算有个懂血性的人。', toast: '塞外投契（兵权提升，赫连烬好感+40）' },
      { label: '静观其变不掺和朝野风云，只把各家动向记入密匣', fx: { cunning: 5, suspicion: -3 }, log: '冷静旁观，留作日后筹码。', toast: '冷眼观局（心计提升，忌惮微降）' }
    ]
  },
  {
    id: 'ev_master_actor_omen',
    tag: '玄音幽韵 · 谢云鹤与柳惊鸿',
    title: '观星谶语与梨园新戏',
    desc: '京中忽传两桩奇事：国师谢云鹤夜观天象叹「紫微旁有客星明灭」，而梨园名伶柳惊鸿排的一出新戏《凤台春》竟暗合深宫旧事。',
    choices: [
      { label: '亲赴观星台奉香请教卦象，借玄学替自己造势护身', fx: { luck: 6, prestige: 5 }, npcBond: { id: 'rom_master', delta: 40 }, log: '谢云鹤赠你一枚安魂玉签，宫中暗传你乃福泽深厚之人。', toast: '星象护持（福缘与威望提升，谢云鹤好感+40）' },
      { label: '赏银 40 两包场听柳惊鸿唱完《凤台春》，顺道套出戏词背后的宫闱秘辛', cost: 40, fx: { cunning: 6, mood: 5 }, npcBond: { id: 'rom_actor', delta: 40 }, log: '梨园一曲既解心忧，又听出了一桩深宫陈年旧秘。', toast: '梨园获秘（-40两，心计与心境提升，柳惊鸿好感+40）' },
      { label: '两头皆不沾边，只在翠微宫焚香抄诗修身养性', fx: { talent: 4, mood: 4 }, log: '远离流言蜚语，心境澄明。', toast: '澄心静气（才艺与心境提升）' }
    ]
  },
  {
    id: 'ev_servant_qingdai_tip',
    tag: '翠微忠仆 · 宫女太监',
    title: '青黛截获炭房异动',
    desc: '贴身大宫女青黛神色凝重地来报：方才去炭房领银丝炭时，瞧见一个眼生的小太监正往翠微宫的炭篓里偷偷撒不明白粉。',
    choices: [
      { label: '先别打草惊蛇，让青黛悄悄换掉整篓炭并留一撮粉末请太医院验明成分', fx: { cunning: 6, health: 5, luck: 4 }, servantLoyalty: 8, log: '人赃并获且未伤分毫，青黛忠心更甚，你也攥住了暗算铁证。', toast: '稳抓铁证（心计与体质提升，宫人忠诚+8）' },
      { label: '立刻带人当场拿住那小太监送交慎刑司，杀鸡儆猴震慑宵小', fx: { prestige: 6, ruthless: 5 }, servantLoyalty: 5, log: '雷霆拿人送入慎刑司，六宫皆知翠微宫不是软柿子。', toast: '雷霆立威（威望与狠辣提升）' },
      { label: '花 30 两悄悄收买炭房管事，反手把那篓炭调包送回疑凶宫里', cost: 30, fx: { ruthless: 7, cunning: 5, suspicion: 3 }, log: '以其人之道还治其人之身，暗中叫幕后黑手自食恶果。', toast: '以彼之道（-30两，心计与狠辣大涨）' }
    ]
  },
  {
    id: 'ev_eunuch_guard_favor',
    tag: '内廷门道 · 太监与侍卫',
    title: '敬事房与御前侍卫的私话',
    desc: '午后路过九曲回廊，偶遇敬事房小太监正因丢了名册急得冒汗，而一旁当值的御前侍卫冷着脸不肯通融放行。',
    choices: [
      { label: '替小太监出面说两句软话，又塞给侍卫一包上好茶叶打圆场', fx: { popularity: 6, luck: 5, silver: -20 }, log: '一举卖了敬事房与御前侍卫两个人情，往后宫门与翻牌消息灵通了不少。', toast: '两头结善缘（-20两，民望与福缘提升）' },
      { label: '冷眼看着侍卫按宫规拿人，顺口夸侍卫恪尽职守', fx: { prestige: 5, military: 4 }, log: '得了御前侍卫一句敬重，宫规严明之名传开。', toast: '严明立信（威望与兵权提升）' },
      { label: '事不关己绕道而行，多一事不如少一事', fx: { mood: 3 }, log: '安静绕道回宫，省心省力。', toast: '图个清静（心境微升）' }
    ]
  },
  {
    id: 'ev_rumor_storm_counter',
    tag: '流言风暴 · 舆论暗战',
    title: '六宫流言骤起',
    desc: '不知从哪座偏殿传出风声，说你近日圣宠渐盛全靠偏门媚术，连茶房洗碗的粗使宫女都在窃窃私语。',
    choices: [
      { label: '花 45 两请宫外茶楼说书人编一段「贤妃勤勉抄经」的新话本，反向盖过脏水', cost: 45, fx: { popularity: 7, prestige: 5, suspicion: -5 }, rumorBoost: 18, log: '以正压邪反控舆论，脏水不仅不攻自破，反倒为你挣了贤名。', toast: '舆论反杀（-45两，民望与威望大涨，忌惮下降）' },
      { label: '故意放出更劲爆的对手黑料，把六宫看客的视线彻底引开', fx: { cunning: 6, ruthless: 5 }, rumorBoost: 20, log: '祸水东引搅浑一池春水，无人再盯着翠微宫说三道四。', toast: '祸水东引（心计与狠辣提升，流言扩散+20%）' },
      { label: '一概不理，只当众赏了说闲话的宫人两巴掌立威', fx: { prestige: 5, ruthless: 4, popularity: -2 }, log: '雷霆立威令长舌妇噤声，虽略显强硬却极其有效。', toast: '掌嘴立威（威望与狠辣提升）' }
    ]
  }
];
