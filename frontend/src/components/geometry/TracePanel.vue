<template>
  <aside class="panel trace-panel">
    <div class="trace-head">
      <h2 class="section-title">{{ isScanningSurface ? scanTitle : '解题步骤' }}</h2>
      <span>{{ isScanningSurface ? scanProgress : `${currentStep + 1}/${steps.length}` }}</span>
    </div>
    <div v-if="appMode === 'learn'" class="learn-guide">
      <p><strong>黄色的面</strong>要算面积。</p>
      <p><strong>灰色的面</strong>只是切开后看到的，不算面积。</p>
      <p>点击“下一步”，看看这个面为什么要算。</p>
    </div>
    <section v-if="isScanningSurface && scanMode === 'quick_summary'" class="scan-card">
      <p class="mode-note">快速统计会直接给出结果，不逐面播放。</p>
      <div class="summary-grid">
        <div><span>剩余小方块</span><strong>{{ scanSummary.remainingVoxels }}</strong></div>
        <div><span>实际挖掉</span><strong>{{ scanSummary.removedVoxels }}</strong></div>
        <div><span>检查总面数</span><strong>{{ scanSummary.totalFacesChecked }}</strong></div>
        <div><span>计入表面积</span><strong>{{ scanSummary.countedFaces }}</strong></div>
        <div><span>不计入面积</span><strong>{{ scanSummary.uncountedFaces }}</strong></div>
        <div><span>最终表面积</span><strong class="counted">{{ scanSummary.surfaceArea }}</strong></div>
      </div>
    </section>
    <section v-else-if="isScanningSurface && currentScanStep" class="scan-card">
      <p class="mode-note">{{ modeNote }}</p>
      <p v-if="followScanLayer" class="follow-note">已开启扫描跟随：当前只显示正在检查的那一层。</p>
      <div class="scan-line">
        <span>当前检查</span>
        <strong>小方块 [{{ currentScanStep.voxel.join(', ') }}] 的{{ directionText }}</strong>
      </div>
      <div class="scan-line">
        <span>判断</span>
        <p>{{ currentScanStep.message }}</p>
      </div>
      <div class="scan-result">
        <div>
          <span>本步</span>
          <strong :class="{ counted: currentScanStep.counted }">+{{ currentScanStep.delta }}</strong>
        </div>
        <div>
          <span>当前累计</span>
          <strong>{{ currentScanStep.total }}</strong>
        </div>
      </div>
      <p v-if="scanComplete" class="scan-complete">扫描完成，最终表面积为 {{ currentScanStep.total }}。</p>
    </section>
    <ol>
      <li v-for="(step, index) in steps" :key="step.id" :class="{ active: index === currentStep, done: index < currentStep }">
        <strong>{{ step.title }}</strong>
        <p>{{ step.description }}</p>
        <small>{{ step.detail }}</small>
      </li>
    </ol>
  </aside>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import {
  directionLabel,
  type SurfaceScanMode,
  type SurfaceScanStep,
  type SurfaceScanSummary,
} from '../../core/geometry/surfaceScanTrace';
import type { TraceStep } from '../../core/trace/traceTypes';

const props = defineProps<{
  appMode: 'learn' | 'edit';
  steps: TraceStep[];
  currentStep: number;
  isScanningSurface: boolean;
  scanMode: SurfaceScanMode;
  scanSummary: SurfaceScanSummary;
  currentScanStep?: SurfaceScanStep;
  scanIndex: number;
  scanTotal: number;
  scanComplete: boolean;
  followScanLayer: boolean;
}>();

const directionText = computed(() => (props.currentScanStep ? directionLabel(props.currentScanStep.direction) : '这个面'));
const scanTitle = computed(() => {
  if (props.scanMode === 'quick_summary') {
    return '快速统计';
  }
  if (props.scanMode === 'counted_only') {
    return '重点扫描';
  }
  return '精讲扫描';
});
const scanProgress = computed(() => {
  if (props.scanMode === 'quick_summary') {
    return '完成';
  }
  return `${props.scanIndex + 1}/${props.scanTotal}`;
});
const modeNote = computed(() => {
  if (props.scanMode === 'counted_only') {
    return '这里只展示真正要算面积的面，所以每一步都是 +1。';
  }
  return '这个模式会检查每个小方块的六个面，包括不计入面积的面，所以步骤较多。';
});
</script>

