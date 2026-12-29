<template>
  <section class="panel learn-home">
    <div class="learn-head">
      <div>
        <h2 class="section-title">选择一道题开始学习</h2>
        <p>先选题，再观察立体图形，最后跟着步骤数表面积。</p>
      </div>
      <button v-if="ENABLE_BACKEND" :disabled="backendLoading" @click="$emit('fetch-backend-problems')">
        {{ backendLoading ? '读取中' : '刷新题库' }}
      </button>
    </div>

    <div class="current-card">
      <span>正在学习</span>
      <strong>{{ currentTitle }}</strong>
      <p>当前表面积：{{ currentSurfaceArea }}</p>
      <div class="current-actions">
        <button @click="startNextProblem">下一题</button>
        <button @click="toggleCurrentFavorite">{{ isCurrentFavorite ? '已收藏' : '收藏' }}</button>
        <button @click="toggleCurrentWrong">{{ isCurrentWrong ? '已加入错题' : '加入错题' }}</button>
      </div>
      <small v-if="nextMessage">{{ nextMessage }}</small>
    </div>

    <div v-if="recentProblems.length" class="recent-box">
      <span>最近学习</span>
      <div>
        <button v-for="item in recentProblems" :key="item.key" @click="startRecent(item)">
          {{ item.title }}
        </button>
      </div>
    </div>

    <div class="filter-tabs" aria-label="题目筛选">
      <button
        v-for="filter in filterOptions"
        :key="filter.value"
        :class="{ active: activeFilter === filter.value }"
        @click="activeFilter = filter.value"
      >
        {{ filter.label }}
      </button>
    </div>

    <p v-if="toastMessage" class="toast-message">{{ toastMessage }}</p>

    <div v-if="problemCards.length" class="problem-list">
      <article v-for="card in problemCards" :key="card.key" :class="{ active: card.key === currentProblemKey }">
        <div class="card-top">
          <span>{{ card.sourceLabel }}</span>
          <strong>{{ card.difficulty }}</strong>
        </div>
        <h3>{{ card.title }}</h3>
        <p>{{ card.description }}</p>
        <div class="tag-row">
          <span v-for="tag in card.tags" :key="tag">{{ tag }}</span>
        </div>
        <p v-if="card.note" class="wrong-note">没看懂：{{ card.note }}</p>
        <div class="card-bottom">
          <small>表面积 {{ card.surfaceArea ?? '学习后计算' }}</small>
          <div class="card-actions">
            <button @click="toggleFavorite(card)">{{ favoriteKeys.has(card.key) ? '已收藏' : '收藏' }}</button>
            <button @click="toggleWrong(card)">{{ wrongKeys.has(card.key) ? '已加入错题' : '加入错题' }}</button>
            <button class="primary-action" @click="startCard(card)">开始学习</button>
          </div>
        </div>
      </article>
    </div>
    <p v-else class="empty-tip">{{ emptyTip }}</p>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import type { BackendProblem } from '../../api/problemApi';
import { ENABLE_BACKEND } from '../../config/appConfig';
import { applyOperations } from '../../core/geometry/applyOperation';
import { calculateSurfaceArea } from '../../core/geometry/surfaceArea';
import { VoxelGrid } from '../../core/geometry/VoxelGrid';
import {
  addFavoriteProblem,
  addWrongProblem,
  createProblemKey,
  getFavoriteProblems,
  getWrongProblems,
  removeFavoriteProblem,
  removeWrongProblem,
  type LearnCollectionProblem,
  type LearnProblemSource,
} from '../../core/storage/learnCollectionStorage';
import type { GeometryProblemTemplate } from '../../core/templates/problemTemplates';
import { boxSizeToGridSize } from '../../types/geometry';

const RECENT_KEY = 'geovision_recent_learned_problems';

type LearnFilter = 'all' | 'favorite' | 'wrong' | 'recent';

interface LearnProblemCard {
  key: string;
  source: LearnProblemSource;
  id: string | number;
  title: string;
  description: string;
  tags: string[];
  difficulty: string;
  surfaceArea?: number;
  sourceLabel: string;
  note?: string;
}

interface RecentProblem {
  key: string;
  source: LearnProblemSource;
  id: string | number;
  title: string;
}

const props = defineProps<{
  templates: GeometryProblemTemplate[];
  backendProblems: BackendProblem[];
  backendLoading: boolean;
  selectedTemplateId: string;
  currentBackendProblemId: number | null;
  currentTitle: string;
  currentSurfaceArea: number;
}>();

const emit = defineEmits<{
  'start-template': [id: string];
  'start-backend': [id: number];
  'fetch-backend-problems': [];
}>();

