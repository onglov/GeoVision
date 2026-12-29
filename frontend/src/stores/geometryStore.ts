import { computed, markRaw, reactive } from 'vue';
import {
  createProblem,
  deleteProblem,
  getProblem,
  listProblems,
  updateProblem,
  type BackendProblem,
  type ProblemSaveDTO,
} from '../api/problemApi';
import { ENABLE_BACKEND } from '../config/appConfig';
import { applyOperations } from '../core/geometry/applyOperation';
import { calculateSurfaceArea } from '../core/geometry/surfaceArea';
import {
  generateSurfaceScanSteps,
  generateSurfaceScanSummary,
  type SurfaceScanMode,
  type SurfaceScanStep,
} from '../core/geometry/surfaceScanTrace';
import { VoxelGrid } from '../core/geometry/VoxelGrid';
import type { Axis, GeometryOperation, OperationType } from '../core/operations/operationTypes';
import {
  centerCrossSectionStart,
  normalizeBoxSize,
  normalizeOperation,
  validateOperation,
} from '../core/operations/operationValidation';
import {
  clearCurrentProblem,
  exportCurrentProblemAsJson,
  importProblemFromJson,
  loadCurrentProblem,
  parseGeometryProblemData,
  saveCurrentProblem as saveProblemToStorage,
  type GeometryProblemDraft,
} from '../core/storage/problemStorage';
import { createGeometryTrace } from '../core/trace/geometryTrace';
import { cloneTemplate, type GeometryProblemTemplate, problemTemplates } from '../core/templates/problemTemplates';
import { boxSizeToGridSize, type BoxSize } from '../types/geometry';

const colorPool = ['#f97316', '#0ea5e9', '#22c55e', '#8b5cf6', '#ef4444', '#14b8a6', '#f59e0b'];
const defaultTemplate = problemTemplates.find((template) => template.id === 'three-axis-through-holes') ?? problemTemplates[0];
const initialProblem = cloneTemplate(defaultTemplate);
const initialScanMode: SurfaceScanMode = 'counted_only';
const initialGrid = new VoxelGrid(boxSizeToGridSize(initialProblem.boxSize));
const initialApplyResult = applyOperations(initialGrid, initialProblem.boxSize, initialProblem.operations);

function createInitialScanSummary(grid: VoxelGrid) {
  return generateSurfaceScanSummary(grid, initialApplyResult.removedVoxels);
}

export const geometryState = reactive({
  appMode: 'learn' as 'learn' | 'edit',
  templates: markRaw(problemTemplates),
  selectedTemplateId: initialProblem.id,
  problem: initialProblem,
  grid: markRaw(initialGrid),
  applyResult: initialApplyResult,
  surfaceScanSteps: markRaw(generateSurfaceScanSteps(initialGrid, initialScanMode)),
  surfaceScanSummary: createInitialScanSummary(initialGrid),
  scanMode: initialScanMode as SurfaceScanMode,
  scanSpeed: 200,
  followScanLayer: true,
  scanFollowAxis: 'z' as Axis,
  currentScanIndex: 0,
  isScanningSurface: false,
  currentStep: 0,
  isPlaying: false,
  layerEnabled: false,
  layerAxis: 'y' as Axis,
  activeLayer: 2,
  explodeEnabled: false,
  explodeAmount: 0,
  surfaceContributionEnabled: false,
  editingOperationId: null as string | null,
  currentBackendProblemId: null as number | null,
  backendProblems: [] as BackendProblem[],
  backendLoading: false,
  storageMessage: '',
});

function makeProblemFromTemplate(template: GeometryProblemTemplate): GeometryProblemTemplate {
  const cloned = cloneTemplate(template);
  cloned.boxSize = normalizeBoxSize(cloned.boxSize);
  cloned.operations = cloned.operations.map((operation) => normalizeOperation(operation, cloned.boxSize));
  return cloned;
}

