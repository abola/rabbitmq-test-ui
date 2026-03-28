import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { bindingApi } from '../api/bindings';
import type { BindingCreateParams } from '../types';

export function useBindings(vhost?: string) {
  return useQuery({
    queryKey: ['bindings', vhost],
    queryFn: () => bindingApi.list(vhost),
    refetchInterval: 10000,
  });
}

export function useCreateBinding() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ vhost, exchange, queue, params }: {
      vhost: string; exchange: string; queue: string; params: BindingCreateParams;
    }) => bindingApi.create(vhost, exchange, queue, params),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bindings'] });
    },
  });
}

export function useDeleteBinding() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ vhost, exchange, queue, propsKey }: {
      vhost: string; exchange: string; queue: string; propsKey: string;
    }) => bindingApi.delete(vhost, exchange, queue, propsKey),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bindings'] });
    },
  });
}
