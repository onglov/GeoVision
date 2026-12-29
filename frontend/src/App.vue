<template>
  <AppLayout :title="state.problem.title" :app-mode="state.appMode" @update:app-mode="setAppMode">
    <div class="workspace" :class="`workspace-${state.appMode}`">
      <aside class="left-rail">
        <button class="quick-build-entry" type="button" @click="quickBuildOpen = true">快速搭图</button>
        <LearnHome
          v-if="state.appMode === 'learn'"
          :templates="state.templates"
          :backend-problems="state.backendProblems"
          :backend-loading="state.backendLoading"
          :selected-template-id="state.selectedTemplateId"
          :current-backend-problem-id="state.currentBackendProblemId"
          :current-title="state.problem.title"
          :current-surface-area="surfaceArea.total"
          @start-template="startTemplateLearning"
          @start-backend="startBackendLearning"
          @fetch-backend-problems="fetchBackendProblems"
        />
        <ProblemInputPanel
          v-else
          :app-mode="state.appMode"
          :title="state.problem.title"
          :description="state.problem.description"
          :size="state.problem.boxSize"
          :templates="state.templates"
          :selected-template-id="state.selectedTemplateId"
          :storage-message="state.storageMessage"
          :current-backend-problem-id="state.currentBackendProblemId"
          :backend-problems="state.backendProblems"
          :backend-loading="state.backendLoading"
          @set-box-size="setBoxSize"
          @update-title="setProblemTitle"
          @update-description="setProblemDescription"
          @load-template="loadTemplate"
          @save-problem="saveProblem"
          @load-saved-problem="loadSavedProblem"
          @clear-saved-problem="clearSavedProblem"
          @export-problem="exportProblem"
          @import-problem="importProblem"
          @save-to-backend="saveToBackend"
          @update-to-backend="updateToBackend"
          @fetch-backend-problems="fetchBackendProblems"
          @load-backend-problem="loadBackendProblem"
          @delete-backend-problem="deleteBackendProblem"
        />
        <OperationPanel
          v-if="state.appMode === 'edit'"
          :operations="state.problem.operations"
          :box-size="state.problem.boxSize"
          :validation="operationValidation"
          :editing-operation-id="state.editingOperationId"
          @changed="recomputeGeometry"
          @add-operation="addOperation"
          @duplicate-operation="duplicateOperation"
          @remove-operation="removeOperation"
          @toggle-operation="toggleOperation"
          @move-up="moveOperationUp"
          @move-down="moveOperationDown"
          @set-editing-operation="setEditingOperation"
          @clear-editing-operation="clearEditingOperation"
        />
        <LayerPanel
          :enabled="state.layerEnabled"
          :axis="state.layerAxis"
          :layer="state.activeLayer"
          :max-layer="maxLayer"
          @update:enabled="setLayerEnabled"
          @update:axis="setLayerAxis"
          @update:layer="state.activeLayer = $event"
        />
        <SurfaceResultCard
          :total="surfaceArea.total"
          :visible-voxel-count="surfaceArea.visibleVoxelCount"
          :removed-voxel-count="surfaceArea.removedVoxelCount"
        />
      </aside>

      <GeometryCanvas
        :grid="state.grid"
        :voxels="visibleVoxels"
        :size="gridSize"
        :operations="state.problem.operations"
        :layer-enabled="state.layerEnabled"
        :layer-axis="state.layerAxis"
        :active-layer="state.activeLayer"
        :explode-enabled="state.explodeEnabled"
        :explode-amount="state.explodeAmount"
        :show-surface-contribution="state.surfaceContributionEnabled"
        :current-scan-step="currentScanStep"
        :editing-operation-id="state.editingOperationId"
        @toggle-layer="toggleLayer"
        @toggle-explode="state.explodeEnabled = !state.explodeEnabled"
      />

      <TracePanel
        :app-mode="state.appMode"
        :steps="traceSteps"
        :current-step="state.currentStep"
        :is-scanning-surface="state.isScanningSurface"
        :scan-mode="state.scanMode"
        :scan-summary="state.surfaceScanSummary"
        :current-scan-step="currentScanStep"
        :scan-index="state.currentScanIndex"
        :scan-total="state.surfaceScanSteps.length"
        :scan-complete="scanComplete"
        :follow-scan-layer="state.followScanLayer"
      />
    </div>
  </AppLayout>

  <PlaybackControls
    :app-mode="state.appMode"
    :is-playing="state.isPlaying"
    :layer-enabled="state.layerEnabled"
    :explode-enabled="state.explodeEnabled"
    :explode-amount="state.explodeAmount"
    :surface-contribution-enabled="state.surfaceContributionEnabled"
    :is-scanning-surface="state.isScanningSurface"
    :scan-mode="state.scanMode"
    :scan-speed="state.scanSpeed"
    :follow-scan-layer="state.followScanLayer"
    :scan-follow-axis="state.scanFollowAxis"
    @previous="state.isScanningSurface ? previousScanStep() : previousStep()"
    @next="state.isScanningSurface ? nextScanStep() : nextStep()"
    @reset="reset"
    @select-scan-mode="selectScanMode"
    @reset-surface-scan="resetSurfaceScan"
    @toggle-play="state.isPlaying = !state.isPlaying"
    @toggle-layer="toggleLayer"
    @toggle-explode="state.explodeEnabled = !state.explodeEnabled"
    @update:explode-amount="state.explodeAmount = $event"
    @update:surface-contribution-enabled="setSurfaceContributionEnabled"
    @update:scan-speed="setScanSpeed"
    @update:follow-scan-layer="setFollowScanLayer"
    @update:scan-follow-axis="setScanFollowAxis"
  />

  <QuickBuildWizard
    :open="quickBuildOpen"
    @close="quickBuildOpen = false"
    @generate="generateQuickBuildModel"
  />
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue';
import QuickBuildWizard from './components/builder/QuickBuildWizard.vue';
import OperationPanel from './components/controls/OperationPanel.vue';
import PlaybackControls from './components/controls/PlaybackControls.vue';
import ProblemInputPanel from './components/controls/ProblemInputPanel.vue';
import GeometryCanvas from './components/geometry/GeometryCanvas.vue';
import LayerPanel from './components/geometry/LayerPanel.vue';
import SurfaceResultCard from './components/geometry/SurfaceResultCard.vue';
import TracePanel from './components/geometry/TracePanel.vue';
import LearnHome from './components/learn/LearnHome.vue';
import AppLayout from './components/layout/AppLayout.vue';
import type { SurfaceScanMode } from './core/geometry/surfaceScanTrace';
import type { GeometryOperation } from './core/operations/operationTypes';
import { useGeometryStore } from './stores/geometryStore';
import type { BoxSize } from './types/geometry';

