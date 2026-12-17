import { rememberImperial, imperialBreach, imperialContact } from './emperorBond';
import type { GameState, TheaterState } from '@/types/game';
import { MAP_LOCATIONS } from '@/data/map';
import { isCourtDraftActive } from './palaceAccess';
import { supportingDialogue } from '@/data/relationshipDialogue';
import { RECRUITABLE_SERVANTS } from '@/data/rosters';
import { reactionOptions, disposition } from './lifeReactions';
import { officialPrivateScenes } from '@/data/officialPrivateScenes';
import { companionEpisodes, adultEpisodes } from '@/data/livingCourt';
import { lifeVignettes } from '@/data/lifeVignettes';
import { characterDetails, imperialLines, imperialScenes, type LifeScene } from '@/data/courtLife';
import { actionOnCooldown, canSocializeWithNpc, currentTurn, lockAction } from './actionLimits';
import { afterEffect } from './scores';
import { applyFx } from './formulas';
import { drawDialogue } from './dialogue';
import { canonicalPerson, ensurePalaceLife, rememberPerson } from './palaceLife';
import { characterAccess, recreatedLines } from './worldIdentity';
import { isLiving } from './vitals';

export function lifePerson(s: GameState, id: string) {
  if(!isLiving(s,id))return;
  if(!characterAccess(s,id))return;
  if(s.npcs.some(n=>n.id===id&&!n.unlocked))return;
  if([...s.npcs,...s.courtOfficials,...s.palaceServants,...s.servants,...s.children,...s.otherHeirs].some(p=>p.id===id&&p.deceased))return;
  const n = s.npcs.find(n => n.id === id && n.unlocked && !n.deceased);
  if (n && id !== 'emperor' && n.group !== 'servant' && !canSocializeWithNpc(s, n)) return;
  const p = n ?? s.courtOfficials.find(n => n.id === id && !n.deceased) ?? s.palaceServants.find(n => n.id === id && !n.deceased) ??
    s.servants.find(n => n.id === id && !n.deceased) ?? s.children.find(n => n.id === id && !n.deceased) ?? s.otherHeirs.find(n => n.id === id && !n.deceased) ??
    s.subordinates.find(n => n.id === id) ?? (isCourtDraftActive(s) ? s.courtCandidates.find(n => n.id === id) : undefined) ?? RECRUITABLE_SERVANTS.find(n => n.id === id);
  const doctors = { doctor_zhang: '张院正', doctor_lin: '林太医', doctor_chen: '陈药童' };
  const doctor = doctors[id as keyof typeof doctors];
  if (!p && !doctor) return;
  if (doctor && (s.tab !== 'room' || s.activeRoom !== 'hospital')) return;
  const child = s.children.some(n => n.id === id && n.age < 18) || s.otherHeirs.some(n => n.id === id && n.age < 18);
  return { id, name: id === 'emperor' ? s.emp.name : p?.name ?? doctor, sprite: p && 'sprite' in p ? p.sprite : p && 'gender' in p ?
    p.gender === 'female' ? child ? 'child_girl' : 'hero_f14' : child ? 'child_boy' : 'hero_m6' : 'wen', bond: p && 'bond' in p ? p.bond : 300,
    hostility: p && 'hostility' in p ? p.hostility : 0, person: p, child,
    role: child ? 'child' : id === 'emperor' ? 'emperor' : s.courtOfficials.some(o=>o.id===id) ? 'official' :
      id.startsWith('doctor_') || id === 'wen' ? 'doctor' : n?.group === 'harem' || id.startsWith('court_consort_') ? 'consort' : 'attendant' };
}

