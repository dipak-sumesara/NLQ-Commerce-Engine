import Fastify, { FastifyInstance } from 'fastify';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { registerSearchRoutes, QueryParser } from './routes/search.js';

export interface AppDeps {
  llmParserService: QueryParser;
}

export async function buildApp(deps: AppDeps): Promise<FastifyInstance> {
  const app = Fastify({
    logger: {
      level: process.env.LOG_LEVEL ?? 'info'
    }
  });

  app.addHook('onRequest', async (request) => {
    request.log.info(
      {
        method: request.method,
        path: request.url,
        requestId: request.id
      },
      'Incoming request'
    );
    (request as { startTimeMs?: number }).startTimeMs = Date.now();
  });

  app.addHook('onResponse', async (request, reply) => {
    const startTimeMs = (request as { startTimeMs?: number }).startTimeMs ?? Date.now();
    const durationMs = Date.now() - startTimeMs;
    request.log.info(
      {
        method: request.method,
        path: request.url,
        statusCode: reply.statusCode,
        durationMs,
        requestId: request.id
      },
      'Request completed'
    );
  });

  app.get('/health', async () => {
    return {
      status: 'ok',
      service: 'conversational-product-discovery-engine',
      timestamp: new Date().toISOString()
    };
  });

  app.get('/test-ui', async (request, reply) => {
    try {
      const htmlPath = path.resolve(process.cwd(), 'public/test-ui.html');
      const html = await readFile(htmlPath, 'utf-8');
      return reply.type('text/html').send(html);
    } catch (error) {
      request.log.error({ error }, 'Failed to load test UI');
      return reply.status(500).send({ error: 'Unable to load test UI' });
    }
  });

  await registerSearchRoutes(app, deps.llmParserService);

  return app;
}
