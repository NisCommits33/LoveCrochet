// Only paths on this site are valid after signing in.
export function safeNext(path, fallback = '/account') {
  return typeof path === 'string' && /^\/(?![/\\])/.test(path) && !/[\r\n]/.test(path) ? path : fallback;
}
