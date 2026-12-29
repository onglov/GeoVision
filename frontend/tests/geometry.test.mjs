import { after, test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'vite';

const vite = await createServer({
  configFile: false,
  optimizeDeps: { noDiscovery: true, include: [] },
  server: { middlewareMode: true, hmr: false, watch: null },
});
after(() => vite.close());
const load = name => vite.ssrLoadModule('/src/core/geometry/' + name + '.ts');
const { VoxelGrid } = await load('VoxelGrid');
const { applyOperations } = await load('applyOperation');
const { calculateSurfaceArea } = await load('surfaceArea');

for (const [width, height, depth, area] of [[1,1,1,6], [2,1,1,10], [2,3,4,52], [3,3,3,54]]) {
  test([width, height, depth].join('×') + ' 实心体', () => {
    const grid = new VoxelGrid({ width, height, depth });
    assert.equal(calculateSurfaceArea(grid).total, area);
  });
}

const hole = axis => ({
  type: 'through_hole', enabled: true, id: axis, label: axis, color: '#000',
  params: { axis, crossSectionStart: [1, 1], crossSectionSize: [1, 1] },
});

function run(...operations) {
  const grid = new VoxelGrid({ width: 3, height: 3, depth: 3 });
  const result = applyOperations(grid, { x: 3, y: 3, z: 3 }, operations);
  return { ...result, ...calculateSurfaceArea(grid) };
}

for (const axis of ['x', 'y', 'z']) {
  test(axis + ' 轴中心贯穿孔', () => {
    const result = run(hole(axis));
    assert.equal(result.total, 54 - 2 + 12);
    assert.equal(result.visibleVoxelCount, 24);
    assert.equal(result.removedVoxelCount, 3);
  });
}

test('三轴相交只移除七个方块', () => {
  const r = run(hole('x'), hole('y'), hole('z'));
  assert.equal(r.removedCount, 7);
  assert.equal(r.total, 72);
  assert.deepEqual(r.operationResults.map(op => op.skippedCount), [0, 1, 1]);
});

test('停用操作不改变模型', () => {
  assert.equal(run({ ...hole('x'), enabled: false }).total, 54);
});

test('从正面开一层盲孔', () => {
  const op = hole('z');
  const r = run({ ...op, type: 'blind_hole', params: { ...op.params, entryFace: 'max', depth: 1 } });
  assert.deepEqual(r.removedVoxels, [[1, 1, 2]]);
  assert.equal(r.total, 58);
});

test('挖去角块后表面积不变', () => {
  const r = run({ ...hole('x'), type: 'remove_box', params: { start: [0, 0, 0], size: [1, 1, 1] } });
  assert.equal(r.removedCount, 1);
  assert.equal(r.total, 54);
});

test('三方向贯穿孔示例的逐步移除量与最终面积', async () => {
  const { problemTemplates } = await vite.ssrLoadModule('/src/core/templates/problemTemplates.ts');
  const example = problemTemplates.find(t => t.title === '5×5×5 三方向贯穿孔');
  assert.ok(example);
  const { x, y, z } = example.boxSize;
  const grid = new VoxelGrid({ width: x, height: y, depth: z });
  const result = applyOperations(grid, example.boxSize, example.operations);
  assert.deepEqual(result.operationResults.map(op => op.removedCount), [5, 8, 12]);
  assert.equal(calculateSurfaceArea(grid).total, 204);
});