const {
  state,
  surfaceArea,
  traceSteps,
  visibleVoxels,
  gridSize,
  currentScanStep,
  scanComplete,
  operationValidation,
  setAppMode,
  recomputeGeometry,
  setBoxSize,
  setProblemTitle,
  setProblemDescription,
  loadTemplate,
  applyQuickBuildModel,
  addOperation,
  duplicateOperation,
  removeOperation,
  toggleOperation,
  moveOperationUp,
  moveOperationDown,
  setEditingOperation,
  clearEditingOperation,
  saveProblem,
  loadSavedProblem,
  clearSavedProblem,
  exportProblem,
  importProblem,
  saveToBackend,
  updateToBackend,
  loadBackendProblem,
  deleteBackendProblem,
  fetchBackendProblems,
  setLayerEnabled,
  toggleLayer,
  setLayerAxis,
  setSurfaceContributionEnabled,
  setScanMode,
  setScanSpeed,
  setFollowScanLayer,
  setScanFollowAxis,
  nextStep,
  previousStep,
  startSurfaceScan,
  nextScanStep,
  previousScanStep,
  resetSurfaceScan,
  reset,
} = useGeometryStore();

let playTimer = 0;
const quickBuildOpen = ref(false);

const maxLayer = computed(() => state.problem.boxSize[state.layerAxis] - 1);

