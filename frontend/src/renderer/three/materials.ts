import * as THREE from 'three';

export type FaceState = 'normal' | 'counted_surface' | 'slice_helper' | 'hidden';

const normalMaterial = new THREE.MeshStandardMaterial({
  color: '#8fd3ff',
  roughness: 0.55,
  metalness: 0.05,
  transparent: true,
  opacity: 0.96,
});

const countedSurfaceMaterial = new THREE.MeshStandardMaterial({
  color: '#facc15',
  emissive: '#7c4a03',
  emissiveIntensity: 0.12,
  roughness: 0.5,
  metalness: 0,
  transparent: true,
  opacity: 0.98,
});

const sliceHelperMaterial = new THREE.MeshStandardMaterial({
  color: '#94a3b8',
  roughness: 0.75,
  metalness: 0,
  transparent: true,
  opacity: 0.38,
});

const hiddenFaceMaterial = new THREE.MeshStandardMaterial({
  color: '#8fd3ff',
  transparent: true,
  opacity: 0,
});

export function createCubeMaterial() {
  return normalMaterial;
}

export function getFaceMaterialByState(faceState: FaceState) {
  if (faceState === 'counted_surface') {
    return countedSurfaceMaterial;
  }

  if (faceState === 'slice_helper') {
    return sliceHelperMaterial;
  }

  if (faceState === 'hidden') {
    return hiddenFaceMaterial;
  }

  return normalMaterial;
}

export function createVoxelFaceMaterials(faceStates: FaceState[]) {
  return faceStates.map((faceState) => getFaceMaterialByState(faceState));
}

export function createEdgeMaterial() {
  return new THREE.LineBasicMaterial({
    color: '#2c6b91',
    transparent: true,
    opacity: 0.45,
  });
}

export function createHighlightMaterial(color: string, opacity = 0.24) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: 0.5,
    metalness: 0,
    transparent: true,
    opacity,
  });
}
