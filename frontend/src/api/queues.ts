import apiClient from './client';
import type { Queue, QueueCreateParams, GetMessagesParams, ConsumedMessage } from '../types';

const encodeVhost = (vhost: string) => encodeURIComponent(vhost);

export const queueApi = {
  list: async (vhost?: string): Promise<Queue[]> => {
    const url = vhost ? `/queues/${encodeVhost(vhost)}` : '/queues';
    const { data } = await apiClient.get(url);
    return data.data;
  },

  get: async (vhost: string, name: string): Promise<Queue> => {
    const { data } = await apiClient.get(`/queues/${encodeVhost(vhost)}/${encodeURIComponent(name)}`);
    return data.data;
  },

  create: async (vhost: string, name: string, params: QueueCreateParams): Promise<void> => {
    await apiClient.put(`/queues/${encodeVhost(vhost)}/${encodeURIComponent(name)}`, params);
  },

  delete: async (vhost: string, name: string): Promise<void> => {
    await apiClient.delete(`/queues/${encodeVhost(vhost)}/${encodeURIComponent(name)}`);
  },

  purge: async (vhost: string, name: string): Promise<void> => {
    await apiClient.delete(`/queues/${encodeVhost(vhost)}/${encodeURIComponent(name)}/contents`);
  },

  getMessages: async (vhost: string, name: string, params: GetMessagesParams): Promise<ConsumedMessage[]> => {
    const { data } = await apiClient.post(`/queues/${encodeVhost(vhost)}/${encodeURIComponent(name)}/get`, params);
    return data.data;
  },
};
