import type { GameState, TheaterState } from '@/types/game';
import { EMPEROR_CHAPTER_MOMENTS } from '@/data/emperorChapters';
import { EMPEROR_AUDIENCE_LABELS } from '@/data/emperorPersonalityEvents';
import { EMPEROR_TEMPERS, IMPERIAL_TOPICS } from '@/data/emperorRelations';
import { afterEffect } from './scores';
import { setVitalHealth } from './vitals';

export interface EmperorBond {
  version: 1;
  firstTurn: number;
  lastContact: number;
  lastMeaningful: number;
  lastReview: number;
  lastTrust: number;
  breaches: number;
  lastBreach: number;
  memories: Record<string, { kind: string; turn: number }>;
  commitmentTurn?: number;
  exclusive: 'none' | 'discussed' | 'active' | 'broken';
  exclusiveTurn?: number;
  repair?: { turn: number; ready: number; target: number };
  confidence?: { turn: number; due: number; choice: number; resolved?: boolean };
  petition?: { target: string; due: number; hit: boolean; evidence: boolean; loss: number; tone: string; procedure?: string };
  arrangements?: { step: number; turn: number };
}
const turn = (s: GameState) => ((s.year - 1) * 12 + s.month - 1) * 3 + s.xun;
const month = (s: GameState) => (s.year - 1) * 12 + s.month;
const clamp = (n: number, low = 0, high = 12) => Math.max(low, Math.min(high, n));
export const emperorTemper = (s: GameState) => EMPEROR_TEMPERS[s.emp.persId] ?? EMPEROR_TEMPERS.emp_suspicious;
function defaults(s: GameState): EmperorBond {
  return { version:1, firstTurn:turn(s), lastContact:turn(s), lastMeaningful:turn(s),
    lastReview:month(s), lastTrust:-999, breaches:0, lastBreach:-999, memories:{}, exclusive:'none' };
}
export const readEmperorBond = (s: GameState): EmperorBond => s.emp.bond ?? defaults(s);
export function ensureEmperorBond(s: GameState) {
  if (!s.emp.bond) {
    s.emp.bond = defaults(s);
    // Keep old vows and progress. New experiences still have to be played.
    const p = s.relationships.emperor;
    if (p?.committed) { p.stage = 5; s.emp.bond.commitmentTurn = Math.max(0,p.lastChapterTurn); }
  }
  return s.emp.bond;
}
function progress(s: GameState) {
  return s.relationships.emperor ??= { trust:0, stage:0, lastChapterTurn:-999 };
}
function fx(s: GameState, values: Partial<Record<'favor'|'suspicion'|'prestige'|'mood'|'family'|'popularity',number>>) {
  for (const [key,value] of Object.entries(values)) {
    const k = key as keyof typeof values;
    s.pc[k] = afterEffect(k,s.pc[k],value!,false,s.pc.growthProgress ??= {});
  }
}
function note(s: GameState, title: string, text: string) {
  s.chronicles.unshift({date:s.era+s.year+'年·'+s.month+'月',title,detail:text});
  s.chronicles.length = Math.min(400,s.chronicles.length);
}
export function imperialContact(s: GameState, meaningful = false) {
  const b=ensureEmperorBond(s);
  b.lastContact=turn(s);
  if (meaningful) b.lastMeaningful=turn(s);
}
export function rememberImperial(s: GameState, key: string, kind: string, trusted = true) {
  const b=ensureEmperorBond(s);
  imperialContact(s,true);
  if (b.memories[key]) return false;
  b.memories[key]={kind,turn:turn(s)};
  if (trusted && s.pc.suspicion<450 && b.breaches<3 && turn(s)-b.lastTrust>=6) {
    progress(s).trust=clamp(progress(s).trust+1); b.lastTrust=turn(s);
  }
  s.actionReadyTurns['imperial-service']=turn(s)+7;
  return true;
}
export function imperialBreach(s: GameState, reason: string, severity = 1) {
  const b=ensureEmperorBond(s);
  b.breaches=clamp(b.breaches+severity,0,6); b.lastBreach=turn(s);
  progress(s).trust=clamp(progress(s).trust-severity);
  if (b.repair) b.repair=undefined;
  note(s,'御前旧事',reason);
}
export function imperialContext(s: GameState) {
  const focus=emperorTemper(s).focus;
  const shift=['learning','novelty','evidence','boundary','mercy','decision','poetry','accounts','family','care','mood','discretion'].indexOf(focus);
  const topic=IMPERIAL_TOPICS[(Math.floor(turn(s)/3)+Math.max(0,shift))%IMPERIAL_TOPICS.length];
  const mood=['calm','busy','troubled'][(Math.floor(turn(s)/3)+Math.floor(s.emp.tyranny)%3)%3] ?? 'busy';
  const recent=Object.entries(readEmperorBond(s).memories).sort((a,b)=>b[1].turn-a[1].turn)[0];
  const clue=emperorTemper(s).clue+' 今日待议的是「'+topic.label+'」。'+
    (s.emp.health<450?'太医嘱咐短见少言。':mood==='busy'?'值事说案牍未清，宜简明回话。':mood==='troubled'?'一份迟来的急报让殿中比平日安静。':'随侍退到廊下，今日尚有闲暇。')+
    (recent && turn(s)-recent[1].turn<18?'他还记得前次未完的话。':'');
  return {topic,mood,clue};
}
export type ImperialReply = 'tea'|'counsel'|'family'|'poetry'|'care'|'remonstrate'|'review';

