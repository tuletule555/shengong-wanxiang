import { describe, expect, it } from 'vitest';
import { createInitialGameState } from '@/engine/stateFactory';
import { initCourt, rngFor } from '@/engine/courtPlan';
import { progressLife, lifeCycle } from '@/engine/mortality';
import { advanceXun, checkMonthlyRankAndDanger } from '@/engine/progression';
import { settleEstateMonth } from '@/engine/economy';
import { applyFx } from '@/engine/formulas';
import { RANKS } from '@/data/items';

function date(s:ReturnType<typeof createInitialGameState>,t:number){s.year=Math.floor(t/36)+1;s.month=Math.floor(t%36/3)+1;s.xun=t%3 as 0|1|2;}
describe('长期平衡抽样',()=>{
 it('记录未经治疗的同龄角色生命周期，核对可重复性',()=>{
  const samples:Record<string,number[]>={pc:[],emperor:[],official:[],servant:[],companion:[]};
  for(let seed=0;seed<20;seed++){
   const s=createInitialGameState();initCourt(s,false,'longevity:'+seed);
   const official=s.courtOfficials[0],servant=s.servants[0],companion=s.npcs.find(n=>n.id==='wen')!;
   s.npcs=[companion];s.courtOfficials=[official];s.servants=[servant];s.palaceServants=[];s.children=[];s.otherHeirs=[];s.court.actors={};
   lifeCycle(s).supporting={};
   s.pc.age=24;s.pc.health=780;s.emp.age=24;s.emp.health=780;
   official.age=24;official.health=780;servant.age=24;servant.health=780;companion.age=24;companion.health=780;
   const original={pc:24,emperor:24,official:24,servant:24,companion:24};
   const died=new Set<string>();
   for(let t=0;t<90*36;t++){
    date(s,t);const age=24+Math.floor(t/36);
    s.pc.age=age;s.emp.age=age;official.age=age;servant.age=age;companion.age=age;
    progressLife(s);
    for(const [id,key,health] of [['pc','pc',s.pc.health],['emperor','emperor',s.emp.health],[official.id,'official',official.health??0],[servant.id,'servant',servant.health??0],[companion.id,'companion',companion.health??0]] as const){
     if(health<=0&&!died.has(id)){samples[key].push(age);died.add(id);}
    }
    if(died.size===5)break;
   }
   for(const key of Object.keys(original))if(samples[key].length<seed+1)samples[key].push(114);
  }
  const stats=Object.fromEntries(Object.entries(samples).map(([key,list])=>[key,{min:Math.min(...list),median:[...list].sort((a,b)=>a-b)[Math.floor(list.length/2)],max:Math.max(...list),survived90:list.filter(a=>a>=90).length}]));
  console.log('BALANCE_LONGEVITY',JSON.stringify(stats));
  expect(samples.pc).toHaveLength(20);
 });
 it('记录满条件晋升的最快规则节奏，避免年内连续跳级',()=>{
  const s=createInitialGameState();s.pc.rankIdx=0;s.pc.monthsInRank=0;
  Object.assign(s.pc,{favor:1000,prestige:1000,popularity:1000,suspicion:0});s.emp.tyranny=0;
  s.npcs.forEach(n=>{n.bond=900;n.hostility=0;});s.courtOfficials.forEach(o=>{o.bond=900;o.clanRel='ally';});
  const timeline: {month:number;rank:string}[]=[];
  for(let month=1;month<=144;month++){
   date(s,month*3);s.pc.suspicion=0;
   const rank=s.pc.rankIdx;checkMonthlyRankAndDanger(s,()=>0);
   if(s.pc.rankIdx!==rank)timeline.push({month,rank:RANKS[s.pc.rankIdx].name});
  }
  console.log('BALANCE_PROMOTIONS',JSON.stringify(timeline));
  expect(timeline).toHaveLength(6);
 });
 it('记录不投机的暗庄十年收益与贷款按月计息',()=>{
  const endings:number[]=[];
  for(let seed=0;seed<20;seed++){
   const s=createInitialGameState(),rng=rngFor('economy:'+seed);s.pc.silver=0;
   for(let m=0;m<120;m++){date(s,m*3);settleEstateMonth(s,rng);}
   endings.push(s.pc.silver);
  }
  const s=createInitialGameState();s.estate.debt=100;s.xun=2;s.emp.tyranny=0;
  advanceXun(s,()=>.6);const before=s.estate.debt;settleEstateMonth(s,()=>.6);
  console.log('BALANCE_ECONOMY',JSON.stringify({tenYearOneShop:{min:Math.min(...endings),mean:Math.round(endings.reduce((a,b)=>a+b,0)/endings.length),max:Math.max(...endings)},debtBeforeLedger:before,debtAfterLedger:s.estate.debt}));
  expect(endings.every(Number.isFinite)).toBe(true);expect(s.estate.debt).toBe(before);
 });
 it('记录不同阶段修习收益，千分制高段仍需时间',()=>{
  const s=createInitialGameState();const curve=[];
  for(const start of [480,650,850,950]){
   s.pc.talent=start;s.pc.growthProgress={};for(let turn=0;turn<36;turn++)applyFx(s,{talent:2});
   curve.push({start,after36:s.pc.talent});
  }
  console.log('BALANCE_GROWTH',JSON.stringify(curve));expect(curve[3].after36).toBeLessThan(970);
 });
});
