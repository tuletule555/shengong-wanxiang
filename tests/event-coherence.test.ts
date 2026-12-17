import { describe, expect, it } from 'vitest';
import { SCENES, SPECIAL_EVENTS } from '@/data/events';
import {
  adaptSpecialEvent,
  adaptTheaterTemplate,
  getTheaterChoiceCost,
  isSceneEligible,
  isSpecialEventEligible
} from '@/engine/eventRules';
import { createInitialGameState } from '@/engine/stateFactory';

const findEvent = (id: string) => {
  const ev = SPECIAL_EVENTS.find((e) => e.id === id);
  if (!ev) throw new Error(`Missing special event: ${id}`);
  return ev;
};

describe('事件与剧场合理性约束', () => {
  it('季节与节令事件不会在错误月份触发', () => {
    const s = createInitialGameState();
    s.month = 6;
    expect(isSpecialEventEligible(s, findEvent('ev_charcoal'))).toBe(false);
    expect(isSpecialEventEligible(s, findEvent('ev_snow_zither'))).toBe(false);
    expect(isSpecialEventEligible(s, findEvent('ev_snow_hotpot'))).toBe(false);
    expect(isSpecialEventEligible(s, findEvent('ev_dragon_boat'))).toBe(false);
    expect(isSpecialEventEligible(s, findEvent('ev_qixi_needle'))).toBe(false);
    expect(isSceneEligible(s, 'moon_feast')).toBe(false);
    expect(isSceneEligible(s, 'snow_plum')).toBe(false);
    expect(isSceneEligible(s, 'lantern_night')).toBe(false);
    expect(isSceneEligible(s, 'autumn_hunt')).toBe(false);

    s.month = 12;
    expect(isSpecialEventEligible(s, findEvent('ev_charcoal'))).toBe(true);
    expect(isSpecialEventEligible(s, findEvent('ev_snow_zither'))).toBe(true);
    expect(isSceneEligible(s, 'snow_plum')).toBe(true);

    s.month = 8;
    expect(isSceneEligible(s, 'moon_feast')).toBe(true);
    s.month = 5;
    expect(isSpecialEventEligible(s, findEvent('ev_dragon_boat'))).toBe(true);
    s.month = 7;
    expect(isSpecialEventEligible(s, findEvent('ev_qixi_needle'))).toBe(true);
    s.month = 1;
    expect(isSceneEligible(s, 'lantern_night')).toBe(true);
  });

  it('无子嗣、无御宠、无商铺与低位新人不触发前提不成立的事件', () => {
    const s = createInitialGameState();
    s.children = [];
    s.pets.forEach((p) => { p.owned = false; });
    s.estate.shops.forEach((sh) => {
      sh.owned = false;
    });
    s.year = 1;
    s.pc.rankIdx = 1;
    s.pc.favor = 80;

    expect(isSpecialEventEligible(s, findEvent('ev_nurse_pastry'))).toBe(false);
    expect(isSpecialEventEligible(s, findEvent('ev_pet_sachet'))).toBe(false);
    expect(isSpecialEventEligible(s, findEvent('ev_estate_crisis'))).toBe(false);
    expect(isSpecialEventEligible(s, findEvent('ev_silk_imitation'))).toBe(false);
    expect(isSpecialEventEligible(s, findEvent('ev_rookie_provoke'))).toBe(false);
    expect(isSpecialEventEligible(s, findEvent('ev_emperor_incognito'))).toBe(false);

    s.pets[0].owned = true;
    s.estate.shops[0].owned = true;
    s.estate.shops[0].status = 'open';
    s.pc.rankIdx = 3;
    s.pc.favor = 240;
    expect(isSpecialEventEligible(s, findEvent('ev_pet_sachet'))).toBe(true);
    expect(isSpecialEventEligible(s, findEvent('ev_estate_crisis'))).toBe(true);
    expect(isSpecialEventEligible(s, findEvent('ev_rookie_provoke'))).toBe(true);
    expect(isSpecialEventEligible(s, findEvent('ev_emperor_incognito'))).toBe(true);
  });

  it('角色身故、无太后或玩家已为皇后时自动拦截穿帮事件与剧场', () => {
    const s = createInitialGameState();
    s.dowager.alive = false;
    expect(isSceneEligible(s, 'cining_tea')).toBe(false);
    expect(isSpecialEventEligible(s, findEvent('ev_dowager_test'))).toBe(false);
    expect(isSpecialEventEligible(s, findEvent('ev_herbal_formula'))).toBe(false);

    expect(isSceneEligible(s, 'queen_audience')).toBe(true);
    expect(isSpecialEventEligible(s, findEvent('ev_queen_scold'))).toBe(true);

    s.pc.rankIdx = 7;
    s.queenState.holderNpcId = 'pc';
    expect(isSceneEligible(s, 'queen_audience')).toBe(false);
    expect(isSpecialEventEligible(s, findEvent('ev_queen_scold'))).toBe(false);

    const hua = s.npcs.find((n) => n.id === 'hua')!;
    hua.deceased = true;
    expect(isSceneEligible(s, 'garden_hua')).toBe(false);
    expect(isSpecialEventEligible(s, findEvent('ev_cat_cup'))).toBe(false);
  });

  it('剧场与奇遇文案动态适配帝王/NPC 姓名与高阶位分称呼，且过滤已故角色选项', () => {
    const s = createInitialGameState();
    s.emp.name = '萧明渊';
    s.pc.rankIdx = 5;
    const hua = s.npcs.find((n) => n.id === 'hua')!;
    hua.name = '宋清欢';

    const adaptedScene = adaptTheaterTemplate(s, SCENES.garden_hua);
    expect(adaptedScene.beats[0].speaker).toContain('宋清欢');
    expect(adaptedScene.beats[0].text).not.toContain('新晋的小主');
    expect(adaptedScene.beats[0].text).toContain('贵妃娘娘');

    const empScene = adaptTheaterTemplate(s, SCENES.emperor_tea);
    expect(empScene.beats[0].speaker).toBe('萧明渊');

    s.dowager.alive = false;
    const adaptedEv = adaptSpecialEvent(s, findEvent('ev_mad_concubine'));
    expect(adaptedEv.choices.some((c) => c.npcBond?.id === 'dowager')).toBe(false);
  });

  it('剧场耗银选项能正确识别银两成本', () => {
    expect(getTheaterChoiceCost(SCENES.actor_opera.choices[0])).toBe(50);
    expect(getTheaterChoiceCost(SCENES.minister_meet.choices[0])).toBe(60);
    expect(getTheaterChoiceCost(SCENES.eunuch_auction.choices[1])).toBe(60);
    expect(getTheaterChoiceCost(SCENES.garden_hua.choices[0])).toBe(0);
  });

  it('剧场与随机奇遇文案不含现代网络黑话与成语误用', () => {
    const banned = ['带货', '爆火', '戏精', '绿茶', '吃瓜', '开盲盒', '开箱大吉', '白月光杀招', '公关', '加更', '美出新高度', '归心似箭'];
    const allTexts: string[] = [];
    Object.values(SCENES).forEach((sc) => {
      allTexts.push(sc.location);
      sc.beats.forEach((b) => allTexts.push(b.speaker, b.text));
      sc.choices.forEach((c) => allTexts.push(c.label, c.msg));
    });
    SPECIAL_EVENTS.forEach((ev) => {
      allTexts.push(ev.tag, ev.title, ev.desc);
      ev.choices.forEach((c) => allTexts.push(c.label, c.log || '', c.toast || ''));
    });
    const combined = allTexts.join('\n');
    for (const word of banned) {
      expect(combined, `不应包含违和词「${word}」`).not.toContain(word);
    }
  });
});
