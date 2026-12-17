<script setup lang="ts">
import { computed, ref } from 'vue';
import { X } from 'lucide-vue-next';
import { getHeadUrl } from '@/data/assets';
import { useGameStore } from '@/stores/gameStore';
import { banquetThemes, oldTieStories, palaceDuties, palaceStyles, pactTerms, petitions, type BanquetTheme, type PetitionTemplate } from '@/data/palaceLife';
import { callFavor, cancelBanquet, ensurePalaceLife, householdAction, observePerson, pactAction, personAvailable, personName, personRoster, petitionAction, prepareBanquet, resolveOldTie, secretAction } from '@/engine/palaceLife';
import { currentTurn } from '@/engine/actionLimits';
import type { PalaceDuty, PalaceStyle, PactTerm, Petition } from '@/types/palaceLife';

const store = useGameStore();
ensurePalaceLife(store.state);
const s = computed(() => store.state);
const w = computed(() => s.value.life);
const tab = ref(store.activeSheet?.props.tab ?? 'petitions');
const selected = ref(store.activeSheet?.props.person ?? '');
const status = ref('');
const tabs = [ ['petitions', '来信旧约','灯下展信，事事有回音'], ['secrets', '密卷查证','耳闻未可信，旁证方成卷'], ['pacts', '往来人情','一诺有期，人情有价'], ['banquet', '小宴雅集','写一封帖，赴一场相逢'], ['household', '宫苑章法','择人任事，理一宫起居'], ['ties', '故人回响','旧日种因，今日闻声'] ];
const chapter = computed(()=>tabs.find(([key])=>key===tab.value)??tabs[0]);
const counts = computed<Record<string,number>>(()=>({petitions:active.value.length,secrets:w.value.secrets.filter(c=>c.status==='open').length,
  pacts:w.value.pacts.filter(p=>p.status==='active').length,banquet:w.value.banquet&&['preparing','playing'].includes(w.value.banquet.status)?1:0,
  household:0,ties:w.value.oldTies.filter(t=>t.status==='pending').length}));
const known = computed(() => personRoster(s.value).filter(p => p.known && personAvailable(s.value, p.id)));
const adults = computed(() => known.value.filter(p => p.age >= 18));
const person = computed(() => selected.value && known.value.some(p => p.id === selected.value) ? selected.value : adults.value[0]?.id ?? '');
const inner = computed(() => w.value.people[person.value]);
const active = computed(() => w.value.petitions.filter(p => ['offered', 'accepted'].includes(p.status)));
const recent = computed(() => w.value.petitions.filter(p => !['offered', 'accepted'].includes(p.status)).slice(0, 5));
const now = computed(() => currentTurn(s.value));
const terms = ref<PactTerm>('news');
const ward = ref('');
const theme = ref<BanquetTheme>('flowers');
const guests = ref<string[]>([]);
const seating = ref<'harmony' | 'bold'>('harmony');
const program = ref<'poetry' | 'music' | 'plain'>('plain');
const security = ref<'ordinary' | 'careful'>('ordinary');
const invitations = computed(() => adults.value.filter(p => !['sovereign', 'pupil', 'retainer', 'attendant', 'child'].includes(p.role)));
const styles = Object.keys(palaceStyles) as PalaceStyle[];
const duties = Object.keys(palaceDuties) as PalaceDuty[];
const dutyId = ref<PalaceDuty>('steward');
const servantId = ref(s.value.servants[0]?.id ?? '');
const names = (id: string) => personName(s.value, id);
const due = (p: Petition) => Math.max(0, (p.status === 'offered' ? p.deadline : p.due) - now.value);
const title = (id: string) => petitions[id as PetitionTemplate]?.title ?? '旧信';
const stateName: Record<string, string> = { done: '已兑现', declined: '已婉拒', broken: '已失期', void: '已搁置', accepted: '待办', offered: '待复', kept: '已履行', active: '履约中', reported: '已递呈', traded: '已交换', suppressed: '已封存', expired: '已失效', resolved: '已回话', pending: '待回话' };
function act(fn: () => string) { status.value = fn(); store.showToast(status.value); }
function toggleGuest(id: string) {
  guests.value = guests.value.includes(id) ? guests.value.filter(g => g !== id) : guests.value.length < 4 ? [...guests.value, id] : guests.value;
}
const seasonLine = computed(() => s.value.month <= 2 || s.value.month === 12 ? '雪落无声，灯下的旧信却各有分量。' : s.value.month <= 5 ? '春信入帘，未说尽的话总会另寻门路。' : s.value.month <= 8 ? '日长人静，廊下的脚步有时比蝉声更近。' : '秋灯照影，今日欠下的人情，来岁未必还是原价。');
</script>

