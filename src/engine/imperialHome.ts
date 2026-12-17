import { readEmperorBond, rememberImperial, imperialContact, imperialBreach } from './emperorBond';
import type { GameState, TheaterState } from '@/types/game';
import { currentTurn, actionOnCooldown, lockAction } from './actionLimits';
import { applyFx } from './formulas';
import { imperialLines } from '@/data/courtLife';
import { rngFor } from './courtPlan';
import { offerHomeStay } from './imperialAudience';

export interface HomeVisit {
  turn:number; status:'pending'|'offered'|'settled'|'missed';
  kind:'care'|'inspection'|'poetry'|'accounts'|'quiet'; step:number; reception?:number; stayChecked?:boolean;
}

export function atHome(s:GameState) {
  if(s.outerPass.outside)return false;
  if(s.tab==='room')return s.activeRoom==='chamber';
  if(s.tab==='map')return s.mapZone==='inner'&&s.selectedLocId==='loc_home';
  return ['chamber','archive','chronicle','schemes'].includes(s.tab);
}

export function homeVisitChance(s:GameState) {
  if(s.emp.age<12||s.emp.deceased||s.terminal||s.crisis.active||s.pc.health<=0||s.emp.health<350||s.pc.rankIdx>=8||
    s.consort.tabletId||s.consort.summoned||actionOnCooldown(s,'imperial-home'))return 0;
  const bases:Record<string,number>={emp_ascetic:0.003,emp_weak:0.005,emp_suspicious:0.007,
    emp_kind:0.015,emp_filial:0.01,emp_literary:0.014,emp_obsessive:0.023,
    emp_playboy:0.02,emp_fierce:0.008,emp_miser:0.01,emp_capricious:0.012,emp_disguised:0.008};
  let chance=(bases[s.emp.persId]??0.01)*(0.45+s.pc.favor/850);
  if(s.pc.health<350&&['emp_kind','emp_obsessive'].includes(s.emp.persId))chance*=1.6;
  if(s.pc.suspicion>=650)chance*=s.emp.persId==='emp_suspicious'||s.emp.persId==='emp_disguised'?1.7:0.5;
  const bond=readEmperorBond(s),trusted=(s.relationships.emperor?.trust??0)>=6;
  if(trusted&&s.relationships.emperor?.committed)chance*=s.emp.persId==='emp_obsessive'?2:1.5;
  if(bond.breaches>=2)chance*=0.6;
  if(s.emp.age>60)chance*=0.7;
  const hint=s.court.aiEnabled&&s.court.current?.source==='remote'?
    s.court.current.imperialVisits?.find(h=>h.month===s.month&&h.location==='loc_home'):undefined;
  if(hint&&Number.isFinite(hint.weight)&&hint.weight>=1&&hint.weight<=8)chance*=1+hint.weight/16;
  return Math.min(0.055,chance);
}

export function rollHomeVisit(s:GameState,rng=Math.random) {
  if(s.homeVisit&&s.homeVisit.turn<currentTurn(s)&&['pending','offered'].includes(s.homeVisit.status)){
    s.homeVisit.status='missed';
    homeChronicle(s,'御驾曾在翠微宫稍候，未及相见便有政务召回。','错过来访');
  }
  if(actionOnCooldown(s,'imperial-home-roll'))return false;
  lockAction(s,'imperial-home-roll',1);
  const chance=homeVisitChance(s);
  if(chance<=0||rng()>=chance)return false;
  lockAction(s,'imperial-home',18);
  const kind:HomeVisit['kind']=s.pc.suspicion>=650&&['emp_suspicious','emp_disguised'].includes(s.emp.persId)?'inspection':
    s.pc.health<350?'care':s.emp.persId==='emp_literary'?'poetry':s.emp.persId==='emp_miser'?'accounts':'quiet';
  s.homeVisit={turn:currentTurn(s),status:atHome(s)?'pending':'missed',kind,step:0};
  if(s.homeVisit.status==='missed')homeChronicle(s,'御驾临时转至翠微宫。你正在别处，宫人奉茶相候，圣上不久便回殿理政。','错过来访');
  return s.homeVisit.status==='pending';
}

function homeChronicle(s:GameState,text:string,title='御驾亲临'){
  s.chronicles.unshift({date:s.era+s.year+'年·'+s.month+'月',title,detail:text});
}

const visits:Record<HomeVisit['kind'],[string,string,string,string,string]> = {
 care:['寝殿探病','青黛匆匆掀帘，御驾已在廊下。案上的药还温着，圣上没有叫你起身行礼。','朕是来问病，不是来看你撑着精神。','请太医说明病势，留在榻边回话','把药藏好，强撑着起身奉茶'],
 inspection:['灯下来问','御驾来得突然，宫人正要收起案上的往来簿。圣上叫他们不必忙，只把灯挪近了一点。','朕来坐坐，为何这一本倒要急着收？','将能核对的往来照实说明','拣好听的话说，请圣上不必看琐事'],
 poetry:['素笺晚坐','圣上没带乐班，只带了一卷尚未题名的诗。青黛换过旧灯芯，屋里比往日亮了一些。','不说是谁写的，你先挑一句不满意的。','读完原诗，说一处可商榷的字','不问内容，先赞满卷都是佳句'],
 accounts:['小灶的账','御驾来时，宫人正报小灶这个月多用了两筐炭。圣上听了，示意别急着改口。','这笔多出来的用度，是虚耗，还是确有来由？','把天气、病人和用量一项项核明','先认奢费，许诺往后一律减半'],
 quiet:['不宣的来客','廊下只来两名随侍。青黛还没来得及换上好茶，圣上已在你平日坐的那把椅子上落座。','不必另备排场，朕只坐一刻。你方才在做什么？','照常奉茶，说说今日真正做过的事','急命宫人铺陈新物，把闲坐办成盛宴']
};

