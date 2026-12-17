<script setup lang="ts">
import { computed } from 'vue';
import { X } from 'lucide-vue-next';
import { getHeadUrl } from '@/data/assets';
import { RECRUITABLE_SERVANTS, ROMANCE_ROUTES } from '@/data/rosters';
import { getPrincessMarriageFx, getRomanceStage } from '@/engine/formulas';
import { canPetitionCourt } from '@/engine/palaceAccess';
import { useGameStore } from '@/stores/gameStore';

const store = useGameStore();
const sheet = computed(() => store.activeSheet!);

// --- NPC Detail ---
const npc = computed(() => store.state.npcs.find((n) => n.id === sheet.value.props?.npcId));
const romanceRoute = computed(() => (npc.value ? ROMANCE_ROUTES[npc.value.id] : undefined));
const romanceVal = computed(() => {
  if (!npc.value) return 0;
  return npc.value.id === 'emperor' ? store.state.pc.favor : npc.value.bond;
});
const romanceStage = computed(() => getRomanceStage(romanceVal.value));

function giftNpc() {
  if (!npc.value) return;
  if (store.state.pc.silver < 40) return store.showToast('备礼银两不足 40 两');
  if (!store.consumeAp(1)) return;
  store.state.pc.silver -= 40;
  npc.value.unlocked = true;
  if (npc.value.id === 'emperor') store.applyPcFx({ favor: 7 });
  else npc.value.bond = Math.min(100, (npc.value.bond || 0) + 10);
  npc.value.hostility = Math.max(0, (npc.value.hostility || 0) - 6);
  store.sfx('reward');
  store.showToast(`赠礼「${npc.value.name}」大获欢心（好感+10 · 敌意-6）`);
}

function spyNpcDirt() {
  if (!npc.value) return;
  if (!store.consumeAp(1)) return;
  const ok = Math.random() * 100 < 38 + store.state.pc.cunning * 0.55;
  if (ok) {
    npc.value.dirtHeld = true;
    store.applyPcFx({ cunning: 4 });
    store.sfx('reward');
    store.showToast(`查实「${npc.value.name}」隐秘把柄！`);
  } else {
    store.applyPcFx({ suspicion: 5 });
    store.sfx('warn');
    store.showToast('打探打草惊蛇，未查出实证（忌惮+5）');
  }
}

// --- Appease ---
const appeaseRate = computed(() => (npc.value ? store.calcAppeaseGiftRate(npc.value) : 50));
function tryAppease(method: 'gift' | 'elder') {
  if (!npc.value) return;
  if (!store.consumeAp(1)) return;
  if (method === 'gift') {
    if (store.state.pc.silver < 80) {
      store.state.ap = Math.min(store.state.maxAp, store.state.ap + 1);
      return store.showToast('重礼赔罪需银 80 两');
    }
    store.state.pc.silver -= 80;
    if (Math.random() * 100 < appeaseRate.value) {
      npc.value.hostility = Math.max(0, npc.value.hostility - 28);
      npc.value.bond = Math.min(100, npc.value.bond + 8);
      store.sfx('reward');
      store.showToast(`「${npc.value.name}」收下赔礼，敌意大降 -28！`);
    } else {
      store.sfx('warn');
      store.showToast(`「${npc.value.name}」冷笑拒收，暂未消气`);
    }
  } else {
    const dw = store.state.npcs.find((n) => n.id === 'dowager');
    const q = store.state.npcs.find((n) => n.id === 'queen');
    if ((dw?.bond || 0) < 60 && (q?.bond || 0) < 60) {
      store.state.ap = Math.min(store.state.maxAp, store.state.ap + 1);
      return store.showToast('须太后或皇后好感 ≥ 60 方可请长辈居中调停');
    }
    npc.value.hostility = Math.max(0, npc.value.hostility - 35);
    store.sfx('reward');
    store.showToast(`慈宁/中宫出面斡旋，「${npc.value.name}」被迫敛锋（敌意-35）！`);
  }
}

