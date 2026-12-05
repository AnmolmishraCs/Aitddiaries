import { afterEach, describe, expect, it } from 'vitest';
import type { FastifyInstance } from 'fastify';
import { buildApp } from '../src/app';

let app: FastifyInstance | undefined;
afterEach(async () => {
  await app?.close();
  app = undefined;
});

describe('server', () => {
  it('answers /health', async () => {
    app = await buildApp({ staticDir: '/definitely/not/here' });
    const res = await app.inject({ method: 'GET', url: '/health' });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toMatchObject({ ok: true, service: 'aitddiaries' });
  });

  it('sends basic security headers', async () => {
    app = await buildApp({ staticDir: '/definitely/not/here' });
    const res = await app.inject({ method: 'GET', url: '/health' });
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['referrer-policy']).toBe('no-referrer');
  });

  it('returns 404 for unknown routes without leaking details', async () => {
    app = await buildApp({ staticDir: '/definitely/not/here' });
    const res = await app.inject({ method: 'GET', url: '/nope' });
    expect(res.statusCode).toBe(404);
    expect(res.body).not.toMatch(/stack|node_modules/i);
  });
});
