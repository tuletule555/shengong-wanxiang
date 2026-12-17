import {describe,it,expect} from 'vitest';
import {createInitialGameState} from '@/engine/stateFactory';
import {initCourt} from '@/engine/courtPlan';
import {progressLife,lifeCycle} from '@/engine/mortality';
import {setVitalHealth,healthCeiling} from '@/engine/vitals';

describe('寿命与照料对照',()=>{
 it('同龄五类人物在不治疗、按期治疗、持续补养下均有有限寿命，保留角色差异',()=>{
  const samples:Record<string,number[]>={};
  for(const care of ['none','medical','intensive'])for(let seed=0;seed<24;seed++){
   const s=createInitialGameState();initCourt(s,false,'life-care:'+seed);
   const official=s.courtOfficials[0],staff=s.servants[0],companion=s.npcs.find(n=>n.id==='wen')!;
   s.npcs=[companion];s.courtOfficials=[official];s.servants=[staff];s.palaceServants=[];s.children=[];s.otherHeirs=[];s.court.actors={};s.subordinates=[];
   s.lifeCycle={records:{},lastTurn:-1,supporting:{}};
   const persons=[{id:'pc',person:s.pc},{id:'emperor',person:s.emp},{id:official.id,person:official},{id:staff.id,person:staff},{id:companion.id,person:companion}];
   for(const p of persons){p.person.age=24;p.person.health=780;}
   const dead=new Set<string>();
   for(let turn=0;turn<90*36;turn++){
    s.year=Math.floor(turn/36)+1;s.month=Math.floor(turn%36/3)+1;s.xun=turn%3 as 0|1|2;
    for(const p of persons){
     if(dead.has(p.id))continue;
     p.person.age=24+Math.floor(turn/36);
     const record=lifeCycle(s).records[p.id];
     if(care!=='none'&&turn%3===0&&record&&record.illness>0){record.illness=Math.max(0,record.illness-2);record.lastTurn=turn;setVitalHealth(s,p.id,(p.person.health??780)+80);}
     // Deliberately generous upper-bound stress case; this is not a free action in normal play.
     if(care==='intensive')setVitalHealth(s,p.id,healthCeiling(s,p.id));
    }
    progressLife(s);
    for(const [index,p] of persons.entries())if(!dead.has(p.id)&&(p.person.health??780)<=0){
     const key=care+':'+['pc','emperor','official','servant','companion'][index];
     (samples[key]??=[]).push(p.person.age!);dead.add(p.id);
    }
    if(dead.size===5)break;
   }
   expect(dead.size).toBe(5);
  }
  const median=(list:number[])=>[...list].sort((a,b)=>a-b)[Math.floor(list.length/2)];
  const report=Object.fromEntries(Object.entries(samples).map(([key,list])=>[key,{n:list.length,min:Math.min(...list),median:median(list),max:Math.max(...list)}]));
  console.log('LONGEVITY_CARE',JSON.stringify(report));
  expect(median(samples['medical:pc'])).toBeGreaterThan(median(samples['none:pc']));
  expect(Math.max(...samples['intensive:pc'])).toBeLessThan(115);
 },120000);
});