// --- Official Detail & Marriage ---
const official = computed(() =>
  store.state.courtOfficials.find((o) => o.id === sheet.value.props?.officialId)
);
const canBorrowImpeachment = computed(() => canPetitionCourt(store.state) &&
  !!official.value && (official.value.bond >= 50 || official.value.dirtFound));
const unmarriedKids = computed(() => store.state.children.filter((c) => !c.spouse));

function officialAction(act: 'clan' | 'befriend' | 'perk' | 'impeach' | 'investigate') {
  const o = official.value;
  if (!o) return;
  if (act === 'impeach' && !canBorrowImpeachment.value) {
    return store.showToast('借刀参劾须达到妃位，并与该官员交情达到 50 或握有其把柄。');
  }
  if (!store.consumeAp(1)) return;

  if (act === 'clan') {
    if (o.clanRel === 'feud') {
      if (store.state.pc.silver < 80 || (store.state.pc.family < 45 && store.state.pc.cunning < 65)) {
        store.state.ap = Math.min(store.state.maxAp, store.state.ap + 1);
        return store.showToast('宿仇破冰需 80 两且「母族势力≥45 或 心计≥65」');
      }
      store.state.pc.silver -= 80;
      o.clanRel = 'neutral';
      o.bond = Math.min(100, o.bond + 16);
      store.sfx('reward');
      store.addChronicle(`请母族长辈亲携厚礼登门拜会「${o.name}」，成功化解两族多年宿仇！`, '宿仇破冰');
      store.showToast(`宿仇冰释！「${o.name}」转为中立（交情+16）`);
    } else if (o.clanRel === 'ally' || o.clanRel === 'inlaw') {
      if (store.state.pc.silver < 20) {
        store.state.ap = Math.min(store.state.maxAp, store.state.ap + 1);
        return store.showToast('现银不足 20 两');
      }
      store.state.pc.silver -= 20;
      o.bond = Math.min(100, o.bond + 18);
      store.applyPcFx({ family: 4 });
      store.sfx('reward');
      store.showToast(`借母族世交/亲家情面走动，与「${o.name}」交情+18、母族+4`);
    } else {
      if (store.state.pc.silver < 40) {
        store.state.ap = Math.min(store.state.maxAp, store.state.ap + 1);
        return store.showToast('现银不足 40 两');
      }
      store.state.pc.silver -= 40;
      const gain = store.state.pc.family >= 55 ? 16 : 11;
      o.bond = Math.min(100, o.bond + gain);
      if (store.state.pc.family >= 65 && o.bond >= 55) o.clanRel = 'ally';
      store.applyPcFx({ family: 3 });
      store.sfx('reward');
      store.showToast(`母族设宴引荐「${o.name}」，交情+${gain}${o.clanRel === 'ally' ? '（晋为母族世交！）' : ''}`);
    }
  } else if (act === 'befriend') {
    if (store.state.pc.silver < 50) {
      store.state.ap = Math.min(store.state.maxAp, store.state.ap + 1);
      return store.showToast('银两不足 50 两');
    }
    store.state.pc.silver -= 50;
    const gain = o.clanRel === 'feud' ? 6 : o.clanRel === 'ally' ? 18 : 14;
    o.bond = Math.min(100, o.bond + gain);
    store.applyPcFx({ family: 3, prestige: 2 });
    store.addChronicle(`暗中遣人厚礼结交前朝「${o.name}（${o.title}）」，交情升至 ${o.bond}。`, '结交前朝');
    store.sfx('reward');
    store.showToast(`与「${o.name}」交情+${gain}（当前 ${o.bond}）`);
  } else if (act === 'perk') {
    if (o.bond < 60 && !o.dirtFound) {
      store.state.ap = Math.min(store.state.maxAp, store.state.ap + 1);
      return store.showToast('需交情≥60 或握有其把柄方可请托职权');
    }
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
      store.state.children.forEach((c) => { c.talent = Math.min(100, (c.talent || 40) + 8); });
      store.applyPcFx({ talent: 5, prestige: 4 });
    } else if (pk === 'clan_boost') store.applyPcFx({ family: 12, prestige: 6 });
    else if (pk === 'law_shield') store.applyPcFx({ suspicion: -16, cunning: 4 });
    else if (pk === 'frontier_army') {
      store.state.children.forEach((c) => { c.support = Math.min(100, (c.support || 35) + 8); });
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
  } else if (act === 'impeach') {
    const rival = store.state.npcs
      .filter((n) => n.group === 'harem' && n.unlocked)
      .sort((a, b) => (b.hostility || 0) - (a.hostility || 0))[0];
    store.applyPcFx({ prestige: 6, cunning: 4 });
    if (rival) {
      rival.hostility = Math.min(100, (rival.hostility || 20) + 12);
      rival.bond = Math.max(0, (rival.bond || 30) - 10);
      store.addChronicle(`借「${o.name}」在朝堂参劾「${rival.name}」母族，令其在后宫气焰大挫。`, '借刀参劾');
      store.showToast(`朝堂奏折直指「${rival.name}」母族！威望+6、心计+4`);
    } else {
      store.showToast(`借「${o.name}」敲打朝堂政敌，威望+6、心计+4`);
    }
    store.sfx('reward');
  } else if (act === 'investigate') {
    if (o.dirtFound) {
      o.bond = Math.min(100, o.bond + 18);
      store.applyPcFx({ cunning: 3 });
      store.sfx('reward');
      store.showToast(`亮出把柄暗中敲打「${o.name}」，交情+18`);
    } else if (Math.random() * 100 < 42 + store.state.pc.cunning * 0.55) {
      o.dirtFound = true;
      store.applyPcFx({ cunning: 5 });
      store.addChronicle(`暗查前朝「${o.name}」，成功握住其隐秘罪证！`, '查实前朝把柄');
      store.sfx('reward');
      store.showToast(`查实「${o.name}」把柄！可凭此胁迫请托`);
    } else {
      store.applyPcFx({ suspicion: 5 });
      store.sfx('warn');
      store.showToast(`查探受阻，引起「${o.name}」府中警觉（疑心+5）`);
    }
  }
}

