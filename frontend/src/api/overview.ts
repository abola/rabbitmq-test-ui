import apiClient from './client';
import type { Overview } from '../types';

export const overviewApi = {
  get: async (): Promise<Overview> => {
    const { data } = await apiClient.get('/overview');
    return data.data;
  },
};
