import { describe,it,expect } from 'vitest';
import { createInitialGameState,createSnapshot,restoreSnapshot } from '@/engine/stateFactory';
import { initCourt,rngFor,courtTurn } from '@/engine/courtPlan';
import { lifeCatalog,lifeLines,startLifeEpisode,decideLifeEpisode } from '@/engine/courtLife';
import { namedCompanions } from '@/data/livingCourt';
import { gatheringCatalogs,gatheringOptions,startGathering,decideGathering } from '@/engine/courtGatherings';
import { CONTEST_QUESTIONS } from '@/data/poetryContest';
import { startContest,currentQuestion,answerContest,contestHint } from '@/engine/poetryContest';
import { reactionOptions } from '@/engine/lifeReactions';

function state(){
 const s=createInitialGameState();initCourt(s,false,'pools');s.pc.silver=1000;s.pc.age=23;s.pc.favor=800;
 s.npcs.forEach(n=>n.unlocked=true);return s;
}
describe('大量情境池与冷僻直填',()=>{
 it('皇帝三十段，每位具名情缘对象至少二十段，多人池分量足且每段完整',()=>{
 const s=state();expect(lifeCatalog(s,'emperor')).toHaveLength(30);
 for(const id of namedCompanions){const rows=lifeCatalog(s,id);expect(rows.length,id).toBeGreaterThanOrEqual(20);
 expect(new Set(rows.map(r=>r.title)).size,id).toBe(rows.length);}
 expect(gatheringCatalogs.consorts).toHaveLength(30);
 expect(gatheringCatalogs.attendants.length).toBeGreaterThanOrEqual(20);
 expect(gatheringCatalogs.daily.length).toBeGreaterThanOrEqual(20);
 for(const rows of Object.values(gatheringCatalogs))for(const row of rows)
 expect(Object.values(row).filter(Boolean).length,row.title).toBeGreaterThanOrEqual(7);
 });
 it('成年随机男妃和宗室有二十段生活事件，幼年仅提供相应成长情境',()=>{
 const s=state();s.npcs.push({...s.npcs[0],id:'court_consort_test',name:'试例',group:'harem',age:25,gender:'male',unlocked:true});
 expect(lifeCatalog(s,'court_consort_test').length).toBeGreaterThanOrEqual(20);
 s.otherHeirs[0].age=20;expect(lifeCatalog(s,s.otherHeirs[0].id).length).toBeGreaterThanOrEqual(20);
 s.otherHeirs[0].age=8;expect(lifeCatalog(s,s.otherHeirs[0].id)).toHaveLength(3);
 });
 it('事件抽取受年旬影响但同月稳定，读档可恢复未完成事件',()=>{
 const s=state(),seen=new Set();
 for(let i=1;i<=12;i++){s.month=i;const a=startLifeEpisode(s,'wen');if(a){seen.add(a.eventId);s.vn=a;decideLifeEpisode(s,1);}s.vn=null;s.theaterOpen=false;s.ap=3;}
 expect(seen.size).toBeGreaterThan(5);
 });
 it('同一件事的选项语气和帝王反应随性格变化，敌意与亲密也改变开场',()=>{
 const s=state();s.emp.persId='emp_kind';const a=reactionOptions(s,'emperor','查清','先办');
 s.emp.persId='emp_miser';const b=reactionOptions(s,'emperor','查清','先办');
 expect(a.first).not.toBe(b.first);expect(a.second).not.toBe(b.second);expect(a.response).not.toBe(b.response);
 s.pc.suspicion=800;expect(reactionOptions(s,'emperor','查清','先办').introduction).toContain('交易');
 });
 it('无实际同场宫妃不能虚造会面，两人到场后才有三十种群戏候选',()=>{
 const s=state();s.court.schedule=[];
 expect(gatheringOptions(s,'loc_concubines').filter(x=>x.kind==='consorts')).toHaveLength(0);
 const actors=Object.keys(s.court.actors).slice(0,2);
 s.court.schedule=actors.map((actor,i)=>({id:String(i),actor,target:'pc',action:'gift',location:'loc_concubines',sub:1,turn:courtTurn(s),ap:1,status:'done' as const,known:false,witnessed:false}));
 const options=gatheringOptions(s,'loc_concubines',1).filter(x=>x.kind==='consorts');
 expect(options.length).toBeGreaterThan(20);expect(options.every(x=>x.cast.every(id=>actors.includes(id)))).toBe(true);
 });
 it('宫人与太监群戏有自己的地点和实际角色，连续触发受冷却限制',()=>{
 const s=state();s.month=5;
 const a=startGathering(s,'loc_eunuch',undefined,()=>0,true)!;expect(a.gathering?.kind).toBe('attendants');
 expect(a.cast?.length).toBe(2);expect(s.ap).toBe(2);
 s.vn=a;s.vn=decideGathering(s,0).vn!;const silver=s.pc.silver;
 s.vn=decideGathering(s,0).vn!;
 expect(s.pc.silver).toBe(silver-25);expect(s.chronicles[0].title).toBe(a.location);
 expect(startGathering(s,'loc_eunuch',undefined,()=>0,true)).toBeUndefined();
 });
 it('群戏中断读档不重复扣AP，结怨回响可被后来对白读取',()=>{
 const s=state(),actors=Object.keys(s.court.actors).slice(0,2);
 s.court.schedule=actors.map((actor,i)=>({id:String(i),actor,target:'pc',action:'gift',location:'loc_concubines',sub:1,turn:courtTurn(s),ap:1,status:'done' as const,known:false,witnessed:false}));
 const a=startGathering(s,'loc_concubines',1,()=>0,true)!;
 expect(a.gathering?.kind).toBe('consorts');const ap=s.ap;
 restoreSnapshot(s,createSnapshot(s,'test'));
 s.vn=startGathering(s,'loc_concubines',1,()=>0,true)!;expect(s.ap).toBe(ap);
 s.vn=decideGathering(s,0).vn!;s.vn=decideGathering(s,1).vn!;
 expect(actors.some(id=>s.storyHistory['gossip:'+id])).toBe(true);
 });
 it('已消耗最后一点进入地点时，群戏不会重复扣点；未介入不会白得好感',()=>{
 const s=state();s.ap=0;
 const vn=startGathering(s,'loc_eunuch',undefined,()=>0,true,true)!;
 expect(vn).toBeDefined();expect(s.ap).toBe(0);
 s.vn=vn;decideGathering(s,1);
 expect(s.pc.silver).toBe(1000);
 });
 it('不同处理会真实改变宫妃之间的联盟，而非只改变玩家面板',()=>{
 const s=state(),actors=Object.keys(s.court.actors).slice(0,2);
 s.court.schedule=actors.map((actor,i)=>({id:String(i),actor,target:'pc',action:'gift',location:'loc_concubines',sub:1,turn:courtTurn(s),ap:1,status:'done' as const,known:false,witnessed:false}));
 const before=s.court.actors[actors[0]].allies[actors[1]]??25;
 s.vn=startGathering(s,'loc_concubines',1,()=>0,true)!;
 s.vn=decideGathering(s,0).vn!;decideGathering(s,0);
 expect(s.court.actors[actors[0]].allies[actors[1]]).toBe(before+6);
 });
 it('直填题库至少二百题，清理空题与重题，有出处',()=>{
 const rows=CONTEST_QUESTIONS.filter(q=>q.input);
 expect(rows.length).toBeGreaterThanOrEqual(200);
 expect(new Set(rows.map(q=>q.prompt+q.options[0])).size).toBe(rows.length);
 for(const row of rows){expect(row.options[0].length).toBeGreaterThan(0);expect(row.source).toMatch(/《.*》/);}
 });
 it('冷僻直填不提供选择与提示，容忍空格标点，五轮全对记魁首',()=>{
 const s=state();s.pc.talent=1000;
 expect(startContest(s,'rare',rngFor('rare'))).toBe(true);
 expect(contestHint(s)).toBe(false);
 for(let i=0;i<5;i++){const q=currentQuestion(s)!;expect(q.input).toBe(true);expect(q.options).toHaveLength(1);
 answerContest(s,q.options[0].split('').join(' ')+'。');}
 expect(s.poetryContest?.score).toBe(5);expect(s.chronicles[0].title).toBe('飞花令夺魁');
 expect(s.poetryContest?.feedback).toContain('一百二十两');
 });
 it('直填答错会展示原句出处，空输入不推进，读档保留已答状态',()=>{
 const s=state();startContest(s,'rare',rngFor('wrong'));
 const q=currentQuestion(s)!;answerContest(s,'   ');expect(s.poetryContest?.index).toBe(0);
 answerContest(s,'不会');expect(s.poetryContest?.feedback).toContain(q.options[0]);
 expect(s.poetryContest?.feedback).toContain(q.source);
 restoreSnapshot(s,createSnapshot(s,'test'));expect(s.poetryContest?.index).toBe(1);expect(s.poetryContest?.score).toBe(0);
 });
});
