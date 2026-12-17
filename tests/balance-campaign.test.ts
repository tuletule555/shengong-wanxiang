import {describe,it,expect,vi} from 'vitest';
// @ts-expect-error This Node-only audit uses a built-in module; production has no Node type dependency.
import {readFileSync,writeFileSync} from 'node:fs';
import {ORIGINS} from '@/data/creation';
import {createInitialGameState,getDefaultTyranny} from '@/engine/stateFactory';
import {initCourt,rngFor,courtTurn} from '@/engine/courtPlan';
import {initializeStartingAbilities} from '@/engine/startingBalance';
import {applyCreationBonuses,applyFx,calcYangxinPassRate} from '@/engine/formulas';
import {advanceXun,evaluateQualifiedEndings} from '@/engine/progression';
import {runCourtTurn,findCourtEvent,settleCourtEvent,yearlyCourtReview} from '@/engine/court';
import {settleEstateMonth,buyOrReopenShop} from '@/engine/economy';
import {courtOptions,currentBrief,workWithOfficial} from '@/engine/courtCareers';
import {actionOnCooldown,lockAction} from '@/engine/actionLimits';
import {lifeCycle,treatIllness,succeedEmperor} from '@/engine/mortality';
import {healthCeiling} from '@/engine/vitals';
import {treatPlayerPoison} from '@/engine/playerPoison';
import {audienceBlock,offerAudienceStay,resolveConsortStay} from '@/engine/imperialAudience';
import {crisisActionBlock,resolveCrisisAction} from '@/engine/crisis';
import {tickPalaceLife} from '@/engine/palaceLife';
import type {GameState,FxRecord,Gender,Orientation} from '@/types/game';

