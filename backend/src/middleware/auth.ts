import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import jwt from '@fastify/jwt';
import cookie from '@fastify/cookie';
import bcrypt from 'bcryptjs';

// Simple in-memory user store (in production, use a database)
const users: Record<string, { passwordHash: string; role: string }> = {};

// Initialize default admin user
const ADMIN_PASSWORD = process.env.UI_ADMIN_PASSWORD || 'admin';
const JWT_SECRET = process.env.JWT_SECRET || 'rabbitmq-ui-secret-change-me';

async function initUsers() {
  const hash = await bcrypt.hash(ADMIN_PASSWORD, 10);
  users['admin'] = { passwordHash: hash, role: 'admin' };
}
initUsers();

export async function registerAuth(fastify: FastifyInstance) {
  await fastify.register(jwt, {
    secret: JWT_SECRET,
    cookie: { cookieName: 'token', signed: false },
  });

  await fastify.register(cookie);

  // Login endpoint
  fastify.post('/auth/login', async (request: FastifyRequest, reply: FastifyReply) => {
    const { username, password } = request.body as { username: string; password: string };

    if (!username || !password) {
      return reply.status(400).send({ success: false, error: { code: 'INVALID_INPUT', message: 'Username and password required', statusCode: 400 } });
    }

    const user = users[username];
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      return reply.status(401).send({ success: false, error: { code: 'AUTH_FAILED', message: 'Invalid credentials', statusCode: 401 } });
    }

    const token = fastify.jwt.sign({ username, role: user.role }, { expiresIn: '1h' });

    reply
      .setCookie('token', token, {
        path: '/',
        httpOnly: true,
        sameSite: 'strict',
        secure: process.env.NODE_ENV === 'production',
        maxAge: 3600,
      })
      .send({ success: true, data: { username, role: user.role } });
  });

  // Logout endpoint
  fastify.post('/auth/logout', async (_request: FastifyRequest, reply: FastifyReply) => {
    reply.clearCookie('token', { path: '/' }).send({ success: true, data: null });
  });

  // Auth check endpoint
  fastify.get('/auth/me', async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      await request.jwtVerify();
      const user = request.user as { username: string; role: string };
      reply.send({ success: true, data: { username: user.username, role: user.role } });
    } catch {
      reply.status(401).send({ success: false, error: { code: 'NOT_AUTHENTICATED', message: 'Not authenticated', statusCode: 401 } });
    }
  });
}

// Authentication hook — apply to protected routes
export async function authenticate(request: FastifyRequest, reply: FastifyReply) {
  try {
    await request.jwtVerify();
  } catch {
    reply.status(401).send({
      success: false,
      error: { code: 'NOT_AUTHENTICATED', message: 'Authentication required', statusCode: 401 },
    });
  }
}
