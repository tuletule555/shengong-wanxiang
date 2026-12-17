<script setup lang="ts">
import { afterEffect } from '@/engine/scores';
import OfficialBrief from '@/components/OfficialBrief.vue';
import { officialRequestBlock } from '@/engine/worldIdentity';
import OfficialCareer from '@/components/OfficialCareer.vue';
import { isServingOfficial, canBackCourt } from '@/engine/officialStatus';
import { contactKey } from '@/engine/courtCareers';
import { appearance } from '@/engine/appearances';
import { isLiving, vitalAge, vitalHealth } from '@/engine/vitals';
import { computed } from 'vue';
import { X } from 'lucide-vue-next';
import { getHeadUrl } from '@/data/assets';
import { RECRUITABLE_SERVANTS } from '@/data/rosters';
import { getPrincessMarriageFx } from '@/engine/formulas';
import { actionOnCooldown, canSocializeWithNpc, isActiveConsort } from '@/engine/actionLimits';
import { matchesEmperor } from '@/engine/imperialAudience';
import { canPetitionCourt } from '@/engine/palaceAccess';
import { canOfferNpcFavor, giftBlock, giftChance, goodwillAction, officialGiftBlock, servantBribeBlock, socialMood } from '@/engine/socialRules';
import { NPC_BUSINESSES, promiseHint } from '@/engine/relationships';
import { useGameStore } from '@/stores/gameStore';

const store = useGameStore();
const sheet = computed(() => store.activeSheet!);

// --- NPC Detail ---
const npc = computed(() => store.state.npcs.find((n) => n.id === sheet.value.props?.npcId));
const business = computed(() => npc.value ? NPC_BUSINESSES[npc.value.id] : undefined);
const goodwill = computed(() => npc.value ? goodwillAction(npc.value,store.state) : undefined);
const disposition = computed(() => npc.value ? socialMood(npc.value) : 'formal');
const giftReason = computed(() => npc.value ? giftBlock(store.state, npc.value) : '');
const relationshipStories = computed(() => npc.value ? store.availableStories(npc.value.id, 'personal') : []);
const canAlly = computed(() => npc.value && !npc.value.allied && canOfferNpcFavor(store.state, npc.value));
const invitation = computed(() => npc.value ? store.relationshipChapter(npc.value.id) : undefined);
const romanceVal = computed(() => {
  if (!npc.value) return 0;
  return npc.value.id === 'emperor' ? store.state.pc.favor : npc.value.bond;
});
const ordinaryNpc = computed(() => !!npc.value && canSocializeWithNpc(store.state, npc.value));
function giftNpc() {
  if (!npc.value || !ordinaryNpc.value) return;
  if (giftReason.value) return store.showToast(giftReason.value);
  if (npc.value.bond >= 1000 && npc.value.hostility === 0) return store.showToast('交情已深，无须再备礼。');
  if (store.state.pc.silver < 40) return store.showToast('备礼银两不足 40 两');
  if (!store.startTimedAction(`relationship:${npc.value.id}`, 3, 1, '近三旬已与此人往来。')) return;
  if (Math.random() * 100 >= giftChance(npc.value, store.state)) {
    npc.value.hostility = Math.min(1000, npc.value.hostility + 40);
    return store.showToast('厚礼被退回。对方已让宫人记下这次来访。');
  }
  store.state.pc.silver -= 40;
  const gain = Math.min(1000 - npc.value.bond, npc.value.bond >= 650 ? 12 : 30);
  npc.value.bond += gain;
  npc.value.hostility = Math.max(0, npc.value.hostility - 60);
  store.sfx('reward');
  store.showToast(`「${npc.value.name}」收下礼物，交情 +${gain}。`);
}

function spyNpcDirt() {
  if (!npc.value || !ordinaryNpc.value) return;
  if (npc.value.dirtHeld) return store.showToast('已掌握此人的把柄。');
  if (!store.startTimedAction(`investigate:${npc.value.id}`, 3)) return;
  const ok = Math.random() * 100 < Math.min(80, 30 + store.state.pc.cunning * 0.048);
  if (ok) {
    npc.value.dirtHeld = true;
    store.applyPcFx({ cunning: 2 });
    store.sfx('reward');
    store.showToast(`查实「${npc.value.name}」隐秘把柄！`);
  } else {
    store.applyPcFx({ suspicion: 5 });
    store.sfx('warn');
    store.showToast('打探打草惊蛇，未查出实证（忌惮+50）');
  }
}

// --- Appease ---
const appeaseRate = computed(() => (npc.value ? store.calcAppeaseGiftRate(npc.value) : 50));
function tryAppease(method: 'gift' | 'elder') {
  if (!npc.value || !ordinaryNpc.value) return;
  if (npc.value.hostility <= 0) return store.showToast('此人目前并无敌意。');
  const dw = store.state.npcs.find((n) => n.id === 'dowager');
  const q = store.state.npcs.find((n) => n.id === 'queen');
  if (method === 'gift' && (npc.value.hostility >= 720 || !!giftBlock(store.state,npc.value))) {
    return store.showToast('对方不收重礼。若有长辈愿意，可请人传话。');
  }
  if (method === 'gift' && store.state.pc.silver < 80) return store.showToast('重礼赔罪需银 80 两。');
  if (method === 'elder' && ![dw, q].some((elder) => elder && elder.id !== npc.value?.id &&
    canSocializeWithNpc(store.state, elder) && elder.bond >= 600)) {
    return store.showToast('请另一位在位长辈出面斡旋，须与其交情达到 600。');
  }
  if (!store.startTimedAction(`relationship:${npc.value.id}`, 3, 1, '近三旬已与此人往来。')) return;
  if (method === 'gift') {
    store.state.pc.silver -= 80;
    if (Math.random() * 100 >= appeaseRate.value) {
      store.sfx('warn');
      store.showToast(`「${npc.value.name}」冷笑拒收，暂未消气。`);
      return;
    }
  }
  npc.value.hostility = Math.max(0, npc.value.hostility - (method === 'gift' ? 180 : 240));
  store.sfx('reward');
  store.showToast(`「${npc.value.name}」愿将此事暂且揭过。`);
}

// --- Official Detail & Marriage ---
const official = computed(() =>
  store.state.courtOfficials.find((o) => o.id === sheet.value.props?.officialId)
);
const contactWait = computed(() => official.value ? Math.max(0, (store.state.actionReadyTurns[contactKey(official.value.id)] ?? 0) - store.currentTurn()) : 0);
const courtPetitionCooling = computed(() => actionOnCooldown(store.state, 'court-petition'));
const canUseOfficialPerk = computed(() => canPetitionCourt(store.state) && !!official.value &&
  isServingOfficial(official.value) && official.value.power >= 40 && (official.value.bond >= 600 || official.value.dirtFound) && !courtPetitionCooling.value);
