import * as THREE from 'three';
import { createCameraControls } from './cameraControls';

export function createScene(container: HTMLElement) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#f7fbff');

  const camera = new THREE.PerspectiveCamera(45, container.clientWidth / container.clientHeight, 0.1, 100);
  camera.position.set(7, 6, 9);

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(container.clientWidth, container.clientHeight);
  renderer.shadowMap.enabled = true;
  container.appendChild(renderer.domElement);

  const ambient = new THREE.AmbientLight('#ffffff', 1.8);
  const directional = new THREE.DirectionalLight('#ffffff', 2.2);
  directional.position.set(5, 8, 6);
  directional.castShadow = true;

  const grid = new THREE.GridHelper(8, 8, '#b7c9d8', '#dce8f1');
  grid.position.y = -3.05;

  scene.add(ambient, directional, grid);

  const controls = createCameraControls(camera, renderer.domElement);

  function resize() {
    const width = container.clientWidth;
    const height = container.clientHeight;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height);
  }

  return {
    scene,
    camera,
    renderer,
    controls,
    resize,
    dispose() {
      controls.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}

