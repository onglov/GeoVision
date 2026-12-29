import type { BoxSize } from '../../types/geometry';
import type { Axis, GeometryOperation } from './operationTypes';

export const MIN_BOX_SIZE = 1;
export const MAX_BOX_SIZE = 10;

export interface OperationValidationResult {
  valid: boolean;
  messages: string[];
}

export function clampNumber(value: number, min: number, max: number) {
  const parsed = Number.isFinite(value) ? Math.floor(value) : min;
  return Math.max(min, Math.min(max, parsed));
}

export function normalizeBoxSize(boxSize: BoxSize): BoxSize {
  return {
    x: clampNumber(boxSize.x, MIN_BOX_SIZE, MAX_BOX_SIZE),
    y: clampNumber(boxSize.y, MIN_BOX_SIZE, MAX_BOX_SIZE),
    z: clampNumber(boxSize.z, MIN_BOX_SIZE, MAX_BOX_SIZE),
  };
}

export function getSectionSize(boxSize: BoxSize, axis: Axis): [number, number] {
  if (axis === 'x') {
    return [boxSize.y, boxSize.z];
  }
  if (axis === 'y') {
    return [boxSize.x, boxSize.z];
  }
  return [boxSize.x, boxSize.y];
}

export function getAxisLength(boxSize: BoxSize, axis: Axis) {
  return axis === 'x' ? boxSize.x : axis === 'y' ? boxSize.y : boxSize.z;
}

export function centerCrossSectionStart(boxSize: BoxSize, axis: Axis, crossSectionSize: [number, number]): [number, number] {
  const [width, height] = getSectionSize(boxSize, axis);
  return [
    clampNumber(Math.floor((width - crossSectionSize[0]) / 2), 0, Math.max(0, width - crossSectionSize[0])),
    clampNumber(Math.floor((height - crossSectionSize[1]) / 2), 0, Math.max(0, height - crossSectionSize[1])),
  ];
}

export function normalizeOperation(operation: GeometryOperation, boxSize: BoxSize): GeometryOperation {
  const normalized = JSON.parse(JSON.stringify(operation)) as GeometryOperation;

  if (normalized.type === 'through_hole' || normalized.type === 'blind_hole') {
    const [sectionWidth, sectionHeight] = getSectionSize(boxSize, normalized.params.axis);
    normalized.params.crossSectionSize = [
      clampNumber(normalized.params.crossSectionSize[0], 1, sectionWidth),
      clampNumber(normalized.params.crossSectionSize[1], 1, sectionHeight),
    ];
    normalized.params.crossSectionStart = [
      clampNumber(normalized.params.crossSectionStart[0], 0, sectionWidth - normalized.params.crossSectionSize[0]),
      clampNumber(normalized.params.crossSectionStart[1], 0, sectionHeight - normalized.params.crossSectionSize[1]),
    ];

    if (normalized.type === 'blind_hole') {
      normalized.params.depth = clampNumber(normalized.params.depth, 1, getAxisLength(boxSize, normalized.params.axis));
    }
  }

  if (normalized.type === 'remove_box') {
    normalized.params.start = [
      clampNumber(normalized.params.start[0], 0, boxSize.x - 1),
      clampNumber(normalized.params.start[1], 0, boxSize.y - 1),
      clampNumber(normalized.params.start[2], 0, boxSize.z - 1),
    ];
    normalized.params.size = [
      clampNumber(normalized.params.size[0], 1, boxSize.x - normalized.params.start[0]),
      clampNumber(normalized.params.size[1], 1, boxSize.y - normalized.params.start[1]),
      clampNumber(normalized.params.size[2], 1, boxSize.z - normalized.params.start[2]),
    ];
  }

  return normalized;
}

export function validateOperation(operation: GeometryOperation, boxSize: BoxSize): OperationValidationResult {
  const messages: string[] = [];

  if (operation.type === 'through_hole' || operation.type === 'blind_hole') {
    const [sectionWidth, sectionHeight] = getSectionSize(boxSize, operation.params.axis);
    const [startA, startB] = operation.params.crossSectionStart;
    const [sizeA, sizeB] = operation.params.crossSectionSize;

    if (sizeA <= 0 || sizeB <= 0) {
      messages.push('截面尺寸必须大于 0。');
    }
    if (startA < 0 || startB < 0 || startA + sizeA > sectionWidth || startB + sizeB > sectionHeight) {
      messages.push('截面位置超出当前立体范围，已自动限制到可用区域。');
    }
    if (operation.type === 'blind_hole' && (operation.params.depth <= 0 || operation.params.depth > getAxisLength(boxSize, operation.params.axis))) {
      messages.push('非贯穿孔深度需要在当前方向长度范围内。');
    }
  }

  if (operation.type === 'remove_box') {
    const [x, y, z] = operation.params.start;
    const [sx, sy, sz] = operation.params.size;
    if (sx <= 0 || sy <= 0 || sz <= 0) {
      messages.push('切去区域尺寸必须大于 0。');
    }
    if (x < 0 || y < 0 || z < 0 || x + sx > boxSize.x || y + sy > boxSize.y || z + sz > boxSize.z) {
      messages.push('切去区域超出当前立体范围，已自动限制到可用区域。');
    }
  }

  return {
    valid: messages.length === 0,
    messages,
  };
}
