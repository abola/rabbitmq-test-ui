import axios, { AxiosInstance, AxiosError } from 'axios';
import { config } from '../config.js';

export class RabbitMQClient {
  private client: AxiosInstance;

  constructor() {
    this.client = axios.create({
      baseURL: config.rabbitmq.managementUrl + '/api',
      auth: {
        username: config.rabbitmq.username,
        password: config.rabbitmq.password,
      },
      timeout: 10000,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  static encodeVhost(vhost: string): string {
    return encodeURIComponent(vhost);
  }

  async request<T>(method: string, path: string, body?: unknown): Promise<T> {
    try {
      const response = await this.client.request<T>({
        method,
        url: path,
        data: body,
      });
      return response.data;
    } catch (error) {
      throw this.mapError(error as AxiosError);
    }
  }

  private mapError(error: AxiosError): Error {
    if (error.response) {
      const status = error.response.status;
      const data = error.response.data as Record<string, unknown>;
      const reason = (data?.reason as string) || (data?.error as string) || 'Unknown error';

      const mapped: Record<number, { code: string; message: string; statusCode: number }> = {
        401: { code: 'UPSTREAM_AUTH_FAILED', message: 'RabbitMQ authentication failed', statusCode: 502 },
        404: { code: 'RESOURCE_NOT_FOUND', message: reason, statusCode: 404 },
        405: { code: 'INVALID_OPERATION', message: reason, statusCode: 400 },
        409: { code: 'RESOURCE_CONFLICT', message: reason, statusCode: 409 },
      };

      const info = mapped[status] || { code: 'UPSTREAM_ERROR', message: reason, statusCode: status >= 500 ? 502 : status };
      const err = new Error(info.message) as Error & { code: string; statusCode: number };
      err.code = info.code;
      err.statusCode = info.statusCode;
      return err;
    }

    if (error.code === 'ECONNREFUSED' || error.code === 'ECONNRESET') {
      const err = new Error('RabbitMQ is unavailable') as Error & { code: string; statusCode: number };
      err.code = 'RABBITMQ_UNAVAILABLE';
      err.statusCode = 503;
      return err;
    }

    if (error.code === 'ETIMEDOUT' || error.code === 'ECONNABORTED') {
      const err = new Error('RabbitMQ request timeout') as Error & { code: string; statusCode: number };
      err.code = 'RABBITMQ_TIMEOUT';
      err.statusCode = 504;
      return err;
    }

    return error;
  }

  // Convenience methods
  async get<T>(path: string): Promise<T> {
    return this.request<T>('GET', path);
  }

  async put<T>(path: string, body?: unknown): Promise<T> {
    return this.request<T>('PUT', path, body);
  }

  async post<T>(path: string, body?: unknown): Promise<T> {
    return this.request<T>('POST', path, body);
  }

  async del<T>(path: string): Promise<T> {
    return this.request<T>('DELETE', path);
  }
}

export const rabbitmqClient = new RabbitMQClient();
