import {
  DOWAGER_PERSONALITIES,
  EMP_GIVEN,
  EMP_PERSONALITIES,
  EMP_SURNAMES,
  LOOKS,
  ORIGINS,
  PC_F_GIVEN,
  PC_M_GIVEN,
  PC_PERSONALITIES,
  PC_SURNAMES,
  RAND_ERAS,
  TRAITS
} from '@/data/creation';
import type { Gender, SetupDraft } from '@/types/game';

const pick = <T,>(arr: readonly T[], rng: () => number = Math.random): T =>
  arr[Math.floor(rng() * arr.length)];

export function generateRandomPcName(
  gender: Gender,
  avoid = '',
  rng: () => number = Math.random
): string {
  const givenPool = gender === 'male' ? PC_M_GIVEN : PC_F_GIVEN;
  for (let i = 0; i < 8; i++) {
    const cand = pick(PC_SURNAMES, rng) + pick(givenPool, rng);
    if (cand !== avoid) return cand;
  }
  return pick(PC_SURNAMES, rng) + pick(givenPool, rng);
}

export function generateRandomEmpName(
  avoid = '',
  rng: () => number = Math.random
): string {
  for (let i = 0; i < 8; i++) {
    const cand = pick(EMP_SURNAMES, rng) + pick(EMP_GIVEN, rng);
    if (cand !== avoid) return cand;
  }
  return pick(EMP_SURNAMES, rng) + pick(EMP_GIVEN, rng);
}

export function generateRandomEra(
  avoid = '',
  rng: () => number = Math.random
): string {
  for (let i = 0; i < 8; i++) {
    const cand = pick(RAND_ERAS, rng);
    if (cand !== avoid) return cand;
  }
  return pick(RAND_ERAS, rng);
}

export function rollDestinyDraft(
  draft: SetupDraft,
  rng: () => number = Math.random
): SetupDraft {
  draft.pcName = generateRandomPcName(draft.gender, draft.pcName, rng);
  draft.pcAge = 16 + Math.floor(rng() * 5);
  const gLooks = LOOKS.filter((l) => l.gender === draft.gender && l.initial !== false);
  if (gLooks.length) draft.pcLookId = pick(gLooks, rng).id;
  draft.originId = pick(ORIGINS, rng).id;
  draft.persId = pick(PC_PERSONALITIES, rng).id;
  const t1 = pick(TRAITS, rng).id;
  let t2 = pick(TRAITS, rng).id;
  while (t2 === t1) t2 = pick(TRAITS, rng).id;
  draft.traitIds = [t1, t2];
  draft.empName = generateRandomEmpName(draft.empName, rng);
  draft.era = generateRandomEra(draft.era, rng);
  draft.empAge = 20 + Math.floor(rng() * 11);
  draft.empPersId = pick(EMP_PERSONALITIES, rng).id;
  draft.dowagerPersId = pick(DOWAGER_PERSONALITIES, rng).id;
  return draft;
}
