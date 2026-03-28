import apiClient from './client';
import type { Plugin } from '../types';

export const pluginApi = {
  list: async (): Promise<Plugin[]> => {
    const { data } = await apiClient.get('/plugins');
    return data.data;
  },

  enable: async (name: string): Promise<void> => {
    await apiClient.post(`/plugins/${encodeURIComponent(name)}/enable`);
  },

  disable: async (name: string): Promise<void> => {
    await apiClient.post(`/plugins/${encodeURIComponent(name)}/disable`);
  },
};