<template>
 <div class="palace-affairs">
  <header class="affairs-heading">
    <div class="affairs-heading-copy"><h2 class="font-serif-cn font-bold text-base">宫中往来</h2><p class="sheet-muted text-[10.5px] mt-1">{{ seasonLine }}</p></div>
    <button aria-label="关闭宫中往来" class="affairs-close" @click="store.closeSheet()"><X class="w-4 h-4" /></button>
  </header>
  <nav class="affairs-index" aria-label="宫中往来分类">
    <button v-for="[key,label] in tabs" :key="key" :aria-current="tab===key?'page':undefined" :aria-label="label" class="parchment-subcard" @click="tab=key;status=''">
      {{ label }}<span v-if="counts[key]" class="index-count">{{ counts[key] }}</span>
    </button>
  </nav>
  <div class="affairs-pages thin-scroll space-y-3 text-xs leading-relaxed" :key="tab">
    <div class="affairs-page-title sheet-muted">{{ chapter[2] }}</div>
    <p v-if="status" class="affairs-receipt" role="status">{{ status }}</p>

    <template v-if="tab === 'petitions'">
      <p class="sheet-muted">不应承便没有失约之责。应下以后，须留出时间把事情真正办完。最多同时承接两桩请托。</p>
      <div v-if="!active.length" class="parchment-subcard p-4 rounded-2xl">今日没有待回的私信。不妨去见见故人，也可静候下一旬的风声。</div>
      <article v-for="p in active" :key="p.id" class="parchment-subcard p-3 rounded-2xl space-y-2">
        <div class="letter-heading"><img :src="getHeadUrl(known.find(who=>who.id===p.actor)?.sprite??'maid_qingdai')" alt="" /><div><span class="letter-from">{{ names(p.actor) }} 来笺</span><strong class="font-serif-cn">{{ title(p.template) }}</strong></div><span class="letter-deadline">{{ stateName[p.status] }}<br />余 {{ due(p) }} 旬</span></div>
        <p>{{ p.text }}</p>
        <p class="sheet-muted">{{ petitions[p.template as PetitionTemplate].boundary }}</p>
        <button class="affair-button primary" @click="store.readPalacePetition(p.id)">展信 · 听完原委</button>
        <div v-if="p.status === 'offered'" class="grid grid-cols-3 gap-2">
          <button class="affair-button" @click="act(() => petitionAction(s, p.id, 'accept'))">应下此事</button>
          <button class="affair-button" @click="act(() => petitionAction(s, p.id, 'bargain'))">先议回报 · 1行动</button>
          <button class="affair-button" @click="act(() => petitionAction(s, p.id, 'decline'))">据实婉拒</button>
        </div>
        <template v-else>
          <p class="sheet-gold">已核对 {{ p.progress }}/2 处。亲办不花银，须才艺、心计或体质达到所托要求。委办依本宫管事本事，另付办事银。</p>
          <div class="grid grid-cols-3 gap-2">
            <button class="affair-button" :disabled="p.progress >= 2" @click="act(() => petitionAction(s, p.id, 'work'))">亲自核对 · 1行动</button>
            <button class="affair-button" :disabled="p.progress >= 2" @click="act(() => petitionAction(s, p.id, 'delegate'))">交管事办 · {{ petitions[p.template as PetitionTemplate].silver }}两</button>
            <button class="affair-button primary" :disabled="p.progress < 2" @click="act(() => petitionAction(s, p.id, 'deliver'))">当面回话 · 1行动</button>
          </div>
        </template>
      </article>
      <details v-if="recent.length" class="parchment-subcard p-3 rounded-2xl"><summary class="font-serif-cn font-bold cursor-pointer">收好的旧信</summary><div v-for="p in recent" :key="p.id" class="mt-3"><strong>{{ names(p.actor) }} · {{ title(p.template) }} · {{ stateName[p.status] }}</strong><p class="sheet-muted mt-1">{{ p.result }}</p></div></details>
    </template>

    <template v-else-if="tab === 'secrets'">
      <p class="sheet-muted">传言须有出处，证词须有旁证。至少两次核验才可交涉，线索十八旬后可能失效。保护证人可延长九旬。</p>
      <div class="space-y-2">
        <div class="grid grid-cols-2 gap-1.5 max-h-40 overflow-y-auto thin-scroll pr-0.5">
          <button
            v-for="p in adults.filter(p => !['emperor', 'dowager'].includes(p.id))"
            :key="p.id"
            type="button"
            class="affair-button guest-card"
            :class="{ primary: person === p.id }"
            @click="selected = p.id"
          >
            <img :src="getHeadUrl(p.sprite)" alt="" />
            <span class="truncate">{{ p.name }}</span>
          </button>
        </div>
        <button class="affair-button primary w-full" @click="act(() => secretAction(s, person, 'seek'))">探查「{{ names(person) }}」的一条线 · 1行动</button>
      </div>
      <article v-for="c in w.secrets" :key="c.id" class="parchment-subcard p-3 rounded-2xl space-y-2">
        <div class="flex justify-between gap-2"><strong>{{ names(c.actor) }} · {{ c.source === '茶间传闻' || c.source === '旧证' ? c.source : '有出处的材料' }}</strong><span class="sheet-muted">{{ c.status === 'open' ? '待处置 · 余' + Math.max(0, c.deadline-now) + '旬' : stateName[c.status] }}</span></div>
        <p>{{ c.subject }}</p><p class="sheet-muted">消息来路 · {{ names(c.witness) }}。{{ c.protection ? '证人已安置。' : '证人尚未另作安置。' }}</p>
        <ul class="list-disc pl-4"><li v-for="(clue, i) in c.clues" :key="i">{{ clue }}</li></ul>
        <p class="sheet-gold">{{ c.clues.some(x => x.includes('失实')) ? '传闻已查明失实' : c.quality >= 75 && c.clues.length >= 3 ? '材料已可交涉' : '材料尚待核验' }}</p>
        <div v-if="c.status === 'open'" class="grid grid-cols-2 gap-2">
          <button class="affair-button" @click="act(() => secretAction(s, c.id, 'verify'))">另寻旁证 · 1行动</button>
          <button class="affair-button" :disabled="c.protection" @click="act(() => secretAction(s, c.id, 'protect'))">照应证人 · 35两</button>
          <button class="affair-button" :disabled="c.quality < 75 || c.clues.length < 3" @click="act(() => secretAction(s, c.id, 'report'))">正式递呈 · 1行动</button>
          <button class="affair-button" :disabled="c.quality < 75 || c.clues.length < 3" @click="act(() => secretAction(s, c.id, 'trade'))">私下换情 · 1行动</button>
          <button class="affair-button col-span-2" @click="act(() => secretAction(s, c.id, 'suppress'))">封存此卷 · 1行动</button>
        </div>
      </article>
      <p v-if="!w.secrets.length" class="parchment-subcard p-4 rounded-xl">密匣尚空。跑图亲眼撞见的事情、旧证与耳闻，查起来各有不同。</p>
    </template>

    <template v-else-if="tab === 'pacts'">
      <p class="sheet-muted">相熟、欠情、同路各有分寸。对方是否肯开口，要看旧事、性情和眼前处境。察人所得只是一时观感。</p>
      <div class="grid grid-cols-2 gap-1.5 max-h-40 overflow-y-auto thin-scroll pr-0.5">
        <button
          v-for="p in known"
          :key="p.id"
          type="button"
          class="affair-button guest-card"
          :class="{ primary: person === p.id }"
          @click="selected = p.id"
        >
          <img :src="getHeadUrl(p.sprite)" alt="" />
          <span class="truncate">{{ p.name }}</span>
        </button>
      </div>
      <article v-if="inner" class="parchment-subcard p-3 rounded-2xl space-y-2">
        <div class="flex justify-between"><strong>{{ names(person) }}</strong><span class="sheet-gold">记下的人情 {{ inner.owed }} 份</span></div>
        <button class="affair-button" @click="act(() => observePerson(s, person))">留心察人 · 1行动</button>
        <p v-if="!inner.memories.length" class="sheet-muted">尚未有可供印证的近事。多看此人怎样办事，才知道一句应承有几分分量。</p>
        <p v-for="(m, i) in inner.memories.slice(0, 4)" :key="i" class="sheet-muted">{{ m.text }}</p>
        <div class="grid grid-cols-3 gap-2"><button class="affair-button" @click="act(() => callFavor(s, person, 'news'))">请递消息</button><button class="affair-button" @click="act(() => callFavor(s, person, 'care'))">请助照护</button><button class="affair-button" @click="act(() => callFavor(s, person, 'help'))">请助办事</button></div>
        <p class="sheet-muted">兑现一次耗一份人情、1行动。有些请求会被拒绝，拒绝时不扣人情。</p>
      </article>
      <div class="parchment-subcard p-3 rounded-2xl space-y-2">
        <strong class="font-serif-cn">议一份有期限的约定</strong>
        <div class="grid grid-cols-2 gap-1.5">
          <button
            v-for="(t, key) in pactTerms"
            :key="key"
            type="button"
            class="affair-button"
            :class="{ primary: terms === key }"
            @click="terms = key as PactTerm"
          >
            {{ t.name }}
          </button>
        </div>
        <p class="sheet-muted">{{ pactTerms[terms].desc }}</p>
        <div v-if="terms === 'ward'" class="grid grid-cols-2 gap-1.5">
          <button
            v-for="c in s.children.filter(c => c.health > 0)"
            :key="c.id"
            type="button"
            class="affair-button"
            :class="{ primary: ward === c.id }"
            @click="ward = c.id"
          >
            {{ c.name }}
          </button>
        </div>
        <button class="affair-button primary w-full" @click="act(() => pactAction(s, person, terms, ward))">向 {{ names(person) }} 议约 · 1行动</button>
      </div>
      <article v-for="p in [...w.pacts].reverse().slice(0, 8)" :key="p.id" class="parchment-subcard p-3 rounded-xl"><strong>{{ names(p.person) }} · {{ pactTerms[p.term].name }}</strong><p class="sheet-muted">{{ stateName[p.status] }}{{ p.status === 'active' ? ' · 余' + Math.max(0, p.expires-now) + '旬' : '' }}{{ p.target ? ' · ' + names(p.target) : '' }}</p></article>
    </template>

    <template v-else-if="tab === 'banquet'">
      <article v-if="w.banquet && ['preparing', 'playing'].includes(w.banquet.status)" class="parchment-subcard p-3 rounded-2xl space-y-2">
        <strong class="font-serif-cn">{{ banquetThemes[w.banquet.theme as BanquetTheme]?.title }} · {{ w.banquet.host === 'pc' ? '本宫设宴' : names(w.banquet.host) + '邀约' }}</strong>
        <p>赴席宾客 · {{ w.banquet.guests.map(names).join('、') || '尚无人应帖' }}</p><p v-if="w.banquet.declined.length" class="sheet-muted">婉拒 · {{ w.banquet.declined.map(names).join('、') }}</p><p class="sheet-muted">请帖余 {{ Math.max(0, w.banquet.deadline-now) }} 旬。赴席 1行动，连续三次选择会改变人物回应和散席余波。</p>
        <p v-if="w.banquet.text">{{ w.banquet.text }}</p>
        <button class="affair-button primary w-full" @click="store.beginPalaceBanquet()">{{ w.banquet.status === 'playing' ? '续上席间未完的话' : '更衣赴席' }}</button>
        <button class="affair-button w-full" @click="act(() => cancelBanquet(s))">回帖辞席</button>
      </article>
      <article v-else class="parchment-subcard p-3 rounded-2xl space-y-3">
        <strong class="font-serif-cn">筹一场小宴</strong><p class="sheet-muted">半年最多一次。筹备 1行动，基础90两，至少下旬开席。宾客可能拒绝，同席也未必同心。</p>
        <div class="space-y-1">
          <div class="text-[11px] font-bold sheet-muted">宴会主题</div>
          <div class="grid grid-cols-2 gap-1.5">
            <button
              v-for="(t, key) in banquetThemes"
              :key="key"
              type="button"
              class="affair-button"
              :class="{ primary: theme === key }"
              @click="theme = key as BanquetTheme"
            >
              {{ t.title }}
            </button>
          </div>
        </div>
        <div class="affairs-guests"><button v-for="p in invitations" :key="p.id" class="affair-button guest-card" :class="{ primary: guests.includes(p.id) }" :aria-pressed="guests.includes(p.id)" @click="toggleGuest(p.id)"><img :src="getHeadUrl(p.sprite)" alt="" /><span>{{ p.name }}<small>{{ guests.includes(p.id) ? '已入请帖' : '候选宾客' }}</small></span></button></div>
        <p class="sheet-muted">已邀 {{ guests.length }}/4 位，至少两位。朝臣须交情450且主角达到嫔位才肯赴席，御前须依召见与宴帖安排。</p>
        <div class="space-y-2">
          <div class="grid grid-cols-2 gap-1.5">
            <button type="button" class="affair-button" :class="{ primary: seating === 'harmony' }" @click="seating = 'harmony'">依旧交排座 · 留情面</button>
            <button type="button" class="affair-button" :class="{ primary: seating === 'bold' }" @click="seating = 'bold'">交错排座 · 促新交</button>
          </div>
          <div class="grid grid-cols-3 gap-1.5">
            <button type="button" class="affair-button" :class="{ primary: program === 'plain' }" @click="program = 'plain'">清茶小叙</button>
            <button type="button" class="affair-button" :class="{ primary: program === 'poetry' }" @click="program = 'poetry'">评诗 +25两</button>
            <button type="button" class="affair-button" :class="{ primary: program === 'music' }" @click="program = 'music'">听曲 +25两</button>
          </div>
          <div class="grid grid-cols-2 gap-1.5">
            <button type="button" class="affair-button" :class="{ primary: security === 'ordinary' }" @click="security = 'ordinary'">照例查验</button>
            <button type="button" class="affair-button" :class="{ primary: security === 'careful' }" @click="security = 'careful'">加验名簿 +35两</button>
          </div>
        </div>
        <button class="affair-button primary w-full" @click="act(() => prepareBanquet(s, theme, guests, seating, program, security))">写帖备席 · {{ 90 + (program === 'plain' ? 0 : 25) + (security === 'careful' ? 35 : 0) }}两</button>
      </article>
      <div v-if="w.banquet?.status === 'finished'" class="parchment-subcard p-3 rounded-2xl"><strong>上一席的余音</strong><p class="mt-2">{{ w.banquet.text }}</p></div>
    </template>

    <template v-else-if="tab === 'household'">
      <p class="sheet-muted">各宫有各宫的章法。宫苑改制每季一次，教习每三旬一次。每位宫人只任一职，忠诚不足或受人收买时无法独立办差。</p>
      <div class="grid grid-cols-2 gap-2"><button v-for="key in styles" :key="key" class="parchment-subcard p-3 rounded-xl text-left" :class="{ 'ring-1 ring-amber-700': w.household.style === key }" @click="act(() => householdAction(s, 'style', key))"><strong>{{ palaceStyles[key].name }}{{ w.household.style === key ? ' · 现行' : '' }}</strong><p class="sheet-muted mt-1">{{ palaceStyles[key].desc }}</p></button></div>
      <article class="parchment-subcard p-3 rounded-2xl space-y-2">
        <strong class="font-serif-cn">本宫差使 · {{ w.household.diligence >= 3 ? '章法渐成' : '尚在磨合' }}</strong>
        <p v-for="key in duties" :key="key">{{ palaceDuties[key] }} · {{ w.household.duties[key] ? names(w.household.duties[key]!) : '尚未委任' }}</p>
        <div class="grid grid-cols-2 gap-1.5">
          <button
            v-for="v in s.servants"
            :key="v.id"
            type="button"
            class="affair-button guest-card"
            :class="{ primary: servantId === v.id }"
            @click="servantId = v.id"
          >
            <img :src="getHeadUrl(v.sprite)" alt="" />
            <span>{{ v.name }}<small>忠{{ v.loyalty }} · 敏{{ v.clever }}</small></span>
          </button>
        </div>
        <div class="grid grid-cols-2 gap-1.5">
          <button
            v-for="key in duties"
            :key="key"
            type="button"
            class="affair-button"
            :class="{ primary: dutyId === key }"
            @click="dutyId = key"
          >
            {{ palaceDuties[key] }}
          </button>
        </div>
        <div class="grid grid-cols-2 gap-2"><button class="affair-button primary" @click="act(() => householdAction(s, 'duty', servantId, dutyId))">委任 · 1行动</button><button class="affair-button" @click="act(() => householdAction(s, 'train', servantId))">亲授办事 · 1行动</button></div>
        <p class="sheet-muted">总管胜任后可代办请托。核信者有助旁证查验与宴席核对。照护者每月略助起居。清明耳目、书卷、医药、账房各有长处。</p>
      </article>
    </template>

    <template v-else-if="tab === 'ties'">
      <p class="sheet-muted">受你提携的人入仕一年后，可能带着自己的主张回到你面前。恩情会被记得，公事也有他们自己的分寸。</p>
      <div v-if="!w.oldTies.length" class="parchment-subcard p-4 rounded-2xl">旧日种下的因，还没有走到结果的时候。可到前朝百官的「识拔寒微」扶持书生、侍卫与学徒。</div>
      <article v-for="t in w.oldTies" :key="t.person" class="parchment-subcard p-3 rounded-2xl space-y-2">
        <strong class="font-serif-cn">{{ names(t.person) }} · {{ oldTieStories[t.person].title }}</strong>
        <p>{{ oldTieStories[t.person].text }}</p>
        <p class="sheet-muted">{{ stateName[t.status] }}{{ t.status === 'pending' ? ' · 余' + Math.max(0, t.deadline-now) + '旬' : '' }}</p>
        <div v-if="t.status === 'pending'" class="space-y-2"><button class="affair-button w-full" @click="act(() => resolveOldTie(s, t.person, 'protect'))">{{ oldTieStories[t.person].protect }} · 1行动</button><button class="affair-button w-full" @click="act(() => resolveOldTie(s, t.person, 'principle'))">{{ oldTieStories[t.person].principle }} · 1行动</button><button class="affair-button w-full" @click="act(() => resolveOldTie(s, t.person, 'compromise'))">{{ oldTieStories[t.person].compromise }} · 80两、1行动</button></div>
        <p v-else class="sheet-muted">{{ w.people[t.person]?.memories[0]?.text }}</p>
      </article>
    </template>
  </div>
 </div>