<style scoped>
.trace-panel {
  height: 100%;
  min-height: 0;
  padding: 18px;
  overflow: auto;
}

.trace-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
}

.trace-head span {
  color: var(--color-primary);
  font-size: 13px;
  font-weight: 800;
}

.learn-guide {
  display: grid;
  gap: 7px;
  margin-bottom: 12px;
  padding: 12px;
  border-radius: 16px;
  background: #fff8db;
  border: 1px solid #fde68a;
}

.learn-guide p {
  margin: 0;
  color: #5f4b06;
  font-size: 13px;
  line-height: 1.45;
  font-weight: 750;
}

.learn-guide strong {
  display: inline;
  margin: 0;
  font-size: inherit;
}

ol {
  display: grid;
  gap: 10px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.scan-card {
  display: grid;
  gap: 12px;
  margin-bottom: 14px;
  padding: 14px;
  border-radius: 16px;
  border: 1px solid rgba(22, 119, 200, 0.25);
  background: #edf8ff;
}

.scan-line {
  display: grid;
  gap: 5px;
}

.mode-note,
.follow-note {
  margin: 0;
  padding: 9px 10px;
  border-radius: 12px;
  background: white;
  color: var(--color-muted);
  font-size: 13px;
  line-height: 1.5;
}

.follow-note {
  color: var(--color-primary-dark);
  background: #e8f4fc;
  font-weight: 800;
}

.summary-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

.summary-grid div {
  padding: 10px;
  border-radius: 12px;
  background: white;
}

.summary-grid span {
  display: block;
  color: var(--color-muted);
  font-size: 12px;
  font-weight: 800;
}

.summary-grid strong {
  margin-top: 4px;
  color: var(--color-text);
  font-size: 24px;
  line-height: 1;
}

.scan-line span,
.scan-result span {
  color: var(--color-muted);
  font-size: 12px;
  font-weight: 800;
}

.scan-line strong {
  font-size: 15px;
}

.scan-line p {
  margin: 0;
}

.scan-result {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

.scan-result div {
  padding: 10px;
  border-radius: 12px;
  background: white;
}

.scan-result strong {
  margin-top: 4px;
  color: #64748b;
  font-size: 26px;
  line-height: 1;
}

.scan-result strong.counted {
  color: #ca8a04;
}

.scan-complete {
  margin: 0;
  padding: 10px;
  border-radius: 12px;
  background: #f0fbf6;
  color: #087047;
  font-weight: 800;
}

li {
  padding: 12px;
  border: 1px solid var(--color-border);
  border-radius: 14px;
  background: var(--color-surface-soft);
}

li.active {
  border-color: rgba(22, 119, 200, 0.42);
  background: #eaf6ff;
}

li.done {
  background: #f0fbf6;
  border-color: rgba(22, 163, 107, 0.25);
}

strong {
  display: block;
  margin-bottom: 6px;
  font-size: 14px;
}

p {
  margin: 0 0 6px;
  color: var(--color-text);
  font-size: 13px;
  line-height: 1.55;
}

small {
  color: var(--color-muted);
  line-height: 1.45;
}

@media (min-width: 768px) and (max-width: 1199px) {
  .trace-panel {
    padding: 14px;
  }

  .learn-guide p,
  p,
  small {
    font-size: 13px;
    line-height: 1.6;
  }

  li {
    padding: 11px;
  }
}

@media (max-width: 767px) {
  .trace-panel {
    height: auto;
    min-height: 0;
    padding: 14px;
    overflow: visible;
  }

  .trace-head {
    margin-bottom: 10px;
  }

  .learn-guide p,
  p,
  small {
    font-size: 14px;
    line-height: 1.65;
  }

  .summary-grid,
  .scan-result {
    grid-template-columns: 1fr;
  }
}
</style>