export interface AudienceReplyOption {
  id: ImperialReply;
  label: string;
  tag: string;
}

const AUDIENCE_REPLY_META: Record<ImperialReply, { label: string; tag: string }> = {
  tea: { label: '奉茶问安', tag: '日常' },
  counsel: { label: '借奏对为圣上分忧', tag: '政务' },
  poetry: { label: '论诗对弈 · 说自己的见解', tag: '雅谈' },
  care: { label: '先问医嘱，再陪伴侍疾', tag: '侍疾' },
  review: { label: '呈明往来副卷 · 核清疑处（20两）', tag: '释疑' },
  remonstrate: { label: '据事劝谏 · 提出不同意见', tag: '进谏' },
  family: { label: '替母族请托 · 可能耗用情面', tag: '私请' }
};

/**
 * 按当前场景条件（龙体、疑心、帝王心境与偏好）+ 轻度按旬轮换，动态生成 3–4 个御前奏对选项，
 * 避免每次进殿都堆满 7 个常驻按钮。
 */
export function getAudienceReplyOptions(s: GameState): AudienceReplyOption[] {
  const b = readEmperorBond(s);
  const p = s.relationships.emperor;
  const { mood } = imperialContext(s);
  const focus = emperorTemper(s).focus;
  const now = turn(s);
  const picked: ImperialReply[] = ['tea'];

  // 1. 强条件触发项（仅在满足场景条件时出现）
  if (s.emp.health < 750) picked.push('care');
  if (s.pc.suspicion >= 120 || b.breaches > 0) picked.push('review');

  // 2. 场景与性格契合池（带按旬确定性轮换）
  const pool: ImperialReply[] = [];
  if (mood === 'busy' || mood === 'troubled' || ['accounts', 'decision', 'mercy'].includes(focus)) {
    pool.push('counsel');
  }
  if (mood === 'calm' || ['learning', 'poetry', 'novelty', 'mood'].includes(focus)) {
    pool.push('poetry');
  }
  const hasEvidence = s.court.playerEvidence.some((id) => !s.court.usedEvidence.includes(id));
  if (hasEvidence || mood === 'troubled' || Math.max(s.pc.cunning, s.pc.prestige) >= 320 || ['mercy', 'evidence'].includes(focus)) {
    pool.push('remonstrate');
  }
  if (s.pc.rankIdx >= 2 && ((p?.trust ?? 0) >= 3 || focus === 'family' || s.pc.family < 350)) {
    pool.push('family');
  }

  // 补底保证至少有可议之事
  for (const fallback of ['counsel', 'poetry', 'remonstrate'] as ImperialReply[]) {
    if (!pool.includes(fallback)) pool.push(fallback);
  }

  // 按旬做轻度确定性轮换，使每次进殿不完全雷同且渲染稳定
  const uniquePool = pool.filter((id) => !picked.includes(id));
  const shift = uniquePool.length ? Math.abs(now * 3 + s.emp.persId.length) % uniquePool.length : 0;
  const rotated = [...uniquePool.slice(shift), ...uniquePool.slice(0, shift)];

  const maxCount = 4;
  for (const id of rotated) {
    if (picked.length >= maxCount) break;
    picked.push(id);
  }

  const overrides = EMPEROR_AUDIENCE_LABELS[s.emp.persId];
  return picked.map((id) => ({
    id,
    label: overrides?.[id]?.label || AUDIENCE_REPLY_META[id].label,
    tag: overrides?.[id]?.tag || AUDIENCE_REPLY_META[id].tag
  }));
}
export function resolveImperialReply(s: GameState, action: ImperialReply, rng=Math.random) {
  if (!['tea','counsel','family','poetry','care','remonstrate','review'].includes(action)) return;
  const b=ensureEmperorBond(s), p=progress(s), {topic,mood}=imperialContext(s), focus=emperorTemper(s).focus;
  const key='imperial-routine:'+action, fresh=(s.actionReadyTurns[key]??-1)<=turn(s);
  imperialContact(s);
  if(fresh)s.actionReadyTurns[key]=turn(s)+6;
  if (action==='tea') {
    const welcome=s.pc.suspicion<450&&fresh;
    fx(s,{favor:welcome?1:0,mood:1});
    if(welcome&&s.pc.suspicion<250)s.pc.suspicion=Math.max(0,s.pc.suspicion-3);
    return {accepted:welcome, message:welcome?'他接过茶，听你说了近况。普通问安能续来往，未必就此交付心事。':'茶盏由内侍接过。他没有责怪，也没有因此放下旧日的疑处。'};
  }
  if(action==='review') {
    if(!fresh)return {accepted:false,message:'原件刚核过，须等新的回执，不必反复自证。'};
    if(Math.max(s.pc.cunning,s.pc.talent)<350)return {accepted:false,message:'核对往来须才艺或心计达到350。'};
    if(s.pc.silver<20)return {accepted:false,message:'调取副卷与经手回执须银20两。'};
    s.pc.silver-=20;s.pc.suspicion=Math.max(0,s.pc.suspicion-25);
    return {accepted:false,message:'你把可核对的往来与经手回执说明白，御前留下一份副本。眼前的疑处缓和了，旧日失信仍须另行补救。'};
  }
  if (action==='family') {
    const allowed=p.trust>=4&&b.breaches===0&&s.pc.suspicion<300&&fresh&&focus!=='evidence'&&focus!=='discretion';
    if(allowed) { fx(s,{family:3,suspicion:2}); p.trust=Math.max(0,p.trust-1); }
    else fx(s,{suspicion:focus==='family'?2:4,favor:-1});
    return {accepted:false,message:allowed?'他准许按公例转呈这桩请托，并说明下回仍须论事。你用去了一分旧日情面。':'他没有应下私下的请托，只让有司循例受理。反复替母族求情会使他疑虑渐深。'};
  }
  if(action==='care') {
    if(s.emp.health>=750) {
      fx(s,{favor:focus==='care'?-1:0});
      return {accepted:false,message:'太医说无需另进药膳。他请你不必把平常起居也办成侍疾。'};
    }
    const respectful=s.pc.talent>=350&&fresh&&s.pc.suspicion<450;
    if(respectful) {
      setVitalHealth(s,'emperor',Math.min(800,s.emp.health+(focus==='care'?12:6)));
      fx(s,{favor:2,mood:2});
      rememberImperial(s,'care:'+s.year+':'+s.month,'care');
    }
    return {accepted:respectful,message:respectful?'你先听医嘱，再问他想怎样安排这一刻。没有添偏方，也没替他作主。':'药案已有安排。重复送汤没有改变病势，他请你先听太医与自己的意思。'};
  }
  let ability=action==='poetry'?s.pc.talent:action==='remonstrate'?(s.pc.cunning+s.pc.prestige)/2:s.pc[topic.skill];
  const evidence=s.court.playerEvidence.some(id=>!s.court.usedEvidence.includes(id));
  let bonus=0;
  if(action==='poetry')bonus=['learning','poetry'].includes(focus)?22:focus==='decision'?-20:0;
  if(action==='counsel')bonus=(focus==='accounts'&&topic.id==='accounts'||focus==='family'&&topic.id==='family'||focus==='mercy'&&topic.id==='relief'||focus==='decision'&&topic.id==='frontier')?20:0;
  if(action==='remonstrate')bonus=focus==='mercy'?15:['evidence','discretion'].includes(focus)?(evidence?18:-18):focus==='decision'?(s.pc.cunning>=600?12:-15):0;
  if(focus==='care'&&mood==='busy')bonus-=12;
  if(focus==='mood')bonus+=mood==='calm'?16:mood==='troubled'?-18:0;
  const familiar=b.memories[action+':'+topic.id];
  if(focus==='novelty'&&familiar&&turn(s)-familiar.turn<36)bonus-=25;
  if(focus==='care'&&s.emp.health<450)bonus-=18;
  const chance=clamp(28+ability*0.08+bonus-s.pc.suspicion*0.035+(p.trust>=6?8:0),8,90);
  const success=fresh&&rng()*100<chance;
  if(success) {
    fx(s,{favor:action==='remonstrate'?2:3,prestige:action==='poetry'?1:2});
    if(action==='counsel')s.pc.suspicion=Math.max(0,s.pc.suspicion-3);
    if(action==='remonstrate')s.pc.suspicion=Math.max(0,s.pc.suspicion-(evidence?8:2));
    rememberImperial(s,action+':'+topic.id,action==='poetry'?'learning':action==='remonstrate'?'candor':'service');
  } else {
    fx(s,{favor:fresh&&action==='remonstrate'?-1:0});
    if(fresh)s.pc.suspicion=Math.min(1000,s.pc.suspicion+(action==='remonstrate'?10:3));
  }
  return {accepted:success,message:success?
    action==='poetry'?'你们就一句旧论有了不同见解。他留下你的批注，未要求你附和。':
    action==='remonstrate'?'他先问缘由，再听替代的办法。意见未必全同，这次异议却被认真留下。':
    '这番奏对回应了眼前的难处。他让经手人继续核办，记下了你提出的办法。':
    fresh?'这番话没有解开眼前的难处。他保留原议，也没有因此更信任你。':'这件事才谈过不久。再说一遍没有新增进展，不妨等回报或换一种来往。'};
}
function experience(s: GameState) {
  const rows=Object.values(readEmperorBond(s).memories);
  return {count:rows.length,kinds:new Set(rows.map(x=>x.kind)).size};
}
export function emperorChapterBlock(s: GameState) {
  const p=s.relationships.emperor, stage=p?.stage??0, b=readEmperorBond(s);
  if(s.emp.deceased||s.emp.health<=0||s.pc.health<=0||s.terminal||s.crisis.active||s.pc.rankIdx>=8)return '此时不宜私下叙话。';
  if(s.pc.age<18||s.emp.age<18||!['both','unset',s.pc.gender].includes(s.emp.orientation))return '仍可循礼共事，眼下没有私人邀约。';
  if(stage>=5)return '';
  if(s.pc.suspicion>=[550,450,380,320,280][stage]||b.breaches>=2)return '旧疑尚在，先把未了的事说清。';
  const favor=[180,300,450,550,650][stage]-(s.emp.persId==='emp_ascetic'&&stage>=2?100:0);
  const elapsed=turn(s)-b.firstTurn, required=s.emp.persId==='emp_playboy'?[0,6,24,54,108]:[0,6,18,36,72];
  const e=experience(s);
  if(s.pc.favor<favor)return '他尚未主动留你谈这些私事，先从日常来往与共事开始。';
  if((p?.trust??0)<[0,2,4,6,8][stage])return '比起问安，他更想看彼此能否守住一件实在的托付。';
  if(e.count<[0,1,3,5,8][stage]||e.kinds<[0,1,2,3,3][stage])return '还缺少不同的共同经历，可论学、共事、听事或兑现托付。';
  if(elapsed<required[stage]||p&&turn(s)-p.lastChapterTurn<6)return '前次的话仍有余韵，让约定经过一些时日再谈。';
  if(s.emp.persId==='emp_obsessive'&&stage>=3&&!b.memories.boundary)return '未拆邀帖的事还没谈妥，先说清彼此的边界。';
  return '';
}
const stageLines=[
  '他叫随侍记下你的姓名，问起上回没有说完的意见。',
  '他把本来要交给值事的副卷留给你，愿意听一个不同的判断。',
  '散去的宫人没有立刻补上茶。他说起一件从前不愿让人知道的难处。',
  '这一回，话里没有试探的赏赐。你们先说清不同意见该怎样留下。',
  '他没有许诺一句话就消除所有分歧，而是问你愿怎样继续往后的日子。'
];
export function emperorChapter(s: GameState) {
  const stage=s.relationships.emperor?.stage??0;
  if(stage>=5||emperorChapterBlock(s))return;
  const t=emperorTemper(s);
  return {stage:stage+1,title:t.chapter[stage]};
}
function scene(s: GameState,id:string,title:string,text:string,labels:string[]): TheaterState {
  return {bgKey:emperorTemper(s).bgKey || 'palace_hall',location:title,npcId:'emperor',event:'emperor_bond',eventId:id,
    beats:[{speaker:s.emp.name,sprite:s.emp.lookId || 'emperor',text}],beatIdx:0,done:false,
    choices:labels.map(label=>({label,msg:''}))};
}
export function emperorBondHint(s: GameState) {
  const p=s.relationships.emperor,b=readEmperorBond(s);
  if(b.breaches>=2)return '旧事仍横在你们之间。问安可以续来往，解释与履约才能修补裂痕。';
  if(p?.committed)return b.exclusive==='active'?'六宫的安排已经落定。独处的承诺仍要在往后的相处里守住。':
    '你们已有约定，也各有职责。可以谈日常、共理旧事，或认真商量往后的相处方式。';
  return emperorChapter(s)?'他似乎还有话想留你单独说。':emperorChapterBlock(s);
}
export function imperialSceneOptions(s: GameState) {
  const b=readEmperorBond(s),p=s.relationships.emperor,now=turn(s), rows:{id:string;label:string}[]=[];
  if(s.emp.deceased||s.pc.rankIdx>=8||s.crisis.active||s.terminal)return rows;
  if((s.actionReadyTurns['imperial-case']??0)<=now&&s.pc.favor>=180)rows.push({id:'affair',label:'留步听一桩未决的事'});
  if(((p?.stage??0)>=2||(p?.trust??0)>=4)&&(!b.confidence||b.confidence.resolved)&&(s.actionReadyTurns['imperial-confidence']??0)<=now)rows.push({id:'confidence',label:'听他谈一件不便公开的旧事'});
  if(b.confidence&&!b.confidence.resolved&&now>=b.confidence.due)rows.push({id:'confidence_return',label:'回禀那件旧事的后续'});
  if(b.breaches>0)rows.push({id:'repair',label:b.repair?'回禀答应补办的事':'就先前的失信当面解释'});
  if(p?.committed&&(s.actionReadyTurns['imperial-life']??0)<=now)rows.push({id:'life',label:'说说往后的日常与共同的事'});
  if(p?.committed&&b.exclusive!=='active')rows.push({id:'exclusive',label:b.arrangements?'商议六宫后续安排':'谈一谈彼此是否愿意专一'});
  if(b.exclusive==='active')rows.push({id:'renegotiate',label:'重新商量独处之约'});
  if(b.memories['arrangements:done']&&b.exclusive==='broken')rows.push({id:'renew',label:'重新履行独处之约'});
  return rows;
}
export function openImperialScene(s: GameState,id:string): TheaterState|undefined {
  const b=ensureEmperorBond(s), t=emperorTemper(s), p=progress(s), now=turn(s);
  if(id==='chapter') {
    const ch=emperorChapter(s);if(!ch)return;
    const moment=EMPEROR_CHAPTER_MOMENTS[t.focus]?.[ch.stage-1];
    return scene(s,'chapter:'+ch.stage,ch.title,stageLines[ch.stage-1]+'\n'+(moment?.[0]??t.question),
      ch.stage===5?['愿彼此相守，也保留说不与商量的余地','仍愿作知己，今夜先不许下情约','来日再谈，不急着作答']:
      [moment?.[1]??t.options[0],moment?.[2]??t.options[1],'先听到这里，等想清楚再答']);
  }
  if(!imperialSceneOptions(s).some(x=>x.id===id))return;
  if(id==='affair')return scene(s,'affair','御案未决',t.opening+'\n'+t.question,[...t.options,'说明眼下无力承担，不轻易应承']);
  if(id==='confidence')return scene(s,'confidence','未公开的副卷',
    '一份旧案副卷牵涉无辜者，也藏着尚未查实的姓名。他问你愿怎样保管与处置，允你说出无法承担的部分。',
    ['封存姓名，答应查清后当面回报','为救被牵连者，只向负责核查的人透露必要材料','借密卷谋取母族利益','坦言不能独自承担，请另派有司同查']);
  if(id==='confidence_return')return scene(s,'confidence_return','副卷的回音',
    '约定的回报时辰到了。原卷、经手人的回执都在案上，这一回不能只用一句好听的话带过。',
    ['将核对的原件与处置经过一同交回（1 AP）','只说事情妥当，请他不必再问','说明还须核办，期限内再来回话']);
  if(id==='repair')return scene(s,'repair','把旧事说清',
    b.repair?'上回答应补办的事到了回话的时候。他等的是原件、经手人与实际补救，不是一份新礼。':
    '他没有立刻追究，也没有装作旧事不存在。你可以说清责任，答应分旬补做；也可以承认眼下尚无力承担。',
    [b.repair?'交回补办的原件与回执（1 AP）':'承认具体责任，答应分旬补做（1 AP）','以礼物和好话请他忘记（60两）','暂不许诺，等有办法再来']);
  if(id==='exclusive'||id==='renew')return scene(s,id,'将来的相处',
    b.arrangements?'六宫已有的人各有生活与份例。独处之约不能靠迁怒、夺俸或驱逐他人完成，仍需分别听取意愿、核明安置。':
    '他说，定情与只留一人是不同的承诺。若双方愿意，还须妥善处理六宫旧有的责任，不能把代价推给别人。',
    [b.arrangements?'继续核明旧例与自愿安置（1 AP，最后一步备银300两）':'问清彼此意愿，开始商议安排','接受彼此有情、仍各循宫中旧例','暂缓，不替任何人决定']);
  if(id==='renegotiate')return scene(s,id,'重新说清旧约','旧约仍在。若相处方式要改变，应先说明，而非让另一方从敬事房的消息中得知。',
    ['说明愿恢复循例召幸，先结束独处之约','保留旧约，也认真听彼此近来的难处']);
  const yearly=['案上的两套茶具','孩子与功课','两份不同的宫务意见','旧年一封没有烧掉的信','渐慢的脚步','来年的一日'];
  const i=(s.year+s.month)%yearly.length;
  const texts=[
    '他问要不要留一套常用茶具。你说出自己真正喜欢的茶，也问他是否愿意偶尔只坐着，不谈差事。',
    '皇嗣的功课与出路引来不同意见。你们可以逐个听孩子的意思，也可以为了体面替所有人先定好路。',
    '同一份宫务议帖有两种可行办法。两人是否可以保留异议，先试办再看结果？',
    '旧信上有早年的一句误解。如今再读，是否还要急着分出谁输谁赢？',
    '他说近来读完一卷书要多歇一回。你们谈起如何照顾身体，也谈不愿被旁人代作的决定。',
    '来年的同一日，你们想做些什么？一个能够兑现的小约定，也可以比盛大誓言更长久。'
  ];
  return scene(s,'life:'+s.year+':'+i,yearly[i],texts[i],['认真商量，留下彼此的偏好与不同意见','只选他爱听的话，替双方把决定都作了','今夜各自休息，改日再谈']);
}
function settled(s: GameState,text:string): TheaterState {
  note(s,'御前相处',text);
  return scene(s,'done','灯下回话',text,['依礼告退']);
}
export function decideImperialScene(s: GameState,index:number): {vn?:TheaterState;message?:string;done?:boolean} {
  const vn=s.vn;if(vn?.event!=='emperor_bond'||!Number.isInteger(index)||!vn.choices[index]||s.terminal||s.crisis.active||s.emp.deceased)return {};
  const id=vn.eventId??'',b=ensureEmperorBond(s),p=progress(s),t=emperorTemper(s),now=turn(s);
  if(id==='done')return {done:true};
  imperialContact(s);
  if(id.startsWith('chapter:')) {
    const n=Number(id.split(':')[1]);if(n!==p.stage+1||emperorChapterBlock(s))return {done:true};
    if(index===2)return {vn:settled(s,'你没有勉强应答。他将话留在下回，未把迟疑当作失信。')};
    if(n===5) {
      if(index===0) {p.stage=5;p.committed=true;p.lastChapterTurn=now;b.commitmentTurn=now;rememberImperial(s,'vow','vow',false);
        return {vn:settled(s,'你们约定继续相守，也保留商量与拒绝的余地。情约已定，生活与职责仍将继续；此约尚不是独宠之约。')};}
      s.actionReadyTurns['imperial-confidant']=now;
      return {vn:settled(s,'你们愿以知己相待，暂未定情。彼此的信任不因此被抹去。')};
    }
    const good=index===t.favored;
    if(good){p.stage=n;p.lastChapterTurn=now;fx(s,{favor:3,mood:2});rememberImperial(s,'chapter:'+n,'understanding',false);
      if(t.focus==='boundary')rememberImperial(s,'boundary','boundary',false);}
    else {fx(s,{favor:-2,suspicion:2});}
    const moment=EMPEROR_CHAPTER_MOMENTS[t.focus]?.[n-1];
    return {vn:settled(s,(good?moment?.[3]??t.responses[index]:'他听完后仍有保留，没有把尚未谈妥的话当作约定。')+(good?'这番话让你们向前走了一步。':'这一次尚未说到彼此心里，来日仍可再谈。'))};
  }
  if(id==='affair') {
    if((s.actionReadyTurns['imperial-case']??0)>now)return {done:true};
    if(index===2) {s.actionReadyTurns['imperial-case']=now+3;return {vn:settled(s,'你说明难处，没有应下办不到的事。他另请经手人接办。')};}
    s.actionReadyTurns['imperial-case']=now+9;
    const good=index===t.favored;
    if(good){fx(s,{favor:4,prestige:2});rememberImperial(s,'affair:'+s.emp.persId+':'+s.year,'responsibility');
      if(t.focus==='boundary')rememberImperial(s,'boundary','boundary',false);}
    else {fx(s,{favor:-3,suspicion:3});imperialBreach(s,t.responses[index]);}
    return {vn:settled(s,t.responses[index])};
  }
  if(id==='confidence') {
    if(b.confidence&&!b.confidence.resolved)return {done:true};
    if(index===3){fx(s,{mood:1});s.actionReadyTurns['imperial-confidence']=now+9;return {vn:settled(s,'他另请有司同查，知道你没有为讨好而许下无法承担的事。')};}
    b.confidence={turn:now,due:now+3,choice:index};
    if(index===2){fx(s,{family:5,suspicion:6,favor:-4});imperialBreach(s,'未公开的副卷被用来替母族谋利。',2);}
    else if(index===1){fx(s,{popularity:2,suspicion:2});p.trust=Math.max(0,p.trust-1);}
    return {vn:settled(s,index===0?'你收好副卷。三旬后须带回核查的结果，守密也包括按时履约。':index===1?
      '被牵连者暂得救助，私授的材料也有了去向。他要你三旬后说明披露的范围与缘由。':'母族得了一时便利，旧案的风声却已走漏。他不会因一盏茶便忘记这件事。')};
  }
  if(id==='confidence_return') {
    const c=b.confidence;if(!c||c.resolved||now<c.due)return {done:true};
    if(index===2)return {vn:settled(s,'你说明尚有原件待核，未谎称办妥。原定回报期限不因此延长。')};
    if(index===0&&s.ap<1)return {message:'核对回执需留一点行动。'};
    if(index===0&&Math.max(s.pc.cunning,s.pc.talent)<400)return {message:'核对原件还须才艺或心计达到400，可先修习再来，注意回报期限。'};
    if(index===0)s.ap--;
    c.resolved=true;s.actionReadyTurns['imperial-confidence']=now+18;
    if(index===0&&c.choice!==2) {
      rememberImperial(s,'confidence:'+c.turn,c.choice===0?'discretion':'mercy');
      if(c.choice===1){p.trust=clamp(p.trust+1);fx(s,{suspicion:-1});}
      return {vn:settled(s,c.choice===0?'副卷与原件对上，姓名没有外泄。他确认了你的守密与回报。':'救人的缘由和必要披露逐项核清。他仍保留追问，也理解了你没有拿秘密谋私。')};
    }
    if(index===1)imperialBreach(s,'旧卷的回报只剩一句空话，未能说清经手与去向。');
    return {vn:settled(s,'旧事仍有未解之处，需要实际补救。')};
  }
  if(id==='repair') {
    if(!b.breaches)return {done:true};
    if(index===2)return {vn:settled(s,'你没有再添一笔空诺，旧事仍留待以后处理。')};
    if(index===1) {
      if(s.pc.silver<60)return {message:'备礼需银60两。'};s.pc.silver-=60;fx(s,{mood:1});
      return {vn:settled(s,'礼物被照例登记，旧事没有因此消失。补救仍须落在实处。')};
    }
    if(s.ap<1)return {message:'补办旧事须留一点行动。'};
    if(!b.repair){s.ap--;b.repair={turn:now,ready:now+3,target:b.lastBreach};return {vn:settled(s,'责任已说清。你答应三旬后带回原件与回执，期间须亲自核办。')};}
    if(now<b.repair.ready)return {message:'经手人还未回话，三旬后再来复核。'};
    s.ap--;b.repair=undefined;b.breaches=Math.max(0,b.breaches-1);p.trust=clamp(p.trust+1);b.lastTrust=now;
    fx(s,{suspicion:-3});rememberImperial(s,'repair:'+now,'repair',false);
    s.storyHistory.imperial_repaired={result:'proof',turn:now};
    return {vn:settled(s,'补办的原件与回执核对清楚。一处裂痕开始愈合，往后仍要看你如何履约。')};
  }
  if(id==='exclusive'||id==='renew') {
    if(index===2)return {vn:settled(s,'此事暂缓，没有替任何一方作决定。')};
    if(index===1){b.arrangements=undefined;if(b.exclusive!=='broken')b.exclusive='none';return {vn:settled(s,'你们说清彼此有情，也接受暂循旧例。没有独宠的名目，亦不抹去情分。')};}
    const wait=s.emp.persId==='emp_playboy'?180:72;
    if(!p.committed||p.trust<10||b.breaches||s.pc.suspicion>=250||s.pc.favor<850||now-(b.commitmentTurn??now)<wait)
      return {message:'他愿继续相处，但尚不能许下这份承诺。先让旧约经过岁月、不同的共事与修复，再来认真商量。'};
    if(!b.memories['responsibilities']||!b.memories['life:care'])return {message:'旧有责任与日后的照顾还没商量清楚，可在日常共议中慢慢谈妥。'};
    if(id==='renew'&&b.memories['arrangements:done']){b.exclusive='active';b.exclusiveTurn=now;return {vn:settled(s,'你们重新确认了旧有安排与意愿，独处之约自今日恢复。')};}
    if(!b.arrangements){b.exclusive='discussed';b.arrangements={step:0,turn:now};return {vn:settled(s,'双方愿意认真商议。先分别听取六宫意愿、核明份例，六旬后再议下一步，不驱逐、不夺俸。')};}
    if(now-b.arrangements.turn<6)return {message:'各宫的回话与账目尚未核完，六旬后再议。'};
    if(s.ap<1||b.arrangements.step===1&&s.pc.silver<300)return {message:'核办需一点行动，最后落实安置另需备银300两。'};
    s.ap--;b.arrangements.step++;b.arrangements.turn=now;
    if(b.arrangements.step===1)return {vn:settled(s,'各宫意愿已分别听取，原有名分、子女照顾与份例照旧保障。再过六旬核明长久用度。')};
    s.pc.silver-=300;b.arrangements=undefined;b.exclusive='active';b.exclusiveTurn=now;
    rememberImperial(s,'arrangements:done','responsibility',false);
    s.consort.tabletId='';s.consort.summoned=false;s.consort.source='';
    return {vn:settled(s,'长久用度与自愿安置已核妥。往后不再循例召幸他宫，六宫原有生活与尊严仍受保障。独处之约已经生效。')};
  }
  if(id==='renegotiate') {
    if(index===0){b.exclusive='broken';b.exclusiveTurn=undefined;return {vn:settled(s,'你们先说清改变，再结束独处之约。往后恢复循例召幸，旧日情分不因坦诚商量自动破裂。')};}
    return {vn:settled(s,'旧约保留。你们把近来的难处说清，没有以沉默代替商量。')};
  }
  if(id.startsWith('life:')) {
    if(!p.committed||(s.actionReadyTurns['imperial-life']??0)>now)return {done:true};
    s.actionReadyTurns['imperial-life']=now+9;
    if(index===0) {
      const i=Number(id.split(':')[2]);
      rememberImperial(s,id,['daily','family','service','candor','care','vow'][i]);
      if(i===2||i===1)rememberImperial(s,'responsibilities','responsibility',false);
      if(i===4)rememberImperial(s,'life:care','care',false);
      fx(s,{favor:2,mood:3});return {vn:settled(s,'你们记下彼此真正的意思，也留下不同的意见。下一次相见，有了一件可以接着说的小事。')};
    }
    if(index===1){fx(s,{favor:-2});imperialBreach(s,'共同的决定被一人替双方作完，未听清另一方的意思。');}
    return {vn:settled(s,index===1?'好听的话很快说完，真正的问题却没有商量。':'今夜各自安歇，没有勉强，也没有失约。')};
  }
  return {done:true};
}
export function tickEmperorBond(s: GameState) {
  const b=ensureEmperorBond(s),now=turn(s),p=progress(s),messages:string[]=[];
  if(s.emp.deceased||s.pc.rankIdx>=8||s.terminal)return messages;
  const constrained=s.pc.health<300||s.emp.health<300||s.crisis.active||!!s.playerPoison;
  if(constrained&&b.confidence&&!b.confidence.resolved)b.confidence.due=Math.max(b.confidence.due,now+3);
  if(b.petition&&now>=b.petition.due) {
    const q=b.petition;b.petition=undefined;
    const actor=s.court.actors[q.target],npc=s.npcs.find(n=>n.id===q.target);
    if(actor?.status==='active'&&npc&&!npc.deceased) {
      if(q.hit){actor.profile.favor=Math.max(0,actor.profile.favor-q.loss);actor.profile.suspicion=clamp(actor.profile.suspicion+50,0,1000);
        npc.hostility=clamp(npc.hostility+90,0,1000);
        if(q.procedure==='accounts')actor.profile.silver=Math.max(0,actor.profile.silver-40);
        if(q.procedure==='family'&&q.evidence)fx(s,{prestige:1});
        if(q.evidence)rememberImperial(s,'report:'+q.target+':'+s.year,q.procedure==='mercy'?'mercy':'candor');
      }
      else {fx(s,{suspicion:q.evidence?2:5});if(!q.evidence)imperialBreach(s,'御前复核未能证实你的指摘。');}
      const text=q.tone+(q.hit?'复核后追责，涉事人的圣宠下降。':'复核未采信指摘，未据此罚人。');
      note(s,'御前核查回报',text);messages.push(text);
    } else note(s,'御前核查回报','涉事人已不在当值，原议中止，材料留档。');
  }
  if(b.confidence&&!b.confidence.resolved&&now>b.confidence.due+9) {
    b.confidence.resolved=true;imperialBreach(s,'副卷逾期未回报，旧约落了空。');fx(s,{favor:-4,suspicion:3});
    messages.push('御前遣人催问副卷的回报。失约已经留下疑处。');
  }
  if(month(s)<=b.lastReview)return messages;
  b.lastReview=month(s);
  const forced=s.pc.health<300||s.emp.health<300||s.crisis.active||!!s.playerPoison;
  if(forced) {
    b.lastContact=Math.min(now,b.lastContact+3);b.lastMeaningful=Math.min(now,b.lastMeaningful+3);
    return messages;
  }
  const absent=Math.floor((now-b.lastContact)/3), distant=Math.floor((now-b.lastMeaningful)/3);
  if(absent>=((p.stage??0)<2?4:2)) {
    const fast=s.emp.persId==='emp_playboy',slow=['emp_ascetic','emp_weak'].includes(s.emp.persId);
    const baseLoss=fast?Math.min(18,4+absent*2):slow?Math.min(6,absent):Math.min(12,2+absent);
    const loss=Math.max(1,Math.round(baseLoss*Math.min(1,s.pc.favor/650)));
    const old=s.pc.favor;s.pc.favor=Math.max(0,old-loss);
    if(old!==s.pc.favor)messages.push('久未往来，圣宠-'+(old-s.pc.favor)+'。');
    if(s.emp.persId==='emp_obsessive'&&p.committed){s.pc.suspicion=Math.min(1000,s.pc.suspicion+5);messages.push('他托人问起你的近况，未得到回话，心中又添疑虑。');}
  }
  if(distant>=6&&p.trust>0) {p.trust--;messages.push('许久没有共同办事或认真相谈，旧日的默契渐疏。');}
  for(const text of messages)note(s,'帝心往来',text);
  return messages;
}
export function imperialEndingOptions(s: GameState) {
  const p=s.relationships.emperor,b=readEmperorBond(s),now=turn(s);
  if(s.terminal||s.crisis.active||s.pc.rankIdx>=8||s.emp.deceased||s.pc.health<=0||s.emp.health<=0||
    s.pc.age<18||s.emp.age<18||s.pc.suspicion>=280||b.breaches)return [];
  const rows:{id:string;npcId:string;note:string}[]=[];
  const goodQuiet=['ally','secret','favor','shared'].includes(s.storyHistory.quiet_chamber?.result)||
    s.storyHistory.imperial_repaired?.result==='proof'&&s.storyHistory.imperial_repaired.turn>=(s.storyHistory.quiet_chamber?.turn??Infinity);
  if(!goodQuiet||!p||p.trust<8)return rows;
  if(experience(s).kinds>=3&&experience(s).count>=8&&now-b.firstTurn>=72)
    rows.push({id:'end_imperial_confidant',npcId:'emperor',note:'你们保留不同的意见，共担宫中的职责。你选择将此生写为一段帝心知己的旧事。'});
  if(!['both','unset',s.pc.gender].includes(s.emp.orientation))return rows;
  const elapsed=now-(b.commitmentTurn??now);
  if(p.committed&&p.trust>=9&&s.pc.favor>=800&&elapsed>=180&&b.memories.responsibilities&&b.memories['life:care'])
    rows.push({id:'end_imperial_years',npcId:'emperor',note:'五度春秋之后，旧约经得起平静与分歧。你选择在此封存相守的岁月。'});
  if(p.committed&&p.trust>=10&&s.pc.favor>=900&&b.exclusive==='active'&&now-(b.exclusiveTurn??now)>=36&&s.pc.suspicion<=250)
    rows.push({id:'end_beloved',npcId:'emperor',note:'独处之约已践行一年，六宫旧有责任亦未被丢下。你选择为这段一双人的相守写下终章。'});
  return rows;
}
