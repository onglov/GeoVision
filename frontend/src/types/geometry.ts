export interface GridSize {
  width: number;
  height: number;
  depth: number;
}

export interface BoxSize {
  x: number;
  y: number;
  z: number;
}

export interface Voxel {
  x: number;
  y: number;
  z: number;
  exists: boolean;
  removedBy?: string;
}

export interface SurfaceAreaBreakdown {
  total: number;
  visibleVoxelCount: number;
  removedVoxelCount: number;
}

export function boxSizeToGridSize(size: BoxSize): GridSize {
  return {
    width: size.x,
    height: size.y,
    depth: size.z,
  };
}
