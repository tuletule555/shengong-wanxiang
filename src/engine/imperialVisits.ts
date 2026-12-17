import { referralMeetingLocation } from './consortReferrals';
import type { GameState } from '@/types/game';
import { dowagerAlive } from './worldIdentity';

export const IMPERIAL_PLACES = ['loc_home', 'loc_emperor', 'loc_garden', 'loc_dowager', 'loc_queen', 'loc_observatory', 'loc_hospital', 'loc_teahouse', 'loc_villa'] as const;
const routes: Record<string, string[]> = {
  emp_ascetic: ['loc_observatory', 'loc_dowager'], emp_weak: ['loc_hospital'],
  emp_suspicious: ['loc_queen', 'loc_garden'], emp_playboy: ['loc_garden', 'loc_teahouse', 'loc_villa'],
  emp_obsessive: ['loc_garden'], emp_kind: ['loc_hospital', 'loc_garden', 'loc_teahouse'],
  emp_fierce: ['loc_garden', 'loc_villa'], emp_miser: ['loc_queen', 'loc_teahouse'],
  emp_literary: ['loc_garden', 'loc_observatory', 'loc_teahouse'], emp_capricious: ['loc_garden', 'loc_villa', 'loc_teahouse'],
  emp_filial: ['loc_dowager', 'loc_dowager', 'loc_garden'], emp_disguised: ['loc_garden', 'loc_queen']
};

export function imperialVisit(s: GameState, rng = Math.random) {
  const emperor = s.npcs.find(n => n.id === 'emperor');
  if (!emperor) return;
  if (s.emp.deceased || s.terminal || s.crisis.active || s.emp.health < 260) {
    emperor.loc = 'loc_emperor'; emperor.activity = '闭殿静养，暂不见客'; return;
  }
  const meeting=referralMeetingLocation(s);
  if(meeting){
    emperor.loc=meeting;emperor.activity='依先前荐帖短暂听取回话，未另传留宿';
    const target=s.npcs.find(n=>n.id===s.emp.referrals?.current?.target);
    if(target){target.loc=meeting;target.activity='依荐帖短暂回话，稍后仍回原处';}
    return;
  }
  const away = (routes[s.emp.persId] ?? ['loc_garden']).filter(loc=>loc!=='loc_dowager'||dowagerAlive(s));
  const weights = [{ location: 'loc_emperor', weight: s.emp.persId === 'emp_weak' ? 18 : 10 },
    ...away.map(location => ({ location, weight: [1, 12].includes(s.month) && location === 'loc_garden' ? 1 : 3 }))];
  const plan = s.court.aiEnabled && s.court.current?.source === 'remote' ? s.court.current.imperialVisits : undefined;
  for (const hint of plan ?? []) {
    if ((hint.location !== 'loc_dowager' || dowagerAlive(s)) && hint.location !== 'loc_home' && hint.month === s.month && IMPERIAL_PLACES.includes(hint.location as typeof IMPERIAL_PLACES[number]) &&
      Number.isFinite(hint.weight) && hint.weight >= 1 && hint.weight <= 8) weights.push(hint);
  }
  const bond=s.emp.bond,trust=s.relationships.emperor?.trust??0;
  if(trust>=6&&bond&&(bond.breaches<2)) {
    const location=s.emp.persId==='emp_literary'||s.emp.persId==='emp_ascetic'?'loc_observatory':
      s.emp.persId==='emp_weak'||s.emp.persId==='emp_kind'?'loc_hospital':
      s.emp.persId==='emp_miser'?'loc_queen':'loc_garden';
    weights.push({location,weight:4});
  }
  let roll = rng() * weights.reduce((a, r) => a + r.weight, 0);
  emperor.loc = (weights.find(r => (roll -= r.weight) < 0) ?? weights[0]).location;
  emperor.activity = emperor.loc === 'loc_emperor' ? '御案批阅奏章' : emperor.loc === 'loc_hospital' ? '询问药方，屏退闲人' :
    emperor.loc === 'loc_teahouse' ? '便服听茶，随行只留了两人' : emperor.loc === 'loc_dowager' ? '循家礼问安' :
    emperor.loc === 'loc_observatory' ? '望天象，也听值夜人的回话' : '暂驻回廊，尚未传人清道';
}
