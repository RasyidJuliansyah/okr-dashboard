<template>
  <div ref="root" class="ss" :class="{ 'is-open': open, 'is-disabled': disabled }">
    <button
      ref="trigger"
      type="button"
      class="ss__trigger"
      :disabled="disabled"
      :aria-expanded="open"
      aria-haspopup="listbox"
      @click="toggle"
      @keydown.down.prevent="openAndFocus"
      @keydown.esc.prevent="close"
    >
      <span class="ss__value" :class="{ 'is-placeholder': !selectedOption }">
        {{ selectedOption ? selectedOption.label : placeholder }}
      </span>
      <svg
        class="ss__chevron"
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
      >
        <polyline points="6 9 12 15 18 9" />
      </svg>
    </button>

    <Teleport to="body">
      <div
        v-if="open"
        ref="panel"
        class="ss__panel"
        :style="panelStyle"
        @keydown.esc.prevent="close"
      >
        <div class="ss__search">
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <circle cx="11" cy="11" r="8" />
            <line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
          <input
            ref="searchInput"
            v-model="query"
            type="text"
            class="ss__search-input"
            :placeholder="searchPlaceholder"
            autocomplete="off"
            @keydown.down.prevent="move(1)"
            @keydown.up.prevent="move(-1)"
            @keydown.enter.prevent="chooseHighlighted"
          />
        </div>

        <ul ref="list" class="ss__list" role="listbox">
          <li
            v-if="emptyLabel"
            role="option"
            class="ss__option ss__option--empty"
            :class="{ 'is-selected': isEmptySelected }"
            @click="select('')"
          >
            {{ emptyLabel }}
          </li>
          <li
            v-for="(option, i) in filtered"
            :key="option.value"
            role="option"
            class="ss__option"
            :class="{
              'is-selected': option.value === modelValue,
              'is-highlighted': i === highlighted,
            }"
            :aria-selected="option.value === modelValue"
            @click="select(option.value)"
            @mousemove="highlighted = i"
          >
            {{ option.label }}
          </li>
          <li v-if="!filtered.length" class="ss__no-result">
            {{ noResultLabel }}
          </li>
        </ul>
      </div>
    </Teleport>
  </div>
</template>

<script setup lang="ts">
import {
  computed,
  nextTick,
  onBeforeUnmount,
  onMounted,
  ref,
  watch,
} from "vue";

type Option = { value: string | number; label: string };

const props = withDefaults(
  defineProps<{
    modelValue?: string | number | null;
    options?: Option[];
    placeholder?: string;
    searchPlaceholder?: string;
    noResultLabel?: string;
    /** Label opsi kosong di paling atas (mis. "-- Tidak terhubung KR --"). Kosongkan untuk menyembunyikan. */
    emptyLabel?: string;
    disabled?: boolean;
  }>(),
  {
    modelValue: "",
    options: () => [],
    placeholder: "Pilih opsi",
    searchPlaceholder: "Cari...",
    noResultLabel: "Tidak ada hasil",
    emptyLabel: "",
    disabled: false,
  },
);

const emit = defineEmits<{
  (e: "update:modelValue", value: string | number): void;
  (e: "change", value: string | number): void;
}>();

const root = ref<HTMLElement | null>(null);
const trigger = ref<HTMLElement | null>(null);
const panel = ref<HTMLElement | null>(null);
const list = ref<HTMLElement | null>(null);
const searchInput = ref<HTMLInputElement | null>(null);

const open = ref(false);
const query = ref("");
const highlighted = ref(0);
const panelStyle = ref<Record<string, string>>({});

const selectedOption = computed(() =>
  props.options.find((o) => o.value === props.modelValue),
);

const isEmptySelected = computed(
  () => props.modelValue === "" || props.modelValue == null,
);

const filtered = computed(() => {
  const q = query.value.trim().toLowerCase();
  if (!q) return props.options;
  return props.options.filter((o) => o.label.toLowerCase().includes(q));
});

watch(query, () => {
  highlighted.value = 0;
});

function positionPanel() {
  const el = trigger.value;
  if (!el) return;
  const r = el.getBoundingClientRect();
  const spaceBelow = window.innerHeight - r.bottom;
  const panelMax = 320;
  const openUp = spaceBelow < 220 && r.top > spaceBelow;
  panelStyle.value = {
    left: `${r.left}px`,
    width: `${r.width}px`,
    ...(openUp
      ? { bottom: `${window.innerHeight - r.top + 4}px` }
      : { top: `${r.bottom + 4}px` }),
    maxHeight: `${Math.min(panelMax, (openUp ? r.top : spaceBelow) - 12)}px`,
  };
}

