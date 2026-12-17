import type { GameState } from '@/types/game';

// Health is a reserve, not a trained skill. A healthy newcomer can have low court power.
export function startingAbilities(rng:()=>number=Math.random) {
  const roll=(min:number,max:number)=>min+Math.floor(rng()*(max-min+1));
  return {beauty:roll(220,380),cunning:roll(140,280),talent:roll(160,300),luck:roll(240,420),
    prestige:roll(40,90),ruthless:roll(60,180),health:roll(720,880),mood:roll(680,840),
    popularity:roll(30,90),military:roll(0,35)};
}

export function initializeStartingAbilities(s:GameState,rng:()=>number=Math.random) {
  Object.assign(s.pc,startingAbilities(rng));
  s.pc.growthProgress=undefined;
  s.pc.favor=100+s.pc.rankIdx*30;
}

// Both parents' ages and maternal health matter; medicine never bypasses the age limit.
export function conceptionChance(motherAge:number,fatherAge:number,health:number,base:number) {
  if(motherAge<18||motherAge>=50||fatherAge<18||health<=0)return 0;
  const maternal=motherAge<=30?1:motherAge<=35?.8:motherAge<=40?.5:motherAge<=45?.2:.04;
  const paternal=Math.max(.15,1-Math.max(0,fatherAge-40)*.018);
  return Math.max(0,Math.min(.45,base*maternal*paternal*Math.max(.15,Math.min(1,health/750))));
}