interface Scenario {id:string;origin:string;emperor:string;policy:'scholar'|'court'|'merchant'|'survive'|'neglect';gender?:Gender;orientation?:Orientation;emperorAge?:number;dowagerAlive?:boolean;}
const scenarios:readonly Scenario[]=[
 {id:'poor-kind',origin:'origin_poor',emperor:'emp_kind',policy:'scholar'},
 {id:'general-suspicious',origin:'origin_general',emperor:'emp_suspicious',policy:'court'},
 {id:'merchant-miser',origin:'origin_merchant',emperor:'emp_miser',policy:'merchant'},
 {id:'scholar-literary',origin:'origin_scholar',emperor:'emp_literary',policy:'scholar'},
 {id:'poor-fierce',origin:'origin_poor',emperor:'emp_fierce',policy:'survive'},
 {id:'official-weak',origin:'origin_official',emperor:'emp_weak',policy:'court'},
 {id:'prime-ascetic',origin:'origin_prime',emperor:'emp_ascetic',policy:'scholar'},
 {id:'neglect-playboy',origin:'origin_poor',emperor:'emp_playboy',policy:'neglect'},
 {id:'male-consort',origin:'origin_general',emperor:'emp_kind',policy:'court',gender:'male',orientation:'male'},
 {id:'orientation-mismatch',origin:'origin_scholar',emperor:'emp_ascetic',policy:'scholar',orientation:'male'},
 {id:'elder-emperor',origin:'origin_official',emperor:'emp_kind',policy:'court',emperorAge:65},
 {id:'no-dowager',origin:'origin_prime',emperor:'emp_literary',policy:'scholar',dowagerAlive:false}
];
function daily(s:GameState,id:string,fx:FxRecord){
 if(s.ap<1||actionOnCooldown(s,'daily:'+id)||s.crisis.active)return false;
 s.ap--;lockAction(s,'daily:'+id,1);applyFx(s,fx);return true;
}
function audience(s:GameState,rng:()=>number){
 if(s.ap<1||audienceBlock(s))return false;
 s.ap--;s.consort.audienceTurn=courtTurn(s);
 if(rng()*100<calcYangxinPassRate(s)){
  const trusted=s.pc.suspicion<450;
  applyFx(s,{favor:trusted?(s.pc.favor<700?2:1):0,suspicion:-2,mood:2});
  offerAudienceStay(s,'tea',rng);
 }else{s.consort.audienceResolvedTurn=courtTurn(s);applyFx(s,{mood:-2});}
 return true;
}
function court(s:GameState){
 const brief=currentBrief(s);
 if(brief){const a=courtOptions(s,brief.owner);if(!a.caseBlock){workWithOfficial(s,brief.owner.id,'public');return true;}}
 const officials=s.courtOfficials.filter(o=>!o.deceased).sort((a,b)=>a.bond-b.bond);
 const next=officials.find(o=>!courtOptions(s,o).caseBlock);
 if(next){workWithOfficial(s,next.id,'start');return true;}
 const contact=officials.find(o=>!courtOptions(s,o).letterBlock);
 if(contact){workWithOfficial(s,contact.id,'letter');return true;}return false;
}
function actions(s:GameState,scenario:Scenario,rng:()=>number){
 if(s.crisis.active){
  for(const kind of ['counter_dirt','review_records','call_backer','debate','concede','bribe_note'] as const)
   if(!crisisActionBlock(s,kind)){resolveCrisisAction(s,kind,rng);break;}
  return;
 }
 if(scenario.policy==='neglect')return;
 s.tab='room';s.activeRoom='hospital';
 if(s.playerPoison&&s.ap>0){
  const cost=s.playerPoison.stage>=3?85:40;if(s.pc.silver>=cost){s.ap--;s.pc.silver-=cost;treatPlayerPoison(s,true);}
 }
 if((lifeCycle(s).records.pc?.illness??0)>0)treatIllness(s,'pc');
 if(s.pc.health<Math.min(700,healthCeiling(s,'pc'))||s.pc.mood<500)daily(s,'incense',{health:4,mood:6});
 if(s.consort.summoned&&s.ap>0){const res=resolveConsortStay(s,rng);if(res){s.ap--;applyFx(s,res.fx);}}
 if(s.xun===0&&s.pc.rankIdx<8)audience(s,rng);
 if((scenario.policy==='court'||scenario.policy==='merchant')&&s.ap>0)court(s);
 if(s.ap>0)daily(s,'study',{cunning:3,talent:2});
 if(s.ap>0&&scenario.policy!=='survive'&&s.pc.rankIdx>=2)daily(s,'garden_herb',{health:2,silver:35});
 if(s.ap>0)daily(s,'mirror',{beauty:3,maskCrack:-4});
 if(s.ap>0)daily(s,'incense',{health:4,mood:6});
}
function snapshot(s:GameState,promotions:number,crises:number,successions:number){
 return {year:s.year,age:s.pc.age,rank:s.pc.rankIdx,health:s.pc.health,talent:s.pc.talent,cunning:s.pc.cunning,
  favor:s.pc.favor,prestige:s.pc.prestige,suspicion:s.pc.suspicion,silver:s.pc.silver,
  aliveOfficials:s.courtOfficials.filter(o=>!o.deceased).length,deadOfficials:s.courtOfficials.filter(o=>o.deceased).length,
  promotions,crises,successions,children:s.children.filter(c=>!c.deceased).length,
  availableEndings:evaluateQualifiedEndings(s).map(e=>e.id)};
}
function simulate(scenario:Scenario,seed:number,years:number){
 const s=createInitialGameState(),rng=rngFor('campaign:'+scenario.id+':'+seed),origin=ORIGINS.find(o=>o.id===scenario.origin)!;
 const random=vi.spyOn(Math,'random').mockImplementation(rng);
 Object.assign(s.pc,{age:20,gender:scenario.gender??'female',originId:origin.id,rankIdx:origin.rankIdx,silver:origin.silver,family:origin.family*6});
 initializeStartingAbilities(s,rng);applyCreationBonuses(s,origin.fx);
 Object.assign(s.emp,{age:scenario.emperorAge??30,persId:scenario.emperor,tyranny:getDefaultTyranny(scenario.emperor),health:scenario.emperor==='emp_weak'?490:850,orientation:scenario.orientation??'both'});
 if(scenario.dowagerAlive===false)s.dowager.alive=false;
 s.children=[];s.otherHeirs=[];s.hasChildren=false;s.tab='chamber';
 initCourt(s,false,'campaign:'+scenario.id+':'+seed,true);
 const start=courtTurn(s),checkpoints:Record<string,ReturnType<typeof snapshot>>={};
 let ending='',promotions=0,crises=0,successions=0,iterations=0;
 let wasCrisis=false,rank=s.pc.rankIdx;
 const started=performance.now();
 while(courtTurn(s)-start<years*36&&iterations++<years*36*3){
  if(s.crisis.active&&!wasCrisis)crises++;
  wasCrisis=s.crisis.active;actions(s,scenario,rng);
  if(s.xun===0&&scenario.policy!=='neglect'){
   settleEstateMonth(s,rng);
   if(scenario.policy==='merchant'&&s.pc.silver>900&&!s.estate.shops[1].owned)buyOrReopenShop(s,'teahouse');
  }
  if(s.month===12&&s.xun===2&&!s.crisis.active&&s.court.lastReviewedYear!==s.year){yearlyCourtReview(s);s.court.lastReviewedYear=s.year;}
  const crisisBefore=s.crisis.active,res=advanceXun(s,rng);
  if(res.fatalEndingId){ending=res.fatalEndingId;break;}
  if(res.fixedEvent){
   s.triggeredFixedEvents.push(res.fixedEvent.id);
   const preference=scenario.policy==='scholar'?/诗|才艺|卷|查|证|清|祈/:scenario.policy==='merchant'?/商|账|捐|国库/:scenario.policy==='survive'?/避|藏|谦|退|祈|佛|不争/:/查|证|呈|力保|领命/;
   const choices=res.fixedEvent.choices;
   const choice=scenario.policy==='neglect'?choices.at(-1):choices.find(c=>preference.test(c.label))??choices[0];
   choice?.fn(s,fx=>{applyFx(s,fx);});
  }
  if(!crisisBefore){runCourtTurn(s);tickPalaceLife(s);}
  if(lifeCycle(s).successionPending){succeedEmperor(s);successions++;}
  let event=findCourtEvent(s);let count=0;
  while(event&&count++<3){settleCourtEvent(s,event.id,scenario.policy!=='neglect');event=findCourtEvent(s);}
  if(s.pc.rankIdx>rank&&s.pc.rankIdx<8)promotions++;rank=s.pc.rankIdx;
  for(const year of [3,5,10,20,30,60])if(courtTurn(s)-start>=year*36&&!checkpoints[year])checkpoints[year]=snapshot(s,promotions,crises,successions);
  if(!Object.values(s.pc).filter(v=>typeof v==='number').every(Number.isFinite))throw new Error('Nonfinite state: '+scenario.id+seed);
 }
 random.mockRestore();
 return {scenario:scenario.id,seed,elapsedYears:+((courtTurn(s)-start)/36).toFixed(2),ending,checkpoints,
  final:snapshot(s,promotions,crises,successions),ms:Math.round(performance.now()-started)};
}
function summarize(runs:ReturnType<typeof simulate>[]){
 const median=(a:number[])=>[...a].sort((a,b)=>a-b)[Math.floor(a.length/2)]??null;
 return scenarios.map(scenario=>{
  const rows=runs.filter(r=>r.scenario===scenario.id);
  return {scenario:scenario.id,runs:rows.length,deaths:rows.filter(r=>['end_natural','end_murder','end_execution','end_poison'].includes(r.ending)).length,
   stopped:Object.fromEntries([...new Set(rows.filter(r=>r.ending).map(r=>r.ending))].map(end=>[end,rows.filter(r=>r.ending===end).length])),
   checkpoints:Object.fromEntries([3,5,10,20,30,60].map(year=>{
    const points=rows.flatMap(r=>r.checkpoints[year]?[r.checkpoints[year]]:[]);
    return [year,{reached:points.length,medianRank:median(points.map(p=>p.rank)),medianSilver:median(points.map(p=>p.silver)),
     medianTalent:median(points.map(p=>p.talent)),medianFavor:median(points.map(p=>p.favor)),medianPrestige:median(points.map(p=>p.prestige)),
     medianCrises:median(points.map(p=>p.crises)),medianSuccessions:median(points.map(p=>p.successions))}];
   })),medianFinalAge:median(rows.map(r=>r.final.age)),medianRuntimeMs:median(rows.map(r=>r.ms))};
 });
}
describe('多种开局与长短局策略抽样',()=>{
 it('遵守行动点、病程、资金与人物死亡，记录同一局的3至30年检查点',async()=>{
  const env=(globalThis as unknown as {process:{env:Record<string,string|undefined>}}).process.env;
  const seeds=Number(env.COURT_BALANCE_SEEDS??1),years=Number(env.COURT_BALANCE_YEARS??3);
  const selected=scenarios.filter(s=>!env.COURT_BALANCE_SCENARIOS||env.COURT_BALANCE_SCENARIOS.split(',').includes(s.id));
  const previous=env.COURT_BALANCE_REFRESH?JSON.parse(readFileSync(env.COURT_BALANCE_REFRESH,'utf8')) as {runs:ReturnType<typeof simulate>[]} : undefined;
  const runs:ReturnType<typeof simulate>[]=[];
  for(const scenario of selected){
   for(let seed=0;seed<seeds;seed++){
    if(previous&&!previous.runs.some(r=>r.scenario===scenario.id&&r.seed===seed&&r.final.crises>0))continue;
    runs.push(simulate(scenario,seed,years));
    await new Promise(resolve=>setTimeout(resolve,0));
   }
   console.log('CAMPAIGN',JSON.stringify(summarize(runs).find(r=>r.scenario===scenario.id)));
  }
  const combined=previous?previous.runs.map(old=>runs.find(r=>r.scenario===old.scenario&&r.seed===old.seed)??old):runs;
  const report={method:'Offline policy simulation; base daily effects, no random flavor bonuses, no voluntary endings; fixed event choices follow policy keywords, not hidden outcomes. All randomness seeded. Checkpoints include only surviving ongoing games.',scenarios:selected.map(s=>s.id),seedsPerScenario:seeds,requestedYears:years,
   hearingUpdate:previous?{refreshed:runs.length,reusedCasesWithoutHearings:combined.length-runs.length}:undefined,
   summary:summarize(combined).filter(s=>s.runs>0),runs:combined};
  if(env.COURT_BALANCE_OUTPUT)writeFileSync(env.COURT_BALANCE_OUTPUT,JSON.stringify(report,null,2)+'\n','utf8');
  expect(combined).toHaveLength(previous?.runs.length??selected.length*seeds);expect(combined.every(r=>r.final.health>=0&&r.final.silver>=0)).toBe(true);
 },600000);
});
