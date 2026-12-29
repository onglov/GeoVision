import type { BoxSize } from '../../types/geometry';
import type { Axis, GeometryOperation } from './operationTypes';

type VoxelCoord = [number, number, number];

function axisLength(boxSize: BoxSize, axis: Axis) {
  return axis === 'x' ? boxSize.x : axis === 'y' ? boxSize.y : boxSize.z;
}

function inBounds(boxSize: BoxSize, [x, y, z]: VoxelCoord) {
  return x >= 0 && x < boxSize.x && y >= 0 && y < boxSize.y && z >= 0 && z < boxSize.z;
}

function addIfInBounds(boxSize: BoxSize, coord: VoxelCoord, output: VoxelCoord[], operationId: string) {
  if (inBounds(boxSize, coord)) {
    output.push(coord);
    return;
  }

  console.warn(`[GeoVision] 操作 ${operationId} 生成了越界坐标，已忽略：`, coord);
}

function createAxisRange(length: number, entryFace: 'min' | 'max', depth: number) {
  const safeDepth = Math.max(0, Math.min(length, Math.floor(depth)));
  if (entryFace === 'min') {
    return Array.from({ length: safeDepth }, (_, index) => index);
  }

  return Array.from({ length: safeDepth }, (_, index) => length - 1 - index);
}

function createThroughRange(length: number) {
  return Array.from({ length }, (_, index) => index);
}

function mapSectionCoord(axis: Axis, axisValue: number, sectionA: number, sectionB: number): VoxelCoord {
  if (axis === 'x') {
    return [axisValue, sectionA, sectionB];
  }

  if (axis === 'y') {
    return [sectionA, axisValue, sectionB];
  }

  return [sectionA, sectionB, axisValue];
}

function sectionToVoxels(
  boxSize: BoxSize,
  operationId: string,
  axis: Axis,
  axisValues: number[],
  crossSectionStart: [number, number],
  crossSectionSize: [number, number],
) {
  const output: VoxelCoord[] = [];
  const [startA, startB] = crossSectionStart;
  const [sizeA, sizeB] = crossSectionSize;

  for (const axisValue of axisValues) {
    for (let a = startA; a < startA + sizeA; a += 1) {
      for (let b = startB; b < startB + sizeB; b += 1) {
        addIfInBounds(boxSize, mapSectionCoord(axis, axisValue, a, b), output, operationId);
      }
    }
  }

  return output;
}

export function operationToVoxels(boxSize: BoxSize, operation: GeometryOperation): VoxelCoord[] {
  if (!operation.enabled) {
    return [];
  }

  if (operation.type === 'through_hole') {
    return sectionToVoxels(
      boxSize,
      operation.id,
      operation.params.axis,
      createThroughRange(axisLength(boxSize, operation.params.axis)),
      operation.params.crossSectionStart,
      operation.params.crossSectionSize,
    );
  }

  if (operation.type === 'blind_hole') {
    return sectionToVoxels(
      boxSize,
      operation.id,
      operation.params.axis,
      createAxisRange(axisLength(boxSize, operation.params.axis), operation.params.entryFace, operation.params.depth),
      operation.params.crossSectionStart,
      operation.params.crossSectionSize,
    );
  }

  const output: VoxelCoord[] = [];
  const [startX, startY, startZ] = operation.params.start;
  const [sizeX, sizeY, sizeZ] = operation.params.size;

  for (let x = startX; x < startX + sizeX; x += 1) {
    for (let y = startY; y < startY + sizeY; y += 1) {
      for (let z = startZ; z < startZ + sizeZ; z += 1) {
        addIfInBounds(boxSize, [x, y, z], output, operation.id);
      }
    }
  }

  return output;
}

