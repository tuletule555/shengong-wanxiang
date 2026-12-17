import type { GameState, FxRecord, TheaterState } from '@/types/game';
import { MAP_LOCATIONS } from '@/data/map';
import { currentTurn, canSocializeWithNpc } from './actionLimits';
import { trustedOfficials } from './endings';
import { applyFx, hasSafeOuterPass } from './formulas';
import { addChronicle } from './stateFactory';

type Choice = [label: string, consequence: string, fx: FxRecord];
interface Chapter {
  wait: number; month: number; place: string; title: string; text: string;
  need?: (s: GameState, path: string) => string;
  choices: [Choice, Choice];
}
interface Legacy { name: string; chapters: Chapter[]; endings: [string, string] }
const friend = (s: GameState, id: string, min: number) =>
  s.npcs.some(n => n.id === id && canSocializeWithNpc(s, n) && n.hostility < 300 && n.bond >= min);
const shops = (s: GameState) => s.estate.shops.filter(shop => shop.owned && shop.status === 'open').length;
const works: Record<string, Legacy> = {
  school: {
    name: '檐下读书声', endings: ['end_school','end_scholars'],
    chapters: [
      { wait: 2, month: 2, place: 'loc_academy', title: '一张空课桌',
        text: '卖纸的姑娘站在窗下，把先生的话一字不差背了出来。山长翻开名簿，问你愿不愿替她添一行。',
        choices: [
          ['租一间义塾，谁来都收', '春雨里，第一张桌子从窗内挪到了檐下。', { silver: -280, popularity: 5 }],
          ['借族学的门，先收十个旁听生', '族里应下了，却把保人的名字写得比学生还大。', { family: 4, suspicion: 3 }]
        ] },
      { wait: 4, month: 8, place: 'loc_academy', title: '墨卷换名',
        text: '头一批学生要应试了。有人拿着一卷好文章来换名，说只要你点头，往后十年的束脩都有了。',
        need: (s, path) => trustedOfficials(s) >= (path[0] === '0' ? 1 : 2) ? '' : '请' + (path[0] === '0' ? '一' : '两') + '位交情达720的朝臣作保',
        choices: [
          ['封存原卷，请礼部重阅', '阅卷官当庭念出原名，席间有人悄然离去。', { prestige: 6, family: -8 }],
          ['退卷，另开一场不署名的乡试', '山长烧掉了请托函。榜上头一名，仍是那卖纸的姑娘。', { silver: -680, popularity: 8 }]
        ] },
      { wait: 5, month: 3, place: 'loc_garden', title: '桃树下的先生',
        text: '旧学生领着新学生来谢师。最初那张桌子已经补过三次，她却还在用，桌角压着两张不同的聘书。',
        need: (s, path) => s.pc.popularity >= (path[1] === '1' ? 480 : 580) && s.pc.talent >= 850 ? '' :
          '才艺850，民望' + (path[1] === '1' ? 480 : 580),
        choices: [
          ['把田契交给乡塾', '她在旧桌上刻了四个字，来者皆师。', { silver: -1600, popularity: 8 }],
          ['请她入京主持新科阅卷', '她只求往后卷首一律糊名。你替她把这句话写进了新章。', { prestige: 8, suspicion: 7 }]
        ] }
    ]
  },
  river: {
    name: '一河春水', endings: ['end_ferry','end_fleet'],
    chapters: [
      { wait: 3, month: 6, place: 'loc_villa', title: '旧渡涨水',
        text: '洪水过了，村口只剩一根系船桩。掌柜说，先救人和先保住货，两边都在等你的话。',
        choices: [
          ['拆自家的仓板补船', '渡船连夜接回了河心的人。仓里的绸子全湿透了。', { silver: -520, popularity: 8 }],
          ['抵出商契，雇漕船运人带货', '人货俱全，那份盖着私印的抵契也落在了漕帮手里。', { silver: -180, suspicion: 8 }]
        ] },
      { wait: 5, month: 9, place: 'loc_teahouse', title: '两本水账',
        text: '五年租钱足够再造一条船。可船工手里的账本，和递给你的账本相差整整一船米。',
        need: (s, path) => shops(s) >= 2 && s.estate.auditRisk <= (path[0] === '0' ? 55 : 30) ? '' :
          '两间商号营业，稽查风险不高于' + (path[0] === '0' ? 55 : 30),
        choices: [
          ['出钱清账，以后两岸共同过秤', '新秤就架在渡口，谁都能拨一拨秤砣。', { silver: -1200, popularity: 6 }],
          ['暗查漕帮，带账赴京', '运粮的车辙一直通到权贵的后门。你把账交给了御史。', { prestige: 5, suspicion: 9 }]
        ] },
      { wait: 6, month: 4, place: 'loc_villa', title: '改道',
        text: '官道要过旧渡。巡河使把图纸铺上石阶，红线恰好穿过当年的系船桩。',
        need: (s, path) => trustedOfficials(s) >= (path[1] === '1' ? 1 : 2) && s.pc.prestige >= 750 ? '' :
          '威望750，' + (path[1] === '1' ? '一' : '两') + '位交情达720的朝臣支持',
        choices: [
          ['把官道引上新桥，留下义渡', '桥下第一趟船依旧不收钱。', { silver: -3600, popularity: 9 }],
          ['让商队包下这段河，按年纳税', '第一枚税印落下，旧渡终于有了自己的名字。', { silver: 1500, family: 6, suspicion: 8 }]
        ] },
      { wait: 6, month: 8, place: 'loc_teahouse', title: '最后一笔船钱',
        text: '掌柜已两鬓斑白，来交最后一笔租钱。一屋子船家等着分契，窗外响起二十年前的船歌。',
        need: (s, path) => !s.estate.debt && shops(s) >= 3 && s.pc.suspicion <= (path[2] === '0' ? 450 : 280) ? '' :
          '三间商号营业、清偿欠款、忌惮不高于' + (path[2] === '0' ? 450 : 280),
        choices: [
          ['买断渡税，把渡口还给两岸', '渡口从此不问船钱。', { silver: -8000, popularity: 12 }],
          ['合股造海船，给每户船家一份契', '那根旧桩被削成船舵，随头一班海船出了港。', { silver: -12000, prestige: 10 }]
        ] }
    ]
  },
  archive: {
    name: '无名人列传', endings: ['end_names','end_letters'],
    chapters: [
      { wait: 5, month: 11, place: 'loc_concubines', title: '夹在炭簿里的人',
        text: '换冬衣时，一张写满小字的纸从夹层里掉下来。上面记着十七个已离宫的人，没人记得她们的全名。',
        choices: [
          ['问遍六宫，挨个补上姓名', '第十七个人原是绣娘。你在她名字旁描了一朵梅花。', { silver: -350, prestige: 4 }],
          ['先抄录旧事，把原件缝回去', '抄本少了一枚印，却多出三行原来不敢写的话。', { cunning: 4, suspicion: 4 }]
        ] },
      { wait: 7, month: 1, place: 'loc_hospital', title: '脉案背面',
        text: '一叠旧脉案该销了。背面写着宫人家乡的路，墨色和你手里那张纸一模一样。',
        need: (s, path) => friend(s, 'wen', path[0] === '0' ? 650 : 780) || s.npcs.some(n=>n.id==='wen'&&n.deceased&&n.bond>=(path[0]==='0'?650:780)) || s.courtOfficials.some(o=>!o.deceased&&o.perkKey==='audit_truth'&&o.bond>=720) ? '' : '温太医交情' + (path[0] === '0' ? 650 : 780) + '、敌意低于300；若故人已逝，可由旧交遗稿或交情720的大理寺官员核验',
        choices: [
          ['征得家属同意再誊录', '回信从各州寄来。有人只按了指印，有人寄来了一整本家谱。', { silver: -880, popularity: 7 }],
          ['只誊地名，另存一册暗索', '你把索引一分为二，一半藏在药匣里。', { maskCrack: 8, cunning: 5 }]
        ] },
      { wait: 8, month: 7, place: 'loc_observatory', title: '失火的值房',
        text: '值房烧去一角。有人趁乱索要底册，肯用一纸免罪诏换取其中一页。',
        need: (s, path) => s.pc.cunning >= (path[1] === '1' ? 920 : 820) && s.pc.prestige >= 700 ? '' :
          '心计' + (path[1] === '1' ? 920 : 820) + '、威望700',
        choices: [
          ['当众核对残页，拒绝交易', '这一夜，见过底册的人都成了证人。', { suspicion: 10, prestige: 7 }],
          ['连夜刻印副本，分藏三地', '三架马车各走一门，天亮时只剩一盒木屑。', { silver: -3200, suspicion: -5 }]
        ] },
      { wait: 10, month: 12, place: 'loc_garden', title: '梅开三十度',
        text: '当年绣娘的外孙女来了。她说，想在志书里看看外祖母的名字。你打开最后一只木匣。',
        need: (s, path) => s.pc.suspicion <= 300 && trustedOfficials(s) >= (path[2] === '0' ? 1 : 2) &&
          Object.values(s.relationships).some(r => r.trust >= 8) ? '' :
          '忌惮不高于300，至少一位深交知己，' + (path[2] === '0' ? '一' : '两') + '位交情达720的朝臣作保',
        choices: [
          ['请史官另开一卷，记下每个人', '史官让出笔来，第一页由她亲手写。', { prestige: 10 }],
          ['逐封送归故里，让家人续写', '最后一封信离京时，梅林又落了一场雪。', { silver: -1800, mood: 10 }]
        ] }
    ]
  }
};