const canBorrowImpeachment = computed(() => canPetitionCourt(store.state) &&
  !!official.value && canBackCourt(official.value) && (official.value.bond >= 500 || official.value.dirtFound));
const unmarriedKids = computed(() => store.state.children.filter((c) => c.age >= 15 && !c.spouse));

function officialAction(act: 'clan' | 'befriend' | 'perk' | 'impeach' | 'investigate') {
  const o = official.value;
  if(o?.deceased)return;
  if (!o) return;
  if ((act === 'perk' || act === 'impeach') && (!isServingOfficial(o) || o.power < 40)) return store.showToast('此人已离任或实权不足，旧交不能代替在朝职权。');
  if (act === 'impeach' && !canBorrowImpeachment.value) {
    return store.showToast('借刀参劾须达到妃位，并与该官员交情达到 500 或握有其把柄。');
  }
  if (act === 'perk' && (!canPetitionCourt(store.state) || (o.bond < 600 && !o.dirtFound))) {
    return store.showToast('前朝请托须达到妃位，且交情达到 600 或握有其把柄。');
  }
  if (act === 'investigate' && o.dirtFound) return store.showToast('已握其把柄，可在请托时使用。');
  const refuseGift = act === 'befriend' && officialGiftBlock(o, store.state);
  if (refuseGift) return store.showToast(refuseGift);
  const clanCost = o.clanRel === 'feud' ? 80 : o.clanRel === 'neutral' ? 40 : 20;
  if (act === 'clan' && o.clanRel === 'feud' && store.state.pc.family < 450 && store.state.pc.cunning < 650) {
    return store.showToast('宿仇破冰须母族势力达到 450 或心计达到 650。');
  }
  const cost = act === 'clan' ? clanCost : act === 'befriend' ? 50 : 0;
  if (store.state.pc.silver < cost) return store.showToast(`需备银 ${cost} 两。`);
  const rival = act === 'impeach' ? store.state.npcs.filter((npc) => isActiveConsort(store.state, npc))
    .sort((a, b) => b.hostility - a.hostility)[0] : undefined;
  if (act === 'impeach' && !rival) return store.showToast('当前无合适的参劾对象。');
  if(act==='perk'||act==='impeach'){
    const principle=officialRequestBlock(store.state,o.id,act,rival?.id);
    if(principle)return store.showToast(principle);
  }
  const key = act === 'perk' || act === 'impeach' ? 'court-petition' : contactKey(o.id);
  if (!store.startTimedAction(key, act === 'perk' ? 6 : 3)) return;
  if (act === 'befriend' && Math.random() * 100 >= Math.min(90, 58 + o.bond * 0.038)) {
    store.applyPcFx({ suspicion: 2 });
    return store.showToast('朝臣婉拒来礼，已命门房登记。');
  }
  store.state.pc.silver -= cost;

  if (act === 'clan') {
    if (o.clanRel === 'feud') {
      o.clanRel = 'neutral';
      o.bond = Math.min(1000, o.bond + 32);
      store.addChronicle(`母族与「${o.name}」化解两族多年宿仇。`, '宿仇破冰');
      store.showToast(`宿仇冰释！「${o.name}」转为中立。`);
    } else {
      const gain = o.clanRel === 'neutral' ? 5 : 7;
      o.bond = Math.min(1000, o.bond + gain * 4);
      if (o.clanRel === 'neutral' && store.state.pc.family >= 650 && o.bond >= 550) o.clanRel = 'ally';
      store.showToast(`母族引荐「${o.name}」，当前交情 ${o.bond}。`);
    }
    store.sfx('reward');
  } else if (act === 'befriend') {
    const gain = o.clanRel === 'feud' ? 3 : o.clanRel === 'ally' ? 7 : 5;
    o.bond = Math.min(1000, o.bond + gain * 4);
    store.sfx('reward');
    store.showToast(`与「${o.name}」来往，当前交情 ${o.bond}。`);
  } else if (act === 'perk') {
    if (o.bond >= 600) o.bond -= 40;
    else store.applyPcFx({ suspicion: 4 });
    store.sfx('reward');
    const pk = o.perkKey;
    if (pk === 'reputation') store.applyPcFx({ prestige: 8, suspicion: -10 });
    else if (pk === 'military') store.applyPcFx({ military: 12, prestige: 4 });
    else if (pk === 'cleanse') store.applyPcFx({ suspicion: -18, prestige: 5 });
    else if (pk === 'silver') store.applyPcFx({ silver: 180 });
    else if (pk === 'prestige') store.applyPcFx({ prestige: 10, favor: 5 });
    else if (pk === 'royal_back') store.applyPcFx({ prestige: 8, family: 8, military: 6 });
    else if (pk === 'gate_pass') store.applyPcFx({ military: 8, popularity: 5 });
    else if (pk === 'tutor') {
      store.state.children.filter(c => isLiving(store.state, c.id)).forEach((c) => { c.talent = Math.min(1000, (c.talent ?? 400) + 24); });
      store.applyPcFx({ talent: 5, prestige: 4 });
    } else if (pk === 'clan_boost') store.applyPcFx({ family: 12, prestige: 6 });
    else if (pk === 'law_shield') store.applyPcFx({ suspicion: -16, cunning: 4 });
    else if (pk === 'frontier_army') {
      store.state.children.filter(c => isLiving(store.state, c.id)).forEach((c) => { c.support = Math.min(1000, (c.support ?? 350) + 24); });
      store.applyPcFx({ military: 14, prestige: 6 });
    } else if (pk === 'audit_truth') store.applyPcFx({ suspicion: -14, cunning: 6 });
    else if (pk === 'salt_wealth') store.applyPcFx({ silver: 240, popularity: 5 });
    else if (pk === 'firearms') store.applyPcFx({ military: 10, cunning: 5 });
    else if (pk === 'city_shield') {
      store.state.estate.shops.forEach((sh) => { if (sh.status === 'closed') sh.status = 'open'; });
      store.applyPcFx({ silver: 120 });
    } else if (pk === 'duke_honor') store.applyPcFx({ prestige: 10, military: 10, family: 8 });
    store.addChronicle(`动用前朝暗线「${o.name}（${o.title}）」职权请托：${o.perkLabel}`, '前朝请托');
    store.showToast(`「${o.name}」已应允请托：${o.perkLabel}`);
  } else if (act === 'impeach' && rival) {
    const actor = store.state.court.actors[rival.id];
    if (actor) {
      actor.profile.prestige = afterEffect('prestige', actor.profile.prestige, -5);
      actor.profile.favor = afterEffect('favor', actor.profile.favor, -3);
    }
    rival.hostility = Math.min(1000, rival.hostility + 120);
    rival.bond = afterEffect('bond', rival.bond, -5);
    store.applyPcFx({ prestige: 2, suspicion: 3 });
    store.addChronicle(`借「${o.name}」在朝堂参劾「${rival.name}」母族。`, '借刀参劾');
    store.sfx('reward');
    store.showToast(`朝堂奏折直指「${rival.name}」母族！`);
  } else if (act === 'investigate') {
    if (Math.random() * 100 < Math.min(85, 38 + store.state.pc.cunning * 0.048)) {
      o.dirtFound = true;
      store.applyPcFx({ cunning: 2 });
      store.addChronicle(`暗查前朝「${o.name}」，成功握住其隐秘罪证！`, '查实前朝把柄');
      store.sfx('reward');
      store.showToast(`查实「${o.name}」把柄！可凭此胁迫请托`);
    } else {
      store.applyPcFx({ suspicion: 5 });
      store.sfx('warn');
      store.showToast(`查探受阻，引起「${o.name}」府中警觉（疑心+50）`);
    }
  }
}

