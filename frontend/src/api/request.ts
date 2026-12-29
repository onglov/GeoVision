const baseURL = window.location.port === '5173' ? '/api' : 'http://localhost:8080/api';

export interface ApiResult<T> {
  code: number;
  message: string;
  data: T;
}

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status?: number,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  try {
    const response = await fetch(`${baseURL}${path}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
    });

    if (!response.ok) {
      throw new ApiError(`请求失败：${response.status}`, response.status);
    }

    const result = (await response.json()) as ApiResult<T>;
    if (result.code !== 200) {
      throw new ApiError(result.message || '后端接口返回失败。', result.code);
    }

    return result.data;
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }

    throw new ApiError('后端服务未连接，请确认 localhost:8080 是否启动。');
  }
}
