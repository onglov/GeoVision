<template>
  <div v-if="open" class="wizard-backdrop" role="presentation" @click.self="$emit('close')">
    <section class="wizard-panel" role="dialog" aria-modal="true" aria-labelledby="quick-build-title">
      <header class="wizard-head">
        <div>
          <span>快速搭图</span>
          <h2 id="quick-build-title">按题目描述快速生成几何体</h2>
        </div>
        <button class="ghost-button" type="button" @click="$emit('close')">关闭</button>
      </header>

      <nav class="step-tabs" aria-label="快速搭图步骤">
        <button v-for="item in steps" :key="item.index" :class="{ active: step === item.index }" type="button" @click="step = item.index">
          {{ item.label }}
        </button>
      </nav>

      <div v-if="step === 1" class="step-panel">
        <div class="choice-row">
          <button :class="{ active: baseType === 'cube' }" type="button" @click="selectBaseType('cube')">正方体</button>
          <button :class="{ active: baseType === 'cuboid' }" type="button" @click="selectBaseType('cuboid')">长方体</button>
        </div>
        <div class="field-grid">
          <MobileNumberStepper v-model="boxSize.x" label="x 长度" :min="1" :max="12" @change="normalizeInputs" />
          <MobileNumberStepper v-model="boxSize.y" label="y 高度" :min="1" :max="12" @change="normalizeInputs" />
          <MobileNumberStepper v-model="boxSize.z" label="z 深度" :min="1" :max="12" @change="normalizeInputs" />
        </div>
      </div>

      <div v-else-if="step === 2" class="step-panel">
        <div class="operation-options">
          <button
            v-for="item in operationOptions"
            :key="item.type"
            :class="{ active: operationType === item.type }"
            type="button"
            @click="operationType = item.type"
          >
            <strong>{{ item.title }}</strong>
            <span>{{ item.description }}</span>
          </button>
        </div>
      </div>

      <div v-else-if="step === 3" class="step-panel">
        <template v-if="operationType === 'through_hole' || operationType === 'blind_hole'">
          <div class="field-grid">
            <label>
              方向 axis
              <select v-model="axis" @change="normalizeInputs">
                <option value="x">x</option>
                <option value="y">y</option>
                <option value="z">z</option>
              </select>
            </label>
            <label v-if="operationType === 'blind_hole'">
              从哪一面挖入
              <select v-model="entryFace">
                <option value="min">min</option>
                <option value="max">max</option>
              </select>
            </label>
            <MobileNumberStepper
              v-if="operationType === 'blind_hole'"
              v-model="depth"
              label="深度 depth"
              :min="1"
              :max="Math.max(1, axisLength - 1)"
              @change="normalizeInputs"
            />
            <MobileNumberStepper v-model="crossSectionSize[0]" label="截面宽度" :min="1" :max="planeSize[0]" @change="normalizeInputs" />
            <MobileNumberStepper v-model="crossSectionSize[1]" label="截面高度" :min="1" :max="planeSize[1]" @change="normalizeInputs" />
          </div>

          <div class="grid-picker">
            <div>
              <strong>选择截面位置</strong>
              <p>点击网格左上角位置，蓝色区域就是孔洞截面。</p>
            </div>
            <div class="section-grid" :style="sectionGridStyle">
              <button
                v-for="cell in sectionCells"
                :key="`${cell.u}-${cell.v}`"
                :class="{ selected: isSectionCellSelected(cell.u, cell.v), start: crossSectionStart[0] === cell.u && crossSectionStart[1] === cell.v }"
                type="button"
                @click="selectSectionStart(cell.u, cell.v)"
              >
                <span>{{ cell.u + 1 }},{{ cell.v + 1 }}</span>
              </button>
            </div>
          </div>
        </template>

        <template v-else>
          <div class="field-grid">
            <MobileNumberStepper v-model="removeStart[0]" label="起点 x" :min="0" :max="boxSize.x - 1" @change="normalizeInputs" />
            <MobileNumberStepper v-model="removeStart[1]" label="起点 y" :min="0" :max="boxSize.y - 1" @change="normalizeInputs" />
            <MobileNumberStepper v-model="removeStart[2]" label="起点 z" :min="0" :max="boxSize.z - 1" @change="normalizeInputs" />
            <MobileNumberStepper v-model="removeSize[0]" label="尺寸 x" :min="1" :max="boxSize.x" @change="normalizeInputs" />
            <MobileNumberStepper v-model="removeSize[1]" label="尺寸 y" :min="1" :max="boxSize.y" @change="normalizeInputs" />
            <MobileNumberStepper v-model="removeSize[2]" label="尺寸 z" :min="1" :max="boxSize.z" @change="normalizeInputs" />
          </div>
        </template>
      </div>

      <div v-else class="step-panel summary-panel">
        <dl>
          <div>
            <dt>基本体</dt>
            <dd>{{ baseType === 'cube' ? '正方体' : '长方体' }} {{ boxSize.x }}×{{ boxSize.y }}×{{ boxSize.z }}</dd>
          </div>
          <div>
            <dt>操作</dt>
            <dd>{{ operationSummary }}</dd>
          </div>
        </dl>
        <p>生成后会替换当前模型，并自动进入学习模式。</p>
      </div>

      <footer class="wizard-actions">
        <button class="ghost-button" type="button" :disabled="step === 1" @click="step -= 1">上一步</button>
        <button v-if="step < 4" class="primary-button" type="button" @click="goNext">下一步</button>
        <button v-else class="primary-button" type="button" @click="emitModel">生成模型</button>
      </footer>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue';
