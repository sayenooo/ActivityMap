/**
 * Shared API adapter for the Expo app.
 * Access tokens stay in memory and are never included in thrown errors.
 */
import { resolveApiBaseUrl, apiTimeoutMs } from './apiConfig.ts';

export const BASE_URL = resolveApiBaseUrl(
  process.env.EXPO_PUBLIC_ACTIVITYMAP_API_BASE_URL ?? 'http://10.0.2.2:8000',
);

/** An HTTP validation status, without exposing server internals. */
export class ApiHttpError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiHttpError';
    this.status = status;
  }
}

export async function api<T>(
  path: string,
  token?: string,
  method = 'GET',
  body?: unknown,
  transport: typeof fetch = fetch,
): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), apiTimeoutMs(path, method));
  let response: Response;
  let text: string;
  try {
    response = await transport(BASE_URL + '/api/v1' + path, {
      method,
      // Best-effort defense: do not follow redirects with credentials.
      // Validate behavior on a physical Android device: native fetch redirect
      // handling is not identical to browser fetch.
      redirect: 'error',
      headers: {
        Accept: 'application/json',
        ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
        ...(token ? { Authorization: 'Bearer ' + token } : {}),
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      signal: controller.signal,
    });
    // Keep the timeout active until the ENTIRE response has been read.
    // A server can return headers promptly but stall the response body.
    text = await response.text();
  } catch (error) {
    if (controller.signal.aborted || (error instanceof Error && error.name === 'AbortError')) {
      throw new Error('Request timed out. Check your network and retry.');
    }
    throw new Error('Cannot connect to ActivityMap. Check your network and backend address.');
  } finally {
    clearTimeout(timer);
  }

  let result: unknown;
  try {
    result = text ? JSON.parse(text) as unknown : null;
  } catch {
    if (response.ok) throw new Error('Server returned an invalid response. Please retry.');
    result = null;
  }

  if (!response.ok) {
    if (response.status === 401) throw new ApiHttpError('Please sign in again.',401);
    if (response.status === 429) throw new ApiHttpError('Too many requests. Try again later.',429);
    if (response.status >= 500) throw new ApiHttpError('ActivityMap server is temporarily unavailable.',response.status);
    const detail = result && typeof result === 'object' && 'detail' in result
      ? (result as { detail: unknown }).detail : null;
    throw new ApiHttpError(typeof detail === 'string' ? detail : 'Request rejected. Check the entered values.', response.status);
  }
  return result as T;
}
