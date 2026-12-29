import type { ApplyOperationsResult } from '../geometry/applyOperation';
import type { GeometryOperation } from '../operations/operationTypes';
import type { BoxSize } from '../../types/geometry';
import type { TraceStep } from './traceTypes';

const axisName = {
  x: '左右方向',
  y: '上下方向',
  z: '前后方向',
};

const faceName = {
  min: '小坐标面',
  max: '大坐标面',
};

function operationStep(operation: GeometryOperation, index: number, removedCount: number): TraceStep {
  if (operation.type === 'through_hole') {
    const [a, b] = operation.params.crossSectionSize;
    return {
      id: operation.id,
      title: `第 ${index} 步：${operation.label}`,
      description: `沿${axisName[operation.params.axis]}打通一个 ${a}×${b} 的贯穿孔，实际新增挖掉 ${removedCount} 个小方块。`,
      detail: '这个位置可以在左侧截面网格中调整，和其他操作相交时不会重复计算。',
    };
  }

  if (operation.type === 'blind_hole') {
    const [a, b] = operation.params.crossSectionSize;
    return {
      id: operation.id,
      title: `第 ${index} 步：${operation.label}`,
      description: `沿${axisName[operation.params.axis]}从${faceName[operation.params.entryFace]}向内挖入 ${operation.params.depth} 格，截面是 ${a}×${b}。`,
      detail: `这一步实际新增挖掉 ${removedCount} 个小方块，形成不贯穿的内壁。`,
    };
  }

  const [sx, sy, sz] = operation.params.size;
  return {
    id: operation.id,
    title: `第 ${index} 步：${operation.label}`,
    description: `从指定位置移除一个 ${sx}×${sy}×${sz} 的长方体区域。`,
    detail: `这一步实际新增挖掉 ${removedCount} 个小方块，可表示切掉角上或边上的一块。`,
  };
}

export function createGeometryTrace(
  boxSize: BoxSize,
  operations: GeometryOperation[],
  applyResult: ApplyOperationsResult,
  surfaceArea: number,
): TraceStep[] {
  const enabledOperations = operations.filter((operation) => operation.enabled);
  const operationSteps = enabledOperations.map((operation, index) => {
    const result = applyResult.operationResults.find((item) => item.operationId === operation.id);
    return operationStep(operation, index + 2, result?.removedCount ?? 0);
  });

  return [
    {
      id: 'create-cube',
      title: '第 1 步：先搭一个大正方体',
      description: `用 ${boxSize.x * boxSize.y * boxSize.z} 个小正方体搭成 ${boxSize.x}×${boxSize.y}×${boxSize.z} 的立体。`,
      detail: '一开始每个小方块都还在，后面的几何操作会逐步移除一部分。',
    },
    ...operationSteps,
    {
      id: 'count-faces',
      title: `第 ${operationSteps.length + 2} 步：统计所有暴露面`,
      description: '检查每个留下的小方块，看它的上下左右前后哪些面露出来。',
      detail: '旁边没有小方块，或者已经到了外边界，这个面就算 1 个面积单位。',
    },
    {
      id: 'result',
      title: `第 ${operationSteps.length + 3} 步：得到最终表面积`,
      description: `这个立体图形的表面积是 ${surfaceArea}。`,
      detail: `实际去重后共挖掉 ${applyResult.removedCount} 个小方块，结果来自程序逐格检查六个方向。`,
    },
  ];
}
