<template>
  <section v-if="appMode === 'edit'" class="panel problem-panel">
    <h2 class="section-title">立体尺寸</h2>
    <div class="size-form">
      <label>
        长 x
        <input type="number" min="1" max="10" v-model.number="draftSize.x" />
      </label>
      <label>
        宽 y
        <input type="number" min="1" max="10" v-model.number="draftSize.y" />
      </label>
      <label>
        高 z
        <input type="number" min="1" max="10" v-model.number="draftSize.z" />
      </label>
    </div>
    <div class="button-row">
      <button @click="$emit('set-box-size', draftSize)">应用尺寸</button>
      <button @click="$emit('set-box-size', { x: 5, y: 5, z: 5 })">重置为 5×5×5</button>
    </div>
    <p class="hint">尺寸范围为 1 到 10，避免小方块太多导致页面卡顿。</p>
  </section>

  <section v-if="appMode === 'edit'" class="panel problem-panel">
    <h2 class="section-title">题目信息</h2>
    <label class="info-field">
      题目名称
      <input :value="title" @input="$emit('update-title', ($event.target as HTMLInputElement).value)" />
    </label>
    <label class="info-field">
      题目描述
      <textarea :value="description" @input="$emit('update-description', ($event.target as HTMLTextAreaElement).value)" />
    </label>
  </section>

  <section class="panel problem-panel">
    <h2 class="section-title">{{ appMode === 'learn' ? '今天学习这道题' : '题型模板' }}</h2>
    <label class="template-select">
      选择模板
      <select :value="selectedTemplateId" @change="$emit('load-template', ($event.target as HTMLSelectElement).value)">
        <option v-for="template in templates" :key="template.id" :value="template.id">{{ template.title }}</option>
      </select>
    </label>
    <h3>{{ title }}</h3>
    <p>{{ description }}</p>
    <p v-if="appMode === 'learn'" class="learn-tip">先观察立体图形，再点击底部“下一步”或“重点扫描”，看哪些面要算面积。</p>
    <div class="size-box">
      <span>长 {{ size.x }}</span>
      <span>宽 {{ size.y }}</span>
      <span>高 {{ size.z }}</span>
    </div>
    <div v-if="appMode === 'edit'" class="button-row storage-row">
      <button @click="$emit('save-problem')">保存当前模型</button>
      <button @click="$emit('load-saved-problem')">载入上次模型</button>
      <button @click="$emit('export-problem')">导出 JSON</button>
      <button @click="fileInput?.click()">导入 JSON</button>
      <button @click="$emit('clear-saved-problem')">清空保存</button>
    </div>

    <div v-if="ENABLE_BACKEND && appMode === 'edit'" class="backend-box">
      <div class="backend-head">
        <strong>后端题库</strong>
        <span v-if="currentBackendProblemId">当前 ID：{{ currentBackendProblemId }}</span>
        <span v-else>还未关联后端题目</span>
      </div>
      <div class="button-row backend-row">
        <button :disabled="backendLoading" @click="$emit('save-to-backend')">保存到后端</button>
        <button :disabled="backendLoading" @click="$emit('fetch-backend-problems')">从后端打开</button>
        <button :disabled="backendLoading || !currentBackendProblemId" @click="$emit('update-to-backend')">更新后端题目</button>
        <button :disabled="backendLoading || !currentBackendProblemId" class="danger-button" @click="confirmDeleteCurrentBackend">
          删除后端题目
        </button>
      </div>
      <div v-if="backendProblems.length" class="backend-list">
        <button
          v-for="problem in backendProblems"
          :key="problem.id"
          :class="{ selected: problem.id === currentBackendProblemId }"
          :disabled="backendLoading"
          @click="$emit('load-backend-problem', problem.id)"
        >
          <span>{{ problem.title }}</span>
          <small>ID {{ problem.id }} · 表面积 {{ problem.surfaceArea ?? '-' }}</small>
        </button>
      </div>
    </div>
    <input ref="fileInput" class="file-input" type="file" accept="application/json,.json" @change="handleImportFile" />
    <p v-if="storageMessage" class="storage-message">{{ storageMessage }}</p>
  </section>
</template>

<script setup lang="ts">
import { reactive, ref, watch } from 'vue';
import type { BackendProblem } from '../../api/problemApi';
import { ENABLE_BACKEND } from '../../config/appConfig';
import type { GeometryProblemTemplate } from '../../core/templates/problemTemplates';
import type { BoxSize } from '../../types/geometry';

