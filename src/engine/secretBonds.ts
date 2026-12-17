import type { GameState, NpcState, TheaterState } from '@/types/game';
import { extraRelationshipBlock } from './worldIdentity';
import { actionOnCooldown, canSocializeWithNpc, currentTurn } from './actionLimits';

type Scene = [string, string, string, string];
const paths: Record<string, Scene[]> = {
  concubine_shen: [
    ['一页错韵', '这首诗的末句不是我写的。你若知道是谁添的，可肯先让我自己去问？', '圈出异处，把诗稿交还', '把真迹夹进自己的书里，替她保管'],
    ['纸窗上的影子', '那人借我的诗递了请托帖。我若当众认领这首诗，你愿不愿和我并肩站着？', '与她联署，送原稿去查', '悄悄抄一份副本，留下证据'],
    ['合刊', '刻书师傅问我要两个名字。我想把往后所有的诗，都和你印在一处。', '与她并肩署名，定下终身之约', '珍重这份知音之情，暂不许诺']
  ],
  concubine_liu: [
    ['少一只燕子', '我做了两只纸鸢，一只给了扫院的小丫头。她说想家，我也想。你呢？', '把家乡的样子画在纸鸢上', '把自己的家书念给她听'],
    ['墙外的回音', '有人把纸鸢送回来了。纸上多了一个地址，原来那孩子的母亲还在京里。', '走明路，替她求一日省亲', '请熟识的商户代送一封平安信'],
    ['两根红线', '这几年我画了许多地方，画到最后，每一间屋子里都有你。你愿意同我住进去吗？', '把两根线系在一起，约定余生', '先收好纸鸢，等来年再答']
  ]
};

function eligible(s: GameState, n: NpcState) {
  return !!paths[n.id] && !s.terminal && !s.crisis.active && s.pc.health > 0 && s.pc.rankIdx < 8 &&
    s.pc.age >= 18 && n.age >= 18 && canSocializeWithNpc(s, n) && n.hostility < 250 &&
    (!n.orientation || n.orientation === 'both' || n.orientation === 'unset' || n.orientation === s.pc.gender);
}

export function secretInvitation(s: GameState, id: string) {
  const n = s.npcs.find(person => person.id === id);
  const p = s.relationships[id];
  const stage = p?.stage ?? 0;
  if(extraRelationshipBlock(s,id,stage))return;
  if (!n || !eligible(s, n) || p?.committed || stage > 2 || actionOnCooldown(s, 'relationship:' + id) ||
    n.bond < [600, 760, 920][stage] || (p?.trust ?? 0) < stage ||
    (p && currentTurn(s) - p.lastChapterTurn < 9) || (stage === 2 && !n.allied)) return;
  if (id === 'concubine_shen' ? s.pc.talent < 800 : s.pc.mood < 680) return;
  return { n, stage, scene: paths[id][stage] };
}

export function secretScene(s: GameState, id: string): TheaterState | undefined {
  const invite = secretInvitation(s, id);
  if (!invite) return;
  const { n, stage, scene: [title, text, yes, other] } = invite;
  const previous = s.storyHistory['private:' + id + ':' + (stage - 1)];
  const beats = [{ speaker: n.name, sprite: n.sprite, text }];
  if (previous) {
    const old = paths[id][stage - 1][2 + Number(previous.result)];
    beats.unshift({ speaker: '旁白', sprite: s.pc.lookId, text: '上回你选择了「' + old + '」。' +
      (previous.result === '0' ? '那日的事传遍了西苑。她今天特意等到众人走尽。' : '那是只在你二人之间提过的事。她轻轻合上门。') });
  }
  return { event: 'private', npcId: id, eventId: String(stage), location: title, bgKey: 'garden',
    beatIdx: 0, done: false, beats, choices: [yes, other, ...(stage < 2 ? ['改日再谈'] : [])].map(label => ({ label, msg: '' })) };
}

export function resolveSecret(s: GameState, id: string, stage: number, index: number) {
  const n = s.npcs.find(person => person.id === id);
  if (!n || !eligible(s, n) || (s.relationships[id]?.stage ?? 0) !== stage || !paths[id][stage]) return;
  const p = s.relationships[id] ??= { stage: 0, trust: 0, lastChapterTurn: -999 };
  p.lastChapterTurn = currentTurn(s);
  if (index === 2 || stage === 2 && index !== 0) return '这句话暂且留在心里，过些时日还可重提。';
  s.storyHistory['private:' + id + ':' + stage] = { result: String(index), turn: currentTurn(s) };
  p.stage++;
  p.trust = Math.min(12, p.trust + 1);
  n.bond = Math.min(1000, n.bond + 12);
  n.hostility = Math.max(0, n.hostility - 40);
  if (stage === 2) {
    p.committed = true;
    return id === 'concubine_shen' ? '她把你的名字刻进书版，约好来年起逢春在你的茶楼刊诗。待才艺达到920，忌惮不高于300，可在功成身退时赴约。' :
      '她将红线绕在你腕上，约好来年起逢秋携密道图和1800两赴江南。待忌惮不高于300，可在功成身退时赴约。';
  }
  if (index === 0) {
    s.pc.popularity = Math.min(1000, s.pc.popularity + 4);
    s.pc.suspicion = Math.min(1000, s.pc.suspicion + 30);
  } else s.pc.suspicion = Math.max(0, s.pc.suspicion - 30);
  return paths[id][stage][index + 2] + '。' + (index ? '这件事只有你们知道。' : '西苑传起了你们的故事。');
}

export function secretEnding(s: GameState, n: NpcState) {
  const p = s.relationships[n.id];
  if (!p?.committed || !eligible(s, n) || n.bond < 920 || !n.allied || s.pc.suspicion > 300 ||
    currentTurn(s) - p.lastChapterTurn < 9 || s.year <= Math.floor(p.lastChapterTurn / 36) + 1) return;
  if (n.id === 'concubine_shen' && [2,3,4].includes(s.month) && s.pc.talent >= 920 &&
    s.estate.shops.some(shop => shop.id === 'teahouse' && shop.owned && shop.status === 'open'))
    return { npcId: n.id, id: 'end_twin_ink', note: '你和沈知微将茶楼上层改作书坊，第一部合刊署着两个人的名字。' };
  if (n.id === 'concubine_liu' && [7,8,9].includes(s.month) && s.pc.silver >= 1800 &&
    s.items.some(i => i.id === 'rare_map_escape' && i.qty > 0))
    return { npcId: n.id, id: 'end_kites', note: '你与柳盈盈在江南开了一间纸鸢铺。春天一到，屋檐下就落满了燕子。' };
}
