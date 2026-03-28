import { FastifyInstance } from 'fastify';
import { rabbitmqClient, RabbitMQClient } from '../services/rabbitmq-client.js';

export async function queueRoutes(fastify: FastifyInstance) {
  // List all queues
  fastify.get('/queues', async (_request, reply) => {
    const data = await rabbitmqClient.get('/queues');
    reply.send({ success: true, data });
  });

  // List queues by vhost
  fastify.get('/queues/:vhost', async (request, reply) => {
    const { vhost } = request.params as { vhost: string };
    const data = await rabbitmqClient.get(`/queues/${RabbitMQClient.encodeVhost(vhost)}`);
    reply.send({ success: true, data });
  });

  // Get single queue
  fastify.get('/queues/:vhost/:name', async (request, reply) => {
    const { vhost, name } = request.params as { vhost: string; name: string };
    const data = await rabbitmqClient.get(
      `/queues/${RabbitMQClient.encodeVhost(vhost)}/${encodeURIComponent(name)}`
    );
    reply.send({ success: true, data });
  });

  // Create queue
  fastify.put('/queues/:vhost/:name', async (request, reply) => {
    const { vhost, name } = request.params as { vhost: string; name: string };
    await rabbitmqClient.put(
      `/queues/${RabbitMQClient.encodeVhost(vhost)}/${encodeURIComponent(name)}`,
      request.body
    );
    reply.status(201).send({ success: true, data: null });
  });

  // Delete queue
  fastify.delete('/queues/:vhost/:name', async (request, reply) => {
    const { vhost, name } = request.params as { vhost: string; name: string };
    await rabbitmqClient.del(
      `/queues/${RabbitMQClient.encodeVhost(vhost)}/${encodeURIComponent(name)}`
    );
    reply.status(204).send();
  });

  // Purge queue
  fastify.delete('/queues/:vhost/:name/contents', async (request, reply) => {
    const { vhost, name } = request.params as { vhost: string; name: string };
    await rabbitmqClient.del(
      `/queues/${RabbitMQClient.encodeVhost(vhost)}/${encodeURIComponent(name)}/contents`
    );
    reply.status(204).send();
  });

  // Get messages from queue
  fastify.post('/queues/:vhost/:name/get', async (request, reply) => {
    const { vhost, name } = request.params as { vhost: string; name: string };
    const data = await rabbitmqClient.post(
      `/queues/${RabbitMQClient.encodeVhost(vhost)}/${encodeURIComponent(name)}/get`,
      request.body
    );
    reply.send({ success: true, data });
  });
}