function selectScanMode(mode: SurfaceScanMode) {
  setScanMode(mode);
  startSurfaceScan();
}

function startTemplateLearning(id: string) {
  setAppMode('learn');
  loadTemplate(id);
  resetSurfaceScan();
}

async function startBackendLearning(id: number) {
  setAppMode('learn');
  await loadBackendProblem(id);
  resetSurfaceScan();
}

function generateQuickBuildModel(payload: { boxSize: BoxSize; operation: GeometryOperation }) {
  applyQuickBuildModel(payload.boxSize, payload.operation);
  resetSurfaceScan();
  quickBuildOpen.value = false;
}

watch(
  () => [state.isPlaying, state.scanSpeed, state.isScanningSurface] as const,
  ([isPlaying]) => {
    window.clearInterval(playTimer);
    if (isPlaying) {
      playTimer = window.setInterval(() => {
        if (state.isScanningSurface) {
          if (state.currentScanIndex >= state.surfaceScanSteps.length - 1) {
            state.isPlaying = false;
            return;
          }
          nextScanStep();
          return;
        }

        if (state.currentStep >= traceSteps.value.length - 1) {
          state.isPlaying = false;
          return;
        }
        nextStep();
      }, state.isScanningSurface ? state.scanSpeed : 1200);
    }
  },
);

onBeforeUnmount(() => {
  window.clearInterval(playTimer);
});
</script>

<style scoped>
.workspace {
  height: 100%;
  display: grid;
  grid-template-columns: minmax(220px, 260px) minmax(520px, 1fr) minmax(260px, 310px);
  gap: 16px;
}

.workspace-learn {
  grid-template-columns: minmax(190px, 230px) minmax(640px, 1fr) minmax(300px, 340px);
  gap: 14px;
}

.left-rail {
  display: grid;
  align-content: start;
  gap: 14px;
  min-width: 0;
  overflow: auto;
  padding-right: 2px;
}

.quick-build-entry {
  min-height: 42px;
  border-radius: 14px;
  color: white;
  background: var(--color-primary);
  font-weight: 900;
  box-shadow: 0 10px 24px rgba(22, 119, 200, 0.18);
}

@media (min-width: 1200px) {
  .workspace > .geometry-canvas {
    min-height: 0;
  }
}

@media (min-width: 768px) and (max-width: 1199px) {
  .workspace {
    height: calc(100dvh - var(--header-height) - 28px);
    min-height: 560px;
    grid-template-columns: minmax(170px, 220px) minmax(330px, 1fr) minmax(230px, 280px);
    gap: 10px;
    overflow: hidden;
  }

  .workspace-learn {
    grid-template-columns: minmax(150px, 190px) minmax(360px, 1fr) minmax(230px, 280px);
    gap: 10px;
  }

  .workspace-edit {
    grid-template-columns: minmax(220px, 280px) minmax(360px, 1fr);
  }

  .workspace-edit > :last-child {
    grid-column: 1 / -1;
    min-height: 360px;
  }

  .workspace > .geometry-canvas {
    min-height: 0;
  }

  .left-rail {
    gap: 10px;
    padding-right: 0;
  }
}

@media (max-width: 767px) {
  .workspace {
    height: auto;
    grid-template-columns: 1fr;
    grid-template-rows: minmax(430px, 58dvh) auto auto;
    gap: 10px;
    overflow: visible;
  }

  .workspace > .geometry-canvas {
    order: 1;
    min-height: 430px;
  }

  .left-rail {
    order: 2;
    grid-template-columns: 1fr;
    overflow: visible;
  }

  .workspace > :last-child {
    order: 3;
    display: block;
    min-height: 420px;
  }

  .quick-build-entry {
    min-height: 46px;
  }
}
</style>
