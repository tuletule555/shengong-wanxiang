<script setup lang="ts">
defineProps<{ label: string }>();
</script>
<template>
  <svg class="imperial-seal" viewBox="0 0 160 160" role="img" :aria-label="label">
    <defs>
      <pattern id="seal-grain" width="23" height="19" patternUnits="userSpaceOnUse"><rect width="23" height="19" fill="white" /><path d="M2 4h1m11 8h2m5-9v1M6 17h2" stroke="black" stroke-width=".85" /><circle cx="9" cy="7" r=".7" fill="black" /></pattern>
      <mask id="seal-ink"><rect width="160" height="160" fill="url(#seal-grain)" /></mask>
    </defs>
    <g fill="none" stroke="currentColor" stroke-linecap="square" stroke-linejoin="round" mask="url(#seal-ink)">
      <path stroke-width="5" d="M9 11Q9 8 13 9L148 10 150 148 11 150Z" /><path stroke-width="1.7" d="M17 17H143V143H17Z" />
      <g v-if="label !== '受命于天'" stroke-width="3.6">
        <!-- 皇、帝、之、寶：右列起读，固定矢量印文，不依赖设备字体。 -->
        <path d="M111 24v7m-19 1h37v20H92Zm0 10h37M90 62h41m-38 10h35m-38 9h41m-20-20v20" />
        <path d="M111 88v6m-21 0h42m-35 0 5 11m23-11-5 11m-31 14v-13h44v13m-22-13v29m-15-15h30v13m-30-13v13" />
        <path d="M48 26v10m-19 6h37l-8 12-22 16q-9 8 1 9h30M33 55l6 8" />
        <path d="M49 89v5m-21 13V96h42v11M31 104h15m-13 7h11m-13 8h15m-8-15v15m16-14h12v14H54Zm0 7h12m-34 15h34m-30 0v9h26v-9m-26 5h26m-19 5-9 4m21-4 10 4" />
      </g>
      <g v-else stroke-width="3.6">
        <path d="m91 29 39-5m-35 10 4 8m12-9v9m15-11-5 11m-32 14V46h43v10m-35 0h28q-4 17-32 23m9-17q10 11 29 17" />
        <path d="m87 103 24-15 24 15m-36-2h24m-30 11h15v18H93Zm24 0h15v17h-8m-7-17v27" />
        <path d="M30 31h36M27 45h42M49 31v46h-9M30 97h37m-41 15h45M49 97v15q-2 17-21 25m21-25q3 17 21 25" />
      </g>
    </g>
  </svg>
</template>
<style scoped>
.imperial-seal { display:block;width:clamp(76px,21vw,96px);height:auto;flex:none;color:#a33c30;opacity:.88;transform:rotate(-7deg);mix-blend-mode:multiply; }
</style>
