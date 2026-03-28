import { FastifyRequest, FastifyReply } from 'fastify';

interface AuditEntry {
  timestamp: string;
  method: string;
  url: string;
  user?: string;
  ip: string;
  statusCode?: number;
  duration?: number;
}

export function auditLogger(request: FastifyRequest, reply: FastifyReply, done: () => void) {
  const start = Date.now();
  const entry: AuditEntry = {
    timestamp: new Date().toISOString(),
    method: request.method,
    url: request.url,
    ip: request.ip,
  };

  // Only log mutating operations
  if (['POST', 'PUT', 'DELETE'].includes(request.method)) {
    reply.then(() => {
      entry.statusCode = reply.statusCode;
      entry.duration = Date.now() - start;
      try {
        const user = (request.user as { username?: string })?.username;
        if (user) entry.user = user;
      } catch { /* no auth */ }
      request.log.info({ audit: entry }, `AUDIT: ${entry.method} ${entry.url}`);
    }, () => { /* error already logged */ });
  }

  done();
}
