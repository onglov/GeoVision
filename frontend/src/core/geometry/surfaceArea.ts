import type { SurfaceAreaBreakdown } from '../../types/geometry';
import { VoxelGrid } from './VoxelGrid';

const directions = [
  [1, 0, 0],
  [-1, 0, 0],
  [0, 1, 0],
  [0, -1, 0],
  [0, 0, 1],
  [0, 0, -1],
] as const;

export function calculateSurfaceArea(grid: VoxelGrid): SurfaceAreaBreakdown {
  let total = 0;
  const visibleVoxels = grid.presentVoxels();

  for (const voxel of visibleVoxels) {
    for (const [dx, dy, dz] of directions) {
      const nx = voxel.x + dx;
      const ny = voxel.y + dy;
      const nz = voxel.z + dz;

      if (!grid.inBounds(nx, ny, nz) || !grid.exists(nx, ny, nz)) {
        total += 1;
      }
    }
  }

  return {
    total,
    visibleVoxelCount: visibleVoxels.length,
    removedVoxelCount: grid.removedVoxels().length,
  };
}

