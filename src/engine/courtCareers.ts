import { offices, prospects, skillName } from '@/data/courtCareers';
import { canBackCourt, isServingOfficial } from './officialStatus';
import { creditOfficialWork, ensureOfficialCareer } from './courtPersonnel';
import type { CourtOfficial, GameState } from '@/types/game';
import { currentTurn, lockAction } from './actionLimits';
import { applyFx } from './formulas';
import { consumeAp } from './progression';
import { addChronicle } from './stateFactory';
import { ensurePalaceLife, rememberPerson } from './palaceLife';
import { isLiving, vitalAge, vitalHealth } from './vitals';

const wait = (s: GameState, key: string) => Math.max(0, (s.actionReadyTurns[key] ?? 0) - currentTurn(s));
export const contactKey = (id: string) => 'court-contact:' + id;
const briefKey = 'court-brief';
const fundingKey = 'patronage';
const limited = (s: GameState, ap: number) =>
  s.terminal || s.pc.health <= 0 ? '本世已终' : s.crisis.active ? '御前大案待审' : s.ap < ap ? '行动点不足' : '';
const cooling = (turns: number) => turns ? '还需 ' + turns + ' 旬' : '';
const backer = (s: GameState, except: string, faction?: string) => s.courtOfficials
  .filter(o => canBackCourt(o) && o.id !== except && o.bond >= 500 && (!faction || o.faction === faction))
  .sort((a, b) => b.bond - a.bond)[0];

export function currentBrief(s: GameState) {
  const entry = s.storyHistory[briefKey];
  if (!entry || currentTurn(s) - entry.turn > 6) return;
  const owner = s.courtOfficials.find(o => o.id === entry.result && isServingOfficial(o));
  if(!owner)delete s.storyHistory[briefKey];
  if (owner) return { owner, started: entry.turn, remaining: entry.turn + 6 - currentTurn(s) };
}

export function courtOptions(s: GameState, o: CourtOfficial) {
  const office = offices[o.faction] ?? offices['清流文臣'];
  const now = currentTurn(s);
  const active = currentBrief(s);
  const mine = active?.owner.id === o.id;
  const stamp = mine ? active.started : now;
  const brief = office.briefs[Math.floor(stamp / 9) % office.briefs.length];
  const friend = backer(s, o.id);
  const contact = cooling(wait(s, contactKey(o.id)));
  const feud = o.clanRel === 'feud';
  const character=s.court.identities?.[o.id]?s.life.people[o.id]?.stats:undefined;
  const need = (o.bond >= 400 ? 540 : 420)+(character?Math.max(-40,Math.min(60,Math.round((character.insight-500)/5))):0);
  const power = s.pc[office.skill];
  const dead = o.deceased ? '此人已故，无法继续请托' : '';
  const letterBlock = dead || contact || cooling(wait(s, 'court-letter')) || (feud ? '先化解宿仇' :
    o.bond >= 550 ? '已熟识，须共事深交' : power < need ? skillName[office.skill] + '须达 ' + need : '') || limited(s, 1);
  const referralBlock = dead || contact || cooling(wait(s, 'court-referral')) ||
    (!friend ? '须另一位非宿仇朝臣交情达 500' : o.bond >= 650 ? '已可自行往来' : '') || limited(s, 1);
  const caseBlock = dead || (!isServingOfficial(o) ? '已离任，公事与职权暂停，仍可投书往来' : '') || (mine ? now === stamp ? '下旬再来回话' : '' :
    active ? '先办完' + active.owner.name + '的差事' : cooling(wait(s, briefKey))) || limited(s, 1);
  return { office, brief, contact, mine, active, friend, letterBlock, referralBlock, caseBlock,
    letterGain: Math.min(550 - o.bond, power >= need + 100 ? 22 : 16),
    gain: Math.round((o.bond >= 720 ? 24 : o.bond >= 550 ? 42 : 64)*(character ? .8+character.empathy/2500 : 1)) };
}