export function offerHomeVisit(s:GameState):TheaterState|undefined {
  const visit=s.homeVisit;
  if(!visit||visit.turn!==currentTurn(s)||!['pending','offered'].includes(visit.status)||
    s.terminal||s.crisis.active||s.theaterOpen||!atHome(s))return;
  visit.status='offered';
  const emperor=s.npcs.find(n=>n.id==='emperor');
  if(emperor){emperor.loc='loc_home';emperor.activity='在翠微宫稍坐';}
  return homeScene(s);
}

function homeScene(s:GameState):TheaterState {
  const v=s.homeVisit!, [title,opening,question,first,second]=visits[v.kind];
  const personal=imperialLines[s.emp.persId]?.[(v.turn+v.step)%4]??'朕今日不设问对，坐下说话便是。';
  return {bgKey:'chamber',location:'翠微宫 · '+title,event:'home_visit',beatIdx:0,done:false,
    beats:[{speaker:v.step===0?'旁白':s.emp.name,sprite:'emperor',text:v.step===0?opening:question+'\n'+personal}],
    choices:v.step===0?[{label:'依平日礼数迎驾，先听圣上来意',msg:''},{label:'说明此刻不适，托宫人如实回禀',msg:''}]:
      [{label:first,msg:''},{label:second,msg:''},{label:'请圣上稍坐，自己先处理眼前未完的差事',msg:''}]};
}

export function decideHomeVisit(s:GameState,index:number):{vn?:TheaterState;message?:string;stay?:boolean} {
  const v=s.homeVisit;
  if(!v||s.vn?.event!=='home_visit'||v.turn!==currentTurn(s)||v.status!=='offered'||
    !s.vn.choices[index]||!Number.isInteger(index)||s.terminal||s.crisis.active)return {};
  if(v.step===0&&index===0){v.step=1;return {vn:homeScene(s)};}
  v.status='settled';
  imperialContact(s);
  let text='';
  if(v.step===0){
    applyFx(s,{mood:2});
    text=v.kind==='care'?'圣上将太医留下，嘱你不必勉强起身，随后回殿。':'宫人照实回禀，圣上点了点头，没有叫你强撑着见驾。';
  } else if(index===0){
    applyFx(s,{favor:v.kind==='inspection'?1:3,mood:3,suspicion:-1});
    if(v.kind!=='inspection')rememberImperial(s,'home:'+v.kind+':'+s.year,v.kind==='care'?'care':'daily');
    text=v.kind==='inspection'?'账簿按时日一页页核过，疑处留待复查。圣上没再问宫人为何急着收书。':
      v.kind==='care'?'你说清了病势，圣上听完医嘱，让宫人按时送药，不必日日催你强打精神。':
      v.kind==='poetry'?'你指出那一字的轻重，圣上改过两次，又将原字圈回。素笺就留在你的案上。':
      v.kind==='accounts'?'用炭的实数一项项对上。该省的虚耗划去，病人的那一筐照旧留下。':
      '旧茶喝到半盏，圣上问了几件平日少有人在御前提起的小事。你也不必句句先猜圣意。';
  } else if(index===1){
    const distrust=['emp_suspicious','emp_disguised','emp_miser','emp_literary'].includes(s.emp.persId);
    applyFx(s,{favor:distrust?-2:1,suspicion:distrust?4:2,maskCrack:3});
    if(distrust)imperialBreach(s,'御驾来访时，关键细节被好听的话搪塞过去。');
    text=distrust?'圣上没有接过那句好听的话，反问方才被略过去的一处细节。告辞时，案上的册子仍被看了一眼。':
      '宫人忙着换茶布置，原本想说的家常却被礼数挤到后头。圣上没再久留。';
  } else {
    applyFx(s,{mood:2,favor:s.emp.persId==='emp_kind'?1:0});
    text='你说明还未做完的差事，圣上让你照常安排。离开时只嘱不必再添排场。';
  }
  const stay=v.step===1&&index===0&&offerHomeStay(s,rngFor(s.court.id+':home-stay:'+v.turn));
  if(!stay){
    const emperor=s.npcs.find(n=>n.id==='emperor');
    if(emperor){emperor.loc='loc_emperor';emperor.activity='御案理政';}
  }
  homeChronicle(s,text+(stay?'圣上另命随侍传话，今夜留在翠微宫。':''));
  return {vn:{bgKey:'chamber',location:'翠微宫 · 御驾亲临',event:'home_visit',eventId:stay?'stay':'done',
    beats:[{speaker:'旁白',sprite:'emperor',text:text+(stay?'\n御驾留宿，是否承恩由你自行决定。':'\n御驾离去，宫里又恢复了平日的声响。')}],
    beatIdx:0,done:false,choices:[{label:stay?'奉旨留宿 · 听旨':'送驾后收灯',msg:''}]},stay};
}
