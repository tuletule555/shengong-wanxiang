<script setup lang="ts">
import { useGameStore } from '@/stores/gameStore';
import ImperialSeal from './ImperialSeal.vue';
const store = useGameStore();
</script>
<template>
  <div v-if="store.activeEdict" class="edict-overlay game-overlay absolute inset-0 z-50" style="--overlay-bottom-gap:0px">
    <article class="edict-scroll anim-edict" role="dialog" aria-modal="true" aria-labelledby="edict-title">
      <div class="scroll-roller" aria-hidden="true"><i /><span /><i /></div>
      <div class="edict-silk"><div class="edict-frame">
        <svg class="edict-crest" viewBox="0 0 320 68" aria-hidden="true">
          <defs><g id="edict-cloud" fill="none" stroke="currentColor" stroke-width="1.1">
            <path d="M13 49q-12 0-10-9t14-6q-4-16 9-18t17 9q8-8 16 0t-3 17H25q-10 0-8-8t12-1m13-8q6 12-8 12M13 49h72m-57-4h40M59 26q19-20 36-4t30 6m-61 6q20-14 33-4t20 4m-36 9q16-5 26 0" />
          </g></defs>
          <use href="#edict-cloud" x="5" /><use href="#edict-cloud" transform="translate(315) scale(-1 1)" />
        </svg>
        <header class="edict-header">
          <p class="edict-proclamation">聖　旨</p>
          <h2 id="edict-title">{{ store.activeEdict.title.replace(/^奉天承运\s*·\s*/, '') }}</h2>
        </header>
        <div class="edict-body thin-scroll"><p v-for="(line,i) in store.activeEdict.lines" :key="i">{{ line }}</p></div>
        <footer class="edict-footer">
          <div class="edict-date"><p>{{ store.state.era }}{{ store.state.year }}年{{ store.state.month }}月吉日</p></div>
          <div class="edict-signature"><ImperialSeal :label="store.activeEdict.seal" /></div>
        </footer>
      </div></div>
      <div class="scroll-roller bottom" aria-hidden="true"><i /><span /><i /></div>
      <button class="edict-accept" @click="store.sfx('click');store.closeEdict()">叩首领旨</button>
    </article>
  </div>
