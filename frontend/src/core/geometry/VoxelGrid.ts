import type { GridSize, Voxel } from '../../types/geometry';

export class VoxelGrid {
  readonly size: GridSize;
  private readonly voxels = new Map<string, Voxel>();

  constructor(size: GridSize) {
    this.size = size;
    this.fill();
  }

  private fill() {
    for (let x = 0; x < this.size.width; x += 1) {
      for (let y = 0; y < this.size.height; y += 1) {
        for (let z = 0; z < this.size.depth; z += 1) {
          const voxel: Voxel = { x, y, z, exists: true };
          this.voxels.set(this.key(x, y, z), voxel);
        }
      }
    }
  }

  key(x: number, y: number, z: number) {
    return `${x}:${y}:${z}`;
  }

  inBounds(x: number, y: number, z: number) {
    return (
      x >= 0 &&
      x < this.size.width &&
      y >= 0 &&
      y < this.size.height &&
      z >= 0 &&
      z < this.size.depth
    );
  }

  get(x: number, y: number, z: number) {
    return this.voxels.get(this.key(x, y, z));
  }

  exists(x: number, y: number, z: number) {
    return this.get(x, y, z)?.exists === true;
  }

  remove(x: number, y: number, z: number, removedBy: string) {
    const voxel = this.get(x, y, z);
    if (!voxel || !voxel.exists) {
      return false;
    }

    voxel.exists = false;
    voxel.removedBy = removedBy;
    return true;
  }

  presentVoxels() {
    return [...this.voxels.values()].filter((voxel) => voxel.exists);
  }

  removedVoxels() {
    return [...this.voxels.values()].filter((voxel) => !voxel.exists);
  }

  clone() {
    const cloned = new VoxelGrid(this.size);
    for (const voxel of this.voxels.values()) {
      const target = cloned.get(voxel.x, voxel.y, voxel.z);
      if (target) {
        target.exists = voxel.exists;
        target.removedBy = voxel.removedBy;
      }
    }
    return cloned;
  }
}

