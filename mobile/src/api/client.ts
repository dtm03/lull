import { API_BASE_URL } from '../config';
import { clearTokens, loadTokens, saveTokens, StoredTokens } from './tokenStorage';

export class ApiError extends Error {
  readonly status: number;
  readonly fieldErrors?: Record<string, string>;

  constructor(status: number, message: string, fieldErrors?: Record<string, string>) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

let tokens: StoredTokens | null = null;
let sessionLostHandler: (() => void) | null = null;
/** Shared across callers so concurrent 401s trigger exactly one refresh. */
let inFlightRefresh: Promise<boolean> | null = null;

export function setTokens(next: StoredTokens | null): void {
  tokens = next;
}

export function getAccessToken(): string | null {
  return tokens?.accessToken ?? null;
}

export async function restoreTokens(): Promise<StoredTokens | null> {
  tokens = await loadTokens();
  return tokens;
}

export async function persistTokens(next: StoredTokens): Promise<void> {
  tokens = next;
  await saveTokens(next);
}

export async function forgetTokens(): Promise<void> {
  tokens = null;
  await clearTokens();
}

/** Called when the refresh token is gone too, so the UI can drop back to the login screen. */
export function onSessionLost(handler: (() => void) | null): void {
  sessionLostHandler = handler;
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  body?: unknown;
  /** Skips the bearer header, for login and registration. */
  anonymous?: boolean;
}

export async function api<T>(path: string, options: RequestOptions = {}): Promise<T> {
  return send<T>(path, options, true);
}

/** Multipart upload; the browser/RN runtime sets the boundary itself. */
export async function apiUpload<T>(path: string, form: FormData): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    method: 'POST',
    headers: authHeaders({}),
    body: form,
  });
  if (response.status === 401 && (await refreshSession())) {
    const retry = await fetch(`${API_BASE_URL}${path}`, {
      method: 'POST',
      headers: authHeaders({}),
      body: form,
    });
    return parse<T>(retry);
  }
  return parse<T>(response);
}

async function send<T>(path: string, options: RequestOptions, allowRetry: boolean): Promise<T> {
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    method: options.method ?? 'GET',
    headers: options.anonymous ? headers : authHeaders(headers),
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
  });

  if (response.status === 401 && allowRetry && !options.anonymous) {
    if (await refreshSession()) {
      return send<T>(path, options, false);
    }
  }
  return parse<T>(response);
}

function authHeaders(base: Record<string, string>): Record<string, string> {
  return tokens ? { ...base, Authorization: `Bearer ${tokens.accessToken}` } : base;
}

async function parse<T>(response: Response): Promise<T> {
  if (response.status === 204) {
    return undefined as T;
  }

  const text = await response.text();
  const payload = text ? safeJson(text) : null;

  if (!response.ok) {
    const detail =
      (payload as { detail?: string; message?: string } | null)?.detail ??
      (payload as { message?: string } | null)?.message ??
      `Request failed (${response.status})`;
    const fieldErrors = (payload as { fieldErrors?: Record<string, string> } | null)?.fieldErrors;
    throw new ApiError(response.status, detail, fieldErrors);
  }
  return payload as T;
}

function safeJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return { detail: text };
  }
}

/**
 * Exchanges the refresh token for a new pair. The backend rotates refresh tokens, so the result
 * must be stored even when the caller only wanted a new access token.
 */
async function refreshSession(): Promise<boolean> {
  if (!tokens?.refreshToken) {
    return false;
  }
  if (!inFlightRefresh) {
    const refreshToken = tokens.refreshToken;
    inFlightRefresh = (async () => {
      try {
        const response = await fetch(`${API_BASE_URL}/api/auth/refresh`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ refreshToken }),
        });
        if (!response.ok) {
          await forgetTokens();
          sessionLostHandler?.();
          return false;
        }
        const next = (await response.json()) as StoredTokens;
        await persistTokens({
          accessToken: next.accessToken,
          refreshToken: next.refreshToken,
        });
        return true;
      } catch {
        return false;
      } finally {
        inFlightRefresh = null;
      }
    })();
  }
  return inFlightRefresh;
}
