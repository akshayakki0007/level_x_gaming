import { setReachable } from './connection';

/** API base including /api, e.g. https://levelx.example.com/api */
export const API_URL = (process.env.EXPO_PUBLIC_API_URL ?? '').replace(/\/+$/, '');

/** One error type for every failed call (spec Section 3). status 0 = no response. */
export class ApiError extends Error {
  status: number;
  errors: Record<string, string[]>;

  constructor(message: string, status: number, errors: Record<string, string[]> = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.errors = errors;
  }

  /** The first message for a field, for showing under an input. */
  field(name: string): string | undefined {
    return this.errors[name]?.[0];
  }
}

let token: string | null = null;
let onUnauthorized: (() => void) | null = null;

export function setToken(value: string | null) {
  token = value;
}

/** Called once when any request gets a 401 (token missing or expired). */
export function setUnauthorizedHandler(handler: (() => void) | null) {
  onUnauthorized = handler;
}

const TIMEOUT_MS = 15000;

export async function api<T = unknown>(
  path: string,
  options: { method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'; body?: unknown; signal?: AbortSignal } = {},
): Promise<T> {
  const { method = 'GET', body } = options;
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  options.signal?.addEventListener('abort', () => controller.abort());

  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: controller.signal,
    });
  } catch (e) {
    if (options.signal?.aborted) throw e; // cancelled by the caller, not a network problem
    setReachable(false);
    throw new ApiError("Can't reach the café server", 0);
  } finally {
    clearTimeout(timer);
  }
  setReachable(true);

  if (res.status === 204) return undefined as T;

  let data: any = null;
  const text = await res.text();
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = null;
    }
  }

  if (res.ok) return data as T;

  switch (res.status) {
    case 401:
      onUnauthorized?.();
      throw new ApiError('Your session ended. Please log in again.', 401);
    case 404:
      throw new ApiError(data?.message && !/not found/i.test(data.message) ? data.message : 'This was deleted.', 404);
    case 422:
      throw new ApiError(data?.message ?? 'Please check the details.', 422, data?.errors ?? {});
    case 429:
      throw new ApiError('Too many attempts. Please wait a minute and try again.', 429);
    default:
      if (res.status >= 500) throw new ApiError('Something went wrong on the server.', res.status);
      throw new ApiError(data?.message ?? `Request failed (${res.status}).`, res.status);
  }
}

/** Message to show for any error from a call. */
export function errorMessage(e: unknown): string {
  if (e instanceof ApiError) {
    // For a 422 without a field the UI handles, the first field message is clearer than Laravel's summary.
    if (e.status === 422) {
      const first = Object.values(e.errors)[0]?.[0];
      return first ?? e.message;
    }
    return e.message;
  }
  return e instanceof Error ? e.message : 'Something went wrong.';
}
