import type { GridSize, Voxel } from '../../types/geometry';

export interface ExplodedPosition {
  x: number;
  y: number;
  z: number;
}

export function getExplodedPosition(voxel: Voxel, size: GridSize, amount: number): ExplodedPosition {
  const centerX = (size.width - 1) / 2;
  const centerY = (size.height - 1) / 2;
  const centerZ = (size.depth - 1) / 2;

  return {
    x: voxel.x - centerX + (voxel.x - centerX) * amount,
    y: voxel.y - centerY + (voxel.y - centerY) * amount,
    z: voxel.z - centerZ + (voxel.z - centerZ) * amount,
  };
}

