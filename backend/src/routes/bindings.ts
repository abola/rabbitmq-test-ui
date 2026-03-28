import { FastifyInstance } from 'fastify';
import { rabbitmqClient, RabbitMQClient } from '../services/rabbitmq-client.js';

export async function bindingRoutes(fastify: FastifyInstance) {
  // List all bindings
  fastify.get('/bindings', async (_request, reply) => {
    const data = await rabbitmqClient.get('/bindings');
    reply.send({ success: true, data });
  });

  // List bindings by vhost
  fastify.get('/bindings/:vhost', async (request, reply) => {
    const { vhost } = request.params as { vhost: string };
    const data = await rabbitmqClient.get(`/bindings/${RabbitMQClient.encodeVhost(vhost)}`);
    reply.send({ success: true, data });
  });

  // List bindings between exchange and queue
  fastify.get('/bindings/:vhost/e/:exchange/q/:queue', async (request, reply) => {
    const { vhost, exchange, queue } = request.params as { vhost: string; exchange: string; queue: string };
    const v = RabbitMQClient.encodeVhost(vhost);
    const data = await rabbitmqClient.get(
      `/bindings/${v}/e/${encodeURIComponent(exchange)}/q/${encodeURIComponent(queue)}`
    );
    reply.send({ success: true, data });
  });

  // Create binding
  fastify.post('/bindings/:vhost/e/:exchange/q/:queue', async (request, reply) => {
    const { vhost, exchange, queue } = request.params as { vhost: string; exchange: string; queue: string };
    const v = RabbitMQClient.encodeVhost(vhost);
    await rabbitmqClient.post(
      `/bindings/${v}/e/${encodeURIComponent(exchange)}/q/${encodeURIComponent(queue)}`,
      request.body
    );
    reply.status(201).send({ success: true, data: null });
  });

  // Delete binding
  fastify.delete('/bindings/:vhost/e/:exchange/q/:queue/:propsKey', async (request, reply) => {
    const { vhost, exchange, queue, propsKey } = request.params as {
      vhost: string; exchange: string; queue: string; propsKey: string;
    };
    const v = RabbitMQClient.encodeVhost(vhost);
    await rabbitmqClient.del(
      `/bindings/${v}/e/${encodeURIComponent(exchange)}/q/${encodeURIComponent(queue)}/${encodeURIComponent(propsKey)}`
    );
    reply.status(204).send();
  });
}