function confirmOfficialMarriage(childId: string) {
  const o = official.value;
  const c = store.state.children.find((x) => x.id === childId);
  if (!o || !c || o.deceased || c.deceased) return;
  if (c.age < 15 || c.spouse) return store.showToast('只有已成年且尚未定亲的皇嗣可以联姻。');
  if (store.state.court.marriageClaims[o.id] && store.state.court.marriageClaims[o.id] !== 'pc') {
    return store.showToast('此府已与别宫定下婚约。');
  }
  if (store.state.court.marriageClaims[o.id] === 'pc') return store.showToast('本宫已与此府定下婚约。');
  if (o.bond < 450 && !o.dirtFound) return store.showToast('需与该臣交情 ≥ 450 或握把柄方可联姻');
  if (store.state.pc.silver < 80) return store.showToast('筹备联姻聘礼/嫁妆需银 80 两');
  if (!store.consumeAp(1)) return;
  store.state.pc.silver -= 80;
  const matchName = c.gender === 'male' ? o.heirMatch.girl : o.heirMatch.boy;
  c.spouse = matchName;
  store.state.court.marriageClaims[o.id] = 'pc';
  o.clanRel = 'inlaw';
  o.bond = Math.min(1000, o.bond + 96);
  if (c.gender === 'male') {
    c.support = Math.min(1000, (c.support ?? 300) + 75);
    store.applyPcFx({
      prestige: 10,
      family: 8,
      military: o.faction === '军功武勋' ? 6 : 0,
      silver: o.faction === '钱粮御史' ? 120 : 0
    });
  } else {
    store.applyPcFx(getPrincessMarriageFx(o.faction).fx);
  }
  store.addChronicle(`天子赐婚！${c.title}${c.name}与「${matchName}」缔结秦晋之好，${o.name}府晋为儿女亲家！`, '皇嗣联姻');
  store.sfx('reward');
  store.showToast(`联姻圆满！「${o.name}」府已成儿女亲家（宫变胜率+6%）`);
  store.openSheet('official_detail', { officialId: o.id });
}

// --- Palace Servant (8位 + 李德全双机制) ---
const palaceSv = computed(() =>
  store.state.palaceServants.find((s) => s.id === sheet.value.props?.servantId)
);

function palaceSvAction(act: 'bribe' | 'perk' | 'li_mood' | 'li_whisper') {
  const s = palaceSv.value;
  if(s?.deceased)return;
  if (!s || s.deceased || store.state.terminal || store.state.crisis.active) return;
  if (act === 'bribe') {
    const block = servantBribeBlock(store.state, s);
    if (block) return store.showToast(block);
    if (store.state.pc.silver < 40) return store.showToast('收买打点需银 40 两');
    if (!store.startTimedAction(`servant-bribe:${s.id}`, 3)) return;
    if (Math.random() * 100 >= Math.min(90, 22 + s.greed * 0.54 + s.bribe * 0.24)) {
      store.applyPcFx({ suspicion: 4 });
      return store.showToast('宫人没有收银，有人已经注意到这次探问。');
    }
    store.state.pc.silver -= 40;
    const gain = Math.round(18 + (s.greed || 60) * 0.14);
    s.bribe = Math.min(100, s.bribe + gain);
    if (s.bribe >= 60) s.isSpy = true;
    store.sfx('reward');
    store.showToast(`打点「${s.name}」收买度 +${gain}（当前 ${s.bribe}${s.isSpy ? ' · 已成暗桩！' : ''}）`);
  } else if (act === 'perk') {
    if (!s.isSpy && s.bribe < 60) return store.showToast('需收买度 ≥ 60 转为暗桩后方可启用特权');
    const pk = s.perkKey;
    const pushesTablet = ['summon_boost', 'green_tablet', 'force_summon'].includes(pk);
    if (pushesTablet && (store.state.consort.bribed || !matchesEmperor(store.state) || store.state.pc.rankIdx >= 8)) {
      return store.showToast('此时无须再递绿头牌。');
    }
    if(['dowager_praise','dowager_favor'].includes(pk) && !store.dowagerAlive)return store.showToast('慈宁宫已无在世太后，此门路无法启用。');
    if (!store.startTimedAction(`servant-perk:${s.id}`, 6)) return;
    if (pushesTablet) store.state.consort.bribed = true;
    else if (pk === 'dowager_praise' || pk === 'dowager_favor') {
      const dw = store.state.npcs.find((n) => n.id === 'dowager');
      if (dw) dw.bond = Math.min(1000, dw.bond + 48);
      store.applyPcFx({ prestige: 4 });
    } else if (pk === 'queen_intel') {
      const q = store.state.npcs.find((n) => n.id === 'queen');
      if (q) q.dirtHeld = true;
      store.applyPcFx({ cunning: 6 });
    } else if (pk === 'hua_intel') {
      const hua = store.state.npcs.find((n) => n.id === 'hua');
      if (hua) hua.dirtHeld = true;
      store.applyPcFx({ cunning: 6, maskCrack: -8 });
    } else if (pk === 'food_shield') {
      if (store.state.pregnancy.active && store.state.pregnancy.poisoned) {
        store.state.pregnancy.poisoned = null;
      }
      store.applyPcFx({ health: 8, mood: 4 });
    } else if (pk === 'prison_rumor' || pk === 'prison_leak') {
      store.applyPcFx({ cunning: 7, prestige: 5, suspicion: -6 });
    } else if (pk === 'dress_buff' || pk === 'dress_boost') {
      store.applyPcFx({ beauty: 3, talent: 2 });
    }
    store.addChronicle(`启用内廷暗桩「${s.name}」特权：${s.perkLabel}`, '暗桩建功');
    store.sfx('reward');
    store.showToast(`暗桩「${s.name}」特权生效：${s.perkLabel}`);
  } else if (act === 'li_mood' && s.id === 'ps_lidequan') {
    store.bribeImperialOffice('audience', true);
  } else if (act === 'li_whisper' && s.id === 'ps_lidequan') {
    const foe = store.state.npcs.filter((npc) => isActiveConsort(store.state, npc))
      .sort((a, b) => b.hostility - a.hostility)[0];
    if (!foe) return store.showToast('当前无在宫的妃嫔可供指摘。');
    store.reportConsortToEmperor(foe.id, true);
  }
}

