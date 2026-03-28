import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { exchangeApi } from '../api/exchanges';
import type { ExchangeCreateParams } from '../types';

export function useExchanges(vhost?: string) {
  return useQuery({
    queryKey: ['exchanges', vhost],
    queryFn: () => exchangeApi.list(vhost),
    refetchInterval: 10000,
  });
}

export function useExchange(vhost: string, name: string) {
  return useQuery({
    queryKey: ['exchange', vhost, name],
    queryFn: () => exchangeApi.get(vhost, name),
    enabled: !!vhost && !!name,
  });
}

export function useCreateExchange() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ vhost, name, params }: { vhost: string; name: string; params: ExchangeCreateParams }) =>
      exchangeApi.create(vhost, name, params),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['exchanges'] });
    },
  });
}

export function useDeleteExchange() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ vhost, name }: { vhost: string; name: string }) =>
      exchangeApi.delete(vhost, name),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['exchanges'] });
    },
  });
}