const filterOptions: { value: LearnFilter; label: string }[] = [
  { value: 'all', label: '全部题目' },
  { value: 'favorite', label: '收藏题目' },
  { value: 'wrong', label: '错题本' },
  { value: 'recent', label: '最近学习' },
];

const activeFilter = ref<LearnFilter>('all');
const recentProblems = ref<RecentProblem[]>([]);
const favoriteProblems = ref<LearnCollectionProblem[]>([]);
const wrongProblems = ref<LearnCollectionProblem[]>([]);
const nextMessage = ref('');
const toastMessage = ref('');
let toastTimer = 0;

const currentProblemKey = computed(() =>
  props.currentBackendProblemId ? createProblemKey('backend', props.currentBackendProblemId) : createProblemKey('template', props.selectedTemplateId),
);

const favoriteKeys = computed(() => new Set(favoriteProblems.value.map((problem) => problem.key)));
const wrongKeys = computed(() => new Set(wrongProblems.value.map((problem) => problem.key)));

const allProblemCards = computed<LearnProblemCard[]>(() => [
  ...props.templates.map((template) => ({
    key: createProblemKey('template', template.id),
    source: 'template' as const,
    id: template.id,
    title: template.title,
    description: template.description,
    tags: template.tags ?? deriveTemplateTags(template),
    difficulty: template.difficulty ?? deriveTemplateDifficulty(template),
    surfaceArea: calculateTemplateSurfaceArea(template),
    sourceLabel: '内置题目',
  })),
  ...(ENABLE_BACKEND
    ? props.backendProblems.map((problem) => ({
        key: createProblemKey('backend', problem.id),
        source: 'backend' as const,
        id: problem.id,
        title: problem.title,
        description: problem.description || '从后端题库保存的题目。',
        tags: ['表面积', '我的题库'],
        difficulty: '练习',
        surfaceArea: problem.surfaceArea,
        sourceLabel: '后端题库',
      }))
    : []),
]);

const currentCard = computed(() => allProblemCards.value.find((card) => card.key === currentProblemKey.value));
const isCurrentFavorite = computed(() => favoriteKeys.value.has(currentProblemKey.value));
const isCurrentWrong = computed(() => wrongKeys.value.has(currentProblemKey.value));

const problemCards = computed(() => {
  if (activeFilter.value === 'favorite') {
    return favoriteProblems.value.filter(isEnabledSourceProblem).map(collectionToCard);
  }
  if (activeFilter.value === 'wrong') {
    return wrongProblems.value.filter(isEnabledSourceProblem).map(collectionToCard);
  }
  if (activeFilter.value === 'recent') {
    return recentProblems.value.filter(isEnabledSourceProblem).map(recentToCard);
  }
  return allProblemCards.value;
});

const emptyTip = computed(() => {
  if (activeFilter.value === 'favorite') {
    return '还没有收藏题目。';
  }
  if (activeFilter.value === 'wrong') {
    return '错题本里还没有题目。';
  }
  if (activeFilter.value === 'recent') {
    return '还没有最近学习记录。';
  }
  return '还没有可学习的题目。';
});

function deriveTemplateTags(template: GeometryProblemTemplate) {
  if (template.operations.some((operation) => operation.type === 'through_hole')) {
    return ['表面积', '贯穿孔'];
  }
  if (template.operations.some((operation) => operation.type === 'blind_hole')) {
    return ['表面积', '非贯穿孔'];
  }
  if (template.operations.some((operation) => operation.type === 'remove_box')) {
    return ['表面积', '切块'];
  }
  return ['自定义'];
}

function deriveTemplateDifficulty(template: GeometryProblemTemplate) {
  if (template.id === 'blank-cube-5') {
    return '练习';
  }
  if (template.operations.some((operation) => operation.type === 'blind_hole')) {
    return '较难';
  }
  if (template.operations.some((operation) => operation.type === 'remove_box')) {
    return '简单';
  }
  return '中等';
}

function calculateTemplateSurfaceArea(template: GeometryProblemTemplate) {
  const grid = new VoxelGrid(boxSizeToGridSize(template.boxSize));
  applyOperations(grid, template.boxSize, template.operations);
  return calculateSurfaceArea(grid).total;
}

function getSourceLabel(source: LearnProblemSource) {
  if (source === 'template') {
    return '内置题目';
  }
  if (source === 'backend') {
    return '后端题库';
  }
  return '本机题目';
}

function isEnabledSourceProblem(problem: { source: LearnProblemSource }) {
  return ENABLE_BACKEND || problem.source !== 'backend';
}

