import type { GameState } from '@/types/game';
import { canBackCourt } from './officialStatus';
import { MAP_LOCATIONS } from '@/data/map';
import { dowagerAlive, worldText } from './worldIdentity';

export type ExitMethod = 'badge' | 'rank' | 'edict' | 'guard' | 'marshal' | 'bribe' | 'sneak' | 'tunnel';
export interface ExitRoute {
  id: ExitMethod; label: string; detail: string; block: string; ap: number; silver: number; chance: number; covert: boolean;
}
export const outerMonthKey = (s: GameState) => s.year + '_' + s.month;
export const outerKey = (s: GameState) => s.year + '_' + s.month + '_' + s.xun;
const owns = (s:GameState,id:string) => s.items.some(item => item.id===id && item.qty>0);

export function exitBlock(s:GameState) {
  if(s.terminal || s.pc.health<=0)return '本世已经结束，无法再出宫。';
  if(s.crisis.active)return '御前案件尚未结案，宫门暂停放行。';
  return '';
}

export function hasSafeOuterPass(s:GameState):{ok:boolean;reason:string} {
  const block=exitBlock(s);
  if(block)return {ok:false,reason:block};
  const month=s.outerPass?.grantedMonthKey || s.outerPass?.grantedXunKey?.split('_').slice(0,2).join('_');
  const valid=month===outerMonthKey(s);
  return {ok:valid,reason:valid?(s.outerPass.method?.replaceAll('本旬','本月').replaceAll('换旬','换月')||'本月已核验通行，换月回宫后须重新验放'):
    s.outerPass?.grantedXunKey?'原通行许可已经到期，请在宫门重新验放。':'尚未办理本月通行，请先到宫门验放。'};
}

export function exitRoutes(s:GameState):ExitRoute[] {
  const block=exitBlock(s);
  const lu=s.npcs.find(n=>n.id==='lu');
  const dowager=dowagerAlive(s)?s.npcs.find(n=>n.id==='dowager'):undefined;
  const huo=s.courtOfficials.find(n=>n.perkKey==='gate_pass'&&canBackCourt(n)&&n.bond>=650);
  const attempted=s.outerPass?.attemptedXunKey===outerKey(s);
  const chance=Math.min(88, Math.max(8,30+s.pc.cunning*0.045-s.pc.suspicion*0.022+
    (owns(s,'intel_makeup_kit')?22:0)-(s.emp.persId==='emp_suspicious'?8:0)));
  const routes:ExitRoute[]=[
    {id:'badge',label:'持腰牌验放',detail:'腰牌可重复使用，每月首次须验放。易容匣与密道图另作潜出之用。',block:owns(s,'intel_disguise_pass')?'':'尚无出宫腰牌。',ap:0,silver:0,chance:100,covert:false},
    {id:'rank',label:'依高位仪制验放',detail:'皇贵妃及以上可依仪制出宫，本月登记后通行。',block:s.pc.rankIdx>=6?'':'须位至皇贵妃。',ap:0,silver:0,chance:100,covert:false},
    {id:'edict',label:'请领本月省亲牌',detail:'须妃位，或太后愿意为你作保。',block:s.pc.rankIdx>=4||dowager?.unlocked&&dowager.bond>=650&&dowager.hostility<300?'':'须妃位，或太后好感650且敌意低于300。',ap:1,silver:0,chance:100,covert:false},
    {id:'guard',label:'请陆统领安排护送',detail:'交情与过节均须合适，护送当月有效。',block:lu?.unlocked&&!lu.deceased&&lu.bond>=600&&lu.hostility<300&&(!s.court.actors.lu||s.court.actors.lu.status==='active')?'':'须认识陆沉舟，交情600且敌意低于300。',ap:1,silver:0,chance:100,covert:false},
    {id:'marshal',label:'请京营官员验放',detail:'须在任门禁官员有足够实权，且交情650、没有宿仇。',block:huo?'':'须有门禁职权的在任实权朝臣，交情650且无宿仇。',ap:1,silver:0,chance:100,covert:false},
    {id:'bribe',label:'买通守门管事',detail:'私放存在风险，失败也不退银；每旬仅试一次潜出。',block:attempted?'本旬已经尝试过私放或潜出。':'',ap:1,silver:60,chance:Math.max(12,Math.min(78,65-s.pc.suspicion*0.04-(s.emp.persId==='emp_suspicious'?12:0))),covert:true},
    {id:'sneak',label:owns(s,'intel_makeup_kit')?'用易容匣乔装潜出':'乔装宫人潜出',detail:'心计、忌惮、帝王性格与易容匣影响检定。成功仍添破绽。',block:attempted?'本旬已经尝试过私放或潜出。':'',ap:1,silver:0,chance,covert:true},
    {id:'tunnel',label:'循密道潜出',detail:'密道图只指示路线，仍有巡防风险；每旬仅试一次潜出。',block:!owns(s,'rare_map_escape')?'须持皇城密道图。':attempted?'本旬已经尝试过私放或潜出。':'',ap:1,silver:0,chance:Math.max(32,Math.min(92,85+s.pc.cunning*0.01-s.pc.suspicion*0.035)),covert:true}
  ];
  return routes.map(route=>({...route,label:worldText(s,route.label),detail:worldText(s,route.detail),block:worldText(s,block||route.block)}));
}

