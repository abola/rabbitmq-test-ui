import { FastifyError, FastifyReply, FastifyRequest } from 'fastify';

interface AppError extends Error {
  code?: string;
  statusCode?: number;
}

export function errorHandler(error: FastifyError | AppError, _request: FastifyRequest, reply: FastifyReply) {
  const statusCode = (error as AppError).statusCode || error.statusCode || 500;
  const code = (error as AppError).code || 'INTERNAL_ERROR';

  reply.status(statusCode).send({
    success: false,
    error: {
      code,
      message: error.message || 'Internal server error',
      statusCode,
    },
  });
}
