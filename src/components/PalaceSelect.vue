<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue';
import { Check, ChevronDown } from 'lucide-vue-next';

export interface SelectOption {
  value: string;
  label: string;
  sub?: string;
}

const props = withDefaults(
  defineProps<{
    modelValue: string;
    options: SelectOption[];
    placeholder?: string;
    variant?: 'palace' | 'settings';
    size?: 'sm' | 'md';
  }>(),
  {
    placeholder: '请选择',
    variant: 'palace',
    size: 'md'
  }
);

const emit = defineEmits<{
  'update:modelValue': [value: string];
}>();

const open = ref(false);
const triggerRef = ref<HTMLButtonElement | null>(null);
const menuRef = ref<HTMLDivElement | null>(null);
const menuStyle = ref<Record<string, string>>({});

const selectedOption = computed(() =>
  props.options.find((opt) => opt.value === props.modelValue)
);

function updatePosition() {
  const el = triggerRef.value;
  if (!el) return;
  const rect = el.getBoundingClientRect();
  const estHeight = Math.min(240, props.options.length * 38 + 14);
  const spaceBelow = window.innerHeight - rect.bottom - 12;
  const spaceAbove = rect.top - 12;
  const openUpward = spaceBelow < estHeight && spaceAbove > spaceBelow;

  const style: Record<string, string> = {
    position: 'fixed',
    left: `${Math.max(8, Math.min(rect.left, window.innerWidth - rect.width - 8))}px`,
    width: `${rect.width}px`,
    zIndex: '120'
  };

  if (openUpward) {
    style.bottom = `${window.innerHeight - rect.top + 6}px`;
    style.maxHeight = `${Math.max(120, Math.min(240, spaceAbove))}px`;
  } else {
    style.top = `${rect.bottom + 6}px`;
    style.maxHeight = `${Math.max(120, Math.min(240, spaceBelow))}px`;
  }

  menuStyle.value = style;
}

async function toggle() {
  if (open.value) {
    open.value = false;
    return;
  }
  open.value = true;
  await nextTick();
  updatePosition();
}

function select(val: string) {
  emit('update:modelValue', val);
  open.value = false;
}

function onPointerDown(ev: PointerEvent) {
  if (!open.value) return;
  const target = ev.target as Node;
  if (triggerRef.value?.contains(target) || menuRef.value?.contains(target)) return;
  open.value = false;
}

function onKeyDown(ev: KeyboardEvent) {
  if (open.value && ev.key === 'Escape') {
    open.value = false;
    triggerRef.value?.focus();
  }
}

function onViewportChange(ev: Event) {
  if (!open.value) return;
  // 忽略下拉菜单内部的滚动
  if (ev.type === 'scroll' && menuRef.value?.contains(ev.target as Node)) return;
  open.value = false;
}

onMounted(() => {
  document.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('resize', onViewportChange);
  window.addEventListener('scroll', onViewportChange, true);
});

onBeforeUnmount(() => {
  document.removeEventListener('pointerdown', onPointerDown);
  window.removeEventListener('keydown', onKeyDown);
  window.removeEventListener('resize', onViewportChange);
  window.removeEventListener('scroll', onViewportChange, true);
});
</script>

<template>
  <button
    ref="triggerRef"
    type="button"
    role="combobox"
    :aria-expanded="open"
    class="w-full min-w-0 flex items-center justify-between gap-2 text-left transition outline-none"
    :class="[
      size === 'sm' ? 'px-2.5 py-1.5 text-[11px] rounded-xl' : 'px-3 py-2 text-xs rounded-xl',
      variant === 'palace'
        ? open
          ? 'bg-[#121f1c] border border-[#DFC793]/80 text-[#FAF7F0] shadow-[0_0_0_2px_rgba(223,199,147,0.16)]'
          : 'bg-black/45 border border-[#DFC793]/30 text-[#FAF7F0] hover:border-[#DFC793]/60 hover:bg-black/55'
        : open
          ? 'bg-[var(--set-input-bg)] border border-[var(--set-accent)] text-[var(--set-text)]'
          : 'bg-[var(--set-input-bg)] border border-[var(--set-border)] text-[var(--set-text)] hover:border-[var(--set-accent)]/60'
    ]"
    @click="toggle"
  >
    <span class="truncate min-w-0">
      {{ selectedOption?.label ?? placeholder }}
    </span>
    <ChevronDown
      class="w-3.5 h-3.5 shrink-0 transition-transform duration-150"
      :class="[
        open ? 'rotate-180' : '',
        variant === 'palace' ? 'text-[#DFC793]/85' : 'opacity-65'
      ]"
    />
  </button>

  <Teleport to="body">
    <Transition name="palace-select-pop">
      <div
        v-if="open"
        ref="menuRef"
        role="listbox"
        :style="menuStyle"
        class="overflow-y-auto thin-scroll p-1.5 space-y-0.5 rounded-2xl"
        :class="
          variant === 'palace'
            ? 'bg-[#172420]/98 backdrop-blur-md border border-[#DFC793]/40 text-[#FAF7F0] shadow-[0_14px_34px_rgba(0,0,0,0.58)]'
            : 'bg-[var(--set-card)] border border-[var(--set-border)] text-[var(--set-text)] shadow-xl'
        "
      >
        <button
          v-for="opt in options"
          :key="opt.value"
          type="button"
          role="option"
          :aria-selected="opt.value === modelValue"
          class="w-full text-left px-2.5 py-2 rounded-xl flex items-center justify-between gap-2 transition"
          :class="[
            size === 'sm' ? 'text-[11px]' : 'text-xs',
            variant === 'palace'
              ? opt.value === modelValue
                ? 'bg-[#DFC793]/18 text-[#F5DC9F] font-semibold'
                : 'text-[#FAF7F0]/90 hover:bg-white/10'
              : opt.value === modelValue
                ? 'modern-btn-primary font-semibold'
                : 'hover:bg-[var(--set-soft-bg)]'
          ]"
          @click="select(opt.value)"
        >
          <span class="min-w-0 truncate">
            <span class="block truncate">{{ opt.label }}</span>
            <span v-if="opt.sub" class="block text-[10px] opacity-70 truncate mt-0.5">{{ opt.sub }}</span>
          </span>
          <Check
            v-if="opt.value === modelValue"
            class="w-3.5 h-3.5 shrink-0"
            :class="variant === 'palace' ? 'text-[#F5DC9F]' : ''"
          />
        </button>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.palace-select-pop-enter-active,
.palace-select-pop-leave-active {
  transition: opacity 0.14s ease, transform 0.14s ease;
}
.palace-select-pop-enter-from,
.palace-select-pop-leave-to {
  opacity: 0;
  transform: translateY(-4px) scale(0.98);
}
</style>