export function requestExit(s:GameState,id:ExitMethod,rng=Math.random) {
  const block=exitBlock(s);if(block)return {ok:false,message:block};
  if(hasSafeOuterPass(s).ok)return {ok:true,message:'本月已验放，无须重复办理。'};
  const route=exitRoutes(s).find(r=>r.id===id);
  if(!route||route.block)return {ok:false,message:route?.block||'没有这条出宫途径。'};
  if(s.ap<route.ap)return {ok:false,message:'办理这条途径须有'+route.ap+'行动点。'};
  if(s.pc.silver<route.silver)return {ok:false,message:'须备银'+route.silver+'两。'};
  s.ap-=route.ap;s.pc.silver-=route.silver;
  if(route.covert){
    s.outerPass.attemptedXunKey=outerKey(s);
    const passed=rng()*100<route.chance;
    const risk=passed?(id==='bribe'?20:30):80;
    const modifier=s.emp.persId==='emp_suspicious'?1.25:s.emp.persId==='emp_kind'?0.75:1;
    s.pc.suspicion=Math.min(1000,s.pc.suspicion+Math.round(risk*modifier));
    s.pc.maskCrack=Math.min(100,s.pc.maskCrack+(passed?4:10));
    if(!passed)return {ok:false,message:'宫门盘查未过，你已退回内廷。本旬不可再试私放或潜出，仍可循正规途径申请。'};
  }
  s.outerPass={...s.outerPass,grantedXunKey:outerKey(s),grantedMonthKey:outerMonthKey(s),route:id,outside:true,
    method:route.label+' · 本月已验放，换月回宫'};
  return {ok:true,message:s.outerPass.method};
}

export function returnToInner(s:GameState) {
  const physicallyOutside=!!s.outerPass.outside;
  s.outerPass.outside=false;
  const roomOutside=s.tab==='room'&&s.activeRoom==='blackmarket';
  const mapOutside=s.mapZone==='outer'||MAP_LOCATIONS.some(l=>l.id===s.selectedLocId&&l.zone==='outer');
  s.mapZone='inner';s.mapLevel=1;s.selectedSubIdx=null;
  if(mapOutside)s.selectedLocId='loc_home';
  if(roomOutside){s.tab='chamber';s.activeRoom='';}
  return physicallyOutside||roomOutside||mapOutside;
}

export function recallExpiredOuting(s:GameState) {
  if(hasSafeOuterPass(s).ok)return false;
  const outside=!!s.outerPass.outside||s.mapZone==='outer'||s.tab==='room'&&s.activeRoom==='blackmarket'||
    MAP_LOCATIONS.some(l=>l.id===s.selectedLocId&&l.zone==='outer');
  return outside?returnToInner(s):false;
}
