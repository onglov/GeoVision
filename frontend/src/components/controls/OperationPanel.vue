<template>
  <section class="panel operation-panel">
    <div class="panel-head">
      <h2 class="section-title">几何操作</h2>
      <span>操作位置可调整</span>
    </div>

    <p class="hint">如果题目没有明确说明切挖位置，请根据题图在网格中调整操作位置。</p>

    <div class="add-row">
      <button @click="$emit('add-operation', 'through_hole')">添加贯穿孔</button>
      <button @click="$emit('add-operation', 'blind_hole')">添加非贯穿孔</button>
      <button @click="$emit('add-operation', 'remove_box')">添加切块</button>
    </div>

    <p v-if="operations.length === 0" class="empty-tip">当前还没有几何操作，可以先添加一个贯穿孔或切块。</p>

    <ul>
      <li
        v-for="(operation, index) in operations"
        :key="operation.id"
        :class="{ disabled: !operation.enabled, editing: editingOperationId === operation.id }"
      >
        <div class="operation-top">
          <i :style="{ background: operation.color }"></i>
          <div>
            <strong>{{ operation.label }}</strong>
            <p>{{ operationSummary(operation) }}</p>
          </div>
          <label class="enable-switch">
            <input type="checkbox" :checked="operation.enabled" @change="$emit('toggle-operation', operation.id)" />
            启用
          </label>
        </div>

        <div class="operation-actions">
          <button @click="toggleEditor(operation.id)">{{ editingOperationId === operation.id ? '收起编辑' : '编辑' }}</button>
          <button @click="$emit('duplicate-operation', operation.id)">复制</button>
          <button :disabled="index === 0" @click="$emit('move-up', operation.id)">上移</button>
          <button :disabled="index === operations.length - 1" @click="$emit('move-down', operation.id)">下移</button>
          <button class="danger" @click="confirmRemove(operation)">删除</button>
        </div>

        <div v-if="validation[operation.id]?.messages.length" class="validation">
          <p v-for="message in validation[operation.id].messages" :key="message">{{ message }}</p>
        </div>

        <OperationEditor
          v-if="editingOperationId === operation.id"
          :operation="operation"
          :box-size="boxSize"
          @changed="$emit('changed')"
        />
      </li>
    </ul>
  </section>
</template>

<script setup lang="ts">
import type { OperationValidationResult } from '../../core/operations/operationValidation';
import type { BoxSize } from '../../types/geometry';
import type { Axis, GeometryOperation, OperationType } from '../../core/operations/operationTypes';
import OperationEditor from './OperationEditor.vue';

const props = defineProps<{
  operations: GeometryOperation[];
  boxSize: BoxSize;
  validation: Record<string, OperationValidationResult>;
  editingOperationId: string | null;
}>();

const emit = defineEmits<{
  changed: [];
  'add-operation': [type: OperationType];
  'duplicate-operation': [id: string];
  'remove-operation': [id: string];
  'toggle-operation': [id: string];
  'move-up': [id: string];
  'move-down': [id: string];
  'set-editing-operation': [id: string];
  'clear-editing-operation': [];
}>();

const operationTypeName = {
  through_hole: '贯穿孔',
  blind_hole: '非贯穿孔',
  remove_box: '挖掉长方体',
};

const axisName: Record<Axis, string> = {
  x: '左右方向',
  y: '上下方向',
  z: '前后方向',
};

const faceName = {
  min: '从坐标小的一面挖入',
  max: '从坐标大的一面挖入',
};

function operationSummary(operation: GeometryOperation) {
  if (operation.type === 'through_hole') {
    const [a, b] = operation.params.crossSectionSize;
    const [s1, s2] = operation.params.crossSectionStart;
    return `类型：${operationTypeName[operation.type]} · 方向：${axisName[operation.params.axis]} · 截面：${a}×${b} · 位置：第 ${s1 + 1} 行，第 ${s2 + 1} 列`;
  }

  if (operation.type === 'blind_hole') {
    const [a, b] = operation.params.crossSectionSize;
    return `类型：${operationTypeName[operation.type]} · 方向：${axisName[operation.params.axis]} · ${faceName[operation.params.entryFace]} · 深度：${operation.params.depth} · 截面：${a}×${b}`;
  }

  return `类型：${operationTypeName[operation.type]} · 起点：[${operation.params.start.join(',')}] · 尺寸：[${operation.params.size.join(',')}]`;
}

function toggleEditor(id: string) {
  if (props.editingOperationId === id) {
    emit('clear-editing-operation');
    return;
  }

  emit('set-editing-operation', id);
}

function confirmRemove(operation: GeometryOperation) {
  if (window.confirm(`确定删除“${operation.label}”吗？`)) {
    emit('remove-operation', operation.id);
  }
}
</script>

<style scoped>
.operation-panel {
  padding: 18px;
}

.panel-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
}

.panel-head span {
  color: var(--color-primary-dark);
  font-size: 12px;
  font-weight: 800;
}

.hint,
.empty-tip {
  margin: 12px 0 0;
  color: var(--color-muted);
  font-size: 13px;
  line-height: 1.55;
}

.add-row,
.operation-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 12px;
}

button {
  height: 32px;
  padding: 0 11px;
  border-radius: 10px;
  background: #e8f4fc;
  color: var(--color-primary-dark);
  font-size: 13px;
  font-weight: 800;
}

button.danger {
  color: #b42318;
  background: #fff0ee;
}

ul {
  display: grid;
  gap: 12px;
  margin: 14px 0 0;
  padding: 0;
  list-style: none;
}

li {
  padding: 12px;
  border-radius: 14px;
  background: var(--color-surface-soft);
  border: 1px solid var(--color-border);
}

li.disabled {
  opacity: 0.62;
}

li.editing {
  border-color: var(--color-primary);
  box-shadow: 0 0 0 3px rgba(22, 119, 200, 0.12);
}

.operation-top {
  display: grid;
  grid-template-columns: 12px minmax(0, 1fr) auto;
  align-items: start;
  gap: 10px;
}

i {
  width: 12px;
  height: 12px;
  margin-top: 4px;
  border-radius: 50%;
  box-shadow: 0 0 0 5px rgba(22, 119, 200, 0.08);
}

strong {
  display: block;
  font-size: 14px;
}

p {
  margin: 5px 0 0;
  color: var(--color-muted);
  font-size: 12px;
  line-height: 1.45;
}

.enable-switch {
  display: flex;
  align-items: center;
  gap: 5px;
  color: var(--color-muted);
  font-size: 12px;
  font-weight: 800;
  white-space: nowrap;
}

.validation {
  margin-top: 10px;
  padding: 8px 10px;
  border-radius: 10px;
  background: #fff7ed;
  border: 1px solid #fed7aa;
}

.validation p {
  color: #9a3412;
}

@media (max-width: 1199px) {
  .operation-panel {
    padding: 14px;
  }

  button {
    min-height: 40px;
  }
}

@media (max-width: 767px) {
  .panel-head,
  .operation-top {
    align-items: flex-start;
  }

  .operation-top {
    grid-template-columns: 12px minmax(0, 1fr);
  }

  .enable-switch {
    grid-column: 2;
    min-height: 36px;
  }

  .add-row,
  .operation-actions {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .add-row button,
  .operation-actions button {
    width: 100%;
    height: auto;
    min-height: 42px;
    padding: 8px 10px;
  }

  p {
    overflow-wrap: anywhere;
  }
}
</style>
