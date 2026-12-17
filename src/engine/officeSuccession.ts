import type { GameState } from '@/types/game';
import { currentTurn } from './actionLimits';
import { rngFor } from './courtPlan';
import { generateRandomPcName } from './names';
import { isLiving } from './vitals';

export function officeHolder(s:GameState,id:string) {
  return s.courtOfficials.find(o=>(o.officeId??o.id)===id&&isLiving(s,o.id));
}

export function fillOfficialVacancies(s:GameState) {
  const now=currentTurn(s);
  for(const old of [...s.courtOfficials]) {
    const office=old.officeId??old.id;
    if(!old.deceased||officeHolder(s,office))continue;
    // Only the latest holder starts a new vacancy. Historical deaths stay historical.
    if(s.courtOfficials.some(o=>o.id!==old.id&&(o.officeId??o.id)===office&&s.courtOfficials.indexOf(o)>s.courtOfficials.indexOf(old)))continue;
    old.vacancyTurn??=now;
    if(now-old.vacancyTurn<9)continue;
    const rng=rngFor(s.court.id+':office:'+old.id+':'+old.vacancyTurn);
    let name=generateRandomPcName('male','',rng);
    let suffix=0;
    while(s.courtOfficials.some(o=>o.name===name))name=name[0]+['承简','知衡','望舒','景初','怀真','清和','敬之','明修'][suffix++%8]+(suffix>8?'之'.repeat(Math.floor(suffix/8)):'');
    const id=office+'_next_'+now;
    s.courtOfficials.push({...old,id,officeId:office,vacancyTurn:undefined,name,age:30+Math.floor(rng()*13),
      health:720+Math.floor(rng()*161),deceased:false,met:false,lastSeenTurn:undefined,
      personality:['端方重诺','谨慎守礼','务实精明','疏朗直率'][Math.floor(rng()*4)],temperament:undefined,
      power:Math.max(45,old.power-8),bond:80+Math.floor(rng()*81),clanRel:'neutral',dirtFound:false,
      heirMatch:{boy:name[0]+'府公子',girl:name[0]+'府姑娘'},
      bio:'新近补任'+old.title+'，旧任的人情、亲家与盟约不随官印移交。',
      secret:'到任前一封荐书的署名与原始底簿有出入，尚待查明。'});
    s.chronicles.unshift({date:s.era+s.year+'年·'+s.month+'月',title:'前朝补缺',detail:name+'接任'+old.title+'。旧交已逝，新任须重新相识与共事。'});
  }
}
