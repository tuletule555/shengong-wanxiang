import type { GameState, FxRecord } from '@/types/game';
import type { FixedAnnualEventRuntime } from '@/data/events';
import { dowagerAlive, worldText } from './worldIdentity';

export function adaptFixedEvent(s: GameState, original: FixedAnnualEventRuntime): FixedAnnualEventRuntime {
  const event = { ...original, title:worldText(s,original.title), desc:worldText(s,original.desc),
    choices:original.choices.map(c=>({...c,label:worldText(s,c.label),fn:(state:GameState,apply:(fx:FxRecord)=>void)=>worldText(state,c.fn(state,apply))})) };
  if(dowagerAlive(s))return event;
  if(original.id==='fy_y2_m3'){
    event.title='京畿春旱 · 奉旨祈雨大典';
    event.desc=worldText(s,'开春三月京畿久旱，天子命钦天监国师谢云鹤设坛祈雨，诸宫依仪随行。慈宁宫没有主位，礼部与御前共同拟定典仪。');
  }
  if(original.id==='fy_y1_m10'||original.id.startsWith('court-birthday-')){
    event.choices[1]={label:'手抄祈福长卷敬呈帝后',fn:(_state,apply)=>{apply({prestige:8,suspicion:-6,maskCrack:-8});return '御前收下祈福长卷，礼官记你端庄守礼（威望提升 · 忌惮降低）。';}};
  }
  if(original.id==='fy_y6_m9'){
    event.title='先帝旧案重提 · 御前对质';
    event.desc='慈宁宫旧档与先帝暴毙密卷重现朝堂。太后已故，遗留旧臣、帝后与宗室各执一词，你须决定将材料交给谁。';
    event.choices[0]={label:'封存慈宁旧档，请宗室与刑部共同复核',fn:(_state,apply)=>{apply({prestige:10,cunning:8,suspicion:3});return '旧档按原样封存，宗室与刑部联署复核。没有懿旨作保，每一道手续都须留证。';}};
  }
  return event;
}