async function openPanel() {
  if (props.disabled) return;
  query.value = "";
  const idx = filtered.value.findIndex((o) => o.value === props.modelValue);
  highlighted.value = idx >= 0 ? idx : 0;
  open.value = true;
  positionPanel();
  await nextTick();
  searchInput.value?.focus();
  scrollToHighlighted();
}

function close() {
  if (!open.value) return;
  open.value = false;
  trigger.value?.focus();
}

function toggle() {
  open.value ? close() : openPanel();
}

function openAndFocus() {
  if (!open.value) openPanel();
}

function select(value: string | number) {
  emit("update:modelValue", value);
  emit("change", value);
  open.value = false;
  trigger.value?.focus();
}

function move(step: number) {
  const n = filtered.value.length;
  if (!n) return;
  highlighted.value = (highlighted.value + step + n) % n;
  scrollToHighlighted();
}

function chooseHighlighted() {
  const option = filtered.value[highlighted.value];
  if (option) select(option.value);
}

function scrollToHighlighted() {
  nextTick(() => {
    list.value
      ?.querySelector(".ss__option.is-highlighted")
      ?.scrollIntoView({ block: "nearest" });
  });
}

function onOutsideClick(event: MouseEvent) {
  if (!open.value) return;
  const t = event.target as Node;
  if (root.value?.contains(t) || panel.value?.contains(t)) return;
  open.value = false;
}

function onViewportChange(event: Event) {
  if (!open.value) return;
  // Scroll di dalam daftar sendiri tidak boleh menutup panel.
  if (event.target instanceof Node && panel.value?.contains(event.target)) return;
  positionPanel();
}

onMounted(() => {
  document.addEventListener("mousedown", onOutsideClick);
  window.addEventListener("resize", onViewportChange);
  window.addEventListener("scroll", onViewportChange, true);
});

onBeforeUnmount(() => {
  document.removeEventListener("mousedown", onOutsideClick);
  window.removeEventListener("resize", onViewportChange);
  window.removeEventListener("scroll", onViewportChange, true);
});
</script>

<style scoped>
.ss {
  position: relative;
  width: 100%;
}

.ss__trigger {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  width: 100%;
  padding: 8px 12px;
  font: inherit;
  font-size: 0.85rem;
  color: var(--text-body, #5e718d);
  text-align: left;
  background: var(--card-bg, #fff);
  border: 1px solid #cbd5e1;
  border-radius: 8px;
  cursor: pointer;
  outline: none;
  transition: border-color 150ms ease-out;
}

.ss__trigger:hover:not(:disabled),
.ss.is-open .ss__trigger,
.ss__trigger:focus-visible {
  border-color: #0e97d6;
}

.ss__trigger:disabled {
  cursor: not-allowed;
  opacity: 0.6;
}

.ss__value {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: var(--text-heading, #2d3643);
}

.ss__value.is-placeholder {
  color: #8897ae;
}

.ss__chevron {
  flex-shrink: 0;
  color: #8897ae;
  transition: transform 150ms ease-out;
}

.ss.is-open .ss__chevron {
  transform: rotate(180deg);
}
</style>

<!-- Panel di-teleport ke body, jadi style-nya tidak bisa scoped. -->
<style>
.ss__panel {
  position: fixed;
  z-index: 10000;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  background: var(--card-bg, #fff);
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  box-shadow: 0 8px 16px rgba(0, 0, 0, 0.12);
  font-family: inherit;
}

.ss__search {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  color: #8897ae;
  border-bottom: 1px solid #f0f3f9;
}

.ss__search-input {
  flex: 1;
  min-width: 0;
  padding: 0;
  font: inherit;
  font-size: 0.85rem;
  color: var(--text-heading, #2d3643);
  background: transparent;
  border: none;
  outline: none;
}

.ss__list {
  flex: 1;
  margin: 0;
  padding: 4px 0;
  overflow-y: auto;
  list-style: none;
}

.ss__option {
  padding: 8px 12px;
  font-size: 0.85rem;
  line-height: 1.35;
  color: var(--text-body, #5e718d);
  cursor: pointer;
  border-bottom: 1px solid #f0f3f9;
}

.ss__option:last-child {
  border-bottom: none;
}

.ss__option--empty {
  color: #8897ae;
}

.ss__option.is-highlighted {
  background: var(--primary-light, #f1f5f9);
}

.ss__option.is-selected {
  font-weight: 600;
  color: #0e97d6;
}

.ss__no-result {
  padding: 12px;
  font-size: 0.85rem;
  text-align: center;
  color: #8897ae;
}
</style>
