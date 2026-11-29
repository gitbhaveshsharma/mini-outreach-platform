import { NextRequest, NextResponse } from 'next/server';
import { COOKIE_NAME } from './config/constants';
import { ROUTES } from './config/routes';
export function middleware(request: NextRequest) {
  const hasSession = Boolean(request.cookies.get(COOKIE_NAME)?.value);
  const isLogin = request.nextUrl.pathname === ROUTES.login;
  if (!hasSession && !isLogin) return NextResponse.redirect(new URL(ROUTES.login, request.url));
  if (hasSession && isLogin) return NextResponse.redirect(new URL(ROUTES.dashboard, request.url));
  return NextResponse.next();
}
export const config = { matcher: ['/((?!_next|favicon.ico).*)'] };
