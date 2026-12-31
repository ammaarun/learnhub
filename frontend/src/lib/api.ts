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

type RefreshHandler = () => Promise<string | null>;

let refreshHandler: RefreshHandler | null = null;
let inFlightRefresh: Promise<string | null> | null = null;

export function configureAuthRefresh(handler: RefreshHandler | null) {
  refreshHandler = handler;
}

function shouldAttemptRefresh(path: string, token?: string | null): boolean {
  if (!token || !refreshHandler) return false;
  return (
    path !== '/auth/login' &&
    path !== '/auth/refresh' &&
    path !== '/auth/register' &&
    path !== '/auth/logout'
  );
}

async function runSingleFlightRefresh(): Promise<string | null> {
  if (!refreshHandler) return null;
  if (!inFlightRefresh) {
    inFlightRefresh = refreshHandler().finally(() => {
      inFlightRefresh = null;
    });
  }
  return inFlightRefresh;
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
  token?: string | null,
  isRetry = false,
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

  // On 401, attempt a single shared refresh + one retry (never for login/refresh/register/logout).
  if (response.status === 401 && !isRetry && shouldAttemptRefresh(path, token)) {
    const newAccessToken = await runSingleFlightRefresh();
    if (newAccessToken) {
      return apiRequest<T>(path, options, newAccessToken, true);
    }
  }

  if (!response.ok) {
    let message =
      response.status === 429
        ? 'Too many attempts. Please wait a moment and try again.'
        : `Request failed (${response.status})`;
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