const props = defineProps<{
  appMode: 'learn' | 'edit';
  title: string;
  description: string;
  size: BoxSize;
  templates: GeometryProblemTemplate[];
  selectedTemplateId: string;
  storageMessage: string;
  currentBackendProblemId: number | null;
  backendProblems: BackendProblem[];
  backendLoading: boolean;
}>();

const emit = defineEmits<{
  'set-box-size': [boxSize: BoxSize];
  'update-title': [title: string];
  'update-description': [description: string];
  'load-template': [templateId: string];
  'save-problem': [];
  'load-saved-problem': [];
  'clear-saved-problem': [];
  'export-problem': [];
  'import-problem': [file: File];
  'save-to-backend': [];
  'update-to-backend': [];
  'fetch-backend-problems': [];
  'load-backend-problem': [id: number];
  'delete-backend-problem': [id?: number];
}>();

const draftSize = reactive<BoxSize>({ ...props.size });
const fileInput = ref<HTMLInputElement>();

function handleImportFile(event: Event) {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  if (file) {
    emit('import-problem', file);
  }
  input.value = '';
}

function confirmDeleteCurrentBackend() {
  if (window.confirm('确定从后端删除当前题目吗？')) {
    emit('delete-backend-problem');
  }
}

watch(
  () => props.size,
  (size) => {
    draftSize.x = size.x;
    draftSize.y = size.y;
    draftSize.z = size.z;
  },
  { deep: true },
);
</script>

<style scoped>
.problem-panel {
  padding: 18px;
}

.size-form {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 8px;
  margin-top: 14px;
}

label {
  display: grid;
  gap: 6px;
  color: var(--color-muted);
  font-size: 12px;
  font-weight: 750;
}

input,
select,
textarea {
  width: 100%;
  border: 1px solid var(--color-border);
  border-radius: 11px;
  background: white;
  color: var(--color-text);
  padding: 0 9px;
  font-size: 13px;
  font-weight: 700;
}

input,
select {
  height: 34px;
}

textarea {
  min-height: 78px;
  padding: 9px;
  resize: vertical;
  line-height: 1.45;
}

.info-field {
  margin-top: 12px;
}

.button-row {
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

.hint,
.storage-message,
.learn-tip {
  margin: 10px 0 0;
  color: var(--color-muted);
  font-size: 13px;
  line-height: 1.55;
}

.learn-tip {
  padding: 10px 11px;
  border-radius: 12px;
  color: var(--color-primary-dark);
  background: #e8f4fc;
  font-weight: 800;
}

.template-select {
  margin-top: 14px;
}

h3 {
  margin: 14px 0 8px;
  font-size: 18px;
}

p {
  margin: 0;
  color: var(--color-muted);
  font-size: 14px;
  line-height: 1.65;
}

.size-box {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 8px;
  margin-top: 16px;
}

.size-box span {
  padding: 9px 8px;
  border-radius: 12px;
  background: #edf8ff;
  color: var(--color-primary-dark);
  text-align: center;
  font-size: 13px;
  font-weight: 750;
}

.storage-row button:last-child,
.danger-button {
  color: #b42318;
  background: #fff0ee;
}

button:disabled {
  cursor: not-allowed;
  opacity: 0.55;
}

.backend-box {
  margin-top: 14px;
  padding-top: 12px;
  border-top: 1px solid var(--color-border);
}

.backend-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  color: var(--color-text);
  font-size: 13px;
}

.backend-head span {
  color: var(--color-muted);
  font-size: 12px;
  font-weight: 750;
}

.backend-row {
  margin-top: 10px;
}

.backend-list {
  display: grid;
  gap: 8px;
  margin-top: 10px;
}

.backend-list button {
  height: auto;
  display: grid;
  justify-items: start;
  gap: 4px;
  padding: 9px 10px;
  border: 1px solid var(--color-border);
  border-radius: 12px;
  background: #f7fbff;
  color: var(--color-text);
  text-align: left;
}

.backend-list button.selected {
  border-color: var(--color-primary);
  background: #e8f4fc;
}

.backend-list small {
  color: var(--color-muted);
  font-size: 12px;
}

.file-input {
  display: none;
}

@media (max-width: 1199px) {
  .problem-panel {
    padding: 14px;
  }

  input,
  select {
    min-height: 40px;
  }

  button {
    min-height: 40px;
  }
}

@media (max-width: 767px) {
  .size-form,
  .size-box {
    grid-template-columns: 1fr;
  }

  .button-row {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .button-row button {
    width: 100%;
    height: auto;
    min-height: 42px;
    padding: 8px 10px;
  }

  .backend-head {
    align-items: flex-start;
    flex-direction: column;
  }

  h3,
  p,
  .backend-list span {
    overflow-wrap: anywhere;
  }
}
</style>
