<template>
  <div class="operation-editor">
    <div class="basic-editor">
      <label>
        名称
        <input :value="operation.label" @input="updateBase('label', ($event.target as HTMLInputElement).value)" />
      </label>
      <label>
        颜色
        <input type="color" :value="operation.color" @input="updateBase('color', ($event.target as HTMLInputElement).value)" />
      </label>
      <label class="inline-check">
        <input type="checkbox" :checked="operation.enabled" @change="updateBase('enabled', ($event.target as HTMLInputElement).checked)" />
        启用这个操作
      </label>
    </div>
    <p class="editor-tip">蓝色小方块表示还存在的部分，黄色面表示要算面积，灰色面表示切层后看到但不算面积。</p>

    <template v-if="operation.type === 'through_hole' || operation.type === 'blind_hole'">
      <div class="editor-grid">
        <label>
          方向
          <select :value="operation.params.axis" @change="updateAxis(($event.target as HTMLSelectElement).value as Axis)">
            <option value="x">左右方向</option>
            <option value="y">上下方向</option>
            <option value="z">前后方向</option>
          </select>
        </label>

        <label v-if="operation.type === 'blind_hole'">
          入口
          <select
            :value="operation.params.entryFace"
            @change="updateBlind({ entryFace: ($event.target as HTMLSelectElement).value as 'min' | 'max' })"
          >
            <option value="min">从小坐标面挖入</option>
            <option value="max">从大坐标面挖入</option>
          </select>
        </label>

        <label v-if="operation.type === 'blind_hole'">
          深度
          <input
            type="number"
            min="1"
            :max="axisLength"
            :value="operation.params.depth"
            @input="updateBlind({ depth: toNumber(($event.target as HTMLInputElement).value, 1) })"
          />
        </label>
      </div>

      <div class="section-size">
        <label>
          截面宽
          <input
            type="number"
            min="1"
            :max="sectionSize[0]"
            :value="operation.params.crossSectionSize[0]"
            @input="updateCrossSectionSize(0, toNumber(($event.target as HTMLInputElement).value, 1))"
          />
        </label>
        <label>
          截面高
          <input
            type="number"
            min="1"
            :max="sectionSize[1]"
            :value="operation.params.crossSectionSize[1]"
            @input="updateCrossSectionSize(1, toNumber(($event.target as HTMLInputElement).value, 1))"
          />
        </label>
      </div>

      <div class="plane-head">
        <span>{{ planeName }}</span>
        <strong>点击格子调整位置</strong>
      </div>
      <div class="plane-grid" :style="{ gridTemplateColumns: `repeat(${sectionSize[0]}, 1fr)` }">
        <button
          v-for="cell in cells"
          :key="`${cell.a}-${cell.b}`"
          :class="{ active: cell.active, preview: cell.preview, invalid: !cell.selectable }"
          :disabled="!cell.selectable"
          @mouseenter="hoverStart = cell.selectable ? [cell.a, cell.b] : null"
          @mouseleave="hoverStart = null"
          @click="updateCrossSectionStart(cell.a, cell.b)"
        >
          {{ cell.a + 1 }},{{ cell.b + 1 }}
        </button>
      </div>
    </template>

    <template v-else>
      <div class="box-editor">
        <label v-for="(label, index) in startLabels" :key="label">
          {{ label }}
          <input
            type="number"
            min="0"
            :max="maxStart[index]"
            :value="operation.params.start[index]"
            @input="updateRemoveBoxStart(index, toNumber(($event.target as HTMLInputElement).value, 0))"
          />
        </label>
        <label v-for="(label, index) in sizeLabels" :key="label">
          {{ label }}
          <input
            type="number"
            min="1"
            :max="maxSize[index]"
            :value="operation.params.size[index]"
            @input="updateRemoveBoxSize(index, toNumber(($event.target as HTMLInputElement).value, 1))"
          />
        </label>
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import type { BoxSize } from '../../types/geometry';
import type { Axis, BlindHoleOperation, GeometryOperation } from '../../core/operations/operationTypes';

const props = defineProps<{
  operation: GeometryOperation;
  boxSize: BoxSize;
}>();

