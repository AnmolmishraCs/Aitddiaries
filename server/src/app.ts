import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import fastifyStatic from '@fastify/static';
import Fastify, { type FastifyInstance } from 'fastify';

export interface AppOptions {
  /** Folder with the built client. Defaults to client/dist. Skipped when it does not exist. */
  staticDir?: string;
  logger?: boolean;
}

export async function buildApp(options: AppOptions = {}): Promise<FastifyInstance> {
  const app = Fastify({ logger: options.logger ?? false });

  app.addHook('onRequest', async (_request, reply) => {
    reply.header('X-Content-Type-Options', 'nosniff');
    reply.header('Referrer-Policy', 'no-referrer');
  });

  app.get('/health', async () => ({
    ok: true,
    service: 'aitddiaries',
    time: new Date().toISOString(),
  }));

  const staticDir =
    options.staticDir ?? fileURLToPath(new URL('../../client/dist', import.meta.url));
  if (existsSync(staticDir)) await app.register(fastifyStatic, { root: staticDir });

  return app;
}