export type CourtChoice = 'letter' | 'introduce' | 'start' | 'private' | 'public';

export function workWithOfficial(s: GameState, id: string, mode: CourtChoice) {
  const o = s.courtOfficials.find(row => row.id === id);
  if (!o) return '查无此人';
  const a = courtOptions(s, o);
  const isCase = mode !== 'letter' && mode !== 'introduce';
  if (isCase && (mode === 'start' ? a.mine : !a.mine)) return '差事已有变动';
  const block = mode === 'letter' ? a.letterBlock : mode === 'introduce' ? a.referralBlock : a.caseBlock;
  if (block) return block;
  if (!consumeAp(s)) return '行动点不足';
  const old = o.bond;
  let message = '';
  if (mode === 'start') {
    s.storyHistory[briefKey] = { turn: currentTurn(s), result: o.id };
    lockAction(s, briefKey, 9);
    message = '接下「' + a.brief[0] + '」，下旬起六旬内向' + o.name + '回话。';
  } else if (mode === 'letter' || mode === 'introduce') {
    lockAction(s, contactKey(o.id), 3);
    if (mode === 'letter') {
      lockAction(s, 'court-letter', 3);
      o.bond += a.letterGain;
      message = o.name + '批回了你的信，另附几行小注。';
    } else {
      const ref = a.friend!;
      ref.bond -= 35;
      lockAction(s, 'court-referral', 9);
      message = ref.name + '代为引荐，耗去交情 35。';
      if (o.clanRel === 'feud') {
        o.clanRel = 'neutral';
        message += '两府同意放下宿仇。';
      } else o.bond += 48;
    }
  } else {
    delete s.storyHistory[briefKey];
    const disclose = mode === 'public';
    message = '「' + a.brief[0] + '」' + a.brief[disclose ? 3 : 2] + '。';
    if (o.clanRel === 'feud') {
      o.clanRel = 'neutral';
      message += '两府借此和解。';
    } else {
      o.bond = Math.min(1000, o.bond + (disclose ? Math.ceil(a.gain / 2) : a.gain));
    }
    const fx = disclose ? { popularity: 6, prestige: 4, suspicion: 3 } : a.office.reward;
    creditOfficialWork(s, o, disclose);
    message += applyFx(s, fx).join(' · ');
  }
  if (o.bond !== old && !message.endsWith('。')) message += '。';
  if (o.bond !== old) message += ' ' + o.name + '交情 +' + (o.bond - old);
  addChronicle(s, message, '前朝往来');
  return message;
}

export type PatronChoice = 'teach' | 'fund' | 'recommend' | 'honest' | 'shortcut';
type Prospect = typeof prospects[number];
export function pupilStatus(s: GameState, p: Prospect) {
  const record = s.apprentices[p.id];
  const stage = record?.stage ?? 0;
  const skill = offices[p.faction].skill;
  const official = s.courtOfficials.find(o => o.id === p.id);
  const friend = backer(s, p.id, p.faction);
  const next = p.steps[stage];
  const remaining = Math.max(0, ([18, 36, 54][stage] ?? 0) - (record ? currentTurn(s) - record.started : 0));
  const threshold = [3, 5, 7][stage] ?? 0;
  const training = record?.training ?? 0;
  const trust = record?.trust ?? 0;
  const ready = !!next && !official && training >= threshold && !remaining;
  const waitFor = cooling(wait(s, fundingKey));
  const common = !isLiving(s,p.id) ? '故人已逝，不能再赴试与入仕' : official || !next ? '已入仕' : limited(s, 1);
  const trainingBlock = common || waitFor || (training >= threshold ? '功课已足，静候考期' : '');
  const need = 420 + stage * 60;
  return { stage, next, remaining, threshold, training, trust, ready, official, friend, need, skill,
    teachBlock: trainingBlock || limited(s, 2),
    fundBlock: trainingBlock || (s.pc.silver < 85 ? '需银 85 两' : ''),
    recommendBlock: trainingBlock || (!friend ? '须同派朝臣交情达 500' : ''),
    examBlock: common || (!ready ? '尚未到赴试之时' : '') };
}

