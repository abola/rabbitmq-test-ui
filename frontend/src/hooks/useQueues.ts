import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { queueApi } from '../api/queues';
import type { QueueCreateParams } from '../types';

export function useQueues(vhost?: string) {
  return useQuery({
    queryKey: ['queues', vhost],
    queryFn: () => queueApi.list(vhost),
    refetchInterval: 5000,
  });
}

export function useQueue(vhost: string, name: string) {
  return useQuery({
    queryKey: ['queue', vhost, name],
    queryFn: () => queueApi.get(vhost, name),
    enabled: !!vhost && !!name,
    refetchInterval: 3000,
  });
}

export function useCreateQueue() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ vhost, name, params }: { vhost: string; name: string; params: QueueCreateParams }) =>
      queueApi.create(vhost, name, params),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['queues'] });
    },
  });
}

export function useDeleteQueue() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ vhost, name }: { vhost: string; name: string }) =>
      queueApi.delete(vhost, name),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['queues'] });
    },
  });
}

export function usePurgeQueue() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ vhost, name }: { vhost: string; name: string }) =>
      queueApi.purge(vhost, name),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['queues'] });
    },
  });
}
