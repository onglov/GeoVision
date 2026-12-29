import type { GeometryOperation } from '../core/operations/operationTypes';
import type { BoxSize } from '../types/geometry';
import { request } from './request';

export interface ProblemSaveDTO {
  title: string;
  description?: string;
  boxSize: BoxSize;
  operations: GeometryOperation[];
  surfaceArea: number;
  removedCount: number;
  remainingCount: number;
  visibility: 'private' | 'public';
}

export interface BackendProblem {
  id: number;
  title: string;
  description?: string;
  boxSize: BoxSize;
  operations: GeometryOperation[];
  surfaceArea?: number;
  removedCount?: number;
  remainingCount?: number;
  isTemplate?: number;
  visibility?: 'private' | 'public';
  createTime?: string;
  updateTime?: string;
}

export function createProblem(data: ProblemSaveDTO) {
  return request<number>('/problems', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export function listProblems() {
  return request<BackendProblem[]>('/problems');
}

export function getProblem(id: number) {
  return request<BackendProblem>(`/problems/${id}`);
}

export function updateProblem(id: number, data: ProblemSaveDTO) {
  return request<boolean>(`/problems/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

export function deleteProblem(id: number) {
  return request<boolean>(`/problems/${id}`, {
    method: 'DELETE',
  });
}
