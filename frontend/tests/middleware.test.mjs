import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { getMiddlewareRedirect, isMiddlewarePageRoute } from '../src/middleware-policy.ts';

test('middleware skips API login requests and redirects protected pages', () => {
  const source = readFileSync(new URL('../src/middleware.ts', import.meta.url), 'utf8');
  const matcher = source.match(/matcher: \['([^']+)'\]/)?.[1];
  assert.ok(matcher, 'middleware exports a matcher');
  const matchesMiddleware = new RegExp(matcher.replace(/^\/\(/, '^').replace(/\)$/, '$'));
  assert.equal(matchesMiddleware.test('api/auth/login'), false);
  assert.equal(matchesMiddleware.test('dashboard'), true);
  assert.equal(isMiddlewarePageRoute('/api/auth/login'), false);
  assert.equal(getMiddlewareRedirect('/api/auth/login', false, '/login', '/dashboard'), null);
  assert.equal(getMiddlewareRedirect('/dashboard', false, '/login', '/dashboard'), '/login');
});