export function lifeLines(s: GameState, id: string) {
  const person = lifePerson(s, id);
  if (!person) return [];
  const [a, b, c] = characterDetails(id);
  const season = s.month < 4 ? '春寒还在，东西别急着搬出去。' : s.month < 7 ? '暑气上来了，我把要紧的事挪到清早做。' :
    s.month < 10 ? '这一阵秋风过后，旧纸又该重收了。' : '落雪以前，先把给值夜人的炭备好。';
  const memory = Object.entries(s.storyHistory).filter(([k,v]) => k.startsWith('life:' + id + ':') && !v.result.startsWith('pending')).at(-1);
  const intimate = (id === 'emperor' ? s.pc.favor : person.bond) >= 700;
  const tense = (id === 'emperor' ? s.pc.suspicion : person.hostility) >= 420;
  const lines = person.child ? [
    '我想自己答一次，先生总先问站在前面的人。',
    '昨天有个问题没答出来。我带来给你看，可不可以先别笑？',
    '我学会写别人的名字了，自己的倒越看越不满意。',
    '陪我看一会儿窗外罢。今天不问背书，好不好？',
    '给我的东西我记得，替我说过话的人，我也记得。',
    '等我长大，也要给等在门外的人搬一张椅子。'
  ] : [
    '我把' + a + '又翻过了一遍，上一回没想清的，这回倒找到了缘故。',
    '若有人问起' + b + '，请叫他当着我的面说，别多经过一张嘴。',
    '今日不求你替我撑场面，只求把原话带到。',
    '我手里的' + c + '不值多少银子，留着却有自己的用处。',
    season,
    intimate ? '旁人都走了。这回我想听你说说自己的事。' :
      tense ? '这话在外头听过了。你若也这么想，便当面说清。' : '咱们见面还少，先把这一桩小事办清楚罢。'
  ];
  if (id === 'emperor') lines.push(...(imperialLines[s.emp.persId] ?? []));
  if (memory) {
    const index = Number(memory[0].split(':').at(-1));
    const carefulMemory = scenes(s,id)[index]?.aftermath || '你上回肯听我把话说完，这回我也想听听你的难处。';
    const followup = memory[1].result === 'careful' ? carefulMemory :
      memory[1].result === 'bold' ? '那件事办得太快，后来收拾了许久。我想先把分歧说清。' :
      '那天你告辞以后，我另寻了法子。今日也可以讲给你听。';
    lines.unshift(id === 'emperor' && memory[1].result === 'careful' ?
      imperialScenes[index]?.aftermath ?? '上回的事，朕还记着。' : followup);
  }
  return lines;
}

function scenes(s: GameState, id: string): LifeScene[] {
  if (id === 'emperor') return imperialScenes;
  const p = lifePerson(s, id)!;
  const [a,b,c] = characterDetails(id);
  if (p.child) return [
    { title: '没有署名的功课', problem: p.name + '把一页写满改痕的纸推过来。先生要选一份给众人看，伴读的稿子却被压在最下面。', ask: '我想帮他，又怕先生说我多事。', careful: '把两份功课都呈上，让作者各自讲解', bold: '替他誊成整齐的一份，先交上去', good: '伴读终于站到了前面，两人还争论了最后一题。', risky: '誊稿很漂亮，先生却问不出谁做了哪一段。', aftermath: '' },
    { title: '被挪走的座位', problem: '讲学将开，窗边只剩一个位置。' + p.name + '抱着书，没有立刻坐下。', ask: '他昨天说过这里留给我，可今天他自己也想坐。', careful: '请两人商量轮换，今日先让对方', bold: '按身份排位，叫伴读挪去门边', good: '两人约好隔日轮换，把书桌一起挪近了些。', risky: '窗边只剩一人读书，门边那一席渐渐不再举手。', aftermath: '' },
    { title: '小匣里的一文钱', problem: p.name + '想给门外卖花的人一枚铜钱，却拿不准这是不是在买花。', ask: '我不想要花，他也能收钱么？', careful: '先问卖花人的意思，再商量帮忙', bold: '让随从把花全买下来，立刻赏给众人', good: '卖花人只求别堵住小门。孩子亲自把小凳挪到墙边。', risky: '花顷刻分光，摊位却被后来等赏的人围住了。', aftermath: '' }
  ];
  if(s.courtOfficials.some(o=>o.id===id))return [...adultEpisodes(id),...officialPrivateScenes];
  if(id.startsWith('court_consort_') || id.startsWith('royal_heir_') || s.otherHeirs.some(n=>n.id===id)) return adultEpisodes(id);
  return [
    ...(lifeVignettes[id] ? [lifeVignettes[id]] : []),
    { title: a + '的两份落款', problem: p.name + '拿出' + a + '。两份落款相差一日，替班人的名字被挤在了纸角。', ask: '照旧签下去，今日便能结案。可这个人，明日该找谁说理？',
      careful: '请经手人一同核对，原卷暂缓落款', bold: '替对方先补落款，再按惯例结案',
      good: '你们找齐交接的人，漏记的那一班终于有了姓名。对方留下一份副本，约好有事再谈。',
      risky: '差事按时结了，纸角那个人却来问是谁替他签的名。' + p.name + '看向你，没再替你作答。', aftermath: '' },
    { title: b + '与旧人情', problem: '有人托' + p.name + '为' + b + '破一回例。递来的包裹就搁在桌边，尚未拆封。', ask: p.role === 'official' ? '若承这份人情，往后每一张条陈都要还债。' : '人都说只是顺手，你说我该怎样回话？',
      careful: '把托付说明白，请对方按原手续来', bold: '先替来人办了，换取他往后的照应',
      good: '包裹原封送回。对方虽不高兴，往后却知道哪些事不必再试。' + p.name + '把话说在前头，也替你省下了麻烦。',
      risky: '来人答应日后相助，却在告退前又提出一件小事。那件小事，已没有方才那样容易推开。', aftermath: '' },
    ...(companionEpisodes[id as keyof typeof companionEpisodes] ?? []),
    { title: c + '失而复得', problem: p.name + '的' + c + '被人送回，外面却多缠了一根不属于原物的绳。', ask: '失物回来是好事，只怕有人要我欠一笔不明不白的账。',
      careful: '当面谢过拾物者，只把经过记下', bold: '在众人面前厚赏，把此人收作耳目',
      good: '拾物者说清了来路，又主动指出绳子是何处换的。一桩本要传成秘闻的小事，终于停在了这间屋里。',
      risky: '赏钱当众发下。入夜后，已有第二个人带着另一件失物来候。' + p.name + '将收赏者的名字另记了一笔。', aftermath: '' }
  ];
}

