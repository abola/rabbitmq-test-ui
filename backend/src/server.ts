import Fastify from 'fastify';
import cors from '@fastify/cors';
import rateLimit from '@fastify/rate-limit';
import { config } from './config.js';
import { errorHandler } from './middleware/error-handler.js';
import { registerAuth, authenticate } from './middleware/auth.js';
import { registerSecurityHeaders } from './middleware/security-headers.js';
import { auditLogger } from './middleware/audit-logger.js';
import { exchangeRoutes } from './routes/exchanges.js';
import { queueRoutes } from './routes/queues.js';
import { bindingRoutes } from './routes/bindings.js';
import { overviewRoutes } from './routes/overview.js';
import { pluginRoutes } from './routes/plugins.js';
import { messageRoutes } from './routes/messages.js';

const fastify = Fastify({
  logger: {
    level: process.env.LOG_LEVEL || 'info',
  },
});

async function start() {
  // CORS
  await fastify.register(cors, { origin: true, credentials: true });

  // Rate limiting
  await fastify.register(rateLimit, { max: 300, timeWindow: '1 minute' });

  // Security headers
  await registerSecurityHeaders(fastify);

  // Error handler
  fastify.setErrorHandler(errorHandler);

  // Auth routes (public)
  await fastify.register(async (app) => {
    await registerAuth(app);
  }, { prefix: '/api/v1' });

  // Protected API routes
  await fastify.register(async (app) => {
    // Apply auth in production, skip in dev for easier testing
    if (process.env.NODE_ENV === 'production') {
      app.addHook('onRequest', authenticate);
    }

    // Audit logging for mutations
    app.addHook('onRequest', auditLogger);

    await app.register(exchangeRoutes);
    await app.register(queueRoutes);
    await app.register(bindingRoutes);
    await app.register(overviewRoutes);
    await app.register(pluginRoutes);
    await app.register(messageRoutes);
  }, { prefix: '/api/v1' });

  try {
    await fastify.listen({ port: config.server.port, host: config.server.host });
    fastify.log.info(`Server running on http://${config.server.host}:${config.server.port}`);
  } catch (err) {
    fastify.log.error(err);
    process.exit(1);
  }
}

start();