const emit = defineEmits<{
  changed: [];
}>();

const startLabels = ['起点 x', '起点 y', '起点 z'];
const sizeLabels = ['尺寸 x', '尺寸 y', '尺寸 z'];
const hoverStart = ref<[number, number] | null>(null);

function toNumber(value: string, fallback: number) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, Math.floor(value)));
}

function updateBase(key: 'label' | 'color' | 'enabled', value: string | boolean) {
  if (key === 'enabled') {
    props.operation.enabled = Boolean(value);
  } else {
    props.operation[key] = String(value);
  }
  emit('changed');
}

function sectionDimensions(axis: Axis): [number, number] {
  if (axis === 'x') {
    return [props.boxSize.y, props.boxSize.z];
  }
  if (axis === 'y') {
    return [props.boxSize.x, props.boxSize.z];
  }
  return [props.boxSize.x, props.boxSize.y];
}

const sectionSize = computed(() => {
  if (props.operation.type === 'remove_box') {
    return [props.boxSize.x, props.boxSize.y] as [number, number];
  }
  return sectionDimensions(props.operation.params.axis);
});

const axisLength = computed(() => {
  if (props.operation.type === 'remove_box') {
    return props.boxSize.x;
  }
  return props.operation.params.axis === 'x'
    ? props.boxSize.x
    : props.operation.params.axis === 'y'
      ? props.boxSize.y
      : props.boxSize.z;
});

const planeName = computed(() => {
  if (props.operation.type === 'remove_box') {
    return '';
  }
  if (props.operation.params.axis === 'x') {
    return 'y-z 截面';
  }
  if (props.operation.params.axis === 'y') {
    return 'x-z 截面';
  }
  return 'x-y 截面';
});

const cells = computed(() => {
  if (props.operation.type === 'remove_box') {
    return [];
  }

  const [width, height] = sectionSize.value;
  const [startA, startB] = props.operation.params.crossSectionStart;
  const [sizeA, sizeB] = props.operation.params.crossSectionSize;
  const [hoverA, hoverB] = hoverStart.value ?? [-1, -1];
  const output: Array<{ a: number; b: number; active: boolean; preview: boolean; selectable: boolean }> = [];

  for (let b = height - 1; b >= 0; b -= 1) {
    for (let a = 0; a < width; a += 1) {
      output.push({
        a,
        b,
        active: a >= startA && a < startA + sizeA && b >= startB && b < startB + sizeB,
        preview: a >= hoverA && a < hoverA + sizeA && b >= hoverB && b < hoverB + sizeB,
        selectable: a + sizeA <= width && b + sizeB <= height,
      });
    }
  }

  return output;
});

const maxStart = computed(() => [props.boxSize.x - 1, props.boxSize.y - 1, props.boxSize.z - 1]);
const maxSize = computed(() => {
  if (props.operation.type !== 'remove_box') {
    return [props.boxSize.x, props.boxSize.y, props.boxSize.z];
  }
  return [
    props.boxSize.x - props.operation.params.start[0],
    props.boxSize.y - props.operation.params.start[1],
    props.boxSize.z - props.operation.params.start[2],
  ];
});

function updateAxis(axis: Axis) {
  if (props.operation.type === 'remove_box') {
    return;
  }

  props.operation.params.axis = axis;
  const [width, height] = sectionDimensions(axis);
  props.operation.params.crossSectionSize = [
    clamp(props.operation.params.crossSectionSize[0], 1, width),
    clamp(props.operation.params.crossSectionSize[1], 1, height),
  ];
  props.operation.params.crossSectionStart = [
    clamp(props.operation.params.crossSectionStart[0], 0, width - props.operation.params.crossSectionSize[0]),
    clamp(props.operation.params.crossSectionStart[1], 0, height - props.operation.params.crossSectionSize[1]),
  ];
  if (props.operation.type === 'blind_hole') {
    props.operation.params.depth = clamp(props.operation.params.depth, 1, axisLength.value);
  }
  emit('changed');
}

