<script setup lang="ts">
import { computed, ref } from 'vue';
import { BookOpen, ChevronLeft, ChevronRight, Compass, Users, Heart, Crown, Landmark, ScrollText, VenetianMask, Shield, Coins, DoorOpen, Baby, Flower2, Flag, X, ArrowRight } from 'lucide-vue-next';
import { getBgUrl } from '@/data/assets';
import { GUIDE_CHAPTERS, GUIDE_CATEGORIES } from '@/data/gameplayGuide';
import { useGameStore } from '@/stores/gameStore';

const store = useGameStore();
const index = ref(0);
const chapter = computed(() => GUIDE_CHAPTERS[index.value]);
const art = computed(() => getBgUrl(chapter.value.image));
const content = ref<HTMLElement | null>(null);
const icons = { compass: Compass, users: Users, heart: Heart, crown: Crown, court: Landmark, scroll: ScrollText,
  mask: VenetianMask, shield: Shield, coins: Coins, gate: DoorOpen, child: Baby, flower: Flower2, book: BookOpen, flag: Flag };
const progress = computed(() => Math.round((index.value + 1) / GUIDE_CHAPTERS.length * 100));

function select(id: string) {
  const next = GUIDE_CHAPTERS.findIndex(item => item.id === id);
  if (next < 0) return;
  store.sfx('click');
  index.value = next;
  content.value?.scrollTo({ top: 0 });
}
function move(delta: number) {
  const next = GUIDE_CHAPTERS[index.value + delta];
  if (next) select(next.id);
}
</script>

<template>
  <header class="guide-heading">
    <div class="guide-heading-title"><BookOpen class="w-4 h-4" /><span>宫中行路 · 玩法教学</span></div>
    <button class="guide-close" aria-label="关闭玩法教学" @click="store.closeSheet()"><X class="w-4 h-4" /></button>
  </header>
  <div class="guide-body">
    <nav class="guide-index thin-scroll" aria-label="玩法章节">
      <div class="guide-index-intro">
        <span class="guide-eyebrow">从这里开始</span>
        <p>先认门路，再择一生。</p>
      </div>
      <div v-for="category in GUIDE_CATEGORIES" :key="category" class="guide-index-group">
        <p>{{ category }}</p>
        <button v-for="item in GUIDE_CHAPTERS.filter(item => item.category === category)" :key="item.id"
          :aria-current="item.id === chapter.id ? 'page' : undefined" :class="{ active: item.id === chapter.id }"
          @click="select(item.id)">
          <component :is="icons[item.icon]" class="w-4 h-4 shrink-0" />
          <span>{{ item.title }}</span>
        </button>
      </div>
    </nav>
    <article ref="content" class="guide-content thin-scroll" aria-live="polite">
      <figure class="guide-hero" :key="chapter.image">
        <img :src="art" :alt="chapter.title + '的宫廷场景示意'" />
        <figcaption>
          <span class="guide-eyebrow">宫中行路 · {{ chapter.category }}</span>
          <div class="guide-hero-title"><component :is="icons[chapter.icon]" class="w-6 h-6 shrink-0" /><h2>{{ chapter.title }}</h2></div>
          <p>{{ chapter.subtitle }}</p>
        </figcaption>
      </figure>
      <div class="guide-reading" :key="chapter.id">
        <div class="guide-entry">
          <span class="guide-entry-label">去哪里</span>
          <span v-for="entry in chapter.entry" :key="entry">{{ entry }}</span>
        </div>
        <p class="guide-introduction">{{ chapter.introduction }}</p>
        <div class="guide-route" aria-label="玩法推进示意">
          <template v-for="(step, i) in chapter.steps" :key="step.title">
            <span class="guide-route-stop"><b>{{ i + 1 }}</b>{{ step.title }}</span>
            <ArrowRight v-if="i < chapter.steps.length - 1" class="guide-route-arrow w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          </template>
        </div>
        <ol class="guide-steps">
          <li v-for="(step, i) in chapter.steps" :key="step.title">
            <span class="guide-step-number">{{ String(i + 1).padStart(2, '0') }}</span>
            <div><h3>{{ step.title }}</h3><p>{{ step.text }}</p></div>
          </li>
        </ol>
        <aside class="guide-reminder"><Shield class="w-4 h-4 shrink-0" /><div><b>记住这一点</b><p>{{ chapter.reminder }}</p></div></aside>
        <p class="guide-caption">场景图用于帮助识别玩法氛围。具体入口与可选行动以当局身份、关系和时节为准。</p>
      </div>
    </article>
  </div>
  <footer class="guide-footer">
    <button :disabled="index === 0" @click="move(-1)"><ChevronLeft class="w-4 h-4" />上一章</button>
    <div class="guide-pagination">
      <span>{{ index + 1 }} / {{ GUIDE_CHAPTERS.length }}</span>
      <div><i :style="{ width: progress + '%' }"></i></div>
    </div>
    <button v-if="index < GUIDE_CHAPTERS.length - 1" @click="move(1)">下一章<ChevronRight class="w-4 h-4" /></button>
    <button v-else @click="store.closeSheet()">合上教学<BookOpen class="w-4 h-4" /></button>
  </footer>
</template>