function normalizeCurrentOperations() {
  geometryState.problem.boxSize = normalizeBoxSize(geometryState.problem.boxSize);
  geometryState.problem.operations = geometryState.problem.operations.map((operation) =>
    normalizeOperation(operation, geometryState.problem.boxSize),
  );
}

function nextColor() {
  return colorPool[geometryState.problem.operations.length % colorPool.length];
}

function nextOperationId(type: OperationType) {
  return `${type}-${Date.now()}-${Math.random().toString(16).slice(2, 7)}`;
}

function createDefaultOperation(type: OperationType): GeometryOperation {
  const color = nextColor();

  if (type === 'through_hole') {
    const crossSectionSize: [number, number] = [1, 1];
    return {
      id: nextOperationId(type),
      type,
      label: '新的贯穿孔',
      color,
      enabled: true,
      params: {
        axis: 'z',
        crossSectionSize,
        crossSectionStart: centerCrossSectionStart(geometryState.problem.boxSize, 'z', crossSectionSize),
      },
    };
  }

  if (type === 'blind_hole') {
    const crossSectionSize: [number, number] = [1, 1];
    return {
      id: nextOperationId(type),
      type,
      label: '新的非贯穿孔',
      color,
      enabled: true,
      params: {
        axis: 'z',
        entryFace: 'min',
        depth: Math.min(2, geometryState.problem.boxSize.z),
        crossSectionSize,
        crossSectionStart: centerCrossSectionStart(geometryState.problem.boxSize, 'z', crossSectionSize),
      },
    };
  }

  return {
    id: nextOperationId(type),
    type,
    label: '切去一块',
    color,
    enabled: true,
    params: {
      start: [0, 0, 0],
      size: [1, 1, 1],
    },
  };
}

