import { FastifyInstance } from 'fastify';
import { rabbitmqClient, RabbitMQClient } from '../services/rabbitmq-client.js';

export async function exchangeRoutes(fastify: FastifyInstance) {
  // List all exchanges
  fastify.get('/exchanges', async (_request, reply) => {
    const data = await rabbitmqClient.get('/exchanges');
    reply.send({ success: true, data });
  });

  // List exchanges by vhost
  fastify.get('/exchanges/:vhost', async (request, reply) => {
    const { vhost } = request.params as { vhost: string };
    const data = await rabbitmqClient.get(`/exchanges/${RabbitMQClient.encodeVhost(vhost)}`);
    reply.send({ success: true, data });
  });

  // Get single exchange
  fastify.get('/exchanges/:vhost/:name', async (request, reply) => {
    const { vhost, name } = request.params as { vhost: string; name: string };
    const data = await rabbitmqClient.get(
      `/exchanges/${RabbitMQClient.encodeVhost(vhost)}/${encodeURIComponent(name)}`
    );
    reply.send({ success: true, data });
  });

  // Create exchange
  fastify.put('/exchanges/:vhost/:name', async (request, reply) => {
    const { vhost, name } = request.params as { vhost: string; name: string };
    await rabbitmqClient.put(
      `/exchanges/${RabbitMQClient.encodeVhost(vhost)}/${encodeURIComponent(name)}`,
      request.body
    );
    reply.status(201).send({ success: true, data: null });
  });

  // Delete exchange
  fastify.delete('/exchanges/:vhost/:name', async (request, reply) => {
    const { vhost, name } = request.params as { vhost: string; name: string };
    await rabbitmqClient.del(
      `/exchanges/${RabbitMQClient.encodeVhost(vhost)}/${encodeURIComponent(name)}`
    );
    reply.status(204).send();
  });
}
