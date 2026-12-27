import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useApiClient } from '@/hooks/api-client';
import { queryKeys } from '@/hooks/queryKeys';
import { createHealthRepository } from './repository';
import { createHealthService } from './service';

function useHealthService() {
  const client = useApiClient();
  const [service] = useState(() => createHealthService(createHealthRepository(client)));
  return service;
}

export function useLiveHealth() {
  const service = useHealthService();
  return useQuery({ queryKey: queryKeys.health.live, queryFn: () => service.checkLive() });
}

export function useReadyHealth() {
  const service = useHealthService();
  return useQuery({ queryKey: queryKeys.health.ready, queryFn: () => service.checkReady() });
}
