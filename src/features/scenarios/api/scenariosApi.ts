import { useMutation, useQueries, useQuery, useQueryClient } from '@tanstack/react-query';

import { http } from '@/api/client';

import type {
  ApronMap,
  FaultDefinition,
  Scenario,
  ScenarioFilters,
  ScenarioStatus,
  ScenarioSummary,
  UpdateRulePenaltiesRequest,
  UpdateScenarioRequest,
} from '../types';

export const scenariosKeys = {
  all: ['scenarios'] as const,
  list: (filters: ScenarioFilters) => ['scenarios', 'list', filters] as const,
  detail: (id: string) => ['scenarios', 'detail', id] as const,
  maps: ['scenarios', 'maps'] as const,
  faults: ['scenarios', 'faults'] as const,
};

export function useScenarios(filters: ScenarioFilters) {
  return useQuery({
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

/** Bản đồ sân đỗ: giới hạn tốc độ hệ thống theo xe + vùng = trần của vùng tốc độ trong kịch bản (BR-14). */
export function useApronMaps() {
  return useQuery({
    queryKey: scenariosKeys.maps,
    queryFn: async () => (await http.get<ApronMap[]>('/maps')).data,
    staleTime: 5 * 60_000,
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

export function useUpdateScenario(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: UpdateScenarioRequest) =>
      (await http.put<Scenario>(`/scenarios/${id}`, body)).data,
    onSuccess: (scenario) => {
      qc.setQueryData(scenariosKeys.detail(id), scenario);
      void qc.invalidateQueries({ queryKey: ['scenarios', 'list'] });
    },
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

/** Thân PUT /scenarios/{id} từ bản đang có — mỗi form chỉ thay phần của nó, phần còn lại gửi lại y nguyên. */
export function toUpdateRequest(s: Scenario): UpdateScenarioRequest {
  return {
    description: s.description,
    steps: s.steps.map((st) => ({
      order: st.order,
      instruction: st.instruction,
      manualReference: st.manualReference ?? null,
    })),
    speedZones: s.speedZones ?? [],
    completionTolerances: s.completionTolerances,
    faultOptions: s.faultOptions,
    rowVersion: s.rowVersion,
  };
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