function loadRecentProblems() {
  try {
    const parsed = JSON.parse(localStorage.getItem(RECENT_KEY) || '[]');
    recentProblems.value = Array.isArray(parsed)
      ? parsed.filter(
          (item): item is RecentProblem =>
            item &&
            typeof item === 'object' &&
            typeof item.key === 'string' &&
            (item.source === 'template' || item.source === 'backend' || item.source === 'local') &&
            (typeof item.id === 'string' || typeof item.id === 'number') &&
            typeof item.title === 'string',
        )
      : [];
  } catch {
    recentProblems.value = [];
  }
}

function loadCollections() {
  favoriteProblems.value = getFavoriteProblems();
  wrongProblems.value = getWrongProblems();
}

function collectionToCard(problem: LearnCollectionProblem): LearnProblemCard {
  const liveCard = allProblemCards.value.find((card) => card.key === problem.key);
  if (liveCard) {
    return { ...liveCard, note: problem.note };
  }

  return {
    key: problem.key,
    source: problem.source,
    id: problem.id,
    title: problem.title,
    description: problem.description || '本机保存的学习记录。',
    tags: problem.tags,
    difficulty: problem.difficulty,
    surfaceArea: problem.surfaceArea,
    sourceLabel: getSourceLabel(problem.source),
    note: problem.note,
  };
}

function recentToCard(item: RecentProblem): LearnProblemCard {
  const liveCard = allProblemCards.value.find((card) => card.key === item.key);
  if (liveCard) {
    return liveCard;
  }

  return {
    key: item.key,
    source: item.source,
    id: item.id,
    title: item.title,
    description: '最近学习过的题目。',
    tags: ['最近学习'],
    difficulty: '练习',
    sourceLabel: getSourceLabel(item.source),
  };
}

function toCollectionProblem(card: LearnProblemCard, note?: string): LearnCollectionProblem {
  return {
    key: card.key,
    id: card.id,
    source: card.source,
    title: card.title,
    description: card.description,
    tags: card.tags,
    difficulty: card.difficulty,
    surfaceArea: card.surfaceArea,
    addedAt: new Date().toISOString(),
    note,
  };
}

function showToast(message: string) {
  toastMessage.value = message;
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    toastMessage.value = '';
  }, 1800);
}

function rememberProblem(card: LearnProblemCard) {
  const item: RecentProblem = {
    key: card.key,
    source: card.source,
    id: card.id,
    title: card.title,
  };
  recentProblems.value = [item, ...recentProblems.value.filter((recent) => recent.key !== item.key)].slice(0, 5);
  localStorage.setItem(RECENT_KEY, JSON.stringify(recentProblems.value));
}

function canStartCard(card: LearnProblemCard) {
  if (card.source === 'template') {
    return props.templates.some((template) => template.id === String(card.id));
  }
  if (card.source === 'backend') {
    return props.backendProblems.some((problem) => problem.id === Number(card.id));
  }
  return false;
}

function startCard(card: LearnProblemCard) {
  nextMessage.value = '';
  if (!canStartCard(card)) {
    showToast('题目不存在或已被删除');
    return;
  }

  rememberProblem(card);
  if (card.source === 'template') {
    emit('start-template', String(card.id));
    return;
  }
  emit('start-backend', Number(card.id));
}

function startRecent(item: RecentProblem) {
  startCard(recentToCard(item));
}

function startNextProblem() {
  const currentIndex = problemCards.value.findIndex((card) => card.key === currentProblemKey.value);
  if (currentIndex < 0 && problemCards.value.length > 0) {
    startCard(problemCards.value[0]);
    return;
  }
  const nextCard = problemCards.value[currentIndex + 1];
  if (!nextCard) {
    nextMessage.value = '已经是最后一题。';
    return;
  }
  startCard(nextCard);
}

function toggleFavorite(card: LearnProblemCard) {
  if (favoriteKeys.value.has(card.key)) {
    removeFavoriteProblem(card.key);
    loadCollections();
    showToast('已取消收藏');
    return;
  }

  addFavoriteProblem(toCollectionProblem(card));
  loadCollections();
  showToast('已收藏');
}

function toggleWrong(card: LearnProblemCard) {
  if (wrongKeys.value.has(card.key)) {
    removeWrongProblem(card.key);
    loadCollections();
    showToast('已从错题本移除');
    return;
  }

  addWrongProblem(toCollectionProblem(card, ''));
  loadCollections();
  showToast('已加入错题本');
}

function toggleCurrentFavorite() {
  if (currentCard.value) {
    toggleFavorite(currentCard.value);
  }
}

function toggleCurrentWrong() {
  if (currentCard.value) {
    toggleWrong(currentCard.value);
  }
}

onMounted(() => {
  loadRecentProblems();
  loadCollections();
});
</script>

<style scoped>
.learn-home {
  display: grid;
  gap: 14px;
  padding: 16px;
}

