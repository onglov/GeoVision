import * as THREE from 'three';
import type { Voxel } from '../../types/geometry';
import type { FaceInfo } from '../../core/geometry/faceClassifier';
import { createCubeMaterial, createEdgeMaterial, createVoxelFaceMaterials, type FaceState } from './materials';

const cubeGeometry = new THREE.BoxGeometry(0.92, 0.92, 0.92);
const edgeGeometry = new THREE.EdgesGeometry(cubeGeometry);

const faceOrder = ['px', 'nx', 'py', 'ny', 'pz', 'nz'];

function faceInfoToState(faceInfo: FaceInfo | undefined, showSurfaceContribution: boolean): FaceState {
  if (!showSurfaceContribution || !faceInfo) {
    return 'normal';
  }

  if (faceInfo.counted) {
    return 'counted_surface';
  }

  if (faceInfo.reason === 'hidden_by_layer') {
    return 'slice_helper';
  }

  return 'normal';
}

export function createCubeMesh(
  voxel: Voxel,
  position: THREE.Vector3,
  faceInfos: FaceInfo[] = [],
  showSurfaceContribution = false,
) {
  const group = new THREE.Group();
  group.userData = { voxel };

  const faceStates = faceOrder.map((direction) =>
    faceInfoToState(
      faceInfos.find((faceInfo) => faceInfo.direction === direction),
      showSurfaceContribution,
    ),
  );
  const material = showSurfaceContribution ? createVoxelFaceMaterials(faceStates) : createCubeMaterial();
  const cube = new THREE.Mesh(cubeGeometry, material);
  cube.position.copy(position);
  cube.castShadow = true;
  cube.receiveShadow = true;

  const edges = new THREE.LineSegments(edgeGeometry, createEdgeMaterial());
  edges.position.copy(position);

  group.add(cube);
  group.add(edges);
  return group;
}