import type { Axis, GeometryOperation, OperationType } from '../../core/operations/operationTypes';
import type { BoxSize } from '../../types/geometry';
import MobileNumberStepper from '../common/MobileNumberStepper.vue';

type BaseType = 'cube' | 'cuboid';

const props = defineProps<{
  open: boolean;
}>();

const emit = defineEmits<{
  close: [];
  generate: [payload: { boxSize: BoxSize; operation: GeometryOperation }];
}>();

const steps = [
  { index: 1, label: '1 基本体' },
  { index: 2, label: '2 操作' },
  { index: 3, label: '3 参数' },
  { index: 4, label: '4 生成' },
];

const operationOptions: { type: OperationType; title: string; description: string }[] = [
  { type: 'through_hole', title: '贯穿孔', description: '从一个方向打穿整个几何体。' },
  { type: 'blind_hole', title: '非贯穿孔', description: '从一个面挖进去，但不打穿。' },
  { type: 'remove_box', title: '挖掉长方体区域', description: '直接切掉或挖掉一块长方体。' },
];

const step = ref(1);
const baseType = ref<BaseType>('cube');
const boxSize = reactive<BoxSize>({ x: 5, y: 5, z: 5 });
const operationType = ref<OperationType>('through_hole');
const axis = ref<Axis>('z');
const entryFace = ref<'min' | 'max'>('min');
const depth = ref(3);
const crossSectionSize = reactive<[number, number]>([1, 1]);
const crossSectionStart = reactive<[number, number]>([2, 2]);
const removeStart = reactive<[number, number, number]>([0, 0, 0]);
const removeSize = reactive<[number, number, number]>([1, 1, 1]);

const axisLength = computed(() => boxSize[axis.value]);
const planeSize = computed<[number, number]>(() => {
  if (axis.value === 'x') {
    return [boxSize.y, boxSize.z];
  }
  if (axis.value === 'y') {
    return [boxSize.x, boxSize.z];
  }
  return [boxSize.x, boxSize.y];
});

const sectionCells = computed(() =>
  Array.from({ length: planeSize.value[1] }, (_, v) => Array.from({ length: planeSize.value[0] }, (__, u) => ({ u, v }))).flat(),
);

const sectionGridStyle = computed(() => ({
  gridTemplateColumns: `repeat(${planeSize.value[0]}, minmax(0, 1fr))`,
}));

const operationSummary = computed(() => {
  if (operationType.value === 'through_hole') {
    return `${axis.value} 方向 ${crossSectionSize[0]}×${crossSectionSize[1]} 贯穿孔`;
  }
  if (operationType.value === 'blind_hole') {
    return `${axis.value} 方向 ${crossSectionSize[0]}×${crossSectionSize[1]}×${depth.value} 非贯穿孔`;
  }
  return `从 (${removeStart.join(', ')}) 挖掉 ${removeSize.join('×')}`;
});

watch(
  () => props.open,
  (open) => {
    if (open) {
      step.value = 1;
      normalizeInputs();
    }
  },
);

watch([() => boxSize.x, () => boxSize.y, () => boxSize.z, axis, operationType], () => {
  normalizeInputs();
});

