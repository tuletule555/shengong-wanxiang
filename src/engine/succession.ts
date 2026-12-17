import type { GameState, TheaterState } from '@/types/game';
import { trustedOfficials, successionReady } from './endings';

export function successionOptions(s: GameState) {
  if (s.terminal || s.pc.health <= 0 || s.crisis.active || s.pc.rankIdx >= 8) return [];
  const support = trustedOfficials(s);
  const options: { id: string; note: string }[] = [];
  const handover = s.emp.age >= 50 || (s.emp.age >= 42 && s.coup.empWeakened);
  const strongest = Math.max(0, ...s.otherHeirs.filter(c => !c.adopted && c.gender === 'male').map(c => c.support));
  const young = s.children.filter(c => !c.deceased && c.gender === 'male' && c.age >= 6 && c.age < 15 && c.health >= 600 &&
    c.virtue >= 700 && c.support >= Math.max(800, strongest + 50) &&
    !s.children.some(other => other.gender === 'male' && other.id !== c.id && other.support >= c.support))
    .sort((a,b) => b.support - a.support)[0];
  if (s.year >= 8 && handover && young && s.pc.rankIdx >= 6 && s.pc.prestige >= 850 && s.pc.suspicion <= 300 && support >= 3) {
    options.push({ id: 'end_guardian', note: '奉遗诏扶立' + young.name + '，你在珠帘后接过了新朝的第一封奏疏。' });
  }
  if (s.year >= 12 && successionReady(s) && s.pc.prestige >= 900 && s.pc.cunning >= 900 && s.pc.popularity >= 650 &&
    s.pc.suspicion <= 250 && support >= 3 && s.children.some(c => !c.deceased && c.gender === 'male' && c.age >= 18 && c.titled &&
      c.talent >= 850 && c.virtue >= 700 && c.health >= 500 && c.support >= Math.max(780, strongest + 50))) {
    options.push({ id: 'end_two_courts', note: '新帝在正殿听政，你在慈宁宫接见地方来使。每遇朝中难断之事，母子各写一封议帖。' });
  }
  const princess = s.children.find(c => !c.deceased && c.gender === 'female' && c.titled && c.age >= 18 && c.health >= 600 &&
    c.talent >= 900 && c.virtue >= 800 && c.support >= 750);
  if (s.year >= 12 && princess && s.pc.rankIdx >= 5 && s.pc.popularity >= 700 && support >= 2) {
    options.push({ id: 'end_princess', note: '你力荐' + princess.name + '入阁。此后她递上的每一道折子，署的都是自己的名字。' });
  }
  const assets = s.court.market.playerHoldings;
  if (s.year >= 8 && s.pc.popularity >= 750 && s.pc.silver >= 6000 && !s.estate.debt && s.estate.auditRisk <= 35 &&
    ['land', 'grain', 'herb'].every(id => (assets[id] ?? 0) >= 5)) {
    options.push({ id: 'end_relief', note: '你把田契、药行和粮票一同交给善堂。今后再遇灾年，也不必等京城回信才开仓。' });
  }
  return options;
}

export function regencyScene(s: GameState, oath?: 'council' | 'seal'): TheaterState | undefined {
  const mandate = successionOptions(s).find(row => row.id === 'end_guardian');
  if (!mandate) return;
  const restore = oath === 'council' && s.pc.popularity >= 750 && s.pc.ruthless <= 400;
  return {
    event: 'regency', eventId: oath, location: oath ? '冠礼前夜' : '顾命 · 一架珠帘', bgKey: 'palace_hall',
    beatIdx: 0, done: false,
    beats: oath ? [
      { speaker: '旁白', sprite: s.pc.lookId, text: oath === 'council' ?
        '几年过去，三位顾命大臣在旧誓上签满了自己的名字。明日新君行冠礼，帘子还悬着。' :
        '这些年，发出去的每一道旨意，末尾都有你的朱印。今夜，新君亲自来取印。' },
      { speaker: '新帝', sprite: 'hero_m6', text: '母后，明晨上朝，我往身后看时，还能见着您吗？' }
    ] : [
      { speaker: '旁白', sprite: s.pc.lookId, text: mandate.note },
      { speaker: '顾命大臣', sprite: 'hero_m15', text: '陛下尚握不稳朱笔。明日起，奏章先送到何人手中？' }
    ],
    choices: (oath ? ['留帘听议，军国重事仍由两宫合署', ...(restore ? ['亲手剪断帘绳，将印交还'] : [])] :
      ['请三位顾命大臣共署，立下还政之约', '先送慈宁宫，亲自用印', '暂不封卷，继续本世']).map(label => ({ label, msg: '' }))
  };
}