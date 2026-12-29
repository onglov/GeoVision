<template>
  <section class="panel layer-panel">
    <div class="panel-head">
      <h2 class="section-title">分层查看</h2>
      <span>{{ enabled ? `${axisLabel} 第 ${layer + 1} 层` : '显示全部' }}</span>
    </div>
    <label class="switch-row">
      <input type="checkbox" :checked="enabled" @change="$emit('update:enabled', ($event.target as HTMLInputElement).checked)" />
      只看一层
    </label>
    <div class="axis-row">
      <button
        v-for="item in axisOptions"
        :key="item.value"
        :class="{ active: axis === item.value }"
        @click="$emit('update:axis', item.value)"
      >
        {{ item.label }}
      </button>
    </div>
    <input
      class="slider"
      type="range"
      min="0"
      :max="maxLayer"
      :value="layer"
      :disabled="!enabled"
      @input="$emit('update:layer', Number(($event.target as HTMLInputElement).value))"
    />
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import type { Axis } from '../../core/operations/operationTypes';

defineEmits<{
  'update:enabled': [value: boolean];
  'update:axis': [value: Axis];
  'update:layer': [value: number];
}>();

const axisOptions: Array<{ value: Axis; label: string }> = [
  { value: 'x', label: '左右层' },
  { value: 'y', label: '上下层' },
  { value: 'z', label: '前后层' },
];

const props = defineProps<{
  enabled: boolean;
  axis: Axis;
  layer: number;
  maxLayer: number;
}>();

const axisLabel = computed(() => axisOptions.find((item) => item.value === props.axis)?.label ?? '当前');
</script>

<style scoped>
.layer-panel {
  padding: 16px;
}

.panel-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  margin-bottom: 14px;
}

.panel-head span {
  color: var(--color-muted);
  font-size: 13px;
  font-weight: 700;
}

.switch-row {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 14px;
  color: var(--color-text);
  font-size: 14px;
  font-weight: 650;
}

.axis-row {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 6px;
  margin-bottom: 12px;
}

.axis-row button {
  height: 30px;
  border-radius: 10px;
  background: #eef6fb;
  color: var(--color-muted);
  font-size: 12px;
  font-weight: 800;
}

.axis-row button.active {
  color: white;
  background: var(--color-primary);
}

.slider {
  width: 100%;
  accent-color: var(--color-primary);
}

@media (max-width: 1199px) {
  .layer-panel {
    padding: 14px;
  }

  .switch-row {
    min-height: 40px;
  }

  .axis-row button {
    min-height: 38px;
  }
}

@media (max-width: 767px) {
  .panel-head {
    align-items: flex-start;
    flex-direction: column;
    gap: 6px;
  }
}
</style>
