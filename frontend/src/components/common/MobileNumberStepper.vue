<template>
  <label class="mobile-number-stepper">
    <span class="stepper-label">{{ label }}</span>
    <span class="stepper-control">
      <button class="stepper-button" type="button" :disabled="isAtMin" aria-label="减少" @click="decrement">-</button>
      <input
        ref="inputRef"
        :value="inputValue"
        class="stepper-input"
        type="text"
        inputmode="numeric"
        pattern="[0-9]*"
        enterkeyhint="done"
        @input="handleInput"
        @focus="handleFocus"
        @blur="commitInput"
        @change="commitInput"
        @keydown.enter.prevent="commitInput"
      />
      <button class="stepper-button" type="button" :disabled="isAtMax" aria-label="增加" @click="increment">+</button>
    </span>
  </label>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';

const props = withDefaults(
  defineProps<{
    label: string;
    modelValue: number;
    min?: number;
    max?: number;
    step?: number;
  }>(),
  {
    min: 1,
    max: Number.POSITIVE_INFINITY,
    step: 1,
  },
);

const emit = defineEmits<{
  'update:modelValue': [value: number];
  change: [value: number];
}>();

const inputRef = ref<HTMLInputElement | null>(null);
const inputValue = ref(String(props.modelValue));
const isDirty = ref(false);

const normalizedStep = computed(() => Math.max(1, Math.floor(props.step)));
const currentNumber = computed(() => {
  const parsed = Number.parseInt(inputValue.value, 10);
  return Number.isFinite(parsed) ? parsed : props.modelValue;
});
const isAtMin = computed(() => clampValue(currentNumber.value) <= props.min);
const isAtMax = computed(() => clampValue(currentNumber.value) >= props.max);

watch(
  () => props.modelValue,
  (value) => {
    if (document.activeElement !== inputRef.value || !isDirty.value) {
      inputValue.value = String(value);
    }
  },
);

watch(
  () => [props.min, props.max],
  () => {
    if (document.activeElement !== inputRef.value || !isDirty.value) {
      inputValue.value = String(clampValue(props.modelValue));
    }
  },
);

function clampValue(value: number) {
  if (!Number.isFinite(value)) {
    return props.min;
  }
  return Math.min(props.max, Math.max(props.min, Math.floor(value)));
}

function emitCommitted(value: number) {
  const nextValue = clampValue(value);
  isDirty.value = false;
  inputValue.value = String(nextValue);
  emit('update:modelValue', nextValue);
  emit('change', nextValue);
}

function handleInput(event: Event) {
  const target = event.target as HTMLInputElement;
  isDirty.value = true;
  inputValue.value = target.value.replace(/\D/g, '');
}

function commitInput() {
  if (inputValue.value === '') {
    emitCommitted(props.min);
    return;
  }
  emitCommitted(Number.parseInt(inputValue.value, 10));
}

function decrement() {
  emitCommitted(currentNumber.value - normalizedStep.value);
}

function increment() {
  emitCommitted(currentNumber.value + normalizedStep.value);
}

function handleFocus() {
  window.requestAnimationFrame(scrollInputIntoView);
  window.setTimeout(scrollInputIntoView, 260);
}

function scrollInputIntoView() {
  inputRef.value?.scrollIntoView({ block: 'center', behavior: 'smooth' });
}
</script>

<style scoped>
.mobile-number-stepper {
  display: grid;
  min-width: 0;
  gap: 6px;
  color: var(--color-muted);
  font-size: 12px;
  font-weight: 850;
}

.stepper-label {
  min-width: 0;
}

.stepper-control {
  display: grid;
  grid-template-columns: 44px minmax(0, 1fr) 44px;
  align-items: stretch;
  min-width: 0;
  overflow: hidden;
  border: 1px solid var(--color-border);
  border-radius: 12px;
  background: white;
}

.stepper-button {
  min-width: 44px;
  min-height: 44px;
  border-radius: 0;
  color: var(--color-primary-dark);
  background: #e8f4fc;
  font-size: 20px;
  font-weight: 900;
}

.stepper-button:disabled {
  cursor: not-allowed;
  opacity: 0.45;
}

.stepper-input {
  width: 100%;
  min-width: 0;
  min-height: 44px;
  border: 0;
  border-right: 1px solid var(--color-border);
  border-left: 1px solid var(--color-border);
  border-radius: 0;
  padding: 0 8px;
  color: var(--color-text);
  background: white;
  font: inherit;
  font-size: 16px;
  font-weight: 900;
  text-align: center;
}

.stepper-input:focus {
  outline: 2px solid rgba(22, 119, 200, 0.26);
  outline-offset: -2px;
}
</style>
