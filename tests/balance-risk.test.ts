import {describe,it,expect} from 'vitest';
import {createInitialGameState} from '@/engine/stateFactory';
import {rngFor,courtFact} from '@/engine/courtPlan';
import {startCrisis,resolveCrisisAction,crisisActionBlock} from '@/engine/crisis';
import {advanceXun} from '@/engine/progression';
import {startPlayerPoison,treatPlayerPoison} from '@/engine/playerPoison';
import {officialFlirtBlock,flirtOfficial,officialOrientation} from '@/engine/officialAffections';
import {borrowLoan,accrueLoanInterest} from '@/engine/economy';

describe('危险局与情缘阻力抽样',()=>{
 it('五种案件准备程度各128次，证据与人脉改变结果而非无条件三日脱罪',()=>{
  const report=[];
  for(const mode of ['novice','well-funded','evidence-and-backer','unprepared-coup','no-response-coup']){
   let punished=0,deaths=0,exiled=0,cleared=0;
   for(let seed=0;seed<128;seed++){
    const coup=mode.includes('coup');
    const s=createInitialGameState(),rng=rngFor(mode+seed);s.pc.rankIdx=coup?4:mode==='novice'?0:3;
    Object.assign(s.pc,{cunning:mode==='novice'?220:650,talent:mode==='novice'?240:650,silver:mode==='novice'?80:mode==='unprepared-coup'?100:600});
    const rank=s.pc.rankIdx;
    let ending='',pressure=78;
    startCrisis(s,coup?'coup':'rival','抽样案件',coup?93:78);s.crisis.accuserId='hua';
    if(mode==='evidence-and-backer'){
     s.courtOfficials[0].bond=900;s.courtOfficials[0].clanRel='ally';
     const fact=courtFact(s,{actor:'hua',target:'pc',kind:'attack',hostile:true,detail:'当案可核验目证',public:true});s.court.playerEvidence.push(fact.id);
    }
    for(let day=0;day<3&&s.crisis.active;day++){
     const priority=mode==='no-response-coup'?[]:mode==='evidence-and-backer'?['counter_dirt','review_records','debate','call_backer','concede']:
      mode==='well-funded'?['review_records','debate','bribe_note','concede']:['review_records','debate','concede'];
     for(const kind of priority as Parameters<typeof resolveCrisisAction>[1][]){
      if(!crisisActionBlock(s,kind)){resolveCrisisAction(s,kind,rng);break;}
     }
     pressure=s.crisis.pressure??0;
     const res=advanceXun(s,rng);if(res.fatalEndingId){ending=res.fatalEndingId;break;}
    }
    if(['end_execution','end_murder','end_poison','end_natural'].includes(ending))deaths++;
    else if(ending==='end_cold_palace')exiled++;
    else if(s.crisis.dossier?.verdict==='嫌疑洗清')cleared++;
    else if(s.pc.rankIdx<rank||s.pc.favor<130||pressure>=30)punished++;
   }
   report.push({mode,n:128,punished,deaths,exiled,cleared});
  }
  console.log('RISK_CRISIS',JSON.stringify(report));
  expect(report[2].deaths).toBe(0);expect(report[2].cleared).toBeGreaterThan(report[1].cleared);
  expect(report[4].deaths).toBe(128);expect(report[0].punished).toBeGreaterThan(0);
 },30000);
 it('不同体质遭同一暗害，及早诊治有救援窗口，放任会死亡',()=>{
  const report=[];
  for(const health of [300,600,900])for(const medical of [false,true]){
   const s=createInitialGameState();s.pc.health=health;s.pc.silver=100;s.emp.tyranny=0;
   expect(startPlayerPoison(s,'hua',()=>.99)).toBe(true);let ending='',elapsed=0;
   for(;elapsed<6;elapsed++){
    if(medical&&s.playerPoison&&s.pc.silver>=40&&s.ap>0){s.ap--;s.pc.silver-=40;treatPlayerPoison(s,true);}
    const result=advanceXun(s,()=>.9);if(result.fatalEndingId){ending=result.fatalEndingId;break;}
   }
   report.push({health,medical,ending,elapsedXun:Math.min(6,elapsed+1),finalHealth:s.pc.health});
   expect(ending).toBe(medical?'':'end_murder');
  }
  console.log('RISK_POISON',JSON.stringify(report));
 });
 it('朝臣倾心仍受性向、原则与冷却约束，同等面板做256次独立试探',()=>{
  const counts={accepted:0,rejected:0};let mismatch=0;
  for(let seed=0;seed<256;seed++){
   const s=createInitialGameState();s.court.id='flirt-risk:'+seed;s.pc.age=25;s.pc.beauty=600;s.pc.suspicion=100;
   const o=s.courtOfficials[0];o.met=true;o.bond=800;o.temperament='端方重诺';
   if(officialOrientation(s,o.id)!=='female'&&officialOrientation(s,o.id)!=='both')mismatch++;
   const before=o.bond;flirtOfficial(s,o.id,rngFor('flirt:'+seed));counts[o.bond>before?'accepted':'rejected']++;
   expect(officialFlirtBlock(s,o.id)).toContain('近六旬');expect(s.ap).toBe(2);
  }
  console.log('RISK_OFFICIAL_FLIRT',JSON.stringify({n:256,...counts,orientationMismatch:mismatch}));
  expect(counts.rejected).toBeGreaterThan(counts.accepted);expect(mismatch).toBeGreaterThan(0);
 });
 it('印子钱按月复利且达到门槛拒借，不能依靠不打开账簿停息',()=>{
  const s=createInitialGameState();borrowLoan(s);const debt=s.estate.debt;
  for(let i=0;i<12;i++){s.year=1+Math.floor(i/12);s.month=i%12+1;accrueLoanInterest(s);}
  console.log('RISK_DEBT',JSON.stringify({initial:debt,after12Months:s.estate.debt}));
  expect(s.estate.debt).toBeGreaterThan(1100);expect(borrowLoan(s).ok).toBe(false);
 });
});
