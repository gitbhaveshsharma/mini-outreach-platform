import { NextRequest, NextResponse } from 'next/server';
import { COOKIE_NAME } from './config/constants';
import { ROUTES } from './config/routes';
import { getMiddlewareRedirect, isMiddlewarePageRoute } from './middleware-policy';

export function middleware(request: NextRequest) {
  const pathname = request.nextUrl.pathname;
  if (!isMiddlewarePageRoute(pathname)) return NextResponse.next();

  const redirectTo = getMiddlewareRedirect(
    pathname,
    Boolean(request.cookies.get(COOKIE_NAME)?.value),
    ROUTES.login,
    ROUTES.dashboard,
  );
  if (redirectTo) {
    const status = request.method === 'GET' || request.method === 'HEAD' ? 307 : 303;
    return NextResponse.redirect(new URL(redirectTo, request.url), status);
  }

  return NextResponse.next();
}

export const config = { matcher: ['/((?!api(?:/|$)|_next(?:/|$)|static(?:/|$)|.*\\.[^/]+$).*)'] };
