import { VoxelGrid } from './VoxelGrid';

export type FaceDirection = 'px' | 'nx' | 'py' | 'ny' | 'pz' | 'nz';

export type FaceReason = 'outside' | 'removed_neighbor' | 'existing_neighbor' | 'hidden_by_layer';

export interface FaceInfo {
  direction: FaceDirection;
  counted: boolean;
  reason: FaceReason;
}

const directions: Array<{
  direction: FaceDirection;
  offset: [number, number, number];
}> = [
  { direction: 'px', offset: [1, 0, 0] },
  { direction: 'nx', offset: [-1, 0, 0] },
  { direction: 'py', offset: [0, 1, 0] },
  { direction: 'ny', offset: [0, -1, 0] },
  { direction: 'pz', offset: [0, 0, 1] },
  { direction: 'nz', offset: [0, 0, -1] },
];

export function classifyVoxelFaces(
  grid: VoxelGrid,
  position: [number, number, number],
  visibleFilter?: (pos: [number, number, number]) => boolean,
): FaceInfo[] {
  const [x, y, z] = position;

  return directions.map(({ direction, offset }) => {
    const nx = x + offset[0];
    const ny = y + offset[1];
    const nz = z + offset[2];
    const neighbor: [number, number, number] = [nx, ny, nz];

    if (!grid.inBounds(nx, ny, nz)) {
      return {
        direction,
        counted: true,
        reason: 'outside',
      };
    }

    if (!grid.exists(nx, ny, nz)) {
      return {
        direction,
        counted: true,
        reason: 'removed_neighbor',
      };
    }

    if (visibleFilter && !visibleFilter(neighbor)) {
      return {
        direction,
        counted: false,
        reason: 'hidden_by_layer',
      };
    }

    return {
      direction,
      counted: false,
      reason: 'existing_neighbor',
    };
  });
}