<style scoped>
.guide-heading{padding:14px 18px;display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid var(--sheet-border);flex-shrink:0}
.guide-heading-title{display:flex;align-items:center;gap:8px;font-weight:700;font-family:"Noto Serif SC",serif;font-size:15px}
.guide-close{display:grid;place-items:center;width:30px;height:30px;border-radius:50%;background:rgba(87,77,49,.07)}
.guide-body{display:flex;flex:1;min-height:0;overflow:hidden}
.guide-index{width:198px;flex-shrink:0;overflow-y:auto;padding:17px 12px;border-right:1px solid var(--sheet-border);background:rgba(122,99,58,.035)}
.guide-index-intro{padding:0 8px 12px}.guide-index-intro p{font-family:"Noto Serif SC",serif;font-size:14px;margin-top:6px}
.guide-eyebrow{font-size:10px;letter-spacing:2px;text-transform:uppercase}
.guide-index-group{margin-top:12px}.guide-index-group>p{font-size:10px;opacity:.6;margin:0 8px 5px;letter-spacing:1px}
.guide-index-group button{width:100%;display:flex;align-items:center;gap:7px;text-align:left;padding:9px 8px;border-radius:10px;font-size:11px;line-height:1.5;border:1px solid transparent}
.guide-index-group button:hover{background:rgba(91,102,76,.07)}.guide-index-group button.active{background:#1e423a;color:#fbf4e4;border-color:#b39862}
.guide-content{min-width:0;flex:1;overflow-y:auto;overscroll-behavior:contain}
.guide-hero{position:relative;margin:0;height:210px;overflow:hidden;background:#193b33}
.guide-hero img{width:100%;height:100%;object-fit:cover;object-position:50% 46%}
.guide-hero::after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(11,28,23,.05),rgba(11,28,23,.18) 25%,rgba(11,28,23,.88))}
.guide-hero figcaption{position:absolute;bottom:19px;left:24px;right:24px;z-index:1;color:#fbf4e4}
.guide-hero .guide-eyebrow{color:#e8ce96}.guide-hero-title{display:flex;align-items:center;gap:10px;margin:9px 0 6px}
.guide-hero h2{font-size:25px;line-height:1.3;font-family:"Noto Serif SC",serif;font-weight:700;margin:0}
.guide-hero p{font-size:11px;line-height:1.6;opacity:.88;margin:0}
.guide-reading{padding:20px 24px 24px}.guide-entry{display:flex;flex-wrap:wrap;gap:5px;align-items:center;font-size:10px}
.guide-entry span{border:1px solid var(--sheet-border);padding:4px 8px;border-radius:20px;background:rgba(183,151,90,.06)}
.guide-entry .guide-entry-label{font-weight:700;color:#ad7935;border:0;padding-left:0;background:none}
.guide-introduction{font-size:12px;line-height:1.95;margin:16px 0 19px}
.guide-route{display:flex;align-items:center;gap:7px;padding:12px 0;border-top:1px solid var(--sheet-border);border-bottom:1px solid var(--sheet-border)}
.guide-route-stop{display:flex;align-items:center;gap:5px;font-size:10px;line-height:1.5;flex:1}
.guide-route-stop b{display:grid;place-items:center;width:21px;height:21px;flex-shrink:0;border-radius:50%;background:#1e423a;color:#f3dbac;font-size:10px}
.guide-route-arrow{opacity:.35}
.guide-steps{list-style:none;margin:0;padding:3px 0 0}.guide-steps li{display:flex;gap:13px;margin-top:21px}
.guide-step-number{font-family:Georgia,serif;font-size:25px;line-height:1;color:#b2945a}
.guide-steps h3{font-size:13px;font-weight:700;margin:1px 0 7px}.guide-steps p{font-size:12px;line-height:1.9;margin:0;opacity:.85}
.guide-reminder{display:flex;gap:9px;padding:13px;margin-top:23px;border-radius:13px;border:1px solid var(--sheet-border);background:rgba(160,132,77,.07)}
.guide-reminder svg{color:#a77b3e;margin-top:2px}.guide-reminder b{font-size:11px}.guide-reminder p{font-size:11px;line-height:1.8;margin:5px 0 0;opacity:.82}
.guide-caption{font-size:10px;opacity:.5;line-height:1.7;margin:16px 0 0}
.guide-footer{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:11px 17px;flex-shrink:0;border-top:1px solid var(--sheet-border)}
.guide-footer button{display:flex;align-items:center;gap:3px;min-height:31px;font-size:11px;font-weight:700;white-space:nowrap}
.guide-footer button:disabled{opacity:.3}.guide-pagination{width:100px;text-align:center;font-size:10px;opacity:.65}
.guide-pagination>div{height:2px;background:rgba(128,115,87,.16);border-radius:3px;margin-top:6px;overflow:hidden}
.guide-pagination i{height:100%;background:#b2945a;display:block;transition:width .18s}
@media(max-width:699px){
 .guide-heading{padding:12px 14px}.guide-body{flex-direction:column}
 .guide-index{width:100%;max-height:112px;padding:9px 11px;border-right:0;border-bottom:1px solid var(--sheet-border);display:flex;gap:5px;overflow:auto;flex-wrap:wrap;align-content:flex-start}
 .guide-index-intro,.guide-index-group>p{display:none}.guide-index-group{display:contents;margin:0}
 .guide-index-group button{width:auto;white-space:nowrap;padding:6px 8px;font-size:10px;gap:4px;background:rgba(128,115,87,.04)}
 .guide-index-group button svg{width:12px;height:12px}.guide-content{flex:none;height:0;flex-grow:1}
 .guide-hero{height:165px}.guide-hero figcaption{bottom:15px;left:16px;right:16px}.guide-hero h2{font-size:21px}
 .guide-reading{padding:15px 16px 20px}.guide-route{gap:4px}.guide-route-stop{font-size:9px;gap:4px}.guide-route-stop b{width:18px;height:18px;font-size:9px}
 .guide-route-arrow{width:10px}.guide-steps li{margin-top:19px;gap:10px}.guide-steps h3{font-size:12px}
}
</style>
