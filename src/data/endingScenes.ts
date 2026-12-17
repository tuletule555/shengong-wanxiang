import type { GameState, TheaterBeat } from '@/types/game';
import { ENDINGS } from './events';
import { ENDING_EPILOGUES } from './flavor';

const scenes: Record<string, [string, string, string]> = {
  end_poison: ['chamber', '青黛', '宫门内等了一夜。守在床前的人最后一次问，该把灯挪去哪里。'],
  end_murder: ['hospital', '温叙白', '药房的原簿与那日在翠微宫用过的食具被一同封存。再开案时，你已听不见来人唤你。'],
  end_execution: ['palace_hall', '宣旨内侍', '内侍读完最后一道旨，才发现袖中抄错了一个时辰。他将稿纸收起，没人再问。'],
  end_cold_palace: ['submap_palace', '守门人', '朱门合拢前还有一线天光。守门人把原该收走的小灯，顺手留在门内。'],
  end_tunnel: ['blackmarket', '同行者', '洞口的石面比你记得的更冷。出去以后，远处已经有人撤去宫门的灯。'],
  end_elope_doc: ['hospital', '温叙白', '雨落在新药庐的瓦上。旧日抄过的方子搁在门边，封皮已经换了再平常不过的名字。'],
  end_elope_guard: ['submap_street', '同行者', '最后一道驿门确认过凭牒。递来另一匹马的人问：“这一程，去你想去的地方罢。”'],
  end_elope_other: ['submap_street', '同行者', '城门报晓时，你们已经出了最外一重关。旧名被收进一封信，此后无需再提。'],
  end_fakedeath: ['garden', '掌柜', '姑苏院门打开时，新雇的掌柜提着旧账。他问来日账册该署何名，只在名下留了一格空白。'],
  end_beloved: ['chamber', '皇帝', '昨夜的一盏茶到今早还温着。你翻开那张没有盖过印的旧笺，见到末尾新添的半行字。'],
  end_empress: ['palace_hall', '典礼官', '六宫新册第一次把宫人的冬炭与妃嫔的份例写在同一页。掌印人跪下，请你亲自查过再封。'],
  end_dowager_peace: ['cining', '新帝', '晨钟响起。新君来请安，仍像幼时一样把温热的第一盏茶敬给你。'],
  end_dowager_regent: ['palace_hall', '礼官', '读到新君的年号时，珠帘后传来一声简短的应诺。尚未获准的公文，还在你手边放得整整齐齐。'],
  end_dual_queen: ['palace_hall', '苏婉清', '苏婉清送来新制定的值册。她翻到最后一页，把签押的位置留成并排两格。'],
  end_emperor_female: ['palace_hall', '礼官', '百官依次唱名。你解下旧制的腰牌，踏过最后一级丹墀，廷议从此奉另一份历法书写。'],
  end_tycoon: ['submap_street', '诸行掌柜', '天还未亮，几处商号的灯已先亮了。为各号存进的第一笔新账，终于都用同一把算盘拨清。'],
  end_buddha: ['cining', '掌灯嬷嬷', '铜炉留下薄薄一层香灰。明天谁来记时都成，这一回灯芯可以由你自己拨。'],
  end_steppe_queen: ['observatory', '赫连烬', '草原第一场霜落过，旧关印在夕光下已经辨不出颜色。赫连烬说，再往北，就听得见你的新名字。'],
  end_shadow_broker: ['submap_palace', '匿名来客', '你把几封抄本分别收走。人们在殿上只听见新议起草，没人问那几个名字是如何落到同一册上。'],
  end_master_poet: ['garden', '宫廷乐师', '听到琴声的人不知你曾在何处学会这一曲。抄手等最后一个音落下，才在纸上写了题名。'],
  end_prison_debt: ['blackmarket', '府中录事', '最后一家商号的门贴上了封条。府衙收齐各户借据，叫人将旧掌柜与右厢来客送往别处问话。'],
  end_open_granary: ['garden', '渡口妇人', '新仓上的木牌不写姓氏，只写可领粮的时辰。你把最后一袋米搁到门口，等那个步行很远的人到了再开仓。'],
  end_winter_lanterns: ['submap_palace', '苏婉清', '窗下依次亮起从往年余炭换来的灯。今夜各宫的值谋牌第一次不必悬在门外。'],
  end_open_stage: ['submap_street', '柳惊鸿', '后台换了一块没有主人家名号的牌。师徒依次唱名，台下的空椅依旧为过路人留着。'],
  end_school: ['garden', '山长', '天才蒙蒙亮，学堂已经开门。门口那把替孩子们挡雨的旧伞，一年一年传到下一届手上。'],
  end_scholars: ['palace_hall', '新科主考', '金榜揭晓，那些素来排在末尾的村名，这回挤满了头一张红纸。'],
  end_ferry: ['submap_street', '船娘', '你从袖中摸出船钱，船娘摇头，指了指渡口那块磨平的石碑。'],
  end_fleet: ['submap_street', '老掌柜', '潮水把船送向海门。两岸人家头一回等着自己的船归港。'],
  end_names: ['garden', '史官', '案上多了一卷薄薄的列传。她们终于有了自己的生平，连最小的字也刻得清楚。'],
  end_letters: ['garden', '绣娘的外孙女', '回信一封接着一封，像当年那朵小梅花，一瓣瓣在纸上盛开。'],
  end_royal_vow: ['garden', '同行者', '宫灯的影子渐远。同行的人把旧玉牒交还礼官，取回了从前答应交给你的那半枚签。']
};