function confirmOfficialMarriage(childId: string) {
  const o = official.value;
  const c = store.state.children.find((x) => x.id === childId);
  if (!o || !c) return;
  if (c.age < 15 || c.spouse) return store.showToast('只有已成年且尚未定亲的皇嗣可以联姻。');
  if (store.state.court.marriageClaims[o.id] && store.state.court.marriageClaims[o.id] !== 'pc') {
    return store.showToast('此府已与别宫定下婚约。');
  }
  if (store.state.court.marriageClaims[o.id] === 'pc') return store.showToast('本宫已与此府定下婚约。');
  if (o.bond < 45 && !o.dirtFound) return store.showToast('需与该臣交情 ≥ 45 或握把柄方可联姻');
  if (store.state.pc.silver < 80) return store.showToast('筹备联姻聘礼/嫁妆需银 80 两');
  if (!store.consumeAp(1)) return;
  store.state.pc.silver -= 80;
  const matchName = c.gender === 'male' ? o.heirMatch.girl : o.heirMatch.boy;
  c.spouse = matchName;
  store.state.court.marriageClaims[o.id] = 'pc';
  o.clanRel = 'inlaw';
  o.bond = Math.min(100, o.bond + 24);
  if (c.gender === 'male') {
    c.support = Math.min(100, (c.support || 30) + 25);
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
  if (!s) return;
  if (act === 'bribe') {
    if (store.state.pc.silver < 40) return store.showToast('收买打点需银 40 两');
    if (!store.consumeAp(1)) return;
    store.state.pc.silver -= 40;
    const gain = Math.round(18 + (s.greed || 60) * 0.14);
    s.bribe = Math.min(100, s.bribe + gain);
    if (s.bribe >= 60) s.isSpy = true;
    store.sfx('reward');
    store.showToast(`打点「${s.name}」收买度 +${gain}（当前 ${s.bribe}${s.isSpy ? ' · 已成暗桩！' : ''}）`);
  } else if (act === 'perk') {
    if (!s.isSpy && s.bribe < 60) return store.showToast('需收买度 ≥ 60 转为暗桩后方可启用特权');
    if (!store.consumeAp(1)) return;
    const pk = s.perkKey;
    if (pk === 'summon_boost') { store.applyPcFx({ favor: 8 }); store.state.consort.bribed = true; }
    else if (pk === 'dowager_praise' || pk === 'dowager_favor') {
      const dw = store.state.npcs.find((n) => n.id === 'dowager');
      if (dw) dw.bond = Math.min(100, dw.bond + 12);
      store.applyPcFx({ prestige: 4 });
    } else if (pk === 'queen_intel') {
      const q = store.state.npcs.find((n) => n.id === 'queen');
      if (q) q.dirtHeld = true;
      store.applyPcFx({ cunning: 6 });
    } else if (pk === 'hua_intel') {
      const hua = store.state.npcs.find((n) => n.id === 'hua');
      if (hua) hua.dirtHeld = true;
      store.applyPcFx({ cunning: 6, maskCrack: -8 });
    } else if (pk === 'green_tablet' || pk === 'force_summon') {
      store.state.consort.summoned = true;
      store.state.consort.source = '敬事房暗桩硬推绿头牌';
    } else if (pk === 'food_shield') {
      if (store.state.pregnancy.active && store.state.pregnancy.poisoned) {
        store.state.pregnancy.poisoned = null;
      }
      store.applyPcFx({ health: 8, mood: 4 });
    } else if (pk === 'prison_rumor' || pk === 'prison_leak') {
      store.applyPcFx({ cunning: 7, prestige: 5, suspicion: -6 });
    } else if (pk === 'dress_buff' || pk === 'dress_boost') {
      store.applyPcFx({ beauty: 6, talent: 4, favor: 4 });
    }
    store.addChronicle(`启用内廷暗桩「${s.name}」特权：${s.perkLabel}`, '暗桩建功');
    store.sfx('reward');
    store.showToast(`暗桩「${s.name}」特权生效：${s.perkLabel}`);
  } else if (act === 'li_mood') {
    if (store.state.pc.silver < 30) return store.showToast('需银 30 两打点御前总管');
    if (!store.consumeAp(1)) return;
    store.state.pc.silver -= 30;
    store.state.consort.yangxinBribed = true;
    store.applyPcFx({ suspicion: -8 });
    if (store.state.emp.tyranny >= 40) store.state.emp.tyranny = Math.max(0, store.state.emp.tyranny - 8);
    store.sfx('reward');
    store.showToast('李德全细述圣上今日喜怒：养心殿本旬必顺、疑心-8、暴戾平缓！');
  } else if (act === 'li_whisper') {
    if (!store.consumeAp(1)) return;
    if (s.bribe >= 65) {
      const foe = store.state.npcs
        .filter((n) => n.group === 'harem' && n.unlocked)
        .sort((a, b) => (b.hostility || 0) - (a.hostility || 0))[0];
      if (foe) foe.bond = Math.max(0, foe.bond - 12);
      store.applyPcFx({ favor: 6, prestige: 4 });
      store.sfx('reward');
      store.showToast(`李德全御前巧言上眼药，打压「${foe?.name || '政敌'}」，圣宠+6、威望+4！`);
    } else {
      store.applyPcFx({ suspicion: 12, favor: -6 });
      store.sfx('warn');
      store.showToast('交情尚浅（需收买度≥65）冒然开口反遭李德全御前告密（疑心+12、圣宠-6）！');
    }
  }
}

// --- 本殿宫人 + 反间 + 收编 4 人 ---
const availRecruits = computed(() =>
  RECRUITABLE_SERVANTS.filter((r) => !store.state.servants.some((s) => s.id === r.id))
);

function ownServantAct(svId: string, act: 'reward' | 'task' | 'check' | 'feed_fake' | 'punish') {
  const idx = store.state.servants.findIndex((s) => s.id === svId);
  const s = store.state.servants[idx];
  if (!s) return;

  if (act === 'reward') {
    if (store.state.pc.silver < 25) return store.showToast('赏银不足 25 两');
    store.state.pc.silver -= 25;
    s.loyalty = Math.min(100, s.loyalty + 15);
    store.sfx('reward');
    store.showToast(`赏赐「${s.name}」25两，忠诚升至 ${s.loyalty}`);
  } else if (act === 'task') {
    if (!store.consumeAp(1)) return;
    if (s.id === 'sv_wanqing') {
      const hanky = store.state.items.find((x) => x.id === 'scheme_hanky');
      if (hanky) hanky.qty++;
      store.showToast('晚晴巧手缝制「仿制绣帕」×1 入库！');
    } else if (s.id === 'sv_fuan') {
      store.applyPcFx({ favor: 4 });
      store.showToast('福安从敬事房探得圣驾风向（圣宠+4）！');
    } else if (s.id === 'sv_weisan') {
      store.applyPcFx({ cunning: 7 });
      store.showToast('魏三深入掖庭查得各宫暗线密报（心计+7）！');
    } else if (s.id === 'sv_bitao') {
      store.applyPcFx({ health: 4 });
      store.showToast('碧桃排查膳房隐患（体质+4）！');
    } else {
      store.applyPcFx({ cunning: 4 });
      store.showToast(`派遣「${s.name}」打探六宫动静（心计+4）`);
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
    const buyer = s.bribedBy || '政敌';
    s.bribedBy = undefined;
    s.exposed = false;
    s.loyalty = Math.min(100, s.loyalty + 20);
    store.applyPcFx({ cunning: 8, suspicion: -10, prestige: 5 });
    store.addChronicle(`识破「${s.name}」被${buyer}收买后将计就计喂假情报，反将${buyer}一军！`, '反间计成');
    store.sfx('reward');
    store.showToast(`将计就计大胜！反坑「${buyer}」，心计+8、疑心-10、威望+5！`);
  } else if (act === 'punish') {
    const name = s.name;
    store.state.servants.splice(idx, 1);
    store.applyPcFx({ prestige: 6, ruthless: 5, suspicion: -6 });
    store.addChronicle(`将叛主内鬼「${name}」发落慎刑司，震慑翠微宫上下。`, '发落内鬼');
    store.sfx('drama');
    store.showToast(`已将「${name}」发落慎刑司（威望+6 · 狠辣+5 · 疑心-6）`);
  }
}

function recruitServant(id: string) {
  const tpl = RECRUITABLE_SERVANTS.find((r) => r.id === id);
  if (!tpl || store.state.servants.some((servant) => servant.id === id)) return;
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
    perk: tpl.perk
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
  if (!h) return;
  if (!store.consumeAp(1)) return;
  h.bond = Math.min(100, h.bond + 12);
  store.applyPcFx({ prestige: 2, mood: 3 });
  store.sfx('reward');
  store.showToast(`送去点心教具亲近「${h.name}」，亲近度升至 ${h.bond}！`);
}

function adoptOtherHeir() {
  const h = otherHeir.value;
  if (!h) return;
  if (!h.adoptable || h.adopted) return store.showToast('该皇嗣已有高位生母抚养，不可过继');
  if (store.state.pc.rankIdx < 3 || h.bond < 60) {
    return store.showToast('须位分 ≥ 嫔 且与该皇嗣亲近度 ≥ 60 方可奏请过继！');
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
    health: 85,
    talent: h.talent,
    virtue: 74,
    recklessness: 18,
    ambition: 25,
    support: h.support + 10,
    favor: h.favor,
    nurseSafe: 90,
    titled: false,
    spouse: '',
    adopted: true
  };
  store.state.children.unshift(newHeir);
  store.state.hasChildren = true;
  store.state.selectedChildId = newHeir.id;
  store.addChronicle(`奏请天子与慈宁宫恩准，正式将「${h.name}」过继至翠微宫名下抚养！`, '过继皇嗣');
  store.sfx('reward');
  store.closeSheet();
  store.showToast(`过继大喜！「${h.name}」已正式记入你膝下皇嗣！`);
}
</script>

<template>
  <!-- 1. NPC 详情 + 9 条攻略线 -->
  <template v-if="sheet.name === 'npc_detail' && npc">
    <div class="p-4 border-b border-[var(--sheet-border)] flex items-center justify-between">
      <span class="font-serif-cn font-bold text-base">{{ npc.name }} · {{ npc.title }}</span>
      <button class="p-1" @click="store.closeSheet()"><X class="w-4 h-4" /></button>
    </div>
    <div class="p-4 space-y-3 overflow-y-auto thin-scroll text-xs">
      <div class="parchment-subcard rounded-2xl p-3 flex items-center gap-3">
        <img :src="getHeadUrl(npc.sprite)" class="w-14 h-14 rounded-2xl object-cover border border-[#DFC793]" />
        <div class="space-y-0.5 min-w-0">
          <div class="font-bold text-sm">{{ npc.name }}（{{ npc.age }}岁 · {{ npc.personality }}）</div>
          <div class="sheet-muted">好感 {{ romanceVal }} · 敌意 {{ npc.hostility }}</div>
          <div v-if="npc.bio" class="text-[11px] opacity-85">{{ npc.bio }}</div>
        </div>
      </div>

      <!-- 9 条专属攻略线 -->
      <div v-if="romanceRoute" class="parchment-subcard rounded-2xl p-3 space-y-2 border border-[#B68938]/50">
        <div class="flex items-center justify-between">
          <span class="font-bold sheet-gold">专属攻略路线 · 阶段 {{ romanceStage.idx }}/4</span>
          <span class="text-[11px] font-bold">{{ npc.id === 'emperor' ? '圣宠' : '羁绊' }} {{ romanceVal }}/85</span>
        </div>
        <div class="w-full h-1.5 rounded-full bg-black/10 overflow-hidden">
          <div
            class="h-full bg-gradient-to-r from-[#B68938] to-[#2B7A6C]"
            :style="{ width: Math.min(100, Math.round((romanceVal / 85) * 100)) + '%' }"
          />
        </div>
        <div class="font-semibold">{{ romanceStage.label }}</div>
        <div class="text-[10.5px] sheet-muted">喜好：{{ romanceRoute.like }} · 终局方向：<b>{{ romanceRoute.endName }}</b></div>
        <div class="grid gap-1.5" :class="romanceVal >= 85 ? 'grid-cols-2' : 'grid-cols-1'">
          <button
            class="py-2 px-2.5 rounded-full bg-[#1E423A] text-[#FBF4E4] font-bold"
            @click="store.romanceDate(npc.id)"
          >
            {{ romanceRoute.actName }} (-1AP · +9羁绊)
          </button>
          <button
            v-if="romanceVal >= 85"
            class="py-2 px-2.5 rounded-full bg-amber-600 text-white font-bold"
            @click="store.triggerRomanceEnding(npc.id)"
          >
            达成专属终局 ✨
          </button>
        </div>
      </div>

      <div class="parchment-subcard rounded-2xl p-3 space-y-1">
        <div class="font-bold">隐秘把柄档案</div>
        <div class="sheet-muted">
          {{ npc.dirtHeld ? `【已实锤】${npc.secret}` : '尚未查实（可派人暗查，或通过内廷暗桩/秘闻录获取）' }}
        </div>
      </div>

      <div class="grid grid-cols-3 gap-2">
        <button class="py-2 rounded-full bg-[#1E423A] text-[#FBF4E4] font-bold" @click="giftNpc">厚礼结交 40两</button>
        <button class="py-2 rounded-full parchment-subcard font-bold" @click="spyNpcDirt">暗查把柄 (-1AP)</button>
        <button
          class="py-2 rounded-full border border-[#8E2A2A]/40 text-[#8E2A2A] font-bold"
          @click="store.openSheet('appease', { npcId: npc.id })"
        >
          赔罪/调停
        </button>
      </div>
    </div>
  </template>

  <!-- 2. 赔罪与调停 -->
  <template v-else-if="sheet.name === 'appease' && npc">
    <div class="p-4 border-b border-[var(--sheet-border)] flex items-center justify-between">
      <span class="font-serif-cn font-bold text-base">化解恩怨 · {{ npc.name }}（敌意 {{ npc.hostility }}）</span>
      <button class="p-1" @click="store.closeSheet()"><X class="w-4 h-4" /></button>
    </div>
    <div class="p-4 space-y-2.5 text-xs">
      <div class="parchment-subcard rounded-2xl p-3">
        当前直接登门重礼赔罪成功率估算：<b>{{ appeaseRate }}%</b>（受对方敌意、你之心计与假面加成影响）。
      </div>
      <button class="w-full py-2.5 rounded-full bg-[#1E423A] text-[#FBF4E4] font-bold" @click="tryAppease('gift')">
        备重礼 80 两登门赔罪（成功敌意-28 · -1 AP）
      </button>
      <button class="w-full py-2.5 rounded-full parchment-subcard font-bold" @click="tryAppease('elder')">
        叩请太后/中宫长辈居中调停（需好感≥60 · 敌意-35 · -1 AP）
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
          <div class="font-bold">{{ official.faction }} · 朝堂权重 {{ official.power }} · 交情 {{ official.bond }}</div>
          <div class="text-[10.5px] sheet-muted">{{ official.bio }}</div>
        </div>
      </div>

      <div class="parchment-subcard rounded-2xl p-3 space-y-1">
        <div class="font-bold">专属职权请托（交情≥60或握把柄）：<span class="sheet-jade">{{ official.perkLabel }}</span></div>
        <div class="sheet-muted">把柄：{{ official.dirtFound ? `【已握把柄】${official.secret}` : '尚未查实（可暗查敲打）' }}</div>
        <div class="sheet-muted">适婚子嗣：{{ official.heirMatch.boy }} / {{ official.heirMatch.girl }}</div>
      </div>

      <div class="grid grid-cols-2 gap-2">
        <button class="py-2 rounded-full bg-[#1E423A] text-[#FBF4E4] font-bold" @click="officialAction('clan')">
          {{ official.clanRel === 'feud' ? '母族登门赔礼破冰 (80两)' : official.clanRel === 'ally' || official.clanRel === 'inlaw' ? '世交/亲家走动 (20两)' : '母族设宴斡旋 (40两)' }}
        </button>
        <button class="py-2 rounded-full parchment-subcard font-bold" @click="officialAction('befriend')">厚礼结交 50两</button>
        <button class="py-2 rounded-full bg-amber-700 text-white font-bold" @click="officialAction('perk')">请托专属职权</button>
        <button class="py-2 rounded-full parchment-subcard font-bold" @click="officialAction('investigate')">
          {{ official.dirtFound ? '亮把柄胁迫 (+18交情)' : '暗查贪腐把柄' }}
        </button>
        <button class="py-2 rounded-full parchment-subcard font-bold disabled:opacity-50"
          :disabled="!canBorrowImpeachment" @click="officialAction('impeach')">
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
        <div>皇子娶「{{ official.heirMatch.girl }}」：皇子储望+25 · 威望+10 · 母族+8</div>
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
        <button class="py-2 rounded-full bg-[#1E423A] text-[#FBF4E4] font-bold" @click="palaceSvAction('bribe')">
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
          探听圣意与龙颜喜怒 (-1AP · 30两 · 通传必顺/疑心-8/降暴戾)
        </button>
        <button class="w-full py-2 rounded-full bg-[#8E2A2A] text-[#FBF4E4] font-bold" @click="palaceSvAction('li_whisper')">
          御前巧言上眼药 (-1AP · 须收买度≥65，否则反噬告密!)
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
        <button class="py-2.5 rounded-full bg-[#1E423A] text-[#FBF4E4] font-bold" @click="bondOtherHeir">
          送礼教导亲近 (+12亲近 · -1AP)
        </button>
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