</template>
<style scoped>
.edict-overlay { display:grid;place-items:center;isolation:isolate;padding:18px 20px max(16px,env(safe-area-inset-bottom));background:radial-gradient(ellipse at center,#28382bee,#0b1311f5 75%);backdrop-filter:blur(7px);overflow:hidden; }
.edict-scroll { position:relative;display:flex;flex-direction:column;min-height:0;width:min(100%,490px);max-height:100%;filter:drop-shadow(0 18px 30px #0009); }
.scroll-roller { position:relative;display:flex;align-items:center;height:18px;margin:0 -9px;flex:none;z-index:2; }
.scroll-roller span { flex:1;height:14px;border:1px solid #5d331d;background:linear-gradient(#d0ac63,#684529 20%,#b18a43 39%,#58331e 85%,#b89551);box-shadow:0 3px 5px #0005; }
.scroll-roller i { width:18px;height:21px;border:1px solid #7f5a2a;border-radius:3px;background:linear-gradient(90deg,#352d21,#ad8d4f 30%,#d7bd7e 50%,#61502f 88%);box-shadow:0 2px 4px #0006; }
.scroll-roller.bottom { margin-top:-3px; }
.edict-silk { display:flex;flex-direction:column;min-height:0;padding:11px 13px;background-color:#bfa269;background-image:repeating-linear-gradient(0deg,#e8d8a71c 0 1px,transparent 1px 4px),repeating-linear-gradient(90deg,transparent 0 7px,#70522b12 7px 8px);border-inline:1px solid #e5d09c; }
.edict-frame { position:relative;display:flex;flex-direction:column;min-height:0;padding:13px 23px 6px;border:1px solid #a17b3d;outline:1px solid #e8d5a2;outline-offset:4px;color:#433922;background-color:#f0e3bf;background-image:radial-gradient(ellipse at 40% 22%,#fff9dd99,transparent 70%),repeating-linear-gradient(90deg,#8a6d3110 0 1px,transparent 1px 3px),repeating-linear-gradient(0deg,transparent 0 3px,#fff8db2b 3px 4px);box-shadow:inset 0 0 35px #9d7c3a26; }
.edict-frame::before,.edict-frame::after { content:'';position:absolute;pointer-events:none;inset:6px;border:1px solid #ad88413b; }.edict-frame::after { inset:10px;border-color:#c4a15a27; }
.edict-crest { width:min(100%,270px);height:56px;flex:none;align-self:center;color:#9a753d;opacity:.8; }
.edict-header { flex:none;text-align:center;font-family:var(--font-serif); }
.edict-kicker { display:inline-block;border:1px solid #a03f334d;padding:3px 7px;color:#9b493c;font-size:9px;letter-spacing:.28em; }
.edict-proclamation { font-size:11px;letter-spacing:.2em;color:#8b6a35;margin:12px 0 8px; }
h2 { font-size:clamp(20px,5vw,25px);font-weight:600;letter-spacing:.12em;line-height:1.6; }
.edict-rule { display:flex;align-items:center;justify-content:center;gap:11px;margin:15px 0;color:#a3874c; }.edict-rule::before,.edict-rule::after { content:'';height:1px;width:49px;background:linear-gradient(90deg,transparent,#a3874c); }.edict-rule::after { transform:rotate(180deg); }.edict-rule span { font-size:5px; }
.edict-body { position:relative;z-index:1;flex:0 1 auto;min-height:48px;overflow-y:auto;overscroll-behavior:contain;font-family:'STKaiti','KaiTi',var(--font-serif);font-size:15px;line-height:2.15;text-align:justify;letter-spacing:.07em;scrollbar-gutter:stable; }.edict-body p+p { margin-top:9px;text-indent:2em; }.edict-body p:first-child { color:#725128; }
.edict-footer { display:flex;align-items:center;justify-content:space-between;gap:14px;padding:15px 4px 0;flex:none;font-family:var(--font-serif); }.edict-date>span { font-size:21px;letter-spacing:.5em; }.edict-date p { font-size:10px;line-height:1.9;letter-spacing:.12em;opacity:.7;margin-top:9px; }
.edict-signature { display:flex;flex-direction:column;align-items:center;gap:4px; }.edict-signature small { font-size:8px;color:#98674c;letter-spacing:.35em; }.edict-flourish { text-align:center;font-size:11px;letter-spacing:.3em;color:#b59555;margin:7px 0; }
.edict-accept { flex:none;align-self:center;display:flex;flex-direction:column;align-items:center;gap:3px;min-width:178px;margin-top:18px;padding:11px 30px 9px;color:#f5e4b9;border:1px solid #c3a46e88;outline:1px solid #9e7a4544;outline-offset:3px;background:linear-gradient(115deg,#713d30,#8b4938 50%,#683b30);font-family:var(--font-serif);box-shadow:inset 0 0 0 3px #24160d25,0 7px 15px #0003;transition:filter .2s; }.edict-accept:hover { filter:brightness(1.12); }.edict-accept span { letter-spacing:.35em;font-size:14px;padding-left:.35em; }.edict-accept small { font-size:8px;letter-spacing:.45em;opacity:.6; }.edict-accept:focus-visible { outline:2px solid #f5e4b9;outline-offset:5px; }
@media(max-height:690px) { .edict-overlay { padding-block:12px; }.edict-crest { height:31px; }.edict-frame { padding:8px 18px 2px; }.edict-proclamation { margin:7px 0 3px; }.edict-rule { margin:8px 0; }.edict-footer { padding-top:8px; }.edict-signature :deep(svg) { width:67px; }.edict-flourish { margin:3px; }.edict-accept { margin-top:12px;padding-block:8px; }.edict-silk { padding-block:8px; } }
/* 黄绢、木轴与竖写诏文；摒去牌匾、几何分割与现代卡片式落款。 */
.edict-overlay { background:radial-gradient(ellipse,#30271bd9,#110f0df5); }
.edict-scroll { width:min(100%,530px);filter:drop-shadow(0 12px 20px #0009); }
.edict-scroll,.edict-silk,.edict-frame,.edict-body { min-width:0;max-width:100%;box-sizing:border-box; }
.scroll-roller { margin-inline:-10px;height:17px; }
.scroll-roller span { height:11px;background:linear-gradient(#372516,#82562a 35%,#b1884c 50%,#553519 70%,#2c1d12);border-color:#362313;box-shadow:0 2px 3px #0006; }
.scroll-roller i { height:21px;width:16px;border-color:#342213;background:linear-gradient(90deg,#3a271a,#936433 40%,#af834a 55%,#3b2717);border-radius:5px 3px 3px 5px; }
.edict-silk { padding:13px 10px;background-color:#a58139;border-color:#b59a5a;background-image:repeating-linear-gradient(90deg,#6854200b 0 1px,transparent 1px 5px),repeating-linear-gradient(0deg,#e2c26e20 0 1px,transparent 1px 3px); }
.edict-frame { padding:12px 22px 16px;border:1px solid #8c702b66;outline:none;background-color:#d7bd73;background-image:radial-gradient(ellipse at 50% 35%,#f7e3a355,transparent 75%),repeating-linear-gradient(90deg,#88642b09 0 1px,transparent 1px 4px),repeating-linear-gradient(0deg,transparent 0 2px,#f1d8901a 2px 3px);box-shadow:inset 0 0 30px #9c762528; }
.edict-frame::before { inset:4px;border-color:#a587453b; }.edict-frame::after { display:none; }
.edict-crest { position:absolute;top:20px;left:7%;width:86%;height:58px;color:#8b682a;opacity:.42;pointer-events:none; }
.edict-proclamation { margin:5px 0 10px;font-family:'STKaiti','KaiTi',var(--font-serif);font-weight:900;font-size:34px;letter-spacing:.2em;color:#352815; }
h2 { font-family:'STKaiti','KaiTi',var(--font-serif);font-size:13px;font-weight:400;letter-spacing:.2em;color:#72552b;margin:0 0 22px; }
.edict-body { writing-mode:vertical-rl;text-orientation:upright;flex:0 1 auto;height:clamp(175px,34dvh,305px);min-height:100px;width:100%;overflow-x:auto;overflow-y:hidden;font-size:19px;line-height:2.25;letter-spacing:.16em;text-align:start;scrollbar-gutter:auto; }
.edict-body p { margin:0;text-indent:0!important; }.edict-body p+p { margin:0 16px 0 0; }.edict-body p:first-child { color:#3d2e19; }
.edict-footer { flex-direction:row-reverse;align-items:center;padding-top:18px;padding-inline:3px;min-height:95px; }
.edict-date p { writing-mode:vertical-rl;font-size:12px;line-height:1.7;letter-spacing:.16em;margin:0;color:#44301b;opacity:1; }
.edict-signature { align-self:flex-end;padding-bottom:2px; }
.edict-accept { display:block;min-width:0;margin-top:18px;padding:8px 25px;border:0;outline:0;background:none;box-shadow:none;color:#d7c28f;font-family:'STKaiti','KaiTi',var(--font-serif);font-size:18px;letter-spacing:.3em;text-decoration:underline;text-decoration-color:#b39a6659;text-underline-offset:8px; }
@media(max-height:690px) { .edict-proclamation { font-size:27px;margin:2px 0 5px; }h2 { margin-bottom:12px;font-size:12px; }.edict-footer { min-height:74px;padding-top:8px; }.edict-frame { padding:8px 15px 10px; }.edict-body { font-size:17px;min-height:75px; }.edict-accept { margin-top:10px;padding-block:6px; } }
@media(max-height:480px) { .edict-overlay { padding-block:8px; }.edict-scroll { width:min(100%,650px); }.edict-proclamation { font-size:24px; }.edict-crest { height:38px;top:3px; }h2 { margin-bottom:8px; }.edict-silk { padding:6px 10px; }.edict-frame { padding:5px 19px 8px; }.edict-body { height:24dvh;min-height:40px;font-size:16px;line-height:2.1; }.edict-footer { min-height:51px;padding-top:6px; }.edict-date p { writing-mode:horizontal-tb;font-size:10px; }.edict-signature :deep(svg) { width:45px; }.edict-accept { margin-top:6px;font-size:15px;padding:3px 20px; } }
@media(prefers-reduced-motion:reduce) { .edict-scroll { animation:none!important; } }
</style>
