import type { BoxSize } from '../../types/geometry';
import type { Axis, GeometryOperation, OperationType } from '../operations/operationTypes';

const STORAGE_KEY = 'geovision_current_problem';
const EXPORT_VERSION = 1;

export interface SavedGeometryProblem {
  version: number;
  title: string;
  description?: string;
  boxSize: BoxSize;
  operations: GeometryOperation[];
  createdAt: string;
  updatedAt: string;
}

export interface ExportedGeometryProblem {
  version: number;
  title: string;
  description?: string;
  boxSize: BoxSize;
  operations: GeometryOperation[];
  exportedAt: string;
}

export interface GeometryProblemDraft {
  title: string;
  description?: string;
  boxSize: BoxSize;
  operations: GeometryOperation[];
}

const operationTypes: OperationType[] = ['through_hole', 'blind_hole', 'remove_box'];
const axes: Axis[] = ['x', 'y', 'z'];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isPositiveInteger(value: unknown) {
  return Number.isInteger(value) && Number(value) > 0;
}

function readNumberTuple(value: unknown, length: 2): [number, number];
function readNumberTuple(value: unknown, length: 3): [number, number, number];
function readNumberTuple(value: unknown, length: 2 | 3) {
  if (!Array.isArray(value) || value.length !== length || !value.every((item) => Number.isFinite(item))) {
    throw new Error(`需要 ${length} 个数字组成的位置或尺寸。`);
  }
  return value.map((item) => Math.floor(Number(item)));
}

function readBoxSize(value: unknown): BoxSize {
  if (!isRecord(value) || !isPositiveInteger(value.x) || !isPositiveInteger(value.y) || !isPositiveInteger(value.z)) {
    throw new Error('JSON 中缺少正确的 boxSize，x、y、z 都必须是正整数。');
  }

  return {
    x: Math.floor(Number(value.x)),
    y: Math.floor(Number(value.y)),
    z: Math.floor(Number(value.z)),
  };
}

function readAxis(value: unknown): Axis {
  if (!axes.includes(value as Axis)) {
    throw new Error('操作方向只能是 x、y、z。');
  }
  return value as Axis;
}

function readOperation(value: unknown, index: number): GeometryOperation {
  if (!isRecord(value)) {
    throw new Error(`第 ${index + 1} 个操作不是有效对象。`);
  }

  if (!operationTypes.includes(value.type as OperationType)) {
    throw new Error(`第 ${index + 1} 个操作类型不支持。`);
  }

  if (!isRecord(value.params)) {
    throw new Error(`第 ${index + 1} 个操作缺少 params。`);
  }

  const base = {
    id: typeof value.id === 'string' && value.id ? value.id : `imported-operation-${index + 1}`,
    label: typeof value.label === 'string' && value.label ? value.label : `导入的操作 ${index + 1}`,
    color: typeof value.color === 'string' && value.color ? value.color : '#0ea5e9',
    enabled: typeof value.enabled === 'boolean' ? value.enabled : true,
  };

  if (value.type === 'through_hole') {
    return {
      ...base,
      type: 'through_hole',
      params: {
        axis: readAxis(value.params.axis),
        crossSectionSize: readNumberTuple(value.params.crossSectionSize, 2),
        crossSectionStart: readNumberTuple(value.params.crossSectionStart, 2),
      },
    };
  }

  if (value.type === 'blind_hole') {
    if (value.params.entryFace !== 'min' && value.params.entryFace !== 'max') {
      throw new Error(`第 ${index + 1} 个非贯穿孔缺少正确的 entryFace。`);
    }

    if (!Number.isFinite(value.params.depth)) {
      throw new Error(`第 ${index + 1} 个非贯穿孔缺少正确的 depth。`);
    }

    return {
      ...base,
      type: 'blind_hole',
      params: {
        axis: readAxis(value.params.axis),
        entryFace: value.params.entryFace,
        depth: Math.floor(Number(value.params.depth)),
        crossSectionSize: readNumberTuple(value.params.crossSectionSize, 2),
        crossSectionStart: readNumberTuple(value.params.crossSectionStart, 2),
      },
    };
  }

  return {
    ...base,
    type: 'remove_box',
    params: {
      start: readNumberTuple(value.params.start, 3),
      size: readNumberTuple(value.params.size, 3),
    },
  };
}

function readProblemData(value: unknown): GeometryProblemDraft {
  if (!isRecord(value)) {
    throw new Error('JSON 文件内容不是有效题目对象。');
  }

  const boxSize = readBoxSize(value.boxSize);
  if (!Array.isArray(value.operations)) {
    throw new Error('JSON 中 operations 必须是数组。');
  }

  return {
    title: typeof value.title === 'string' && value.title ? value.title : '导入的几何题目',
    description: typeof value.description === 'string' ? value.description : undefined,
    boxSize,
    operations: value.operations.map(readOperation),
  };
}

export function parseGeometryProblemData(value: unknown): GeometryProblemDraft {
  return readProblemData(value);
}

function withSaveTime(problem: GeometryProblemDraft, createdAt?: string): SavedGeometryProblem {
  const now = new Date().toISOString();
  return {
    version: EXPORT_VERSION,
    title: problem.title,
    description: problem.description,
    boxSize: problem.boxSize,
    operations: problem.operations,
    createdAt: createdAt ?? now,
    updatedAt: now,
  };
}

function readStoredProblem(raw: string): SavedGeometryProblem | undefined {
  try {
    const parsed = JSON.parse(raw);
    const problem = readProblemData(parsed);
    return {
      ...withSaveTime(problem, typeof parsed.createdAt === 'string' ? parsed.createdAt : undefined),
      updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : new Date().toISOString(),
    };
  } catch (error) {
    console.warn('[GeoVision] 读取本地题目失败', error);
    return undefined;
  }
}

export function saveCurrentProblem(problem: GeometryProblemDraft) {
  const existing = loadCurrentProblem();
  const saved = withSaveTime(problem, existing?.createdAt);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(saved));
  return saved;
}

export function loadCurrentProblem(): SavedGeometryProblem | undefined {
  const raw = localStorage.getItem(STORAGE_KEY);
  return raw ? readStoredProblem(raw) : undefined;
}

export function clearCurrentProblem() {
  localStorage.removeItem(STORAGE_KEY);
}

export function exportCurrentProblemAsJson(problem: GeometryProblemDraft) {
  const exported: ExportedGeometryProblem = {
    version: EXPORT_VERSION,
    title: problem.title,
    description: problem.description,
    boxSize: problem.boxSize,
    operations: problem.operations,
    exportedAt: new Date().toISOString(),
  };
  const json = JSON.stringify(exported, null, 2);
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const link = document.createElement('a');
  link.href = url;
  link.download = `geovision-problem-${timestamp}.json`;
  link.click();
  URL.revokeObjectURL(url);
  return exported;
}

export function importProblemFromJson(file: File): Promise<GeometryProblemDraft> {
  return file.text().then((content) => {
    try {
      return readProblemData(JSON.parse(content));
    } catch (error) {
      const message = error instanceof Error ? error.message : 'JSON 文件格式不正确。';
      throw new Error(message);
    }
  });
}
