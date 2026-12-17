import type { CourtOfficial } from '@/types/game';

// Keep these checks independent of the simulation and save factories.
export const isServingOfficial = (o: CourtOfficial) => !o.deceased && (o.health??1)>0 && (!o.career || o.career.status === 'serving');
export const canBackCourt = (o: CourtOfficial) => isServingOfficial(o) && o.power >= 40 && o.clanRel !== 'feud';
export const officialStatus = (o: CourtOfficial) => o.deceased ? '已故' :
  o.career?.status === 'dismissed' ? '罢黜待起' : o.career?.status === 'retired' ? '致仕' : '在任';
export const officialWeight = (o?: CourtOfficial) => o && canBackCourt(o) ? Math.min(1, o.power / 80) : 0;