export const extraEndings: Record<string, { name: string; cat: string; chronicle: string }> = {
  end_murder: { name: '灯冷翠微 · 暗中遇害', cat: '中途折戟', chronicle: '宫门已阖，旧案从此无人当面作证。' },
  end_open_granary: { name: '灯火沿渡 · 十里义仓', cat: '归于寻常', chronicle: '那年空白处补上的名字，后来都能在粮仓领簿里找到。' },
  end_winter_lanterns: { name: '满宫灯暖', cat: '六宫共治', chronicle: '旧年炭簿最终留在六宫互助的新章前面。' },
  end_open_stage: { name: '千人同台', cat: '梨园旧梦', chronicle: '京中最受欢迎的戏台由台上的人同步记账，再无一房私契。' },
  end_school: { name: '桃李无门第', cat: '百年之计', chronicle: '乡塾长开，檐下坐满读书人。' },
  end_scholars: { name: '朱笔换春秋', cat: '百年之计', chronicle: '以无名之卷取天下之才。' },
  end_ferry: { name: '两岸不收钱', cat: '旧渡新生', chronicle: '渡船来去，不问贫富。' },
  end_fleet: { name: '万帆同契', cat: '旧渡新生', chronicle: '两岸人家共享海路。' },
  end_names: { name: '青史有名', cat: '列传', chronicle: '一卷新史，留住旧年宫人。' },
  end_letters: { name: '尺素还乡', cat: '列传', chronicle: '深宫旧信终归故里。' },
  end_royal_vow: { name: '宫门之外 · 同游山河', cat: '走出旧约', chronicle: '两人合上旧册，余生只写自己的名字。' }
};

export function endingPresentation(state: GameState, endId: string, epilogue: string) {
  const meta = ENDINGS.find((entry) => entry.id === endId) ?? extraEndings[endId];
  const base = ENDING_EPILOGUES[endId];
  const title = meta?.name ?? '平淡终老 · 功成身退';
  const poem = base?.poem ?? '「回望朱门远，余生各有归处。」';
  const finale = epilogue || base?.chronicle || extraEndings[endId]?.chronicle || '宫人封好旧册，你亲手交还了最后一枚宫门令牌。';
  const [bg, speaker, text] = scenes[endId] ?? ['garden', '青黛', '今晨庭前的水响仍与往日一样。青黛把卷册取来，问最后一页由谁执笔。'];
  const npc = state.npcs.find((entry) => entry.name === speaker);
  const sprite = speaker === '皇帝' ? 'emperor' : npc?.sprite ?? state.pc.lookId;
  const beats: TheaterBeat[] = [
    { speaker: speaker === '皇帝' ? state.emp.name : speaker, sprite, text },
    { speaker: '尾声', sprite: state.pc.lookId, text: finale },
    { speaker: '卷末', sprite: state.pc.lookId, text: poem }
  ];
  return { title, poem, finale, beats, bg };
}
