import { useQuery } from '@tanstack/react-query';

import { http } from '@/api/client';

import type { HealthStatus, LauncherRelease } from '../types';

// queryKey theo quy ước: [feature, resource, ...params]
export const landingKeys = {
  health: ['landing', 'health'] as const,
  launcher: ['landing', 'launcher', 'latest'] as const,
};

export async function getLatestLauncher(): Promise<LauncherRelease> {
  const { data } = await http.get<LauncherRelease>('/launcher/releases/latest');
  return data;
}

export async function getHealth(): Promise<HealthStatus> {
  const { data } = await http.get<HealthStatus>('/health');
  return data;
}

export function useLatestLauncher() {
  return useQuery({ queryKey: landingKeys.launcher, queryFn: getLatestLauncher, staleTime: 5 * 60_000 });
}

export function useHealth() {
  return useQuery({ queryKey: landingKeys.health, queryFn: getHealth, refetchInterval: 60_000, retry: 0 });
}