// --- 本殿宫人 + 反间 + 收编 4 人 ---
const availRecruits = computed(() =>
  RECRUITABLE_SERVANTS.filter((r) => isLiving(store.state,r.id) && !store.state.servants.some((s) => s.id === r.id))
);

function ownServantAct(svId: string, act: 'reward' | 'task' | 'check' | 'feed_fake' | 'punish') {
  const idx = store.state.servants.findIndex((s) => s.id === svId);
  const s = store.state.servants[idx];
  if (!s || s.deceased || store.state.terminal || store.state.crisis.active) return;

  if (act === 'reward') {
    if (store.state.pc.silver < 25) return store.showToast('赏银不足 25 两');
    if (s.loyalty>=90) return store.showToast('单凭赏银已难再增忠心，请靠共事与守诺维系。');
    if (!store.startTimedAction(`servant-reward:${svId}`,3)) return;
    store.state.pc.silver -= 25;
    s.loyalty = Math.min(90, s.loyalty + (s.loyalty>=75?3:6));
    store.sfx('reward');
    store.showToast(`赏赐「${s.name}」25两，忠诚升至 ${s.loyalty}`);
  } else if (act === 'task') {
    if (s.id === 'sv_fuan' && (store.state.consort.bribed || !matchesEmperor(store.state) || store.state.pc.rankIdx >= 8)) {
      return store.showToast('此时无须再递绿头牌。');
    }
    if (!store.startTimedAction(`servant-task:${svId}`, 3)) return;
    if (s.id === 'sv_wanqing') {
      const hanky = store.state.items.find((x) => x.id === 'scheme_hanky');
      if (hanky) hanky.qty++;
      store.showToast('晚晴巧手缝制「仿制绣帕」×1 入库！');
    } else if (s.id === 'sv_fuan') {
      store.state.consort.bribed = true;
      store.showToast('福安已替你在敬事房递话，下旬绿头牌更容易被选中。');
    } else if (s.id === 'sv_weisan') {
      store.applyPcFx({ cunning: 3 });
      store.showToast('魏三深入掖庭查得各宫暗线密报（心计提升）。');
    } else if (s.id === 'sv_bitao') {
      store.applyPcFx({ health: 4 });
      store.showToast('碧桃排查膳房隐患（体质+40）！');
    } else {
      store.applyPcFx({ cunning: 4 });
      store.showToast(`派遣「${s.name}」打探六宫动静（心计提升）`);
    }
    store.sfx('reward');
  } else if (act === 'check') {
    if (!store.consumeAp(1)) return;
    if (s.bribedBy) {
      s.exposed = true;
      store.sfx('drama');
      store.showToast(`查实内鬼！「${s.name}」已被「${s.bribedBy}」暗中收买！请速决断！`);
    } else {
      s.loyalty = Math.min(100, s.loyalty + 4);
      store.sfx('click');
      store.showToast(`暗查完毕，「${s.name}」忠心清白，并无通敌痕迹`);
    }
  } else if (act === 'feed_fake') {
    if (!s.exposed || !s.bribedBy) return store.showToast('须查实通敌才能使反间计。');
    if (!store.consumeAp(1)) return;
    const buyer = s.bribedBy;
    s.bribedBy = undefined;
    s.exposed = false;
    s.loyalty = Math.min(100, s.loyalty + 20);
    store.applyPcFx({ cunning: 8, suspicion: -10, prestige: 5 });
    store.addChronicle(`识破「${s.name}」被${buyer}收买后将计就计喂假情报，反将${buyer}一军！`, '反间计成');
    store.sfx('reward');
    store.showToast(`将计就计大胜！反坑「${buyer}」，心计提升、疑心-100、威望提升！`);
  } else if (act === 'punish') {
    if (!s.exposed || !s.bribedBy) return store.showToast('须查实通敌才可发落。');
    if (!store.consumeAp(1)) return;
    const name = s.name;
    store.state.servants.splice(idx, 1);
    store.applyPcFx({ prestige: 6, ruthless: 5, suspicion: -6 });
    store.addChronicle(`将叛主内鬼「${name}」发落慎刑司，震慑翠微宫上下。`, '发落内鬼');
    store.sfx('drama');
    store.showToast(`已将「${name}」发落慎刑司（威望提升 · 狠辣提升 · 疑心-60）`);
  }
}

function recruitServant(id: string) {
  const tpl = RECRUITABLE_SERVANTS.find((r) => r.id === id);
  if (!tpl || !isLiving(store.state,id) || store.state.terminal || store.state.crisis.active || store.state.servants.some((servant) => servant.id === id)) return;
  if (store.state.pc.silver < tpl.cost) return store.showToast(`收编需银 ${tpl.cost} 两`);
  store.state.pc.silver -= tpl.cost;
  store.state.servants.push({
    id: tpl.id,
    name: tpl.name,
    role: tpl.role,
    sprite: tpl.sprite,
    loyalty: tpl.loyalty,
    clever: tpl.clever,
    ambition: tpl.ambition,
    perk: tpl.perk,
    age:vitalAge(store.state,id),health:vitalHealth(store.state,id)
  });
  store.sfx('reward');
  store.showToast(`成功收编特色宫人「${tpl.name}」入翠微宫！`);
}

// --- Other Heirs (5位) ---
const otherHeir = computed(() =>
  store.state.otherHeirs.find((h) => h.id === sheet.value.props?.heirId)
);

function bondOtherHeir() {
  const h = otherHeir.value;
  if(h?.deceased)return;
  if (!h || h.adopted || store.state.court.adoptionClaims[h.id]) return;
  if (h.bond >= 1000) return store.showToast('与这位皇嗣已十分亲近。');
  if (!store.startTimedAction(`heir-visit:${h.id}`, 3)) return;
  h.bond = Math.min(1000, h.bond + 24);
  store.applyPcFx({ mood: 2 });
  store.sfx('reward');
  store.showToast(`送去点心教具亲近「${h.name}」，亲近度升至 ${h.bond}！`);
}

