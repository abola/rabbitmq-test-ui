import { FastifyInstance } from 'fastify';
import { rabbitmqClient } from '../services/rabbitmq-client.js';

export async function overviewRoutes(fastify: FastifyInstance) {
  fastify.get('/overview', async (_request, reply) => {
    const data = await rabbitmqClient.get('/overview');
    reply.send({ success: true, data });
  });

  fastify.get('/nodes', async (_request, reply) => {
    const data = await rabbitmqClient.get('/nodes');
    reply.send({ success: true, data });
  });

  // Health check
  fastify.get('/health/live', async (_request, reply) => {
    reply.send({ status: 'ok' });
  });

  fastify.get('/health/ready', async (_request, reply) => {
    try {
      await rabbitmqClient.get('/overview');
      reply.send({ status: 'ok', rabbitmq: 'connected' });
    } catch {
      reply.status(503).send({ status: 'error', rabbitmq: 'disconnected' });
    }
  });
}