function clampInteger(value: number, min: number, max: number) {
  if (!Number.isFinite(value)) {
    return min;
  }
  return Math.min(max, Math.max(min, Math.floor(value)));
}

function selectBaseType(type: BaseType) {
  baseType.value = type;
  if (type === 'cube') {
    const size = clampInteger(boxSize.x, 1, 12);
    boxSize.x = size;
    boxSize.y = size;
    boxSize.z = size;
  }
  normalizeInputs();
}

function normalizeInputs() {
  boxSize.x = clampInteger(boxSize.x, 1, 12);
  boxSize.y = baseType.value === 'cube' ? boxSize.x : clampInteger(boxSize.y, 1, 12);
  boxSize.z = baseType.value === 'cube' ? boxSize.x : clampInteger(boxSize.z, 1, 12);

  crossSectionSize[0] = clampInteger(crossSectionSize[0], 1, planeSize.value[0]);
  crossSectionSize[1] = clampInteger(crossSectionSize[1], 1, planeSize.value[1]);
  crossSectionStart[0] = clampInteger(crossSectionStart[0], 0, planeSize.value[0] - crossSectionSize[0]);
  crossSectionStart[1] = clampInteger(crossSectionStart[1], 0, planeSize.value[1] - crossSectionSize[1]);
  depth.value = clampInteger(depth.value, 1, Math.max(1, axisLength.value - 1));

  removeStart[0] = clampInteger(removeStart[0], 0, boxSize.x - 1);
  removeStart[1] = clampInteger(removeStart[1], 0, boxSize.y - 1);
  removeStart[2] = clampInteger(removeStart[2], 0, boxSize.z - 1);
  removeSize[0] = clampInteger(removeSize[0], 1, boxSize.x - removeStart[0]);
  removeSize[1] = clampInteger(removeSize[1], 1, boxSize.y - removeStart[1]);
  removeSize[2] = clampInteger(removeSize[2], 1, boxSize.z - removeStart[2]);
}

function selectSectionStart(u: number, v: number) {
  crossSectionStart[0] = u;
  crossSectionStart[1] = v;
  normalizeInputs();
}

function isSectionCellSelected(u: number, v: number) {
  return (
    u >= crossSectionStart[0] &&
    u < crossSectionStart[0] + crossSectionSize[0] &&
    v >= crossSectionStart[1] &&
    v < crossSectionStart[1] + crossSectionSize[1]
  );
}

function goNext() {
  normalizeInputs();
  step.value = Math.min(4, step.value + 1);
}

function createOperation(): GeometryOperation {
  const id = `quick-build-${operationType.value}-${Date.now()}`;
  if (operationType.value === 'through_hole') {
    return {
      id,
      type: 'through_hole',
      label: '快速搭图贯穿孔',
      color: '#0ea5e9',
      enabled: true,
      params: {
        axis: axis.value,
        crossSectionSize: [crossSectionSize[0], crossSectionSize[1]],
        crossSectionStart: [crossSectionStart[0], crossSectionStart[1]],
      },
    };
  }

  if (operationType.value === 'blind_hole') {
    return {
      id,
      type: 'blind_hole',
      label: '快速搭图非贯穿孔',
      color: '#8b5cf6',
      enabled: true,
      params: {
        axis: axis.value,
        entryFace: entryFace.value,
        depth: depth.value,
        crossSectionSize: [crossSectionSize[0], crossSectionSize[1]],
        crossSectionStart: [crossSectionStart[0], crossSectionStart[1]],
      },
    };
  }

  return {
    id,
    type: 'remove_box',
    label: '快速搭图挖掉区域',
    color: '#ef4444',
    enabled: true,
    params: {
      start: [removeStart[0], removeStart[1], removeStart[2]],
      size: [removeSize[0], removeSize[1], removeSize[2]],
    },
  };
}

function emitModel() {
  normalizeInputs();
  emit('generate', {
    boxSize: { ...boxSize },
    operation: createOperation(),
  });
}
</script>

<style scoped>
.wizard-backdrop {
  position: fixed;
  inset: 0;
  z-index: 30;
  display: grid;
  place-items: center;
  padding: 20px;
  background: rgba(15, 23, 42, 0.36);
}

