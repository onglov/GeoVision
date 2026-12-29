import { VoxelGrid } from './VoxelGrid';

export type FaceDirection = 'px' | 'nx' | 'py' | 'ny' | 'pz' | 'nz';

export type SurfaceScanMode = 'quick_summary' | 'counted_only' | 'full_scan';

export interface SurfaceScanStep {
  id: string;
  voxel: [number, number, number];
  direction: FaceDirection;
  counted: boolean;
  reason: 'outside' | 'removed_neighbor' | 'existing_neighbor';
  neighbor?: [number, number, number];
  delta: 0 | 1;
  total: number;
  message: string;
}

export interface SurfaceScanSummary {
  totalFacesChecked: number;
  countedFaces: number;
  uncountedFaces: number;
  remainingVoxels: number;
  removedVoxels: number;
  surfaceArea: number;
}

const directions: Array<{
  direction: FaceDirection;
  label: string;
  offset: [number, number, number];
}> = [
  { direction: 'px', label: '右面', offset: [1, 0, 0] },
  { direction: 'nx', label: '左面', offset: [-1, 0, 0] },
  { direction: 'py', label: '上面', offset: [0, 1, 0] },
  { direction: 'ny', label: '下面', offset: [0, -1, 0] },
  { direction: 'pz', label: '前面', offset: [0, 0, 1] },
  { direction: 'nz', label: '后面', offset: [0, 0, -1] },
];

function createMessage(reason: SurfaceScanStep['reason']) {
  if (reason === 'outside') {
    return '这个面在立体图形最外边，旁边没有小方块，所以要算面积，+1。';
  }

  if (reason === 'removed_neighbor') {
    return '这个面旁边的小方块被挖掉了，露出了新的面，所以要算面积，+1。';
  }

  return '这个面旁边还有小方块贴着，真实图形里看不到，所以不算面积，+0。';
}

export function directionLabel(direction: FaceDirection) {
  return directions.find((item) => item.direction === direction)?.label ?? '这个面';
}

function generateAllSurfaceScanSteps(grid: VoxelGrid): SurfaceScanStep[] {
  const steps: SurfaceScanStep[] = [];
  let total = 0;

  for (const voxel of grid.presentVoxels()) {
    for (const { direction, offset } of directions) {
      const neighbor: [number, number, number] = [voxel.x + offset[0], voxel.y + offset[1], voxel.z + offset[2]];
      let reason: SurfaceScanStep['reason'];
      let counted = false;

      if (!grid.inBounds(neighbor[0], neighbor[1], neighbor[2])) {
        reason = 'outside';
        counted = true;
      } else if (!grid.exists(neighbor[0], neighbor[1], neighbor[2])) {
        reason = 'removed_neighbor';
        counted = true;
      } else {
        reason = 'existing_neighbor';
      }

      const delta: 0 | 1 = counted ? 1 : 0;
      total += delta;

      steps.push({
        id: `${voxel.x}-${voxel.y}-${voxel.z}-${direction}`,
        voxel: [voxel.x, voxel.y, voxel.z],
        direction,
        counted,
        reason,
        neighbor: grid.inBounds(neighbor[0], neighbor[1], neighbor[2]) ? neighbor : undefined,
        delta,
        total,
        message: createMessage(reason),
      });
    }
  }

  return steps;
}

export function generateSurfaceScanSteps(grid: VoxelGrid, mode: SurfaceScanMode): SurfaceScanStep[] {
  if (mode === 'quick_summary') {
    return [];
  }

  const allSteps = generateAllSurfaceScanSteps(grid);
  if (mode === 'counted_only') {
    return allSteps.filter((step) => step.counted);
  }

  return allSteps;
}

export function generateSurfaceScanSummary(
  grid: VoxelGrid,
  removedVoxels?: Array<[number, number, number]>,
): SurfaceScanSummary {
  const allSteps = generateAllSurfaceScanSteps(grid);
  const countedFaces = allSteps.filter((step) => step.counted).length;
  const remainingVoxels = grid.presentVoxels().length;

  return {
    totalFacesChecked: allSteps.length,
    countedFaces,
    uncountedFaces: allSteps.length - countedFaces,
    remainingVoxels,
    removedVoxels: removedVoxels?.length ?? grid.removedVoxels().length,
    surfaceArea: countedFaces,
  };
}
