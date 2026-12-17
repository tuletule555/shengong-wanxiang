<script setup lang="ts">
import { useGameStore } from '@/stores/gameStore';

const store = useGameStore();
</script>

<template>
  <!-- 飘字反馈层 -->
  <div class="absolute inset-x-0 top-20 z-40 pointer-events-none flex flex-col items-center gap-1">
    <div
      v-for="f in store.floats"
      :key="f.id"
      class="px-3 py-1 rounded-full cream-card text-xs font-bold anim-float-stat"
    >
      {{ f.text }}
    </div>
  </div>

  <!-- 轻提示 Toast -->
  <div id="toast-box" class="absolute top-16 @sm:top-20 inset-x-0 z-[100] pointer-events-none flex flex-col items-center gap-1.5 px-4">
    <div
      v-for="t in store.toasts"
      :key="t.id"
      class="px-3.5 py-2 rounded-full ink-card-strong text-xs text-[#FAF7F0] shadow-lg max-w-[92%] text-center"
    >
      {{ t.text }}
    </div>
  </div>
</template>