function adoptOtherHeir() {
  const h = otherHeir.value;
  if (!h) return;
  if (!h.adoptable || h.adopted || store.state.court.adoptionClaims[h.id]) return store.showToast('该皇嗣已有高位生母抚养，不可过继');
  if (store.state.pc.rankIdx < 3 || h.bond < 600) {
    return store.showToast('须位分 ≥ 嫔 且与该皇嗣亲近度 ≥ 600 方可奏请过继！');
  }
  if (!store.consumeAp(1)) return;
  h.adopted = true;
  store.state.court.adoptionClaims[h.id] = 'pc';
  const newHeir = {
    id: `adopt_${h.id}`,
    name: h.name,
    title: `${h.title.split(' · ')[0]}（过继）`,
    gender: h.gender,
    age: h.age,
    birthYear: Math.max(1, store.state.year - h.age),
    orientation: 'unset' as const,
    health: 850,
    talent: h.talent,
    virtue: 740,
    recklessness: 18,
    ambition: 25,
    support: Math.min(1000, h.support + 150),
    favor: h.favor,
    nurseSafe: 90,
    titled: false,
    spouse: '',
    adopted: true
  };
  store.state.children.unshift(newHeir);
  store.state.hasChildren = true;
  store.state.selectedChildId = newHeir.id;
  store.addChronicle(`奏请天子${store.dowagerAlive ? '与慈宁宫' : ''}恩准，正式将「${h.name}」过继至翠微宫名下抚养！`, '过继皇嗣');
  store.sfx('reward');
  store.closeSheet();
  store.showToast(`过继大喜！「${h.name}」已正式记入你膝下皇嗣！`);
}
</script>

