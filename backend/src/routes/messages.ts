import { FastifyInstance } from 'fastify';
import { rabbitmqClient, RabbitMQClient } from '../services/rabbitmq-client.js';

export async function messageRoutes(fastify: FastifyInstance) {
  // Publish message
  fastify.post('/exchanges/:vhost/:name/publish', async (request, reply) => {
    const { vhost, name } = request.params as { vhost: string; name: string };
    const data = await rabbitmqClient.post(
      `/exchanges/${RabbitMQClient.encodeVhost(vhost)}/${encodeURIComponent(name)}/publish`,
      request.body
    );
    reply.send({ success: true, data });
  });
}
