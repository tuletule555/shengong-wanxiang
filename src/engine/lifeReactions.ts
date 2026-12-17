import type { GameState } from '@/types/game';
import { temperamentById } from '@/data/livingCourt';

export function disposition(s:GameState,id:string) {
  const recreated=s.court.identities?.[id];
  if(recreated)return recreated.temperament;
  if(id==='emperor') return ({
    emp_kind:'considerate',emp_filial:'considerate',emp_literary:'reflective',emp_ascetic:'reflective',emp_weak:'cautious',
    emp_suspicious:'cautious',emp_fierce:'dutiful',emp_miser:'pragmatic',emp_capricious:'proud',
    emp_disguised:'cautious',emp_playboy:'independent',emp_obsessive:'proud'
  } as Record<string,string>)[s.emp.persId]??'dutiful';
  const official=s.courtOfficials.find(o=>o.id===id);
  if(official?.temperament)return official.temperament.includes('端方')?'principled':official.temperament.includes('务实')?'pragmatic':'cautious';
  const npc=s.npcs.find(n=>n.id===id);
  const p=s.court.actors[id]?.profile;
  const pers=p?.persId??npc?.personality??'';
  if(temperamentById[id])return temperamentById[id];
  const inner=s.life?.people[id]?.stats;
  if(inner) {
    if(inner.integrity>=800)return 'principled';
    if(inner.empathy>=700)return 'considerate';
    if(inner.discretion>=720)return 'cautious';
    if(inner.greed>=680)return 'pragmatic';
    if(inner.ambition>=740)return 'proud';
    if(inner.insight>=720)return 'reflective';
  }
  if(/ambitious|hedonist|chaotic|精于/.test(pers))return 'pragmatic';
  if(/vengeful|傲|骄/.test(pers))return 'proud';
  if(/romantic|kind|直率/.test(pers))return 'independent';
  if(/calm|沉静|谨慎/.test(pers))return 'cautious';
  return 'dutiful';
}

export function reactionOptions(s:GameState,id:string,careful:string,bold:string) {
  const type=disposition(s,id);
  const tone:Record<string,[string,string,string,string]>={
    principled:['先把事实与规矩摆清，再议你我的交情。','欠过的情我记得，可这件事仍须对得住公道。','依原件与本意办理，不为熟人改词。','若要通融，先让受影响的人能够说话。'],
    considerate:['先顾及每个经手人的处境。','若只图眼前安稳，会有人受委屈。','先听所有当事人，再办这件事。','先解眼前之急，之后补回照应。'],
    reflective:['先辨明这件事真正错在何处。','世上未必只有一种答法，你可以反问。','先讲清依据，保留可议之处。','先作一次尝试，结果留待检验。'],
    cautious:['话可说得慢些，证据须留得明白。',id==='emperor'?'朕不只问怎样办，也问谁来担保。':'我不只问怎样办，也问谁来担保。','核清证据，另留可复核的副本。','先限范围处置，事后须有回执。'],
    dutiful:['先看职责与规矩，别让当差的人无所适从。','令出了便须有人负责到底。','按职责落到具体经手人。','由你具名担责，先行处置。'],
    pragmatic:['若拖下去又会多耗多少人力银钱？','讲办法，也要讲代价从哪里来。','核算成本与后续，再作处置。','承担短期损耗，先把事情推进。'],
    proud:['这事若只靠别人替我决定，做成也未必痛快。','先问我愿不愿意，别替我安排感激。','当面商量，保留本人的决定。','先替本人挡住场面，之后再谈。'],
    independent:['我想先知道，谁其实还没有说过一句愿不愿意。','可以留余地，也可以各担自己的选择。','听本人决定，再提供能做的帮助。','先打破僵局，允许别人提出异议。']
  };
  const [opening,response,first,second]=tone[type]??tone.dutiful;
  const npc=s.npcs.find(n=>n.id===id);
  const hostility=id==='emperor'?s.pc.suspicion:npc?.hostility??0;
  const warm=id==='emperor'?s.pc.favor>=700:(npc?.bond??0)>=700;
  const person=s.life?.people[id];
  const oldGrudge=(person?.resentment??0)>=350;
  return {
    introduction:oldGrudge?'从前应下又没办到的事，我还记得。这一回，先别急着许诺。':hostility>=420?'你此时来问，是否也想借我的事做一笔交易？先把来意说清。':warm?'先不必照顾我的面子，这回我想听你自己的判断。':opening,
    first:careful+'（'+first+'）',second:bold+'（'+second+'）',response,
    reward: oldGrudge||hostility>=420?1:warm?4:3
  };
}