<template>
  <!-- 1. NPC 详情 + 9 条攻略线 -->
  <template v-if="sheet.name === 'npc_detail' && npc?.unlocked">
    <div class="p-4 border-b border-[var(--sheet-border)] flex items-center justify-between">
      <span class="font-serif-cn font-bold text-base">{{ npc.name }} · {{ npc.title }}</span>
      <button class="p-1" @click="store.closeSheet()"><X class="w-4 h-4" /></button>
    </div>
    <div class="p-4 space-y-3 overflow-y-auto thin-scroll text-xs">
      <div class="parchment-subcard rounded-2xl p-3 flex items-center gap-3">
        <img :src="getHeadUrl(npc.sprite)" class="w-14 h-14 rounded-2xl object-cover border border-[#DFC793]" />
        <div class="space-y-0.5 min-w-0">
          <div class="font-bold text-sm">{{ npc.name }}（{{ npc.age }}岁 · {{ npc.personality }}）</div>
          <div v-if="npc.id === 'emperor'" class="sheet-muted">圣宠 {{ romanceVal }} · 忌惮 {{ store.state.pc.suspicion }}</div>
          <div v-else class="sheet-muted">好感 {{ romanceVal }} · 敌意 {{ npc.hostility }}</div>
          <div class="sheet-muted">{{ appearance(store.state, npc) }} · 气色未必可信</div>
          <div v-if="npc.bio" class="text-[11px] opacity-85">{{ npc.bio }}</div>
        </div>
      </div>

      <button v-if="npc.id !== 'emperor' && store.lifeEpisode(npc.id)" class="w-full py-2 rounded-full parchment-subcard font-bold" @click="store.openLifeEpisode(npc.id)">听其说一桩事 · {{ store.lifeEpisode(npc.id) }}（1 AP）</button>
      <button v-if="npc.id !== 'emperor' && !store.privateBlock(npc.id)" class="w-full py-2 rounded-full parchment-subcard font-bold" @click="store.openPrivate(npc.id)">相约灯下独坐（1 AP）</button>
      <p v-if="promiseHint(store.state, npc.id)" class="sheet-muted">{{ promiseHint(store.state, npc.id) }}</p>
      <div v-if="npc.id === 'emperor'" class="space-y-2">
        <p class="sheet-muted">{{ store.emperorBondHint() }}</p>
        <button class="w-full py-2.5 rounded-full bg-[#1E423A] text-[#FBF4E4] font-bold"
          @click="store.openSheet('yangxin_gate')">赴养心殿求见</button>
      </div>
      <p v-else-if="!ordinaryNpc" class="sheet-muted">眼下无法与此人往来。</p>

      <div v-if="ordinaryNpc" class="space-y-2">
        <button
          v-if="npc.id === 'dowager' && store.dowagerAlive"
          class="w-full py-2.5 rounded-full bg-[#B68938] text-[#1D3832] font-bold disabled:opacity-50"
          :disabled="!!store.dowagerRecommendBlock() || store.state.ap < 1"
          @click="store.requestDowagerFavor()"
        >
          {{ store.dowagerRecommendBlock() ? `太后赐宠（${store.dowagerRecommendBlock()}）` : '请太后御前美言 · 赐宠破冰（1 AP）' }}
        </button>
        <div
          v-if="store.isEligiblePatronConsort(npc)"
          class="parchment-subcard rounded-2xl p-2.5 space-y-1.5 border border-[#B68938]/35"
        >
          <div class="font-bold sheet-gold">高位蹭局 · 借势见驾</div>
          <div class="text-[10.5px] sheet-muted">
            {{ store.patronBanquetBlock(npc.id, false) || `可投靠${npc.name}借她宫里设宴伴驾露脸；高心计亦可当场截胡，但会瞬间拉满原靠山敌意。` }}
          </div>
          <div class="grid grid-cols-2 gap-1.5">
            <button
              class="py-1.5 rounded-full bg-[#1E423A] text-[#FBF4E4] font-bold text-[11px] disabled:opacity-45"
              :disabled="!!store.patronBanquetBlock(npc.id, false) || store.state.ap < 1"
              @click="store.joinPatronBanquet(npc.id, false)"
            >
              陪侍露脸（1 AP）
            </button>
            <button
              class="py-1.5 rounded-full bg-[#8E2A2A] text-[#FBF4E4] font-bold text-[11px] disabled:opacity-45"
              :disabled="!!store.patronBanquetBlock(npc.id, true) || store.state.ap < 1"
              @click="store.joinPatronBanquet(npc.id, true)"
            >
              高心计截胡（1 AP）
            </button>
          </div>
        </div>
        <button v-if="business" class="w-full py-2.5 rounded-full bg-[#1E423A] text-[#FBF4E4] font-bold"
          @click="store.useNpcBusiness(npc.id)">{{ store.worldText(business.label) }}</button>
        <p v-if="business" class="text-center sheet-muted">{{ business.detail }}</p>
        <button class="w-full py-2 rounded-full parchment-subcard font-bold"
          @click="store.npcConversation(npc.id)">{{ disposition === 'trusted' ? '屏退左右叙旧' : disposition === 'feud' ? '隔帘当面对质' : disposition === 'guarded' ? '隔廊递话' : '坐下叙话' }}（1 AP）</button>
        <button v-if="goodwill && store.state.pc[goodwill.skill] >= goodwill.min"
          class="w-full py-2 rounded-full parchment-subcard font-bold" @click="store.showGoodwill(npc.id)">{{ goodwill.label }}</button>
        <button v-if="canAlly" class="w-full py-2 rounded-full parchment-subcard font-bold"
          @click="store.offerNpcFavor(npc.id)">约定互为照应</button>
        <button v-for="story in relationshipStories" :key="story.id" class="w-full py-2 rounded-full parchment-subcard font-bold"
          @click="store.openPalaceStory(story.id)">{{ story.label }}</button>
        <button v-if="store.canPrivatelyMeetRoyal(npc.id)" class="w-full py-2 rounded-full parchment-subcard font-bold"
          @click="store.speakWithRoyalCompanion(npc.id)">往西苑谈旧事</button>
        <button v-if="store.hasRoyalInvitation(npc.id)" class="w-full py-2 rounded-full parchment-subcard font-bold"
          @click="store.openRoyalInvitation(npc.id)">应下回廊邀约</button>
        <button v-if="store.secretLabel(npc.id)" class="w-full py-2 rounded-full parchment-subcard font-bold"
          @click="store.openSecret(npc.id)">{{ store.secretLabel(npc.id) }}</button>
        <button v-if="invitation" class="w-full py-2 rounded-full parchment-subcard font-bold" @click="store.romanceDate(npc.id)">应下私下邀约</button>
      </div>

      <div v-if="ordinaryNpc" class="parchment-subcard rounded-2xl p-3 space-y-1">
        <div class="font-bold">隐秘把柄档案</div>
        <div class="sheet-muted">
          {{ npc.dirtHeld ? `【已实锤】${npc.secret}` : '尚未查实（可派人暗查，或通过内廷暗桩/秘闻录获取）' }}
        </div>
      </div>

      <div v-if="ordinaryNpc" class="grid grid-cols-3 gap-2">
        <button v-if="!giftReason" class="py-2 rounded-full bg-[#1E423A] text-[#FBF4E4] font-bold" @click="giftNpc">厚礼结交（40 两）</button>
        <button v-if="!npc.dirtHeld && (disposition === 'guarded' || disposition === 'feud')" class="py-2 rounded-full parchment-subcard font-bold" @click="spyNpcDirt">暗查把柄（1 AP）</button>
        <button
          class="py-2 rounded-full border border-[#8E2A2A]/40 text-[#8E2A2A] font-bold"
          v-if="npc.hostility >= 200" @click="store.openSheet('appease', { npcId: npc.id })"
        >
          赔罪/调停
        </button>
      </div>
    </div>
  </template>

  <!-- 2. 赔罪与调停 -->
  <template v-else-if="sheet.name === 'appease' && npc && ordinaryNpc">
    <div class="p-4 border-b border-[var(--sheet-border)] flex items-center justify-between">
      <span class="font-serif-cn font-bold text-base">化解恩怨 · {{ npc.name }}（敌意 {{ npc.hostility }}）</span>
      <button class="p-1" @click="store.closeSheet()"><X class="w-4 h-4" /></button>
    </div>
    <div class="p-4 space-y-2.5 text-xs">
      <div class="parchment-subcard rounded-2xl p-3">
        当前直接登门重礼赔罪成功率估算：<b>{{ appeaseRate }}%</b>（受对方敌意、你之心计与假面加成影响）。
      </div>
      <button v-if="npc.hostility < 720 && !['wen', 'rom_minister', 'rom_master', 'concubine_shen'].includes(npc.id)"
        class="w-full py-2.5 rounded-full bg-[#1E423A] text-[#FBF4E4] font-bold" @click="tryAppease('gift')">
        备重礼 80 两登门赔罪（成功敌意-180 · -1 AP）
      </button>
      <button class="w-full py-2.5 rounded-full parchment-subcard font-bold" @click="tryAppease('elder')">
        叩请太后/中宫长辈居中调停（需好感≥600 · 敌意-240 · -1 AP）
      </button>
    </div>
  </template>

  <!-- 3. 前朝百官详情 -->
  <template v-else-if="sheet.name === 'official_detail' && official">
    <div class="p-4 border-b border-[var(--sheet-border)] flex items-center justify-between">
      <span class="font-serif-cn font-bold text-base">{{ official.name }} · {{ official.title }}（{{ official.rank }}）</span>
      <button class="p-1" @click="store.closeSheet()"><X class="w-4 h-4" /></button>
    </div>
    <div class="p-4 space-y-3 overflow-y-auto thin-scroll text-xs">
      <div class="parchment-subcard rounded-2xl p-3 flex items-center gap-3">
        <img :src="getHeadUrl(official.sprite)" class="w-13 h-13 rounded-2xl object-cover border border-[#DFC793]" />
        <div class="space-y-0.5">
          <div class="font-bold">{{ official.faction }} · 朝堂权重 {{ official.power }}/100 · 交情 {{ official.bond }}</div>
          <div v-if="official.personality" class="sheet-muted">{{ official.age }}岁 · {{ official.personality }}</div>
          <div class="text-[10.5px] sheet-muted">{{ official.bio }}</div>
        </div>
      </div>

      <section v-if="!official.deceased" class="parchment-subcard rounded-2xl p-3 space-y-2">
        <div class="sheet-muted">{{ store.officialTemper(official.id) }} · 公务与私交各守边界</div>
        <button v-if="!store.officialFlirtBlock(official.id)" class="py-2 rounded-full parchment-subcard w-full" @click="store.flirtOfficial(official.id)">言外试意（1 AP · 可能被拒）</button>
        <button v-if="store.officialInvitation(official.id)" class="py-2 rounded-full parchment-subcard w-full" @click="store.openOfficialChapter(official.id)">赴廊下私约（1 AP）</button>
        <button v-if="!store.privateBlock(official.id)" class="py-2 rounded-full parchment-subcard w-full" @click="store.openPrivate(official.id)">相约灯下独坐（1 AP）</button>
      </section>
      <OfficialCareer :official="official" />
      <OfficialBrief :official="official" />
      <div class="parchment-subcard rounded-2xl p-3 space-y-1">
        <p>交情 450 可议亲，妃位后 500 可借刀参劾，600 可请托。持有把柄可免这三项交情要求。</p>
        <p class="sheet-muted">在任且实权至少40、无宿仇，交情达650可助晋封，720可作保。离任仍可维系私交。</p>
        <div class="font-bold">专属职权 · <span class="sheet-jade">{{ official.perkLabel }}</span></div>
        <div class="sheet-muted">把柄：{{ official.dirtFound ? `【已握把柄】${official.secret}` : '尚未查实（可暗查敲打）' }}</div>
        <div class="sheet-muted">适婚子嗣：{{ official.heirMatch.boy }} / {{ official.heirMatch.girl }}</div>
      </div>

      <div class="grid grid-cols-2 gap-2">
        <p v-if="contactWait || officialGiftBlock(official, store.state)" class="col-span-2 sheet-muted">{{ officialGiftBlock(official, store.state) }} {{ contactWait ? '登门、投书、引荐与暗查还需等 ' + contactWait + ' 旬。' : '' }}</p>
        <button :disabled="!!contactWait" class="py-2 rounded-full bg-[#1E423A] text-[#FBF4E4] font-bold disabled:opacity-55" @click="officialAction('clan')">
          {{ official.clanRel === 'feud' ? '母族登门赔礼破冰 (80两)' : official.clanRel === 'ally' || official.clanRel === 'inlaw' ? '世交/亲家走动 (20两)' : '母族设宴斡旋 (40两)' }}
        </button>
        <button v-if="!officialGiftBlock(official, store.state)" :disabled="!!contactWait" class="py-2 rounded-full parchment-subcard font-bold disabled:opacity-55" @click="officialAction('befriend')">厚礼结交 50两</button>
        <button class="py-2 rounded-full parchment-subcard font-bold" @click="store.speakWithSupportingCharacter(official.id)">听朝臣回话</button>
        <button v-if="store.lifeEpisode(official.id)" class="py-2 rounded-full parchment-subcard" @click="store.openLifeEpisode(official.id)">{{ store.lifeEpisode(official.id) }}（1 AP）</button>
        <button class="py-2 rounded-full bg-amber-700 text-white font-bold disabled:opacity-55"
          :disabled="!canUseOfficialPerk" @click="officialAction('perk')">{{ courtPetitionCooling ? '前朝请托冷却中' : '请托专属职权' }}</button>
        <button class="py-2 rounded-full parchment-subcard font-bold disabled:opacity-55" :disabled="official.dirtFound || !!contactWait" @click="officialAction('investigate')">
          {{ official.dirtFound ? '已握把柄' : '暗查贪腐把柄' }}
        </button>
        <button class="py-2 rounded-full parchment-subcard font-bold disabled:opacity-50"
          :disabled="!canBorrowImpeachment || courtPetitionCooling" @click="officialAction('impeach')">
          {{ canBorrowImpeachment ? '借刀朝堂参劾' : '参劾需妃位及交情 / 把柄' }}
        </button>
        <button
          class="py-2 rounded-full bg-[#8E2A2A] text-[#FBF4E4] font-bold"
          @click="store.openSheet('official_marriage', { officialId: official.id })"
        >
          皇嗣联姻结亲家
        </button>
      </div>
    </div>
  </template>

  <!-- 4. 皇嗣联姻弹窗 -->
  <template v-else-if="sheet.name === 'official_marriage' && official">
    <div class="p-4 border-b border-[var(--sheet-border)] flex items-center justify-between">
      <span class="font-serif-cn font-bold text-base">皇嗣联姻 · {{ official.name }}府（{{ official.faction }}）</span>
      <button class="p-1" @click="store.closeSheet()"><X class="w-4 h-4" /></button>
    </div>
    <div class="p-4 space-y-3 overflow-y-auto thin-scroll text-xs">
      <div class="parchment-subcard rounded-2xl p-3 space-y-1">
        <div>皇子娶「{{ official.heirMatch.girl }}」：皇子储望提升 · 威望提升 · 母族提升</div>
        <div>公主下嫁「{{ official.heirMatch.boy }}」：{{ getPrincessMarriageFx(official.faction).text }}</div>
        <div class="sheet-jade font-bold">联姻后永久晋为儿女亲家，紫禁宫变胜率额外 +6%！</div>
      </div>
      <div v-if="!unmarriedKids.length" class="p-4 text-center sheet-muted">当前膝下暂无未婚皇嗣</div>
      <div v-for="c in unmarriedKids" :key="c.id" class="parchment-subcard rounded-2xl p-3 flex items-center justify-between">
        <div>
          <div class="font-bold">{{ c.title }} · {{ c.name }}（{{ c.age }}岁）</div>
          <div class="text-[10.5px] sheet-muted">拟配：{{ c.gender === 'male' ? official.heirMatch.girl : official.heirMatch.boy }}</div>
        </div>
        <button class="px-3.5 py-1.5 rounded-full bg-[#8E2A2A] text-[#FBF4E4] font-bold" @click="confirmOfficialMarriage(c.id)">
          定亲 80两
        </button>
      </div>
    </div>
  </template>

  <!-- 5. 他宫宫人与李德全双机制 -->
  <template v-else-if="sheet.name === 'palace_servant' && palaceSv">
    <div class="p-4 border-b border-[var(--sheet-border)] flex items-center justify-between">
      <span class="font-serif-cn font-bold text-base">{{ palaceSv.name }} · {{ palaceSv.title }}</span>
      <button class="p-1" @click="store.closeSheet()"><X class="w-4 h-4" /></button>
    </div>
    <div class="p-4 space-y-3 overflow-y-auto thin-scroll text-xs">
      <div class="parchment-subcard rounded-2xl p-3 space-y-1">
        <div class="font-bold">所属：{{ palaceSv.palace }}（{{ palaceSv.group }}）· 收买度 {{ palaceSv.bribe }}/100</div>
        <div class="sheet-muted">{{ palaceSv.bio }}</div>
        <div class="pt-1">
          <b>暗桩密报：</b>{{ palaceSv.isSpy ? palaceSv.intelText : '收买度达 60 转为暗桩后自动揭晓！' }}
        </div>
      </div>

      <div class="grid grid-cols-2 gap-2">
        <button class="py-2 rounded-full parchment-subcard font-bold" @click="store.speakWithSupportingCharacter(palaceSv.id)">听宫人回话</button>
        <button v-if="store.lifeEpisode(palaceSv.id)" class="py-2 rounded-full parchment-subcard" @click="store.openLifeEpisode(palaceSv.id)">{{ store.lifeEpisode(palaceSv.id) }}（1 AP）</button>
        <button v-if="!servantBribeBlock(store.state, palaceSv)" class="py-2 rounded-full bg-[#1E423A] text-[#FBF4E4] font-bold" @click="palaceSvAction('bribe')">
          重银打点收买 40两 (-1AP)
        </button>
        <button class="py-2 rounded-full bg-amber-700 text-white font-bold" @click="palaceSvAction('perk')">
          启用特权：{{ palaceSv.perkLabel.split('（')[0] }}
        </button>
      </div>

      <!-- 乾清宫御前大总管·李德全专属双机制 -->
      <div v-if="palaceSv.id === 'ps_lidequan'" class="parchment-subcard rounded-2xl p-3 space-y-2 border border-[#B68938]/50">
        <div class="font-bold sheet-gold">乾清宫大总管专属双机制</div>
        <button class="w-full py-2 rounded-full bg-[#1E423A] text-[#FBF4E4] font-bold" @click="palaceSvAction('li_mood')">
          托李德全递话（熟识后 · 30 两）
        </button>
        <button class="w-full py-2 rounded-full bg-[#8E2A2A] text-[#FBF4E4] font-bold" @click="palaceSvAction('li_whisper')">
          御前巧言上眼药 (-1AP · 须收买度≥65，可能被御前驳回)
        </button>
      </div>
    </div>
  </template>

  <!-- 6. 本殿宫人 + 双向反间 + 收编 4 位特色宫人 -->
  <template v-else-if="sheet.name === 'servants'">
    <div class="p-4 border-b border-[var(--sheet-border)] flex items-center justify-between">
      <span class="font-serif-cn font-bold text-base">翠微宫心腹管理 · 反间甄别与收编</span>
      <button class="p-1" @click="store.closeSheet()"><X class="w-4 h-4" /></button>
    </div>
    <div class="p-4 space-y-3 overflow-y-auto thin-scroll text-xs">
      <div class="space-y-2">
        <div class="font-bold sheet-gold">本殿在岗宫人（{{ store.state.servants.length }} 人）</div>
        <div v-for="sv in store.state.servants" :key="sv.id" class="parchment-subcard rounded-2xl p-3 space-y-2">
          <div class="flex items-center justify-between">
            <div class="flex items-center gap-2">
              <img :src="getHeadUrl(sv.sprite)" class="w-10 h-10 rounded-xl object-cover" />
              <div>
                <div class="font-bold">
                  {{ sv.name }} · {{ sv.role }}
                  <span v-if="sv.exposed" class="text-rose-700 font-bold">【已查实通敌：{{ sv.bribedBy }}】</span>
                </div>
                <div class="text-[10.5px] sheet-muted">忠诚 {{ sv.loyalty }} · 机敏 {{ sv.clever }} · 野心 {{ sv.ambition }}</div>
              </div>
            </div>
          </div>
          <button class="px-3 py-1.5 rounded-full parchment-subcard text-xs" @click="store.speakWithSupportingCharacter(sv.id)">问几句话</button>
          <button v-if="store.lifeEpisode(sv.id)" class="py-2 underline" @click="store.openLifeEpisode(sv.id)">{{ store.lifeEpisode(sv.id) }}（1 AP）</button>
          <div v-if="sv.exposed" class="grid grid-cols-2 gap-1.5">
            <button class="py-1.5 rounded-full bg-[#1E423A] text-[#FBF4E4] font-bold" @click="ownServantAct(sv.id, 'feed_fake')">
              将计就计喂假情报（反坑政敌）
            </button>
            <button class="py-1.5 rounded-full bg-[#8E2A2A] text-[#FBF4E4] font-bold" @click="ownServantAct(sv.id, 'punish')">
              发落慎刑司（永绝后患）
            </button>
          </div>
          <div v-else class="grid grid-cols-3 gap-1.5">
            <button class="py-1.5 rounded-full bg-[#1E423A] text-[#FBF4E4] font-bold" @click="ownServantAct(sv.id, 'reward')">赏银 25两</button>
            <button class="py-1.5 rounded-full parchment-subcard font-bold" @click="ownServantAct(sv.id, 'task')">派差 (-1AP)</button>
            <button class="py-1.5 rounded-full border border-[#8E2A2A]/40 text-[#8E2A2A] font-bold" @click="ownServantAct(sv.id, 'check')">暗查内鬼 (-1AP)</button>
          </div>
        </div>
      </div>

      <div v-if="availRecruits.length" class="space-y-2 pt-1">
        <div class="font-bold sheet-gold">待收编入殿特色宫人（{{ availRecruits.length }} 位）</div>
        <div
          v-for="r in availRecruits"
          :key="r.id"
          class="parchment-subcard rounded-2xl p-3 flex items-center justify-between gap-2"
        >
          <div class="min-w-0">
            <div class="font-bold">{{ r.name }} · {{ r.role }}</div>
            <div class="text-[10.5px] sheet-muted">{{ r.perk }}</div>
            <button class="mt-1 underline underline-offset-2" @click="store.speakWithSupportingCharacter(r.id)">先听回话</button>
            <button v-if="store.lifeEpisode(r.id)" class="mt-1 ml-2 underline" @click="store.openLifeEpisode(r.id)">{{ store.lifeEpisode(r.id) }}（1 AP）</button>
          </div>
          <button
            class="px-3 py-1.5 rounded-full bg-[#1E423A] text-[#FBF4E4] font-bold shrink-0"
            @click="recruitServant(r.id)"
          >
            {{ r.cost }}两收编
          </button>
        </div>
      </div>
    </div>
  </template>

  <!-- 7. 他宫皇嗣详情与过继 -->
  <template v-else-if="sheet.name === 'other_heir' && otherHeir">
    <div class="p-4 border-b border-[var(--sheet-border)] flex items-center justify-between">
      <span class="font-serif-cn font-bold text-base">{{ otherHeir.name }} · {{ otherHeir.title }}</span>
      <button class="p-1" @click="store.closeSheet()"><X class="w-4 h-4" /></button>
    </div>
    <div class="p-4 space-y-3 text-xs">
      <div class="parchment-subcard rounded-2xl p-3 space-y-1">
        <div class="font-bold">生母：{{ otherHeir.motherName }} · {{ otherHeir.age }}岁 · {{ otherHeir.personality }}</div>
        <div class="sheet-muted">{{ otherHeir.bio }}</div>
        <div class="pt-1 font-semibold">
          才学 {{ otherHeir.talent }} · 圣心 {{ otherHeir.favor }} · 储望 {{ otherHeir.support }} · 亲近度 {{ otherHeir.bond }}
        </div>
      </div>
      <div class="grid grid-cols-2 gap-2">
        <button class="py-2.5 rounded-full parchment-subcard font-bold" @click="store.speakWithSupportingCharacter(otherHeir.id)">与皇嗣叙话</button>
        <button v-if="store.lifeEpisode(otherHeir.id)" class="py-2 rounded-full parchment-subcard" @click="store.openLifeEpisode(otherHeir.id)">{{ store.lifeEpisode(otherHeir.id) }}（1 AP）</button>
        <button class="py-2.5 rounded-full bg-[#1E423A] text-[#FBF4E4] font-bold" @click="bondOtherHeir">
          送教具叙礼（1 AP）
        </button>
        <button v-if="!store.privateBlock(otherHeir.id)" class="py-2 rounded-full parchment-subcard" @click="store.openPrivate(otherHeir.id)">灯下相伴（1 AP）</button>
        <button v-if="store.canPrivatelyMeetRoyal(otherHeir.id)" class="py-2 rounded-full parchment-subcard font-bold"
          @click="store.speakWithRoyalCompanion(otherHeir.id)">长亭叙话</button>
        <button v-if="store.hasRoyalInvitation(otherHeir.id)" class="py-2 rounded-full parchment-subcard font-bold"
          @click="store.openRoyalInvitation(otherHeir.id)">赴回廊私约</button>
        <button
          class="py-2.5 rounded-full font-bold"
          :class="otherHeir.adoptable && !otherHeir.adopted ? 'bg-[#8E2A2A] text-[#FBF4E4]' : 'parchment-subcard opacity-60'"
          @click="adoptOtherHeir"
        >
          {{ otherHeir.adopted ? '已过继至本宫' : otherHeir.adoptable ? '奏请过继 (嫔+亲近60)' : '有生母不可过继' }}
        </button>
      </div>
    </div>
  </template>
</template>
