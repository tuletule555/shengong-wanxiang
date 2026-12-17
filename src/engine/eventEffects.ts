import type { GameState, SpecialEventChoice } from '@/types/game';
import { applyFx } from './formulas';
import { isLiving } from './vitals';

// Old event prose contains base effect points. Receipts must come from settled values.
export function eventNarrative(text: string) {
  return text.replace(/（[^（）]*）/g, '').replace(
    /(圣宠|恩宠|威望|民望|势力|兵权亲和|兵权|心计|才艺|容貌|福缘|体质|健康|心境|忌惮|破绽)(?:大幅|暴涨|下降|提升|降低|增加|减少|微增|\s)*([+-])\s*\d+(?:\.\d+)?%?/g,
    (_, name: string, sign: string) => name + (sign === '+' ? '提升' : '降低')
  ).trim();
}

export function settleSpecialChoice(s: GameState, choice: SpecialEventChoice, rng = Math.random) {
  const receipt: string[] = [];
  const change = (label: string, before: number, after: number) => {
    if (before !== after) receipt.push(`${label}${after > before ? '+' : ''}${after - before}`);
  };
  if (choice.cost) { s.pc.silver -= choice.cost; receipt.push(`银两-${choice.cost}`); }
  receipt.push(...applyFx(s, choice.fx));
  if (choice.unlockNpc) {
    const npc = s.npcs.find(n => n.id === choice.unlockNpc);
    if (npc && isLiving(s, npc.id)) npc.unlocked = true;
  }
  for (const [kind, effect, factor] of [
    ['bond', choice.npcBond, 4], ['hostility', choice.npcHostility, 10]
  ] as const) {
    const npc = effect && s.npcs.find(n => n.id === effect.id);
    if (!npc || !effect || !isLiving(s, npc.id)) continue;
    const before = npc[kind] ?? (kind === 'bond' ? 400 : 300);
    npc[kind] = Math.max(0, Math.min(1000, before + effect.delta * factor));
    change(npc.name + (kind === 'bond' ? '交情' : '敌意'), before, npc[kind]);
  }
  if (choice.giveItem?.length) {
    const id = choice.giveItem[Math.floor(rng() * choice.giveItem.length)];
    const item = s.items.find(i => i.id === id);
    if (item) { item.qty++; receipt.push(`获得${item.name}`); }
  }
  if (choice.servantLoyalty) for (const servant of s.servants) {
    if (!isLiving(s, servant.id)) continue;
    const before = servant.loyalty ?? 80;
    servant.loyalty = Math.max(0, Math.min(100, before + choice.servantLoyalty));
    change(servant.name + '忠诚', before, servant.loyalty);
  }
  if (choice.rumorBoost && s.rumors[0]) {
    const rumor = s.rumors[0], before = rumor.spread;
    rumor.spread = Math.max(0, Math.min(100, before + choice.rumorBoost));
    change('流言传播', before, rumor.spread);
  }
  if (choice.estateUp) {
    const before = s.estate.monthlyIncome ?? 120;
    s.estate.monthlyIncome = Math.max(0, before + choice.estateUp);
    change('暗庄月入', before, s.estate.monthlyIncome);
  }
  return receipt;
}