function imperialSceneFits(s: GameState, index: number) {
  const loc = s.npcs.find(n => n.id === 'emperor')?.loc;
  if (index === 0) return s.month >= 3 && s.month <= 9;
  if (index === 5) return s.emp.health < 750 || s.emp.persId === 'emp_weak';
  if (index === 6) return ['emp_fierce','emp_suspicious'].includes(s.emp.persId) || s.pc.military >= 350;
  if (index === 7) return ['emp_ascetic','emp_filial'].includes(s.emp.persId) || loc === 'loc_observatory' || loc === 'loc_dowager';
  if (index === 8) return [1,2,8,12].includes(s.month);
  if (index === 9) return [11,12,1,2].includes(s.month);
  if (index === 10) return loc === 'loc_teahouse';
  return true;
}

export function lifeCatalog(s: GameState,id: string) {
  return lifePerson(s,id) ? scenes(s,id) : [];
}

export function nextLifeEpisode(s: GameState, id: string) {
  const p = lifePerson(s, id);
  if (!p || s.terminal || s.crisis.active || s.theaterOpen) return;
  const catalog = scenes(s, id);
  const pending = catalog.findIndex((_,i) => s.storyHistory['life:' + id + ':' + i]?.result === 'pending');
  if (pending >= 0) return { person: p, index: pending, scene: catalog[pending], resume: true };
  if (actionOnCooldown(s, 'life-events') || actionOnCooldown(s, 'life:' + id)) return;
  // 三旬内同一人只办一件事。选过的结果供后续对白引用。
  const eligible = catalog.map((scene,i)=>({scene,i})).filter(({i}) => !s.storyHistory['life:' + id + ':' + i] &&
    (id !== 'emperor' || imperialSceneFits(s,i)) &&
    (id !== 'emperor' || s.pc.favor >= 200 + (i % 6) * 45));
  if (!eligible.length) return;
  const seed = Array.from((s.court.id || s.pc.name)+':'+id+':'+s.year+':'+s.month).reduce((sum,c)=>Math.imul(sum^c.charCodeAt(0),16777619)>>>0,2166136261);
  const selected = eligible[seed % eligible.length];
  return { person: p, index:selected.i, scene:selected.scene };
}

export function startLifeEpisode(s: GameState, id: string, alreadyPaid = false): TheaterState | undefined {
  const next = nextLifeEpisode(s, id);
  if (!next || !next.resume && !alreadyPaid && s.ap < 1) return;
  const inner=ensurePalaceLife(s).people[canonicalPerson(s,id)];
  if(inner)inner.met=true;
  if (!next.resume && !alreadyPaid) s.ap--;
  if (!next.resume) { lockAction(s, 'life-events', 2); lockAction(s, 'life:' + id, 6); }
  const { scene, index, person } = next;
  s.storyHistory['life:' + id + ':' + index] = { result: 'pending', turn: currentTurn(s) };
  return lifeScene(s, id, index, scene, person, false);
}

function lifeScene(s: GameState, id: string, index: number, scene: LifeScene, p: NonNullable<ReturnType<typeof lifePerson>>, second: boolean): TheaterState {
  const loc = s.npcs.find(n => n.id === id)?.loc;
  const response = reactionOptions(s,id,scene.careful,scene.bold);
  const bgKey = MAP_LOCATIONS.find(place => place.id === loc)?.bg ??
    (p.role === 'doctor' ? 'hospital' : p.role === 'official' ? 'palace_hall' : p.role === 'attendant' ? 'submap_palace' : 'garden');
  return {
    bgKey,
    location: p.name + ' · ' + scene.title, event: 'life', npcId: id, eventId: String(index), lifeStep: second ? 1 : 0,
    beats: [{ speaker: second ? p.name : '旁白', sprite: p.sprite, text: second ? response.introduction + '\n' + scene.ask.replaceAll('{a}',p.name) + '\n' + response.response : scene.problem.replaceAll('{a}',p.name) }],
    beatIdx: 0, done: false,
    choices: second ? [{ label: response.first + '（费银20）', msg: '' }, { label: response.second, msg: '' },
      { label: '说明难处，留待对方自行决断', msg: '' }] :
      [{ label: '先听对方把话说完', msg: '' }, { label: '眼下不便插手，依礼告辞', msg: '' }]
  };
}

