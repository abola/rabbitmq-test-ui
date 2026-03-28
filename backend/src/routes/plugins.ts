import { FastifyInstance } from 'fastify';
import { kubectlExecutor } from '../services/kubectl-executor.js';

export async function pluginRoutes(fastify: FastifyInstance) {
  // List plugins
  fastify.get('/plugins', async (_request, reply) => {
    const plugins = await kubectlExecutor.listPlugins();
    reply.send({ success: true, data: plugins });
  });

  // Enable plugin
  fastify.post('/plugins/:name/enable', async (request, reply) => {
    const { name } = request.params as { name: string };
    if (!kubectlExecutor.validatePluginName(name)) {
      reply.status(400).send({
        success: false,
        error: { code: 'INVALID_PLUGIN', message: `Invalid or disallowed plugin: ${name}`, statusCode: 400 },
      });
      return;
    }
    const output = await kubectlExecutor.enablePlugin(name);
    reply.send({ success: true, data: { message: output.trim() } });
  });

  // Disable plugin
  fastify.post('/plugins/:name/disable', async (request, reply) => {
    const { name } = request.params as { name: string };
    if (!kubectlExecutor.validatePluginName(name)) {
      reply.status(400).send({
        success: false,
        error: { code: 'INVALID_PLUGIN', message: `Invalid or disallowed plugin: ${name}`, statusCode: 400 },
      });
      return;
    }
    const output = await kubectlExecutor.disablePlugin(name);
    reply.send({ success: true, data: { message: output.trim() } });
  });
}
