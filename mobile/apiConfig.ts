/**
 * Remote ActivityMap backends must use TLS because login and refresh requests
 * include credentials. Plain HTTP is allowed only for local development.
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
  return input.replace(/\/+$/, '');
}
