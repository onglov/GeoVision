import type { BoxSize } from '../../types/geometry';
import type { GeometryOperation } from '../operations/operationTypes';

export interface GeometryProblemTemplate {
  id: string;
  title: string;
  description: string;
  boxSize: BoxSize;
  operations: GeometryOperation[];
  tags: string[];
  difficulty: string;
}

export const problemTemplates: GeometryProblemTemplate[] = [
  {
    id: 'single-1x1-through-hole',
    title: '5×5×5 单方向 1×1 贯穿孔',
    description: '从正方体中间打一个最小的贯穿孔，练习分清少掉的外表面和新露出的内壁。',
    boxSize: { x: 5, y: 5, z: 5 },
    tags: ['表面积', '贯穿孔', '入门'],
    difficulty: '简单',
    operations: [
      {
        id: 'operation-single-1x1-through-hole',
        type: 'through_hole',
        label: '1×1×5 贯穿孔',
        color: '#0ea5e9',
        enabled: true,
        params: {
          axis: 'z',
          crossSectionSize: [1, 1],
          crossSectionStart: [2, 2],
        },
      },
    ],
  },
  {
    id: 'single-2x1-through-hole',
    title: '5×5×5 单方向 2×1 贯穿孔',
    description: '把中间孔洞加宽一格，练习比较洞口变大后内壁面积怎样变化。',
    boxSize: { x: 5, y: 5, z: 5 },
    tags: ['表面积', '贯穿孔'],
    difficulty: '简单',
    operations: [
      {
        id: 'operation-single-2x1-through-hole',
        type: 'through_hole',
        label: '2×1×5 贯穿孔',
        color: '#22c55e',
        enabled: true,
        params: {
          axis: 'z',
          crossSectionSize: [2, 1],
          crossSectionStart: [1, 2],
        },
      },
    ],
  },
  {
    id: 'three-axis-through-holes',
    title: '5×5×5 三方向贯穿孔',
    description: '三个方向各打一个贯穿孔，观察外面和孔洞里面新增的表面积。',
    boxSize: { x: 5, y: 5, z: 5 },
    tags: ['表面积', '贯穿孔', '交叉'],
    difficulty: '中等',
    operations: [
      {
        id: 'operation-x-through-1',
        type: 'through_hole',
        label: '1×1×5 贯穿孔',
        color: '#f97316',
        enabled: true,
        params: {
          axis: 'x',
          crossSectionSize: [1, 1],
          crossSectionStart: [2, 2],
        },
      },
      {
        id: 'operation-y-through-2',
        type: 'through_hole',
        label: '2×1×5 贯穿孔',
        color: '#0ea5e9',
        enabled: true,
        params: {
          axis: 'y',
          crossSectionSize: [2, 1],
          crossSectionStart: [1, 2],
        },
      },
      {
        id: 'operation-z-through-3',
        type: 'through_hole',
        label: '3×1×5 贯穿孔',
        color: '#22c55e',
        enabled: true,
        params: {
          axis: 'z',
          crossSectionSize: [3, 1],
          crossSectionStart: [1, 2],
        },
      },
    ],
  },
  {
    id: 'blind-hole-1x1x3',
    title: '5×5×5 1×1×3 非贯穿孔',
    description: '从上面向里面挖 3 格但不打穿，练习数清洞底和四周内壁。',
    boxSize: { x: 5, y: 5, z: 5 },
    tags: ['表面积', '非贯穿孔', '内壁'],
    difficulty: '中等',
    operations: [
      {
        id: 'operation-blind-1x1x3',
        type: 'blind_hole',
        label: '1×1×3 非贯穿孔',
        color: '#8b5cf6',
        enabled: true,
        params: {
          axis: 'z',
          entryFace: 'min',
          depth: 3,
          crossSectionSize: [1, 1],
          crossSectionStart: [2, 2],
        },
      },
    ],
  },
  {
    id: 'blind-hole-demo',
    title: '5×5×5 2×1×3 非贯穿孔',
    description: '把非贯穿孔的洞口加宽，练习计算更长内壁带来的表面积变化。',
    boxSize: { x: 5, y: 5, z: 5 },
    tags: ['表面积', '非贯穿孔', '内壁'],
    difficulty: '较难',
    operations: [
      {
        id: 'operation-blind-2x1x3',
        type: 'blind_hole',
        label: '2×1×3 非贯穿孔',
        color: '#8b5cf6',
        enabled: true,
        params: {
          axis: 'z',
          entryFace: 'min',
          depth: 3,
          crossSectionSize: [2, 1],
          crossSectionStart: [1, 2],
        },
      },
    ],
  },
  {
    id: 'corner-remove-1x1x1',
    title: '5×5×5 切去角上 1×1×1 小正方体',
    description: '从角上切掉一个小方块，练习判断原来的三个外面和新切出的三个面如何抵消。',
    boxSize: { x: 5, y: 5, z: 5 },
    tags: ['表面积', '切块'],
    difficulty: '简单',
    operations: [
      {
        id: 'operation-corner-remove-1x1x1',
        type: 'remove_box',
        label: '切去角上 1×1×1',
        color: '#ef4444',
        enabled: true,
        params: {
          start: [0, 0, 0],
          size: [1, 1, 1],
        },
      },
    ],
  },
  {
    id: 'remove-box-demo',
    title: '5×5×5 切去角上 2×2×2 小正方体',
    description: '从角上切去较大的小正方体，练习比较缺口变大后表面积是否改变。',
    boxSize: { x: 5, y: 5, z: 5 },
    tags: ['表面积', '切块'],
    difficulty: '中等',
    operations: [
      {
        id: 'operation-corner-remove-2x2x2',
        type: 'remove_box',
        label: '切去角上 2×2×2',
        color: '#ef4444',
        enabled: true,
        params: {
          start: [0, 0, 0],
          size: [2, 2, 2],
        },
      },
    ],
  },
  {
    id: 'edge-slot-1x2x5',
    title: '5×5×5 从边上挖一条 1×2×5 的贯通槽',
    description: '沿着一条边挖出贯通槽，练习把槽口、槽底和槽壁分开观察。',
    boxSize: { x: 5, y: 5, z: 5 },
    tags: ['表面积', '挖槽'],
    difficulty: '中等',
    operations: [
      {
        id: 'operation-edge-slot-1x2x5',
        type: 'through_hole',
        label: '1×2×5 贯通槽',
        color: '#f59e0b',
        enabled: true,
        params: {
          axis: 'z',
          crossSectionSize: [1, 2],
          crossSectionStart: [0, 1],
        },
      },
    ],
  },
  {
    id: 'side-blind-hole-2x2x3',
    title: '5×5×5 从侧面挖 2×2×3 非贯穿洞',
    description: '从侧面向里面挖 3 格，洞口是 2×2，练习判断侧面洞的内壁面积。',
    boxSize: { x: 5, y: 5, z: 5 },
    tags: ['表面积', '非贯穿孔', '挖洞'],
    difficulty: '较难',
    operations: [
      {
        id: 'operation-side-blind-2x2x3',
        type: 'blind_hole',
        label: '侧面 2×2×3 非贯穿洞',
        color: '#14b8a6',
        enabled: true,
        params: {
          axis: 'x',
          entryFace: 'min',
          depth: 3,
          crossSectionSize: [2, 2],
          crossSectionStart: [1, 1],
        },
      },
    ],
  },
  {
    id: 'two-intersecting-holes',
    title: '5×5×5 两个孔洞相交题',
    description: '两个不同方向的孔洞在正方体中间相交，练习处理重叠部分不能重复计算。',
    boxSize: { x: 5, y: 5, z: 5 },
    tags: ['表面积', '贯穿孔', '交叉'],
    difficulty: '较难',
    operations: [
      {
        id: 'operation-intersect-z-through',
        type: 'through_hole',
        label: '竖直 1×1×5 贯穿孔',
        color: '#0ea5e9',
        enabled: true,
        params: {
          axis: 'z',
          crossSectionSize: [1, 1],
          crossSectionStart: [2, 2],
        },
      },
      {
        id: 'operation-intersect-x-through',
        type: 'through_hole',
        label: '横向 1×1×5 贯穿孔',
        color: '#f97316',
        enabled: true,
        params: {
          axis: 'x',
          crossSectionSize: [1, 1],
          crossSectionStart: [2, 2],
        },
      },
    ],
  },
  {
    id: 'blank-cube-5',
    title: '空白 5×5×5 自定义模型',
    description: '从一个完整正方体开始，自己添加几何操作，搭出题图里的样子。',
    boxSize: { x: 5, y: 5, z: 5 },
    tags: ['自定义'],
    difficulty: '练习',
    operations: [],
  },
];

export function cloneTemplate(template: GeometryProblemTemplate): GeometryProblemTemplate {
  return JSON.parse(JSON.stringify(template)) as GeometryProblemTemplate;
}