.wizard-panel {
  width: min(760px, 100%);
  max-height: min(720px, calc(100vh - 40px));
  display: grid;
  grid-template-rows: auto auto minmax(0, 1fr) auto;
  gap: 14px;
  overflow: hidden;
  padding: 18px;
  border-radius: 18px;
  background: var(--color-surface);
  box-shadow: 0 24px 80px rgba(15, 23, 42, 0.24);
}

.wizard-head,
.wizard-actions {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.wizard-head span {
  color: var(--color-primary-dark);
  font-size: 12px;
  font-weight: 900;
}

.wizard-head h2 {
  margin: 4px 0 0;
  color: var(--color-text);
  font-size: 20px;
  line-height: 1.25;
}

.step-tabs {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 8px;
}

button {
  min-height: 38px;
  padding: 0 13px;
  border-radius: 12px;
  color: var(--color-primary-dark);
  background: #e8f4fc;
  font-weight: 850;
}

button:disabled {
  cursor: not-allowed;
  opacity: 0.55;
}

.step-tabs button {
  padding: 0 8px;
  background: #f4f9fd;
  color: var(--color-muted);
  font-size: 12px;
}

.step-tabs button.active,
.choice-row button.active,
.operation-options button.active {
  background: #dff0fb;
  color: var(--color-primary-dark);
  box-shadow: inset 0 0 0 1px rgba(22, 119, 200, 0.28);
}

.step-panel {
  display: grid;
  gap: 14px;
  overflow: auto;
  padding: 0 2px 20px 0;
}

.choice-row,
.operation-options {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

.operation-options {
  grid-template-columns: repeat(3, minmax(0, 1fr));
}

.operation-options button {
  height: 96px;
  display: grid;
  align-content: center;
  gap: 7px;
  padding: 12px;
  text-align: left;
}

.operation-options strong {
  color: var(--color-text);
  font-size: 14px;
}

.operation-options span,
.grid-picker p,
.summary-panel p {
  margin: 0;
  color: var(--color-muted);
  font-size: 12px;
  line-height: 1.45;
}

.field-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
}

label {
  display: grid;
  gap: 6px;
  color: var(--color-muted);
  font-size: 12px;
  font-weight: 850;
}

input,
select {
  width: 100%;
  min-height: 38px;
  border: 1px solid var(--color-border);
  border-radius: 12px;
  padding: 0 10px;
  color: var(--color-text);
  background: white;
  font: inherit;
  font-weight: 800;
}

.grid-picker {
  display: grid;
  gap: 10px;
}

.grid-picker strong {
  color: var(--color-text);
}

.section-grid {
  display: grid;
  gap: 5px;
  width: min(360px, 100%);
}

.section-grid button {
  aspect-ratio: 1;
  min-height: 0;
  padding: 0;
  border-radius: 8px;
  background: white;
  color: var(--color-muted);
  box-shadow: inset 0 0 0 1px var(--color-border);
}

.section-grid button.selected {
  background: #7dd3fc;
  color: #075985;
  box-shadow: inset 0 0 0 1px rgba(3, 105, 161, 0.45);
}

.section-grid button.start {
  outline: 2px solid #f59e0b;
  outline-offset: 1px;
}

.section-grid span {
  font-size: 11px;
  font-weight: 900;
}

.summary-panel dl {
  display: grid;
  gap: 10px;
  margin: 0;
}

.summary-panel dl div {
  display: grid;
  gap: 4px;
  padding: 12px;
  border-radius: 12px;
  background: #f4f9fd;
}

.summary-panel dt {
  color: var(--color-muted);
  font-size: 12px;
  font-weight: 850;
}

.summary-panel dd {
  margin: 0;
  color: var(--color-text);
  font-weight: 900;
}

.ghost-button {
  background: #f4f9fd;
  color: var(--color-text);
}

.primary-button {
  color: white;
  background: var(--color-primary);
}

@media (max-width: 640px) {
  .wizard-backdrop {
    align-items: stretch;
    padding: 10px;
  }

  .wizard-panel {
    max-height: calc(100dvh - 20px);
    min-height: 0;
  }

  .step-panel {
    padding-bottom: max(120px, calc(env(safe-area-inset-bottom) + 88px));
  }

  .step-tabs,
  .field-grid,
  .choice-row,
  .operation-options {
    grid-template-columns: 1fr;
  }

  .wizard-head,
  .wizard-actions {
    align-items: stretch;
    flex-direction: column;
  }
}
</style>
