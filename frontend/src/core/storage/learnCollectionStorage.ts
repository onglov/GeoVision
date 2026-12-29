export type LearnProblemSource = 'template' | 'backend' | 'local';

export interface LearnCollectionProblem {
  key: string;
  id: string | number;
  source: LearnProblemSource;
  title: string;
  description: string;
  tags: string[];
  difficulty: string;
  surfaceArea?: number;
  addedAt: string;
  note?: string;
}

const FAVORITE_KEY = 'geovision_favorite_problems';
const WRONG_KEY = 'geovision_wrong_problems';

export function createProblemKey(source: LearnProblemSource, id: string | number) {
  return `${source}:${id}`;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function normalizeProblem(value: unknown): LearnCollectionProblem | undefined {
  if (!isRecord(value)) {
    return undefined;
  }

  const source = value.source;
  const id = value.id;
  if ((source !== 'template' && source !== 'backend' && source !== 'local') || (typeof id !== 'string' && typeof id !== 'number')) {
    return undefined;
  }

  const key = typeof value.key === 'string' && value.key ? value.key : createProblemKey(source, id);
  return {
    key,
    id,
    source,
    title: typeof value.title === 'string' && value.title ? value.title : '未命名题目',
    description: typeof value.description === 'string' ? value.description : '',
    tags: Array.isArray(value.tags) ? value.tags.filter((tag): tag is string => typeof tag === 'string') : [],
    difficulty: typeof value.difficulty === 'string' && value.difficulty ? value.difficulty : '练习',
    surfaceArea: Number.isFinite(value.surfaceArea) ? Number(value.surfaceArea) : undefined,
    addedAt: typeof value.addedAt === 'string' && value.addedAt ? value.addedAt : new Date().toISOString(),
    note: typeof value.note === 'string' ? value.note : undefined,
  };
}

function readProblems(storageKey: string) {
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) {
      return [];
    }

    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }

    const problems = parsed.map(normalizeProblem).filter((problem): problem is LearnCollectionProblem => Boolean(problem));
    return [...new Map(problems.map((problem) => [problem.key, problem])).values()];
  } catch (error) {
    console.warn('[GeoVision] 读取学习收藏数据失败', error);
    return [];
  }
}

function writeProblems(storageKey: string, problems: LearnCollectionProblem[]) {
  localStorage.setItem(storageKey, JSON.stringify(problems));
}

function addProblem(storageKey: string, problem: LearnCollectionProblem) {
  const normalized = normalizeProblem({
    ...problem,
    key: problem.key || createProblemKey(problem.source, problem.id),
    addedAt: problem.addedAt || new Date().toISOString(),
  });
  if (!normalized) {
    return;
  }

  const problems = readProblems(storageKey);
  writeProblems(storageKey, [normalized, ...problems.filter((item) => item.key !== normalized.key)]);
}

function removeProblem(storageKey: string, problemKey: string) {
  writeProblems(
    storageKey,
    readProblems(storageKey).filter((problem) => problem.key !== problemKey),
  );
}

function hasProblem(storageKey: string, problemKey: string) {
  return readProblems(storageKey).some((problem) => problem.key === problemKey);
}

export function getFavoriteProblems() {
  return readProblems(FAVORITE_KEY);
}

export function addFavoriteProblem(problem: LearnCollectionProblem) {
  addProblem(FAVORITE_KEY, problem);
}

export function removeFavoriteProblem(problemKey: string) {
  removeProblem(FAVORITE_KEY, problemKey);
}

export function isFavoriteProblem(problemKey: string) {
  return hasProblem(FAVORITE_KEY, problemKey);
}

export function getWrongProblems() {
  return readProblems(WRONG_KEY);
}

export function addWrongProblem(problem: LearnCollectionProblem) {
  addProblem(WRONG_KEY, problem);
}

export function removeWrongProblem(problemKey: string) {
  removeProblem(WRONG_KEY, problemKey);
}

export function isWrongProblem(problemKey: string) {
  return hasProblem(WRONG_KEY, problemKey);
}
