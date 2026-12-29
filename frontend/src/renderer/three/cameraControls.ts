import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import type * as THREE from 'three';

export type CameraViewName = 'front' | 'back' | 'left' | 'right' | 'top' | 'bottom' | 'iso';

const cameraPositions: Record<CameraViewName, [number, number, number]> = {
  front: [0, 0, 12],
  back: [0, 0, -12],
  left: [-12, 0, 0],
  right: [12, 0, 0],
  top: [0, 12, 0.01],
  bottom: [0, -12, 0.01],
  iso: [7, 6, 9],
};

export function createCameraControls(camera: THREE.PerspectiveCamera, canvas: HTMLCanvasElement) {
  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.minDistance = 6;
  controls.maxDistance = 18;
  controls.target.set(0, 0, 0);
  return controls;
}

export function setCameraView(camera: THREE.PerspectiveCamera, controls: OrbitControls, viewName: CameraViewName) {
  const [x, y, z] = cameraPositions[viewName];
  camera.position.set(x, y, z);
  camera.up.set(0, 1, 0);

  if (viewName === 'top' || viewName === 'bottom') {
    camera.up.set(0, 0, viewName === 'top' ? -1 : 1);
  }

  controls.target.set(0, 0, 0);
  camera.lookAt(controls.target);
  camera.updateProjectionMatrix();
  controls.update();
}
