import apiClient from './client';
import type { PublishMessage, ConsumedMessage, GetMessagesParams } from '../types';

const encodeVhost = (vhost: string) => encodeURIComponent(vhost);

export const messageApi = {
  publish: async (vhost: string, exchange: string, message: PublishMessage): Promise<{ routed: boolean }> => {
    const { data } = await apiClient.post(
      `/exchanges/${encodeVhost(vhost)}/${encodeURIComponent(exchange)}/publish`,
      message
    );
    return data.data;
  },

  consume: async (vhost: string, queue: string, params: GetMessagesParams): Promise<ConsumedMessage[]> => {
    const { data } = await apiClient.post(
      `/queues/${encodeVhost(vhost)}/${encodeURIComponent(queue)}/get`,
      params
    );
    return data.data;
  },
};