</template>

<style scoped>
.affair-button { padding: 8px 10px; border-radius: 12px; border: 1px solid var(--sheet-border); background: rgba(120, 92, 48, .07); font-size: 11px; line-height: 1.5; }
.affair-button:disabled { opacity: .42; cursor: default; }
.affair-button.primary { background: #294c42; color: #fbf4e4; border-color: #294c42; }
.affair-select { min-width: 0; padding: 9px 10px; border-radius: 10px; border: 1px solid var(--sheet-border); background: var(--sheet-bg, #f5eddc); color: var(--sheet-text, #352e28); }

.palace-affairs { display:flex;flex-direction:column;flex:1;min-height:0;overflow:hidden;color:var(--sheet-text); }
.affairs-heading { display:flex;align-items:flex-start;justify-content:space-between;gap:10px;padding:16px;border-bottom:1px solid var(--sheet-border);flex:none; }
.affairs-heading-copy { min-width:0; }.affairs-close { padding:4px;flex:none; }
.affairs-index { display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:7px;padding:12px 16px;border-bottom:1px solid var(--sheet-border);flex:none; }
.affairs-index button { display:flex;align-items:center;justify-content:center;gap:5px;padding:8px 4px;border-radius:999px;font-size:11px;line-height:1.5;min-height:34px; }
.affairs-index button[aria-current] { background:var(--set-primary);border-color:var(--set-primary);color:var(--set-primary-text);font-weight:700; }
.index-count { font-size:9px;opacity:.8; }
.affairs-pages { min-height:0;min-width:0;flex:1;overflow-y:auto;overscroll-behavior:contain;padding:16px;font-size:12px;line-height:1.8; }
.affairs-page-title { font-size:10.5px;margin-bottom:10px; }
.affair-button { min-height:38px;border-radius:999px;padding:8px 10px;line-height:1.65;font-size:11px;background:var(--sheet-card);color:var(--sheet-text);border-color:var(--sheet-border); }
.affair-button.primary { background:var(--set-primary);border-color:var(--set-primary);color:var(--set-primary-text); }
.affair-select { min-height:40px;border-radius:12px;font-size:12px;background:var(--sheet-card);color:var(--sheet-text); }
.letter-heading { display:flex;align-items:center;gap:10px;padding-bottom:10px;border-bottom:1px solid var(--sheet-border);margin-bottom:10px; }.letter-heading>img { width:40px;height:40px;object-fit:cover;object-position:top;border-radius:12px;border:1px solid var(--sheet-border); }.letter-heading>div { flex:1;min-width:0; }.letter-heading strong { display:block;font-size:13px; }.letter-from { font-size:10px;color:var(--sheet-sub); }.letter-deadline { font-size:10px;color:var(--sheet-sub);text-align:right;line-height:1.7; }
.affairs-receipt { padding:12px;border:1px solid var(--sheet-border);border-radius:12px;background:var(--sheet-card);color:var(--accent-jade); }
.affairs-guests { display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:7px;max-height:220px;overflow-y:auto;padding:2px; }.guest-card { display:flex;align-items:center;text-align:left;gap:7px;padding:7px;border-radius:12px;min-width:0; }.guest-card img { width:27px;height:32px;border-radius:7px;object-fit:cover;object-position:top;flex:none; }.guest-card span { min-width:0;overflow-wrap:anywhere; }.guest-card small { display:block;font-size:9px;opacity:.65; }
@container affairs (max-width:400px) { .affairs-guests { grid-template-columns:repeat(2,minmax(0,1fr)); }.affairs-pages { padding:13px; }.affairs-index { padding-inline:13px;gap:6px; } }
@media(max-height:560px) { .affairs-heading { padding-block:10px; }.affairs-heading p { display:none; }.affairs-index { padding-block:7px;gap:5px; }.affairs-index button { padding-block:5px;min-height:29px; }.affairs-page-title { display:none; } }
</style>
