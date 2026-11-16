/**
 * Accept only the API origin. The shared client appends /api/v1 itself;
 * accepting /api/v1 here silently produces /api/v1/api/v1 and breaks login.
 * Credential-bearing requests must use TLS outside local emulator/loopback.
 */
export function resolveApiBaseUrl(value: string): string {
  const input = value.trim();
  let parsed: URL;
  try {
    parsed = new URL(input);
  } catch {
    throw new Error('Invalid ActivityMap API URL.');
  }
  if (parsed.username || parsed.password || parsed.search || parsed.hash) {
    throw new Error('ActivityMap API URL must not contain credentials, query parameters or fragments.');
  }
  const localHosts = new Set(['localhost', '127.0.0.1', '10.0.2.2', '[::1]']);
  const isLocalHttp = parsed.protocol === 'http:' && localHosts.has(parsed.hostname.toLowerCase());
  if (parsed.protocol !== 'https:' && !isLocalHttp) {
    throw new Error('ActivityMap API must use HTTPS except for local emulator/loopback development.');
  }
  if (parsed.pathname !== '/') {
    throw new Error('ActivityMap API URL must be a bare origin (no /api/v1 or other path).');
  }
  return parsed.origin;
}

/**
 * A sleeping free-tier API may take longer to start on the first public
 * discovery request. Do not silently retry writes or hold chat sends this long.
 */
export function apiTimeoutMs(path: string, method: string): number {
  if (method === 'GET' && path === '/activities') return 75_000;
  // A private JPEG upload may take longer over a mobile connection.
  // Never retry an upload automatically on timeout.
  if (method === 'POST' && path === '/me/avatar') return 60_000;
  return 20_000;
}
