import type { GeometryOperation } from '../operations/operationTypes';
import { operationToVoxels } from '../operations/operationToVoxels';
import type { BoxSize } from '../../types/geometry';
import { VoxelGrid } from './VoxelGrid';

export interface OperationApplyResult {
  operationId: string;
  requestedCount: number;
  removedCount: number;
  skippedCount: number;
}

export interface ApplyOperationsResult {
  removedCount: number;
  removedVoxels: Array<[number, number, number]>;
  operationResults: OperationApplyResult[];
}

export function applyOperations(
  grid: VoxelGrid,
  boxSize: BoxSize,
  operations: GeometryOperation[],
): ApplyOperationsResult {
  const removedVoxels: Array<[number, number, number]> = [];
  const removedKeys = new Set<string>();
  const operationResults: OperationApplyResult[] = [];

  for (const operation of operations) {
    if (!operation.enabled) {
      operationResults.push({
        operationId: operation.id,
        requestedCount: 0,
        removedCount: 0,
        skippedCount: 0,
      });
      continue;
    }

    const coords = operationToVoxels(boxSize, operation);
    let removedCount = 0;
    let skippedCount = 0;

    for (const [x, y, z] of coords) {
      const key = grid.key(x, y, z);
      if (removedKeys.has(key)) {
        skippedCount += 1;
        continue;
      }

      if (grid.remove(x, y, z, operation.id)) {
        removedKeys.add(key);
        removedVoxels.push([x, y, z]);
        removedCount += 1;
      } else {
        skippedCount += 1;
      }
    }

    operationResults.push({
      operationId: operation.id,
      requestedCount: coords.length,
      removedCount,
      skippedCount,
    });
  }

  return {
    removedCount: removedVoxels.length,
    removedVoxels,
    operationResults,
  };
}
