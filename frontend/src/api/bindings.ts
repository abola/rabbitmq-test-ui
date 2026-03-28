import apiClient from './client';
import type { Binding, BindingCreateParams } from '../types';

const encodeVhost = (vhost: string) => encodeURIComponent(vhost);

export const bindingApi = {
  list: async (vhost?: string): Promise<Binding[]> => {
    const url = vhost ? `/bindings/${encodeVhost(vhost)}` : '/bindings';
    const { data } = await apiClient.get(url);
    return data.data;
  },

  listForQueue: async (vhost: string, exchange: string, queue: string): Promise<Binding[]> => {
    const { data } = await apiClient.get(
      `/bindings/${encodeVhost(vhost)}/e/${encodeURIComponent(exchange)}/q/${encodeURIComponent(queue)}`
    );
    return data.data;
  },

  create: async (
    vhost: string,
    exchange: string,
    queue: string,
    params: BindingCreateParams
  ): Promise<void> => {
    await apiClient.post(
      `/bindings/${encodeVhost(vhost)}/e/${encodeURIComponent(exchange)}/q/${encodeURIComponent(queue)}`,
      params
    );
  },

  delete: async (
    vhost: string,
    exchange: string,
    queue: string,
    propsKey: string
  ): Promise<void> => {
    await apiClient.delete(
      `/bindings/${encodeVhost(vhost)}/e/${encodeURIComponent(exchange)}/q/${encodeURIComponent(queue)}/${encodeURIComponent(propsKey)}`
    );
  },
};