export function legacySteps(s: GameState) {
  return Object.entries(works).flatMap(([id, work]) => {
    const key = 'legacy:' + id;
    const previous = s.storyHistory[key];
    const path = previous?.result ?? '';
    const chapter = work.chapters[path.length];
    if (!chapter || s.year < work.chapters[0].wait - 1) return [];
    const year = chapter.wait + (previous ? Math.floor(previous.turn / 36) + 1 : 0);
    const month = chapter.month;
    const nextYear = Math.max(year, s.year + Number(s.month > month));
    const place = MAP_LOCATIONS.find(p => p.id === chapter.place)!;
    const missing = chapter.need?.(s, path) || '';
    const cost = Math.min(...chapter.choices.map(([, , fx]) => Math.max(0, -(fx.silver ?? 0))));
    const block = missing || (s.pc.silver < cost ? '至少备银' + cost + '两' : '');
    return [{ key, name: work.name, path, chapter, nextYear, place, block,
      due: year <= s.year && s.month === month, endings: work.endings, final: path.length + 1 === work.chapters.length }];
  });
}

export function legacyEncounter(s: GameState, key: string) {
  const step = legacySteps(s).find(x => x.key === key);
  if (!step?.due || s.crisis.active || s.terminal || s.theaterOpen || s.tab !== 'map' || s.mapLevel !== 2 ||
    s.selectedLocId !== step.place.id || step.place.zone === 'outer' && !hasSafeOuterPass(s).ok) return;
  if (step.block) return { block: step.block };
  const chapter = step.chapter;
  const vn: TheaterState = {
    event: 'legacy', eventId: key, location: step.name + ' · ' + chapter.title, beatIdx: 0, done: false,
    bgKey: step.place.zone === 'outer' ? 'submap_street' : 'garden',
    beats: [{ speaker: '旁白', sprite: s.pc.lookId, text: chapter.text }],
    choices: [...chapter.choices.map(([label, , fx]) => {
      const cost = -(fx.silver ?? 0);
      return { label: label + (cost > 0 ? '（' + cost + '两）' : ''), msg: '' };
    }),
      { label: '暂且搁下，另择时候', msg: '' }]
  };
  return { vn };
}

export function decideLegacy(s: GameState, key: string, index: number) {
  const step = legacySteps(s).find(x => x.key === key);
  if (!step?.due || step.block || s.terminal || s.crisis.active || index === 2) return {};
  const choice = step.chapter.choices[index];
  if (!choice) return {};
  const [label, text, fx] = choice;
  if (s.pc.silver < -(fx.silver ?? 0)) return { block: '手头银钱不足，可另择一策。' };
  const effects = applyFx(s, fx);
  s.storyHistory[key] = { result: step.path + index, turn: currentTurn(s) };
  addChronicle(s, label + '。' + text + ' ' + effects.join(' · '), step.name + ' · ' + step.chapter.title);
  return { text, ending: step.final ? step.endings[index] : undefined };
}