export function supportPupil(s: GameState, id: string, mode: PatronChoice) {
  const p = prospects.find(row => row.id === id);
  if (!p) return '寻访未果';
  const a = pupilStatus(s, p);
  const block = mode === 'teach' ? a.teachBlock : mode === 'fund' ? a.fundBlock :
    mode === 'recommend' ? a.recommendBlock : a.examBlock;
  if (block) return block;
  if (!consumeAp(s, mode === 'teach' ? 2 : 1)) return '行动点不足';
  const record = s.apprentices[id] ??= { stage: 0, started: currentTurn(s), training: 0, trust: 0, choices: [] };
  let message = '';
  if (mode === 'teach' || mode === 'fund' || mode === 'recommend') {
    lockAction(s, fundingKey, 9);
    if (mode === 'teach') {
      record.training += s.pc[a.skill] >= a.need ? 2 : 1;
      if (ensurePalaceLife(s).household.style === 'letters' && s.life.household.diligence >= 3) record.training++;
      record.trust += 2;
      message = '亲授一课，他把你写的批注贴在了灯下。';
    } else if (mode === 'fund') {
      s.pc.silver -= 85;
      record.training += 2;
      message = '拨银 85 两添置行装，他托人送来一张收据。';
    } else {
      a.friend!.bond -= 40;
      record.training += 3;
      record.trust++;
      message = a.friend!.name + '收他随行见习，耗去交情 40。';
    }
    record.training = Math.min(a.threshold, record.training);
  } else {
    const honest = mode === 'honest';
    record.choices.push(a.next[honest ? 2 : 3]);
    record.trust += honest ? 2 : -1;
    record.stage++;
    record.training = honest || record.stage === p.steps.length ? 0 : 2;
    record.started = currentTurn(s);
    message = a.next[0] + ' · ' + record.choices[record.choices.length - 1] + '。';
    if (!honest) {
      const reward = record.stage === p.steps.length ? p.returnFx : {};
      message += applyFx(s, { ...reward, suspicion: 4 }).join(' · ');
    }
    if (record.stage === p.steps.length) {
      const loyal = record.trust >= 12;
      const bond = Math.min(680, 300 + Math.max(0, record.trust) * 16);
      const clan = p.name[0];
      s.courtOfficials.push({
        id, name: p.name, title: p.title, rank: '初授', faction: p.faction, sprite: p.sprite,
        age: s.lifeCycle?.supporting?.[id] ? vitalAge(s,id) : p.age + s.year - 1, health:vitalHealth(s,id), power: 45, bond, clanRel: loyal ? 'ally' : 'neutral',
        heirMatch: { boy: clan + '氏族侄', girl: clan + '氏族侄女' },
        bio: '昔日' + p.start + '。' + record.choices.join('，') + '。' +
          (loyal ? '他记得你一路亲授的恩义，愿与母族结交。' : '他愿登门致谢，谈到仕途仍有自己的打算。'),
        secret: p.secret, dirtFound: false, perkKey: p.perkKey, perkLabel: p.perkLabel
      });
      ensurePalaceLife(s);
      ensureOfficialCareer(s, s.courtOfficials.find(o => o.id === id)!);
      rememberPerson(s, id, '从' + p.start + '走到' + p.title + '，旧日的提携与取舍都留在心里。');
      message += '授任' + p.title + '，名列前朝百官。交情 ' + bond + (loyal ? '，母族添一世交。' : '，尚须经营。');
    } else message += '迈入下一程。';
  }
  addChronicle(s, message, '识拔寒微 · ' + p.name);
  return message;
}
