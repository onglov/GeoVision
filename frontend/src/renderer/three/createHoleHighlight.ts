import * as THREE from 'three';
import type { GridSize } from '../../types/geometry';
import type { GeometryOperation } from '../../core/operations/operationTypes';
import { createHighlightMaterial } from './materials';

function getOperationBox(operation: GeometryOperation, size: GridSize) {
  if (operation.type === 'remove_box') {
    const [startX, startY, startZ] = operation.params.start;
    const [sizeX, sizeY, sizeZ] = operation.params.size;
    return { startX, startY, startZ, sizeX, sizeY, sizeZ };
  }

  const [a, b] = operation.params.crossSectionStart;
  const [sa, sb] = operation.params.crossSectionSize;

  if (operation.type === 'through_hole') {
    if (operation.params.axis === 'x') {
      return { startX: 0, startY: a, startZ: b, sizeX: size.width, sizeY: sa, sizeZ: sb };
    }
    if (operation.params.axis === 'y') {
      return { startX: a, startY: 0, startZ: b, sizeX: sa, sizeY: size.height, sizeZ: sb };
    }
    return { startX: a, startY: b, startZ: 0, sizeX: sa, sizeY: sb, sizeZ: size.depth };
  }

  const depth = Math.max(0, Math.floor(operation.params.depth));
  const axisLength = operation.params.axis === 'x' ? size.width : operation.params.axis === 'y' ? size.height : size.depth;
  const startAxis = operation.params.entryFace === 'min' ? 0 : Math.max(0, axisLength - depth);

  if (operation.params.axis === 'x') {
    return { startX: startAxis, startY: a, startZ: b, sizeX: depth, sizeY: sa, sizeZ: sb };
  }
  if (operation.params.axis === 'y') {
    return { startX: a, startY: startAxis, startZ: b, sizeX: sa, sizeY: depth, sizeZ: sb };
  }
  return { startX: a, startY: b, startZ: startAxis, sizeX: sa, sizeY: sb, sizeZ: depth };
}

export function createHoleHighlight(operation: GeometryOperation, size: GridSize, opacity = 0.24) {
  const { startX, startY, startZ, sizeX, sizeY, sizeZ } = getOperationBox(operation, size);
  const geometry = new THREE.BoxGeometry(sizeX, sizeY, sizeZ);
  const mesh = new THREE.Mesh(geometry, createHighlightMaterial(operation.color, opacity));

  mesh.position.set(
    startX + sizeX / 2 - 0.5 - (size.width - 1) / 2,
    startY + sizeY / 2 - 0.5 - (size.height - 1) / 2,
    startZ + sizeZ / 2 - 0.5 - (size.depth - 1) / 2,
  );

  return mesh;
}
