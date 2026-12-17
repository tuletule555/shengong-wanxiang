import type { GameState, TheaterBeat } from '@/types/game';
import { dowagerAlive } from '@/engine/worldIdentity';

export function birthdayBeats(state: GameState): TheaterBeat[] {
  const queen = state.npcs.find((npc) => npc.id === state.queenState.holderNpcId);
  const dowager = dowagerAlive(state) ? state.npcs.find((npc) => npc.id === 'dowager') : undefined;
  const opening = state.emp.tyranny >= 65 ? '传旨，贺仪照行。边报未平，今日不许因朕的寿辰多征一例。' :
    state.emp.persId === 'emp_ascetic' ? '撤去第三巡酒，只留清茶。贺词慢慢念，朕听着。' :
    '诸位且坐。今日贺寿，愿来年城中少些离别，边关多几封平安信。';
  return [
    { speaker: '礼官', sprite: 'emperor', text: '三声钟磬过后，殿阶尽头次第亮起宫灯。礼官唱名，群臣整衣执笏，随乐声入席。' },
    queen && state.queenState.status === 'active'
      ? { speaker: queen.name, sprite: queen.sprite, text: '本宫率六宫敬贺万寿。今日诸位各凭心意，礼重礼轻，都按册唱名。' }
      : dowager ? { speaker: dowager.name, sprite: 'dowager', text: '免再劳六宫起身。传哀家的话，偏殿伺候的人，也各赏一盏热酒。' } :
        {speaker:'掌礼内侍',sprite:'maid_qingdai',text:'中宫无人主礼，今日六宫依御前仪注唱名。偏殿伺候的人，也按例各赏一盏热酒。'},
    { speaker: state.emp.name, sprite: 'emperor', text: opening },
    { speaker: '内侍', sprite: 'emperor', text: '灯影从金阶一路投到你足旁。内侍捧开礼簿，轻声问道：“轮到翠微宫了。今夜呈什么贺礼？”' }
  ];
}

export const COURT_MINI_SCENES: Record<string, { bgKey: string; beats: TheaterBeat[] }> = {
  receipt: {
    bgKey: 'submap_street',
    beats: [
      { speaker: '茶博士', sprite: 'rom_actor', text: '楼下正说到借尸还魂。茶博士收碗时压低嗓子：“雅座刚散，有人把一页账落在壶底。”' },
      { speaker: '旁白', sprite: 'rom_actor', text: '纸角沾着茶渍，数字下面只压了一方半干的印。雇车的人已经走到巷口。' }
    ]
  },
  attendant: {
    bgKey: 'hospital',
    beats: [
      { speaker: '药童', sprite: 'wen', text: '药炉忽然闷响了一声。药童拨开隔帘：“这两张单子写的是同一味药，只是递来的时辰对不上。”' },
      { speaker: '温叙白', sprite: 'wen', text: '“若要核，得留一份纸条给药房抄录。你先想清楚，今夜查下去，明早便会有人知道。”' }
    ]
  },
  rumor: {
    bgKey: 'garden',
    beats: [
      { speaker: '宫女', sprite: 'maid_qingdai', text: '花廊拐角有人丢下一句“那日门可没开”，另一人便低低笑了起来。' },
      { speaker: '青黛', sprite: 'maid_qingdai', text: '“我认得后头说话的人。小主若有意，我们就在这里等她把话讲完。”' }
    ]
  }
};