export function decideLifeEpisode(s: GameState, index: number): { vn?: TheaterState; message?: string } {
  const vn = s.vn;
  if (s.terminal || s.crisis.active || !Number.isInteger(index) || index < 0 || index > 2 || !vn?.choices[index]) return {};
  if (!vn || vn.event !== 'life' || !vn.npcId) return {};
  const id = vn.npcId, p = lifePerson(s, id), n = Number(vn.eventId);
  if (!p || !Number.isInteger(n)) return {};
  const scene = scenes(s, id)[n], key = 'life:' + id + ':' + n;
  if (!scene || s.storyHistory[key]?.result !== 'pending') return {};
  if (vn.lifeStep === 0 && index === 0) return { vn: lifeScene(s, id, n, scene, p, true) };
  if (vn.lifeStep === 1 && index === 0 && s.pc.silver < 20) return { message: '还须二十两办差银，也可说明难处。' };
  const choice = vn.lifeStep === 0 || index === 2 ? 'withdraw' : index === 0 ? 'careful' : 'bold';
  s.storyHistory[key] = { result: choice, turn: currentTurn(s) };
  const npc = s.npcs.find(n => n.id === id);
  if (choice !== 'withdraw') {
    const obj = p.person;
    const pragmatic = ['pragmatic','independent'].includes(disposition(s,id));
    if (obj && 'bond' in obj) obj.bond = afterEffect('bond', obj.bond, choice === 'careful' ? 5 : pragmatic ? 6 : -2);
    if (obj && 'hostility' in obj && choice === 'bold') obj.hostility = afterEffect('hostility', obj.hostility, pragmatic ? 1 : 5);
    if (npc && choice === 'bold' && npc.hostility >= 420) npc.allied = false;
    const child = s.children.find(n => n.id === id);
    if (child) {
      if (choice === 'careful') child.virtue = afterEffect('virtue', child.virtue, 3);
      else child.recklessness = Math.min(100, child.recklessness + 4);
    }
    const attendant = s.servants.find(n => n.id === id);
    if (attendant && choice === 'careful') attendant.loyalty = Math.min(100, attendant.loyalty + 2);
    applyFx(s, choice === 'careful' ? { silver: -20, cunning: 3, popularity: 2, mood: 2 } :
      { family: 4, suspicion: 3, ruthless: 2 });
    if (id === 'emperor') {
      imperialContact(s, true);
      const pragmatic = ['pragmatic','proud','independent'].includes(disposition(s,id));
      applyFx(s, { favor: choice === 'careful' ? (pragmatic ? 1 : 3) : (pragmatic ? 2 : -2) });
      if (choice === 'careful' || pragmatic) rememberImperial(s,key,choice === 'careful' ? 'service' : 'candor');
      else imperialBreach(s, '御前听事未顾及后续，留下了一处失信。');
    }
  }
  const acceptance = choice === 'bold' ? (['pragmatic','independent'].includes(disposition(s,id)) ?
    '对方认可你先解困局的用意，但提醒余下的代价还须自己承担。' : '对方没有立刻领情，反问是否把省下的麻烦转给了旁人。') : '';
  const text = (choice === 'careful' ? scene.good : choice === 'bold' ? scene.risky : p.name + '收起案上的东西。你没许下办不到的事，对方也没强留。') + acceptance;
  rememberPerson(s,id,scene.title+' · '+text);
  s.chronicles.unshift({ date: s.era + s.year + '年·' + s.month + '月', title: scene.title, detail: text });
  return { vn: { ...vn, event: undefined, lifeStep: undefined, beats: [{ speaker: '旁白', sprite: p.sprite, text }],
    choices: [], beatIdx: 0 } };
}

export function drawLifeLine(s: GameState, id: string, child = false) {
  const remade=recreatedLines(s,id);
  if(remade.length)return drawDialogue(s,'recreated:'+id,remade);
  const young = lifePerson(s,id)?.child ?? child;
  return drawDialogue(s, 'life-talk:' + id + ':' + (young ? 'young' : s.month < 7 ? 'first' : 'second'), [...lifeLines(s,id), ...supportingDialogue(id,young)]);
}