function updateBlind(partial: Partial<BlindHoleOperation['params']>) {
  if (props.operation.type !== 'blind_hole') {
    return;
  }

  Object.assign(props.operation.params, partial);
  props.operation.params.depth = clamp(props.operation.params.depth, 1, axisLength.value);
  emit('changed');
}

function updateCrossSectionStart(a: number, b: number) {
  if (props.operation.type === 'remove_box') {
    return;
  }
  props.operation.params.crossSectionStart = [a, b];
  emit('changed');
}

function updateCrossSectionSize(index: number, value: number) {
  if (props.operation.type === 'remove_box') {
    return;
  }

  const nextSize = [...props.operation.params.crossSectionSize] as [number, number];
  nextSize[index] = clamp(value, 1, sectionSize.value[index]);
  props.operation.params.crossSectionSize = nextSize;
  props.operation.params.crossSectionStart = [
    clamp(props.operation.params.crossSectionStart[0], 0, sectionSize.value[0] - nextSize[0]),
    clamp(props.operation.params.crossSectionStart[1], 0, sectionSize.value[1] - nextSize[1]),
  ];
  emit('changed');
}

function updateRemoveBoxStart(index: number, value: number) {
  if (props.operation.type !== 'remove_box') {
    return;
  }

  const limits = maxStart.value;
  props.operation.params.start[index] = clamp(value, 0, limits[index]);
  props.operation.params.size[index] = clamp(props.operation.params.size[index], 1, maxSize.value[index]);
  emit('changed');
}

function updateRemoveBoxSize(index: number, value: number) {
  if (props.operation.type !== 'remove_box') {
    return;
  }

  props.operation.params.size[index] = clamp(value, 1, maxSize.value[index]);
  emit('changed');
}
</script>

<style scoped>
.operation-editor {
  margin-top: 12px;
  padding-top: 12px;
  border-top: 1px solid var(--color-border);
}

.basic-editor {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 82px;
  gap: 8px;
  margin-bottom: 10px;
}

.inline-check {
  grid-column: 1 / -1;
  display: flex;
  align-items: center;
  gap: 8px;
}

.editor-tip {
  margin: 0 0 10px;
  color: var(--color-muted);
  font-size: 12px;
  line-height: 1.5;
}

.editor-grid,
.section-size,
.box-editor {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
}

.box-editor {
  grid-template-columns: repeat(3, minmax(0, 1fr));
}

label {
  display: grid;
  gap: 5px;
  color: var(--color-muted);
  font-size: 12px;
  font-weight: 750;
}

select,
input {
  width: 100%;
  height: 32px;
  border: 1px solid var(--color-border);
  border-radius: 10px;
  background: white;
  color: var(--color-text);
  padding: 0 8px;
  font-size: 13px;
}

.plane-head {
  display: flex;
  justify-content: space-between;
  gap: 10px;
  margin: 12px 0 8px;
  color: var(--color-muted);
  font-size: 12px;
}

.plane-head strong {
  color: var(--color-primary-dark);
}

.plane-grid {
  display: grid;
  gap: 5px;
}

.plane-grid button {
  aspect-ratio: 1;
  border-radius: 8px;
  color: var(--color-muted);
  background: #eef6fb;
  border: 1px solid var(--color-border);
  font-size: 11px;
  font-weight: 800;
}

.plane-grid button.active {
  color: white;
  background: var(--color-primary);
  border-color: var(--color-primary);
}

.plane-grid button.preview:not(.active) {
  color: var(--color-primary-dark);
  background: #dff3ff;
  border-color: #93d6ff;
}

.plane-grid button.invalid {
  color: #b8c7d2;
  background: #f5f8fb;
}

@media (max-width: 1199px) {
  select,
  input {
    min-height: 40px;
  }

  .plane-grid button {
    min-height: 40px;
  }
}

@media (max-width: 767px) {
  .basic-editor,
  .editor-grid,
  .section-size,
  .box-editor {
    grid-template-columns: 1fr;
  }

  .plane-head {
    align-items: flex-start;
    flex-direction: column;
  }

  .plane-grid {
    gap: 6px;
  }

  .plane-grid button {
    font-size: 10px;
  }
}
</style>
