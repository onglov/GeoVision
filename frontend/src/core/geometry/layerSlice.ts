import type { Voxel } from '../../types/geometry';
import type { Axis } from '../operations/operationTypes';

export function filterVoxelsByLayer(voxels: Voxel[], enabled: boolean, layerIndex: number, axis: Axis = 'y') {
  if (!enabled) {
    return voxels;
  }

  return voxels.filter((voxel) => voxel[axis] === layerIndex);
}
