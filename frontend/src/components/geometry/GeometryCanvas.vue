<template>
  <section ref="containerRef" class="geometry-canvas panel">
    <ViewToolbar
      :layer-enabled="layerEnabled"
      :explode-enabled="explodeEnabled"
      @toggle-layer="$emit('toggle-layer')"
      @toggle-explode="$emit('toggle-explode')"
      @set-camera-view="handleCameraView"
    />
    <div v-if="showSurfaceContribution" class="surface-legend">
      <div><i class="legend-counted"></i>黄色的面要算面积</div>
      <div><i class="legend-helper"></i>灰色的面只是切开后看到的，不算面积</div>
      <div><i class="legend-cube"></i>蓝色块是还存在的小方块</div>
    </div>
    <div class="canvas-caption">
      鼠标拖动旋转，滚轮缩放
    </div>
  </section>
</template>

<script setup lang="ts">
import * as THREE from 'three';
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { getExplodedPosition } from '../../core/geometry/explodeLayout';
import { classifyVoxelFaces } from '../../core/geometry/faceClassifier';
import { filterVoxelsByLayer } from '../../core/geometry/layerSlice';
import type { SurfaceScanStep } from '../../core/geometry/surfaceScanTrace';
import { createCubeMesh } from '../../renderer/three/createCubeMesh';
import { createHoleHighlight } from '../../renderer/three/createHoleHighlight';
import { createScene } from '../../renderer/three/createScene';
import { setCameraView, type CameraViewName } from '../../renderer/three/cameraControls';
import type { GridSize, Voxel } from '../../types/geometry';
import type { Axis, GeometryOperation } from '../../core/operations/operationTypes';
import { VoxelGrid } from '../../core/geometry/VoxelGrid';
import ViewToolbar from './ViewToolbar.vue';

const props = defineProps<{
  grid: VoxelGrid;
  voxels: Voxel[];
  size: GridSize;
  operations: GeometryOperation[];
  layerEnabled: boolean;
  layerAxis: Axis;
  activeLayer: number;
  explodeEnabled: boolean;
  explodeAmount: number;
  showSurfaceContribution: boolean;
  currentScanStep?: SurfaceScanStep;
  editingOperationId?: string | null;
}>();

defineEmits<{
  'toggle-layer': [];
  'toggle-explode': [];
}>();

const containerRef = ref<HTMLElement | null>(null);
let sceneApi: ReturnType<typeof createScene> | null = null;
let animationId = 0;
let voxelGroup: THREE.Group | null = null;
let highlightGroup: THREE.Group | null = null;
let scanHighlightGroup: THREE.Group | null = null;

const shownVoxels = computed(() => filterVoxelsByLayer(props.voxels, props.layerEnabled, props.activeLayer, props.layerAxis));

function isVoxelVisibleInCurrentView([x, y, z]: [number, number, number]) {
  if (!props.layerEnabled) {
    return true;
  }

  return props.layerAxis === 'x'
    ? x === props.activeLayer
    : props.layerAxis === 'y'
      ? y === props.activeLayer
      : z === props.activeLayer;
}

function getVoxelPosition([x, y, z]: [number, number, number]) {
  const amount = props.explodeEnabled ? props.explodeAmount : 0;
  return getExplodedPosition({ x, y, z, exists: true }, props.size, amount);
}

function createScanBox(position: THREE.Vector3, color: string, opacity: number) {
  const geometry = new THREE.BoxGeometry(1.06, 1.06, 1.06);
  const material = new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    opacity,
    depthWrite: false,
  });
  const box = new THREE.Mesh(geometry, material);
  box.position.copy(position);

  const edges = new THREE.LineSegments(
    new THREE.EdgesGeometry(geometry),
    new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.9 }),
  );
  edges.position.copy(position);

  const group = new THREE.Group();
  group.add(box, edges);
  return group;
}

