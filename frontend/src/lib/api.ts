const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? '/api';

export interface HealthResponse {
  status: string;
  service: string;
  aiMode: string;
  timestamp: string;
}

export class ApiRequestError extends Error {
  status: number;
  fieldErrors?: Record<string, string>;

  constructor(message: string, status: number, fieldErrors?: Record<string, string>) {
    super(message);
    this.name = 'ApiRequestError';
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
  token?: string | null,
): Promise<T> {
  const headers = new Headers(options.headers);
  headers.set('Accept', 'application/json');
  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers,
    });
  } catch {
    throw new ApiRequestError(
      'Unable to reach the LearnHub backend API. Start Spring Boot / Docker Compose and try again.',
      0,
    );
  }

  if (!response.ok) {
    let message = `Request failed (${response.status})`;
    let fieldErrors: Record<string, string> | undefined;
    try {
      const payload = (await response.json()) as {
        message?: string;
        fieldErrors?: Record<string, string>;
      };
      if (payload.message) message = payload.message;
      if (payload.fieldErrors) fieldErrors = payload.fieldErrors;
    } catch {
      // Ignore non-JSON error bodies
    }
    throw new ApiRequestError(message, response.status, fieldErrors);
  }

  return (await response.json()) as T;
}

export async function checkBackendHealth(): Promise<HealthResponse | null> {
  try {
    return await apiRequest<HealthResponse>('/health');
  } catch {
    return null;
  }
}