export function useGeometryStore() {
  const surfaceArea = computed(() => calculateSurfaceArea(geometryState.grid));
  const traceSteps = computed(() =>
    createGeometryTrace(geometryState.problem.boxSize, geometryState.problem.operations, geometryState.applyResult, surfaceArea.value.total),
  );
  const visibleVoxels = computed(() => geometryState.grid.presentVoxels());
  const gridSize = computed(() => boxSizeToGridSize(geometryState.problem.boxSize));
  const operationValidation = computed(() =>
    Object.fromEntries(
      geometryState.problem.operations.map((operation) => [
        operation.id,
        validateOperation(operation, geometryState.problem.boxSize),
      ]),
    ),
  );
  const currentScanStep = computed(() =>
    geometryState.isScanningSurface ? geometryState.surfaceScanSteps[geometryState.currentScanIndex] : undefined,
  );
  const scanComplete = computed(
    () =>
      geometryState.isScanningSurface &&
      (geometryState.scanMode === 'quick_summary' ||
        (geometryState.surfaceScanSteps.length > 0 && geometryState.currentScanIndex >= geometryState.surfaceScanSteps.length - 1)),
  );

  function setAppMode(mode: 'learn' | 'edit') {
    geometryState.appMode = mode;
    if (mode === 'learn') {
      geometryState.editingOperationId = null;
    }
  }

  function createBackendPayload(): ProblemSaveDTO {
    return {
      title: geometryState.problem.title || '未命名几何题',
      description: geometryState.problem.description,
      boxSize: geometryState.problem.boxSize,
      operations: geometryState.problem.operations,
      surfaceArea: surfaceArea.value.total,
      removedCount: surfaceArea.value.removedVoxelCount,
      remainingCount: surfaceArea.value.visibleVoxelCount,
      visibility: 'private',
    };
  }

  function getBackendErrorMessage(error: unknown) {
    return error instanceof Error ? error.message : '后端服务未连接，请确认 localhost:8080 是否启动。';
  }

  function syncFollowScanLayer(step?: SurfaceScanStep) {
    if (!geometryState.isScanningSurface || !geometryState.followScanLayer || !step) {
      return;
    }

    geometryState.layerAxis = geometryState.scanFollowAxis;
    geometryState.activeLayer =
      geometryState.scanFollowAxis === 'x'
        ? step.voxel[0]
        : geometryState.scanFollowAxis === 'y'
          ? step.voxel[1]
          : step.voxel[2];

    geometryState.layerEnabled = true;
    geometryState.surfaceContributionEnabled = true;
  }

  function rebuildScanData() {
    geometryState.surfaceScanSteps = markRaw(generateSurfaceScanSteps(geometryState.grid, geometryState.scanMode));
    geometryState.surfaceScanSummary = generateSurfaceScanSummary(geometryState.grid, geometryState.applyResult.removedVoxels);
    geometryState.currentScanIndex = 0;
  }

  function recomputeGeometry() {
    normalizeCurrentOperations();
    const nextGrid = new VoxelGrid(boxSizeToGridSize(geometryState.problem.boxSize));
    geometryState.applyResult = applyOperations(nextGrid, geometryState.problem.boxSize, geometryState.problem.operations);
    geometryState.grid = markRaw(nextGrid);
    rebuildScanData();
    geometryState.isScanningSurface = false;
    geometryState.currentStep = Math.min(geometryState.currentStep, Math.max(0, traceSteps.value.length - 1));
    geometryState.activeLayer = Math.min(geometryState.activeLayer, geometryState.problem.boxSize[geometryState.layerAxis] - 1);
  }

  function setBoxSize(boxSize: BoxSize) {
    geometryState.problem.boxSize = normalizeBoxSize(boxSize);
    recomputeGeometry();
  }

  function setProblemTitle(title: string) {
    geometryState.problem.title = title;
  }

  function setProblemDescription(description: string) {
    geometryState.problem.description = description;
  }

  function loadTemplate(templateId: string) {
    const template = geometryState.templates.find((item) => item.id === templateId);
    if (!template) {
      return;
    }

    geometryState.selectedTemplateId = templateId;
    geometryState.currentBackendProblemId = null;
    geometryState.problem = makeProblemFromTemplate(template);
    geometryState.layerAxis = 'y';
    geometryState.activeLayer = Math.floor(geometryState.problem.boxSize.y / 2);
    geometryState.currentStep = 0;
    recomputeGeometry();
  }

  function createBlankProblem() {
    loadTemplate('blank-cube-5');
  }

  function applyQuickBuildModel(boxSize: BoxSize, operation: GeometryOperation) {
    const normalizedBoxSize = normalizeBoxSize(boxSize);
    geometryState.selectedTemplateId = 'blank-cube-5';
    geometryState.currentBackendProblemId = null;
    geometryState.problem = {
      id: `quick-build-${Date.now()}`,
      title: '快速搭图模型',
      description: '根据快速建模向导生成的立体几何模型。',
      boxSize: normalizedBoxSize,
      operations: [normalizeOperation(operation, normalizedBoxSize)],
      tags: ['快速搭图'],
      difficulty: '练习',
    };
    geometryState.layerAxis = 'y';
    geometryState.activeLayer = Math.floor(geometryState.problem.boxSize.y / 2);
    geometryState.currentStep = 0;
    geometryState.editingOperationId = null;
    geometryState.appMode = 'learn';
    recomputeGeometry();
  }

  function addOperation(type: OperationType) {
    const operation = normalizeOperation(createDefaultOperation(type), geometryState.problem.boxSize);
    geometryState.problem.operations.push(operation);
    geometryState.editingOperationId = operation.id;
    recomputeGeometry();
  }

  function updateOperation(id: string, patch: Partial<GeometryOperation>) {
    const index = geometryState.problem.operations.findIndex((operation) => operation.id === id);
    if (index < 0) {
      return;
    }
    geometryState.problem.operations[index] = normalizeOperation(
      { ...geometryState.problem.operations[index], ...patch } as GeometryOperation,
      geometryState.problem.boxSize,
    );
    recomputeGeometry();
  }

  function removeOperation(id: string) {
    geometryState.problem.operations = geometryState.problem.operations.filter((operation) => operation.id !== id);
    if (geometryState.editingOperationId === id) {
      geometryState.editingOperationId = null;
    }
    recomputeGeometry();
  }

  function duplicateOperation(id: string) {
    const index = geometryState.problem.operations.findIndex((operation) => operation.id === id);
    if (index < 0) {
      return;
    }

    const copied = JSON.parse(JSON.stringify(geometryState.problem.operations[index])) as GeometryOperation;
    copied.id = nextOperationId(copied.type);
    copied.label = `${copied.label} 副本`;
    copied.color = nextColor();
    geometryState.problem.operations.splice(index + 1, 0, normalizeOperation(copied, geometryState.problem.boxSize));
    geometryState.editingOperationId = copied.id;
    recomputeGeometry();
  }

  function toggleOperation(id: string) {
    const operation = geometryState.problem.operations.find((item) => item.id === id);
    if (!operation) {
      return;
    }
    operation.enabled = !operation.enabled;
    recomputeGeometry();
  }

  function moveOperationUp(id: string) {
    const index = geometryState.problem.operations.findIndex((operation) => operation.id === id);
    if (index <= 0) {
      return;
    }
    const [operation] = geometryState.problem.operations.splice(index, 1);
    geometryState.problem.operations.splice(index - 1, 0, operation);
    recomputeGeometry();
  }

  function moveOperationDown(id: string) {
    const index = geometryState.problem.operations.findIndex((operation) => operation.id === id);
    if (index < 0 || index >= geometryState.problem.operations.length - 1) {
      return;
    }
    const [operation] = geometryState.problem.operations.splice(index, 1);
    geometryState.problem.operations.splice(index + 1, 0, operation);
    recomputeGeometry();
  }

  function setEditingOperation(id: string) {
    geometryState.editingOperationId = id;
  }

  function clearEditingOperation() {
    geometryState.editingOperationId = null;
  }

  function applyProblemDraft(problem: GeometryProblemDraft, id: string, fallbackDescription: string) {
    geometryState.problem = {
      id,
      title: problem.title,
      description: problem.description || fallbackDescription,
      boxSize: normalizeBoxSize(problem.boxSize),
      operations: problem.operations,
      tags: ['自定义'],
      difficulty: '练习',
    };
    geometryState.layerAxis = 'y';
    geometryState.activeLayer = Math.floor(geometryState.problem.boxSize.y / 2);
    geometryState.currentStep = 0;
    recomputeGeometry();
  }

  function saveProblem() {
    saveProblemToStorage({
      title: geometryState.problem.title,
      description: geometryState.problem.description,
      boxSize: geometryState.problem.boxSize,
      operations: geometryState.problem.operations,
    });
    geometryState.storageMessage = '当前模型已保存到这台电脑。';
  }

  function loadSavedProblem() {
    const stored = loadCurrentProblem();
    if (!stored) {
      geometryState.storageMessage = '还没有保存过模型。';
      return;
    }
    geometryState.selectedTemplateId = 'blank-cube-5';
    geometryState.currentBackendProblemId = null;
    applyProblemDraft(stored, 'custom-local', '从本机保存记录载入的题目。');
    geometryState.storageMessage = '已载入上次保存的模型，并重新计算表面积。';
  }

  function clearSavedProblem() {
    clearCurrentProblem();
    loadTemplate('blank-cube-5');
    geometryState.storageMessage = '本机保存已清空，已回到空白模型。';
  }

  function exportProblem() {
    exportCurrentProblemAsJson({
      title: geometryState.problem.title,
      description: geometryState.problem.description,
      boxSize: geometryState.problem.boxSize,
      operations: geometryState.problem.operations,
    });
    geometryState.storageMessage = '已导出 JSON 文件，可以带到另一台电脑继续编辑。';
  }

  async function importProblem(file: File) {
    try {
      const imported = await importProblemFromJson(file);
      geometryState.selectedTemplateId = 'blank-cube-5';
      geometryState.currentBackendProblemId = null;
      applyProblemDraft(imported, 'imported-json', '从 JSON 文件导入的题目。');
      geometryState.storageMessage = '已导入题目，并重新计算表面积和扫描步骤。';
    } catch (error) {
      geometryState.storageMessage = error instanceof Error ? `导入失败：${error.message}` : '导入失败：JSON 文件格式不正确。';
    }
  }

  async function fetchBackendProblems() {
    if (!ENABLE_BACKEND) {
      geometryState.backendProblems = [];
      geometryState.currentBackendProblemId = null;
      geometryState.backendLoading = false;
      return;
    }

    geometryState.backendLoading = true;
    try {
      geometryState.backendProblems = await listProblems();
      if (
        geometryState.currentBackendProblemId &&
        !geometryState.backendProblems.some((problem) => problem.id === geometryState.currentBackendProblemId)
      ) {
        geometryState.currentBackendProblemId = null;
      }
      geometryState.storageMessage = geometryState.backendProblems.length
        ? '已读取后端题目列表。'
        : '后端还没有保存题目。';
    } catch (error) {
      geometryState.storageMessage = getBackendErrorMessage(error);
    } finally {
      geometryState.backendLoading = false;
    }
  }

  async function saveToBackend() {
    if (!ENABLE_BACKEND) {
      geometryState.backendLoading = false;
      return;
    }

    geometryState.backendLoading = true;
    try {
      const id = await createProblem(createBackendPayload());
      geometryState.currentBackendProblemId = id;
      geometryState.storageMessage = '已保存到后端。';
      await fetchBackendProblems();
      geometryState.storageMessage = '已保存到后端。';
    } catch (error) {
      geometryState.storageMessage = getBackendErrorMessage(error);
    } finally {
      geometryState.backendLoading = false;
    }
  }

  async function updateToBackend() {
    if (!ENABLE_BACKEND) {
      geometryState.backendLoading = false;
      return;
    }

    if (!geometryState.currentBackendProblemId) {
      geometryState.storageMessage = '请先保存到后端，或从后端打开一个题目。';
      return;
    }

    geometryState.backendLoading = true;
    try {
      await updateProblem(geometryState.currentBackendProblemId, createBackendPayload());
      geometryState.storageMessage = '已更新后端题目。';
      await fetchBackendProblems();
      geometryState.storageMessage = '已更新后端题目。';
    } catch (error) {
      geometryState.storageMessage = getBackendErrorMessage(error);
    } finally {
      geometryState.backendLoading = false;
    }
  }

  async function loadBackendProblem(id: number) {
    if (!ENABLE_BACKEND) {
      geometryState.backendLoading = false;
      return;
    }

    geometryState.backendLoading = true;
    try {
      const problem = await getProblem(id);
      const parsed = parseGeometryProblemData({
        title: problem.title,
        description: problem.description,
        boxSize: problem.boxSize,
        operations: problem.operations,
      });
      geometryState.selectedTemplateId = 'blank-cube-5';
      geometryState.currentBackendProblemId = id;
      applyProblemDraft(parsed, `backend-${id}`, '从后端载入的题目。');
      geometryState.storageMessage = '题目已从后端载入。';
    } catch (error) {
      geometryState.storageMessage = getBackendErrorMessage(error);
    } finally {
      geometryState.backendLoading = false;
    }
  }

  async function deleteBackendProblem(id = geometryState.currentBackendProblemId) {
    if (!ENABLE_BACKEND) {
      geometryState.backendLoading = false;
      return;
    }

    if (!id) {
      geometryState.storageMessage = '请先从后端打开一个题目，或选择要删除的题目。';
      return;
    }

    geometryState.backendLoading = true;
    try {
      await deleteProblem(id);
      if (geometryState.currentBackendProblemId === id) {
        geometryState.currentBackendProblemId = null;
      }
      geometryState.backendProblems = geometryState.backendProblems.filter((problem) => problem.id !== id);
      geometryState.storageMessage = '后端题目已删除。';
    } catch (error) {
      geometryState.storageMessage = getBackendErrorMessage(error);
    } finally {
      geometryState.backendLoading = false;
    }
  }

  function setLayerEnabled(enabled: boolean) {
    geometryState.layerEnabled = enabled;
    if (enabled) {
      geometryState.surfaceContributionEnabled = true;
    }
  }

  function toggleLayer() {
    setLayerEnabled(!geometryState.layerEnabled);
  }

  function setLayerAxis(axis: Axis) {
    geometryState.layerAxis = axis;
    geometryState.activeLayer = Math.min(geometryState.activeLayer, geometryState.problem.boxSize[axis] - 1);
  }

  function setSurfaceContributionEnabled(enabled: boolean) {
    geometryState.surfaceContributionEnabled = enabled;
  }

  function setScanMode(mode: SurfaceScanMode) {
    geometryState.scanMode = mode;
    rebuildScanData();
    if (geometryState.isScanningSurface) {
      syncFollowScanLayer(geometryState.surfaceScanSteps[0]);
    }
  }

  function setScanSpeed(speed: number) {
    geometryState.scanSpeed = speed;
  }

  function setFollowScanLayer(enabled: boolean) {
    geometryState.followScanLayer = enabled;
    if (enabled) {
      syncFollowScanLayer(currentScanStep.value);
    }
  }

  function setScanFollowAxis(axis: Axis) {
    geometryState.scanFollowAxis = axis;
    if (geometryState.followScanLayer) {
      syncFollowScanLayer(currentScanStep.value);
    }
  }

  function nextStep() {
    geometryState.currentStep = Math.min(geometryState.currentStep + 1, traceSteps.value.length - 1);
  }

  function previousStep() {
    geometryState.currentStep = Math.max(geometryState.currentStep - 1, 0);
  }

  function startSurfaceScan() {
    geometryState.isScanningSurface = true;
    geometryState.currentScanIndex = 0;
    geometryState.surfaceContributionEnabled = true;
    geometryState.isPlaying = false;
    syncFollowScanLayer(geometryState.surfaceScanSteps[0]);
  }

  function nextScanStep() {
    if (geometryState.surfaceScanSteps.length === 0) {
      return;
    }
    geometryState.currentScanIndex = Math.min(geometryState.currentScanIndex + 1, geometryState.surfaceScanSteps.length - 1);
    syncFollowScanLayer(geometryState.surfaceScanSteps[geometryState.currentScanIndex]);
  }

  function previousScanStep() {
    if (geometryState.surfaceScanSteps.length === 0) {
      return;
    }
    geometryState.currentScanIndex = Math.max(geometryState.currentScanIndex - 1, 0);
    syncFollowScanLayer(geometryState.surfaceScanSteps[geometryState.currentScanIndex]);
  }

  function resetSurfaceScan() {
    geometryState.isScanningSurface = false;
    geometryState.currentScanIndex = 0;
    geometryState.isPlaying = false;
  }

  function reset() {
    geometryState.currentStep = 0;
    geometryState.isPlaying = false;
    geometryState.layerEnabled = false;
    geometryState.layerAxis = 'y';
    geometryState.activeLayer = Math.floor(geometryState.problem.boxSize.y / 2);
    geometryState.explodeEnabled = false;
    geometryState.explodeAmount = 0;
    geometryState.surfaceContributionEnabled = false;
    geometryState.isScanningSurface = false;
    geometryState.currentScanIndex = 0;
    loadTemplate(geometryState.selectedTemplateId === 'custom-local' ? 'blank-cube-5' : geometryState.selectedTemplateId);
  }

  return {
    state: geometryState,
    surfaceArea,
    traceSteps,
    visibleVoxels,
    gridSize,
    operationValidation,
    currentScanStep,
    scanComplete,
    setAppMode,
    recomputeGeometry,
    setBoxSize,
    setProblemTitle,
    setProblemDescription,
    loadTemplate,
    createBlankProblem,
    applyQuickBuildModel,
    addOperation,
    updateOperation,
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
    saveCurrentProblem: saveProblem,
    loadStoredProblem: loadSavedProblem,
    clearLocalProblem: clearSavedProblem,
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
  };
}