function createScanFacePlane(step: SurfaceScanStep) {
  const base = getVoxelPosition(step.voxel);
  const plane = new THREE.Mesh(
    new THREE.PlaneGeometry(1.04, 1.04),
    new THREE.MeshBasicMaterial({
      color: step.counted ? '#fb923c' : '#94a3b8',
      transparent: true,
      opacity: step.counted ? 0.94 : 0.55,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  const offset = 0.535;

  if (step.direction === 'px' || step.direction === 'nx') {
    plane.rotation.y = Math.PI / 2;
    plane.position.set(base.x + (step.direction === 'px' ? offset : -offset), base.y, base.z);
  } else if (step.direction === 'py' || step.direction === 'ny') {
    plane.rotation.x = Math.PI / 2;
    plane.position.set(base.x, base.y + (step.direction === 'py' ? offset : -offset), base.z);
  } else {
    plane.position.set(base.x, base.y, base.z + (step.direction === 'pz' ? offset : -offset));
  }

  return plane;
}

function drawScanHighlight() {
  if (!sceneApi) {
    return;
  }

  if (scanHighlightGroup) {
    sceneApi.scene.remove(scanHighlightGroup);
  }

  scanHighlightGroup = new THREE.Group();
  const step = props.currentScanStep;
  if (!step) {
    sceneApi.scene.add(scanHighlightGroup);
    return;
  }

  const voxelPos = getVoxelPosition(step.voxel);
  scanHighlightGroup.add(createScanBox(new THREE.Vector3(voxelPos.x, voxelPos.y, voxelPos.z), '#fb923c', 0.16));
  scanHighlightGroup.add(createScanFacePlane(step));

  if (step.neighbor && props.grid.exists(step.neighbor[0], step.neighbor[1], step.neighbor[2])) {
    const neighborPos = getVoxelPosition(step.neighbor);
    scanHighlightGroup.add(createScanBox(new THREE.Vector3(neighborPos.x, neighborPos.y, neighborPos.z), '#64748b', 0.12));
  }

  sceneApi.scene.add(scanHighlightGroup);
}

function drawVoxels() {
  if (!sceneApi) {
    return;
  }

  if (voxelGroup) {
    sceneApi.scene.remove(voxelGroup);
  }
  if (highlightGroup) {
    sceneApi.scene.remove(highlightGroup);
  }
  if (scanHighlightGroup) {
    sceneApi.scene.remove(scanHighlightGroup);
  }

  voxelGroup = new THREE.Group();
  highlightGroup = new THREE.Group();

  const amount = props.explodeEnabled ? props.explodeAmount : 0;
  for (const voxel of shownVoxels.value) {
    const pos = getExplodedPosition(voxel, props.size, amount);
    const faceInfos = classifyVoxelFaces(props.grid, [voxel.x, voxel.y, voxel.z], isVoxelVisibleInCurrentView);
    voxelGroup.add(
      createCubeMesh(
        voxel,
        new THREE.Vector3(pos.x, pos.y, pos.z),
        faceInfos,
        props.showSurfaceContribution,
      ),
    );
  }

  for (const operation of props.operations.filter((item) => item.enabled)) {
    highlightGroup.add(createHoleHighlight(operation, props.size, 0.2));
  }

  const editingOperation = props.operations.find((operation) => operation.id === props.editingOperationId);
  if (editingOperation) {
    highlightGroup.add(createHoleHighlight(editingOperation, props.size, editingOperation.enabled ? 0.42 : 0.18));
  }
  highlightGroup.visible = true;

  sceneApi.scene.add(voxelGroup, highlightGroup);
  drawScanHighlight();
}

function animate() {
  if (!sceneApi) {
    return;
  }

  sceneApi.controls.update();
  sceneApi.renderer.render(sceneApi.scene, sceneApi.camera);
  animationId = window.requestAnimationFrame(animate);
}

function handleCameraView(viewName: CameraViewName) {
  if (!sceneApi) {
    return;
  }
  setCameraView(sceneApi.camera, sceneApi.controls, viewName);
}

function handleResize() {
  sceneApi?.resize();
}

watch(
  () => [
    props.grid,
    props.voxels,
    props.layerEnabled,
    props.layerAxis,
    props.activeLayer,
    props.explodeEnabled,
    props.explodeAmount,
    props.showSurfaceContribution,
    props.currentScanStep,
    props.editingOperationId,
  ],
  drawVoxels,
  { deep: true },
);

onMounted(() => {
  if (!containerRef.value) {
    return;
  }

  sceneApi = createScene(containerRef.value);
  drawVoxels();
  animate();
  window.addEventListener('resize', handleResize);
});

onBeforeUnmount(() => {
  window.cancelAnimationFrame(animationId);
  window.removeEventListener('resize', handleResize);
  sceneApi?.dispose();
});
</script>

<style scoped>
.geometry-canvas {
  position: relative;
  min-width: 0;
  min-height: 0;
  overflow: hidden;
  touch-action: none;
  background: radial-gradient(circle at 50% 35%, #ffffff 0, #f7fbff 42%, #eaf4fb 100%);
}

.geometry-canvas :deep(canvas) {
  display: block;
  width: 100%;
  height: 100%;
}

.canvas-caption {
  position: absolute;
  right: 16px;
  bottom: 16px;
  padding: 8px 12px;
  border: 1px solid var(--color-border);
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.82);
  color: var(--color-muted);
  font-size: 13px;
  font-weight: 700;
}

.surface-legend {
  position: absolute;
  left: 16px;
  bottom: 16px;
  display: grid;
  gap: 7px;
  max-width: 300px;
  padding: 10px 12px;
  border: 1px solid var(--color-border);
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.88);
  color: var(--color-text);
  box-shadow: 0 10px 24px rgba(21, 48, 68, 0.08);
  font-size: 12px;
  font-weight: 750;
  z-index: 2;
}

.surface-legend div {
  display: flex;
  align-items: center;
  gap: 8px;
}

.surface-legend i {
  width: 14px;
  height: 14px;
  flex: 0 0 auto;
  border-radius: 4px;
  border: 1px solid rgba(21, 48, 68, 0.12);
}

.legend-counted {
  background: #facc15;
}

.legend-helper {
  background: rgba(148, 163, 184, 0.42);
}

.legend-cube {
  background: #8fd3ff;
}

@media (min-width: 768px) and (max-width: 1199px) {
  .canvas-caption {
    right: 12px;
    bottom: 12px;
    font-size: 12px;
  }

  .surface-legend {
    left: 12px;
    bottom: 12px;
    max-width: 260px;
  }
}

@media (max-width: 767px) {
  .canvas-caption {
    right: 10px;
    bottom: 10px;
    padding: 7px 10px;
    font-size: 12px;
  }

  .surface-legend {
    left: 10px;
    right: 10px;
    bottom: 52px;
    max-width: none;
    font-size: 11px;
  }
}
</style>
