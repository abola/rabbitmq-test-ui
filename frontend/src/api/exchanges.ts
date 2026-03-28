import apiClient from './client';
import type { Exchange, ExchangeCreateParams } from '../types';

const encodeVhost = (vhost: string) => encodeURIComponent(vhost);

export const exchangeApi = {
  list: async (vhost?: string): Promise<Exchange[]> => {
    const url = vhost ? `/exchanges/${encodeVhost(vhost)}` : '/exchanges';
    const { data } = await apiClient.get(url);
    return data.data;
  },

  get: async (vhost: string, name: string): Promise<Exchange> => {
    const { data } = await apiClient.get(`/exchanges/${encodeVhost(vhost)}/${encodeURIComponent(name)}`);
    return data.data;
  },

  create: async (vhost: string, name: string, params: ExchangeCreateParams): Promise<void> => {
    await apiClient.put(`/exchanges/${encodeVhost(vhost)}/${encodeURIComponent(name)}`, params);
  },

  delete: async (vhost: string, name: string): Promise<void> => {
    await apiClient.delete(`/exchanges/${encodeVhost(vhost)}/${encodeURIComponent(name)}`);
  },
};
