import { useMutation, useQueries, useQuery, useQueryClient } from '@tanstack/react-query';

import { http } from '@/api/client';

import type {
  FaultDefinition,
  Scenario,
  ScenarioFilters,
  ScenarioStatus,
  ScenarioSummary,
  UpdateRulePenaltiesRequest,
} from '../types';

export const scenariosKeys = {
  all: ['scenarios'] as const,
  list: (filters: ScenarioFilters) => ['scenarios', 'list', filters] as const,
  detail: (id: string) => ['scenarios', 'detail', id] as const,
  maps: ['scenarios', 'maps'] as const,
  faults: ['scenarios', 'faults'] as const,
};

export function useScenarios(filters: ScenarioFilters, options?: { enabled?: boolean }) {
  return useQuery({
    enabled: options?.enabled ?? true,
    queryKey: scenariosKeys.list(filters),
    queryFn: async () => (await http.get<ScenarioSummary[]>('/scenarios', { params: filters })).data,
  });
}

export function useScenario(id: string | undefined) {
  return useQuery({
    queryKey: scenariosKeys.detail(id ?? ''),
    queryFn: async () => (await http.get<Scenario>(`/scenarios/${id ?? ''}`)).data,
    enabled: Boolean(id),
  });
}

/** Chi tiết nhiều kịch bản cùng lúc (W-08 cần tuyến, bước, sự cố của các kịch bản đã chọn). */
export function useScenarioDetails(ids: readonly string[]) {
  return useQueries({
    queries: ids.map((id) => ({
      queryKey: scenariosKeys.detail(id),
      queryFn: async () => (await http.get<Scenario>(`/scenarios/${id}`)).data,
      staleTime: 60_000,
    })),
  });
}

/** Danh mục sự cố cố định của client (BR-10) — chỉ đọc. */
export function useFaultCatalogue() {
  return useQuery({
    queryKey: scenariosKeys.faults,
    queryFn: async () => (await http.get<FaultDefinition[]>('/faults')).data,
    staleTime: 5 * 60_000,
  });
}

export function useSetScenarioStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, status }: { id: string; status: ScenarioStatus }) =>
      (await http.put<ScenarioSummary>(`/scenarios/${id}/status`, { status })).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: scenariosKeys.all }),
  });
}

/**
 * Điểm trừ riêng theo loại lỗi của kịch bản (BE-PENALTY, contract.20). Backend cho bài định sẵn dùng kịch bản lên phiên bản mới
 * nên làm mới cả danh sách bài tập.
 */
export function useUpdateRulePenalties(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: UpdateRulePenaltiesRequest) =>
      (await http.put<Scenario>(`/scenarios/${id}/rule-penalties`, body)).data,
    onSuccess: (scenario) => {
      qc.setQueryData(scenariosKeys.detail(id), scenario);
      void qc.invalidateQueries({ queryKey: ['scenarios', 'list'] });
      void qc.invalidateQueries({ queryKey: ['exercises'] });
    },
  });
}
