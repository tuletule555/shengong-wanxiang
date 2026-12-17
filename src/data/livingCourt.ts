import { personalDetails } from './courtLife';
import { companionEpisodesA } from './companionEpisodesA';
import { companionEpisodesB } from './companionEpisodesB';
import { companionEpisodesC } from './companionEpisodesC';
import { adultCourtEpisodes } from './courtEnsembleEpisodes';

export const companionEpisodes = { ...companionEpisodesA, ...companionEpisodesB, ...companionEpisodesC };
export const namedCompanions = Object.keys(companionEpisodes);
export const temperamentById: Record<string,string> = {
  wen:'principled', lu:'dutiful', rom_prince:'pragmatic', rom_minister:'principled',
  rom_hostage:'independent', rom_master:'reflective', rom_actor:'independent',
  rom_concubine:'considerate', concubine_shen:'principled', concubine_liu:'considerate',
  hua:'proud', queen:'dutiful', dowager:'pragmatic', maid_qingdai:'considerate',
  doctor_zhang:'principled',doctor_lin:'pragmatic',doctor_chen:'cautious',
  ps_lidequan:'cautious',ps_zhanggong:'pragmatic'
};
export function adultEpisodes(id: string) {
  const details=personalDetails[id] ?? (id.startsWith('royal_heir_')?['宗室课业','外府旧帖','成年后的第一份条陈']:['潜邸旧物','奉选时的家信','入宫后的旧衣']);
  return adultCourtEpisodes.map(scene=>({...scene,
    problem:scene.problem.replaceAll('{a}', id.startsWith('royal_heir_')?'这位宗室':'这位宫中旧人')+
      '桌边还放着'+details[0]+'。',
    ask:scene.ask
  }));
}
