export const MIDDLEWARE_MATCHER = '/((?!api(?:/|$)|_next(?:/|$)|static(?:/|$)|.*\\.[^/]+$).*)';

export function isMiddlewarePageRoute(pathname: string) {
  return !(
    pathname === '/api' ||
    pathname.startsWith('/api/') ||
    pathname === '/_next' ||
    pathname.startsWith('/_next/') ||
    pathname === '/static' ||
    pathname.startsWith('/static/') ||
    /\.[^/]+$/.test(pathname)
  );
}

export function getMiddlewareRedirect(
  pathname: string,
  hasSession: boolean,
  loginRoute: string,
  dashboardRoute: string,
) {
  if (!isMiddlewarePageRoute(pathname)) return null;
  const isLogin = pathname === loginRoute;
  if (!hasSession && !isLogin) return loginRoute;
  if (hasSession && isLogin) return dashboardRoute;
  return null;
}