.learn-head {
  display: grid;
  gap: 12px;
}

.learn-head p,
.current-card p {
  margin: 6px 0 0;
  color: var(--color-muted);
  font-size: 13px;
  line-height: 1.5;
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

.current-card {
  display: grid;
  gap: 8px;
  padding: 13px;
  border-radius: 16px;
  background: #edf8ff;
  border: 1px solid rgba(22, 119, 200, 0.18);
}

.current-card span,
.recent-box span {
  color: var(--color-muted);
  font-size: 12px;
  font-weight: 850;
}

.current-card strong {
  color: var(--color-text);
  font-size: 17px;
  line-height: 1.25;
}

.current-card small {
  color: #b45309;
  font-size: 12px;
  font-weight: 800;
}

.current-actions,
.card-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.current-actions button,
.card-actions button {
  min-height: 34px;
  padding: 0 10px;
  font-size: 12px;
}

.recent-box {
  display: grid;
  gap: 8px;
}

.recent-box div {
  display: flex;
  gap: 7px;
  flex-wrap: wrap;
}

.recent-box button {
  min-height: 30px;
  padding: 0 10px;
  border-radius: 999px;
  background: #f4f9fd;
  color: var(--color-text);
  font-size: 12px;
}

.filter-tabs {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
}

.filter-tabs button {
  min-height: 34px;
  padding: 0 8px;
  background: #f4f9fd;
  color: var(--color-text);
  font-size: 12px;
}

.filter-tabs button.active {
  background: #dff0fb;
  color: var(--color-primary-dark);
  box-shadow: inset 0 0 0 1px rgba(22, 119, 200, 0.25);
}

.toast-message,
.empty-tip {
  margin: 0;
  padding: 10px 12px;
  border-radius: 12px;
  background: #fff7ed;
  color: #b45309;
  font-size: 12px;
  font-weight: 800;
  line-height: 1.4;
}

.empty-tip {
  background: #f4f9fd;
  color: var(--color-muted);
}

.problem-list {
  display: grid;
  gap: 12px;
}

article {
  display: grid;
  gap: 10px;
  padding: 13px;
  border-radius: 18px;
  background: var(--color-surface-soft);
  border: 1px solid var(--color-border);
}

article.active {
  border-color: var(--color-primary);
  box-shadow: 0 0 0 3px rgba(22, 119, 200, 0.1);
}

.card-top,
.card-bottom {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.card-bottom {
  align-items: flex-start;
  flex-wrap: wrap;
}

.card-top span,
.card-bottom small {
  color: var(--color-muted);
  font-size: 12px;
  font-weight: 800;
}

.card-top strong {
  padding: 4px 8px;
  border-radius: 999px;
  background: #fff7ed;
  color: #b45309;
  font-size: 12px;
}

h3 {
  margin: 0;
  color: var(--color-text);
  font-size: 16px;
  line-height: 1.25;
}

article p {
  margin: 0;
  color: var(--color-muted);
  font-size: 13px;
  line-height: 1.55;
}

.wrong-note {
  padding: 8px 10px;
  border-radius: 10px;
  background: #fff7ed;
  color: #92400e;
  font-weight: 750;
}

.tag-row {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.tag-row span {
  padding: 5px 8px;
  border-radius: 999px;
  background: white;
  color: var(--color-primary-dark);
  font-size: 12px;
  font-weight: 800;
}

.primary-action {
  color: white;
  background: var(--color-primary);
}

@media (min-width: 768px) and (max-width: 1199px) {
  .learn-home {
    gap: 12px;
    padding: 12px;
  }

  button {
    min-height: 40px;
  }

  .current-actions button,
  .card-actions button {
    min-height: 38px;
  }

  h3 {
    font-size: 15px;
  }

  article p {
    font-size: 12px;
  }
}

@media (max-width: 767px) {
  .learn-home {
    gap: 12px;
    padding: 12px;
  }

  .learn-head {
    grid-template-columns: 1fr;
  }

  button {
    min-height: 44px;
    padding: 0 12px;
  }

  .current-actions,
  .card-actions {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .current-actions button,
  .card-actions button,
  .recent-box button,
  .filter-tabs button {
    min-height: 42px;
    font-size: 13px;
  }

  .primary-action {
    grid-column: span 2;
  }

  .problem-list {
    gap: 10px;
  }

  article {
    min-width: 0;
    padding: 12px;
  }

  .card-top,
  .card-bottom {
    align-items: flex-start;
    flex-direction: column;
  }

  h3 {
    overflow-wrap: anywhere;
    font-size: 16px;
  }

  article p {
    overflow-wrap: anywhere;
    font-size: 13px;
  }
}
</style>
