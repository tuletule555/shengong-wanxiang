import { describe,it,expect } from 'vitest';
import { createInitialGameState, createSnapshot, restoreSnapshot } from '@/engine/stateFactory';
import { ensureOfficialCareer,reviewCourtPersonnel,supportOfficialCareer,creditOfficialWork } from '@/engine/courtPersonnel';
import { canBackCourt } from '@/engine/officialStatus';
import { trustedOfficials } from '@/engine/endings';
import { hasCourtAlly } from '@/engine/palaceAccess';
import { courtOptions,currentBrief } from '@/engine/courtCareers';
import { calcCoupOdds,calcEmpressRace } from '@/engine/formulas';
import { officialEncounter } from '@/engine/officialAffections';
import { exitRoutes } from '@/engine/outerAccess';
import { advanceXun } from '@/engine/progression';
import { ENDINGS } from '@/data/events';
import { extraEndings,endingPresentation } from '@/data/endingScenes';
import { ENDING_EPILOGUES } from '@/data/flavor';
import { applyIdentityHints } from '@/engine/worldIdentity';

function state(){const s=createInitialGameState();s.court.id='career-test';s.settings.autoSave=false;s.pc.silver=3000;s.pc.prestige=800;s.pc.cunning=800;s.pc.rankIdx=3;return s;}
function setTurn(s:ReturnType<typeof state>,t:number){s.year=Math.floor(t/36)+1;s.month=Math.floor(t%36/3)+1;s.xun=t%3 as 0|1|2;s.ap=3;}
describe('仕途循环与终局判词',()=>{
 it('旧档无仕途字段可无损补齐，存读档保留罢黜与提携记录',()=>{
  const s=state(),o=s.courtOfficials[0];delete o.career;const c=ensureOfficialCareer(s,o);
  expect(c.ability).toBeGreaterThan(0);c.status='dismissed';c.patronage=140;
  c.history.push({turn:1,text:'旧日荐书'});const snapshot=createSnapshot(s,'罢官旧友');
  restoreSnapshot(s,snapshot);expect(s.courtOfficials[0].career).toMatchObject({status:'dismissed',patronage:140});
  expect(s.courtOfficials[0].career?.history[0].text).toBe('旧日荐书');
 });
 it('实绩荐书需要真实共事，不能只花银保送升官，也不能同旬重复荐功',()=>{
  const s=state(),o=s.courtOfficials[3],c=ensureOfficialCareer(s,o);o.bond=650;
  expect(supportOfficialCareer(s,o.id,'recommend')).toContain('实绩');
  creditOfficialWork(s,o,true);const power=o.power;
  expect(supportOfficialCareer(s,o.id,'recommend')).toContain('不保证');
  expect(o.power).toBe(power);expect(c.patronage).toBe(70);expect(c.merit).toBe(200);
  expect(supportOfficialCareer(s,o.id,'recommend')).toContain('尚在办理');expect(s.pc.silver).toBe(2900);
 });
 it('高才干实绩可在后续考绩升官，早期提携留有额外回报',()=>{
  const s=state(),o=s.courtOfficials[3],c=ensureOfficialCareer(s,o);o.bond=500;
  Object.assign(c,{grade:6,ability:950,merit:1000,reputation:900,trust:900,patronage:140,lastChange:-99});
  const before=o.bond;for(let t=9;t<=180&&c.grade===6;t+=9){setTurn(s,t);reviewCourtPersonnel(s);}
  expect(c.grade).toBe(5);expect(o.power).toBe(59);expect(o.bond).toBeGreaterThan(before);expect(c.history[0].text).toContain('微时');
 });
 it('低圣心与清议会降职，结党旧谊不能免去实案罢黜',()=>{
  const s=state(),o=s.courtOfficials[3],c=ensureOfficialCareer(s,o);
  Object.assign(c,{ability:700,reputation:900,trust:250,grade:3,lastChange:-99});
  for(let t=9;t<=180&&c.grade===3;t+=9){setTurn(s,t);reviewCourtPersonnel(s);c.trust=250;}
  expect(c.grade).toBe(4);expect(o.power).toBe(68);
  c.scandal=900;c.lastChange=-99;setTurn(s,189);reviewCourtPersonnel(s);
  expect(c.status).toBe('dismissed');expect(o.power).toBe(0);
 });
 it('失势中断作保、晋封、宫变与未结公事，私交不清零',()=>{
  const s=state();s.courtOfficials.forEach(o=>{o.bond=950;o.clanRel='neutral';});
  const before=calcCoupOdds(s).odds,score=calcEmpressRace(s).courtSupport;
  s.storyHistory['court-brief']={turn:0,result:s.courtOfficials[0].id};
  for(const o of s.courtOfficials)ensureOfficialCareer(s,o).status='dismissed';
  expect(hasCourtAlly(s)).toBe(false);expect(trustedOfficials(s)).toBe(0);
  expect(calcCoupOdds(s).odds).toBeLessThan(before);expect(calcEmpressRace(s).courtSupport).toBeLessThan(score);
  expect(currentBrief(s)).toBeUndefined();expect(courtOptions(s,s.courtOfficials[0]).caseBlock).toContain('离任');
  expect(s.courtOfficials[0].bond).toBe(950);expect(officialEncounter(s,()=>0)).toBeUndefined();
  expect(exitRoutes(s).find(r=>r.id==='marshal')?.block).not.toBe('');
 });
 it('致仕或身亡后岁首补缺，限定新人数量且不继承旧交婚约',()=>{
  const s=state(),old=s.courtOfficials[0],c=ensureOfficialCareer(s,old);old.bond=990;c.status='retired';
  s.court.marriageClaims[old.id]='pc';setTurn(s,36);reviewCourtPersonnel(s);
  const fresh=s.courtOfficials.filter(o=>o.id.startsWith('new_off_'));
  expect(fresh).toHaveLength(1);expect(fresh[0].bond).toBe(80);expect(fresh[0].faction).toBe(old.faction);
  expect(s.court.marriageClaims[fresh[0].id]).toBeUndefined();expect(old.bond).toBe(990);expect(c.vacancyFilled).toBe(true);
  setTurn(s,72);reviewCourtPersonnel(s);expect(s.courtOfficials.filter(o=>o.id.startsWith('new_off_'))).toHaveLength(1);
 });
 it('故交可以接济、半年后有条件起复，实案未清与已故不可强行起复',()=>{
  const s=state(),o=s.courtOfficials[3],c=ensureOfficialCareer(s,o);o.bond=700;c.status='dismissed';c.scandal=0;c.lastChange=0;
  const ally=s.courtOfficials[0];ally.bond=800;
  expect(supportOfficialCareer(s,o.id,'relief')).toContain('问候');expect(o.bond).toBe(712);
  expect(supportOfficialCareer(s,o.id,'rehabilitate')).toContain('尚在办理');
  setTurn(s,24);c.scandal=600;expect(supportOfficialCareer(s,o.id,'rehabilitate')).toContain('实案');
  c.scandal=0;expect(supportOfficialCareer(s,o.id,'rehabilitate')).toContain('低一阶');expect(canBackCourt(o)).toBe(true);
  c.status='dismissed';setTurn(s,48);expect(supportOfficialCareer(s,o.id,'rehabilitate')).toContain('不可再');
 });
 it('实际推进跨季就执行铨叙，同季不会重复任免或刷实绩',()=>{
  const s=state(),o=s.courtOfficials[0],c=ensureOfficialCareer(s,o);c.scandal=950;c.lastChange=-99;
  s.month=3;s.xun=2;advanceXun(s,()=>.99);expect(c.status).toBe('dismissed');
  const count=s.chronicles.length;reviewCourtPersonnel(s);expect(s.chronicles).toHaveLength(count);
 });
 it('所有公开和隐藏终局均有独立判词、编年与对应剧场',()=>{
  const s=state(),ids=[...new Set([...ENDINGS.map(e=>e.id),...Object.keys(extraEndings)])];
  expect(ids).toHaveLength(41);const poems=new Set<string>();
  for(const id of ids){expect(ENDING_EPILOGUES[id],id).toBeDefined();poems.add(ENDING_EPILOGUES[id].poem);
   const end=endingPresentation(s,id,'');expect(end.beats).toHaveLength(3);expect(end.beats[0].text).not.toContain('今晨庭前的水响');}
  expect(poems.size).toBe(ids.length);
 });
 it('AI重拟朝臣的内在属性与仕途才干对应，后续考绩仍走本地',()=>{
  const s=state(),o=s.courtOfficials[0];s.court.aiEnabled=true;
  applyIdentityHints(s,[{id:o.id,name:'赵行简',age:40,personality:'清正好学',temperament:'principled',approach:'learning',
   attributes:{insight:800,resolve:700,integrity:850,tact:750},power:70}]);
  expect(o.career?.ability).toBe(750);expect(o.career?.reputation).toBe(800);expect(o.power).toBe(70);
 });
});
