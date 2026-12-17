import type { CourtOfficial, GameState } from '@/types/game';
import { canBackCourt, isServingOfficial } from './officialStatus';

const turn = (s: GameState) => ((s.year - 1) * 12 + s.month - 1) * 3 + s.xun;
const cap = (n: number, max = 1000) => Math.max(0, Math.min(max, Math.round(n)));
function random(seed: string) {
  let n = 2166136261; for (const c of seed) n = Math.imul(n ^ c.charCodeAt(0), 16777619);
  return () => { n = Math.imul(n ^ n >>> 15, 2246822519); return (n >>> 0) / 4294967296; };
}
const numerals = '一二三四五六七八九';
const grades = (o: CourtOfficial) => o.rank.includes('超品') ? 1 : (numerals.indexOf(o.rank.replace(/[正从品]/g, '')) + 1 || 7);
const ladders: Record<string, string[]> = {
  '清流文臣': ['内阁大学士','吏部侍郎','翰林院学士','翰林侍读','翰林修撰','翰林编修','翰林检讨','翰林待诏','文渊阁录事'],
  '军功武勋': ['都督府大都督','京营副都督','禁军参将','京营游击','京营守备','营千总','营把总','随营校尉','营务录事'],
  '钱粮御史': ['左都御史','户部侍郎','户部郎中','户部员外郎','监察御史','户部主事','通仓监事','仓场知事','钱粮书吏'],
  '宗室礼部': ['宗人府宗正','礼部侍郎','太常寺卿','礼部郎中','礼部员外郎','礼部主事','太常寺赞礼','仪制典簿','礼仪录事'],
  '刑律藩镇': ['刑部尚书','刑部侍郎','大理寺少卿','刑部郎中','刑部员外郎','刑部主事','大理寺评事','刑狱典簿','刑案录事']
};
export function ensureOfficialCareer(s: GameState, o: CourtOfficial) {
  if (!o.career) {
    const rng = random((s.court.id || 'court') + ':career:' + o.id);
    o.career = { status: 'serving', grade: o.rank === '初授' ? 7 : grades(o), ability: cap(420 + rng() * 470),
      reputation: cap(420 + rng() * 400), merit: 0, trust: cap(450 + rng() * 300), scandal: 0,
      patronage: s.apprentices[o.id]?.trust ? cap(s.apprentices[o.id].trust * 18, 400) : 0,
      lastReview: Math.floor(turn(s) / 9), lastChange: turn(s), history: [] };
  }
  return o.career;
}
function record(s: GameState, o: CourtOfficial, text: string) {
  const c = ensureOfficialCareer(s, o);
  c.history.unshift({ turn: turn(s), text }); c.history = c.history.slice(0, 8);
  s.chronicles.unshift({ date: `${s.era}${s.year}年·${s.month}月`, title: '前朝铨叙 · ' + o.name, detail: text });
  if (s.chronicles.length > 400) s.chronicles.length = 400;
}
function appoint(o: CourtOfficial) {
  const c = o.career!;
  o.rank = '正' + numerals[c.grade - 1] + '品';
  o.title = ladders[o.faction]?.[c.grade - 1] ?? '奉旨办事官';
  o.power = cap(104 - c.grade * 9, 95);
}
export function creditOfficialWork(s: GameState, o: CourtOfficial, publicWork: boolean) {
  const c = ensureOfficialCareer(s, o); if (!isServingOfficial(o)) return;
  c.merit = cap(c.merit + (publicWork ? 100 : 65));
  c.reputation = cap(c.reputation + (publicWork ? 18 : 8));
  c.trust = cap(c.trust + (publicWork ? 10 : 4));
}
export type CareerSupport = 'recommend' | 'relief' | 'rehabilitate';
export function careerSupportBlock(s: GameState, o: CourtOfficial, action: CareerSupport) {
  if (s.terminal || s.crisis.active || o.deceased) return '此时无法议叙。';
  const c = ensureOfficialCareer(s, o);
  if (s.ap < 1) return '须留一行动点。';
  if ((s.actionReadyTurns['career:' + o.id] ?? -1) > turn(s)) return '此人的荐书或接济尚在办理。';
  if (action === 'recommend') {
    if (!isServingOfficial(o)) return '须在任才可荐功。';
    if (o.bond < 450 || c.merit < 100) return '须交情450，且有至少100实绩，不能空荐。';
    if (s.pc.rankIdx < 3 || s.pc.prestige < 550) return '须嫔位、威望550，方可转呈实绩荐书。';
    if (s.pc.silver < 100) return '誊抄核验荐书须银100两。';
  } else if (action === 'relief') {
    if (c.status === 'serving') return '仍在任上，无须按失势故交接济。';
    if (o.bond < 300 || s.pc.silver < 60) return '须交情300与银60两。';
    if (c.patronage >= 400) return '已尽故交之谊，毋须反复馈赠。';
  } else {
    if (c.status !== 'dismissed') return '只有被罢黜者可以递呈复核。';
    if (c.reinstated) return '已经走过一次复核起复，不可再反复请复。';
    if (o.bond < 650 || s.pc.cunning < 650 || s.pc.prestige < 650) return '须交情、心计、威望均650。';
    if (c.scandal > 350) return '实案未清，不能用交情强行起复。';
    if (turn(s) - c.lastChange < 18) return '罢黜未满半年，复核尚无定论。';
    if (!s.courtOfficials.some(a => a.id !== o.id && canBackCourt(a) && a.bond >= 650)) return '须另一位在任高交情朝臣联署。';
    if (s.pc.silver < 180) return '核验旧案须银180两。';
  }
  return '';
}
export function supportOfficialCareer(s: GameState, id: string, action: CareerSupport) {
  const o = s.courtOfficials.find(o => o.id === id); if (!o) return '查无此人。';
  const block = careerSupportBlock(s, o, action); if (block) return block;
  const c = ensureOfficialCareer(s, o); s.ap--;
  s.actionReadyTurns['career:' + o.id] = turn(s) + 18;
  s.pc.silver -= action === 'recommend' ? 100 : action === 'relief' ? 60 : 180;
  let text: string;
  if (action === 'recommend') {
    c.merit = cap(c.merit + 100); c.patronage = cap(c.patronage + 70, 400);
    s.pc.suspicion = cap(s.pc.suspicion + 12);
    text = '你为' + o.name + '转呈实绩荐书，铨叙仍须看才干、清议与圣心，不保证升迁。';
  } else if (action === 'relief') {
    c.patronage = cap(c.patronage + 50, 400); o.bond = cap(o.bond + 12);
    text = o.name + '失势后收到旧日问候，记下了这份人情。旧交可以延续，故官的职权却不能凭空恢复。';
  } else {
    c.status = 'serving'; c.grade = Math.min(9, c.grade + 1); c.trust = 480; c.reinstated = true;
    c.lastChange = turn(s); c.merit = 0; appoint(o);
    text = o.name + '经旧案复核，获准低一阶起复。私交仍在，往后的升沉须重新积功。';
  }
  record(s, o, text); return text;
}
function newcomer(s: GameState, faction: string, source: CourtOfficial) {
  const quarter = Math.floor(turn(s) / 9), id = `new_off_${quarter}_${Math.floor(random(source.id)()*1e9)}`;
  if (s.courtOfficials.some(o => o.id === id)) return;
  const rng = random((s.court.id || 'court') + id);
  const surname = ['陶','孟','邵','郑','唐','周','许','方','杜','陆'][Math.floor(rng() * 10)];
  const name = surname + ['承砚','怀朔','景衡','知远','允章','望舒','行简','清晏'][Math.floor(rng() * 8)];
  const o: CourtOfficial = { id, name, faction, title: '', rank: '正六品', age: 25 + Math.floor(rng() * 18),
    sprite: ['hero_m3','hero_m4','hero_m8','hero_m10','hero_m11','hero_m15'][Math.floor(rng() * 6)],
    power: 50, bond: 80, clanRel: 'neutral', met: false, health: 820,
    heirMatch: {boy: surname + '府族侄',girl: surname + '府族侄女'},
    bio: '由地方考绩与廷推入京的新任朝臣。旧官的私人承诺与婚约不会自动转到他名下。',
    secret: '早年一笔乡绅保结与现任亲族往来尚未公开。', dirtFound: false,
    perkKey: source.perkKey, perkLabel: source.perkLabel };
  const c = ensureOfficialCareer(s, o); c.grade = 6; appoint(o); s.courtOfficials.push(o);
  record(s, o, source.name + '离任后，朝廷选补' + name + '入京任' + o.title + '。新人与旧交各有自己的立场。');
}
export function reviewCourtPersonnel(s: GameState) {
  if (s.terminal || s.crisis.active) return;
  const quarter = Math.floor(turn(s) / 9);
  const stamp = s.storyHistory['personnel-review'];
  if (stamp && stamp.turn >= quarter * 9) return;
  s.storyHistory['personnel-review'] = { turn: quarter * 9, result: 'reviewed' };
  let changes = 0;
  const exits: CourtOfficial[] = [];
  const officials = [...s.courtOfficials].sort((a,b) => {
    const rank = (o: CourtOfficial) => random(s.court.id + quarter + o.id)(); return rank(a) - rank(b);
  });
  for (const o of officials) {
    const c = ensureOfficialCareer(s, o);
    if (o.deceased || c.status !== 'serving') { if (!c.vacancyFilled) exits.push(o); continue; }
    if (c.lastReview >= quarter) continue;
    c.lastReview = quarter;
    const rng = random(s.court.id + ':review:' + quarter + ':' + o.id);
    const inner = s.life?.people[o.id]?.stats;
    const integrity = inner?.integrity ?? 550;
    c.merit = cap(c.merit + 8 + c.ability * .026);
    const previousTrust=c.trust,previousScandal=c.scandal;
    c.trust = cap(c.trust + (c.ability - 600) * .02 - (s.emp.tyranny >= 70 && integrity >= 750 ? 16 : 0));
    c.scandal = cap(c.scandal + (integrity < 400 ? 18 : -8));
    if(previousTrust>=350&&c.trust<350)record(s,o,o.name+'近日奏事屡遭驳回，圣心渐疏，考绩恐生变数。');
    if(previousScandal<450&&c.scandal>=450)record(s,o,o.name+'所涉旧账开始受到御史查核，若积案不清，恐累及仕途与荐主。');
    if (changes >= 2 || turn(s) - c.lastChange < 18) continue;
    let text = '';
    if (o.age >= 70 && rng() < .35 || o.age >= 62 && (o.health ?? 800) < 300 && rng() < .3) {
      c.status = 'retired'; c.formerTitle = o.title; o.power = 0;
      text = o.name + '因年岁与身体上表乞休，获准致仕。旧日交情仍存，奏事与调度之权已交还。'; exits.push(o);
    } else if (c.scandal >= 700 || c.trust <= 150 && c.reputation <= 400) {
      c.formerTitle = o.title; c.status = 'dismissed'; o.power = 0;
      if (c.patronage >= 100) s.pc.suspicion = cap(s.pc.suspicion + 18);
      text = o.name + '因' + (c.scandal >= 700 ? '积案与失察' : '失去圣心且清议不利') + '被罢黜。已建立的私交保留，在朝助力暂断。'; exits.push(o);
    } else if (c.trust < 330 && rng() < .28 && c.grade < 9) {
      c.formerTitle = o.title; c.grade++; appoint(o); c.trust = cap(c.trust + 70);
      text = o.name + '本季考绩不佳，降任' + o.title + '。交情未变，朝堂权势回落。';
    } else if (c.grade > 1 && c.merit >= 260 && c.ability >= 620 && c.reputation >= 500 && c.trust >= 500 && rng() < .32) {
      c.formerTitle = o.title; c.grade--; appoint(o); c.merit -= 240;
      if (c.patronage >= 70) o.bond = cap(o.bond + Math.min(35, Math.floor(c.patronage / 6)));
      text = o.name + '以实绩升任' + o.title + '（' + o.rank + '）。' + (c.patronage >= 70 ? '他仍记得你在微时递来的荐书与接济。' : '旧日交情延续，职权随官位增长。');
    }
    if (text) { c.lastChange = turn(s); changes++; record(s, o, text); }
  }
  // At most two entrants per year, only on real vacancies; old people stay in the record.
  if (s.month === 1) {
    for (const o of exits.slice(0, Math.max(0, Math.min(2, 18 - s.courtOfficials.filter(isServingOfficial).length)))) {
      newcomer(s, o.faction, o); const c = ensureOfficialCareer(s, o); c.vacancyFilled = true;
      c.history.unshift({turn: turn(s), text: '吏部已办补缺，原官的旧交与亲属关系独立保留。'});
    }
  }
}
