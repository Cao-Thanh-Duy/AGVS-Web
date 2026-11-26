import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { http } from '@/api/client';

import {
  isDrivable,
  type UpdateVehicleRequest,
  type Vehicle,
  type VehicleComponent,
  type VehicleComponentInput,
  type VehicleDetail,
  type VehicleStatus,
} from '../types';

export const vehiclesKeys = {
  all: ['vehicles'] as const,
  list: () => ['vehicles', 'list'] as const,
  detail: (id: string) => ['vehicles', 'detail', id] as const,
};

export async function listVehicles(): Promise<Vehicle[]> {
  const { data } = await http.get<Vehicle[]>('/vehicles');
  return data;
}

export async function getVehicle(id: string): Promise<VehicleDetail> {
  const { data } = await http.get<VehicleDetail>(`/vehicles/${id}`);
  return data;
}

export function useVehicles() {
  return useQuery({ queryKey: vehiclesKeys.list(), queryFn: listVehicles });
}

/** Chỉ xe lái được (F16D, F4D) — cho bộ lọc / chọn xe của màn khác; thiết bị kéo đẩy không có kịch bản, bài tập. */
export function useDrivableVehicles() {
  return useQuery({
    queryKey: vehiclesKeys.list(),
    queryFn: listVehicles,
    select: (list: Vehicle[]) => list.filter((v) => isDrivable(v.category)),
  });
}

export function useVehicle(id: string | undefined) {
  return useQuery({
    queryKey: vehiclesKeys.detail(id ?? ''),
    queryFn: () => getVehicle(id ?? ''),
    enabled: Boolean(id),
  });
}

export function useUpdateVehicle(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: UpdateVehicleRequest) =>
      (await http.put<VehicleDetail>(`/vehicles/${id}`, body)).data,
    onSuccess: (vehicle) => {
      qc.setQueryData(vehiclesKeys.detail(id), vehicle);
      void qc.invalidateQueries({ queryKey: vehiclesKeys.list() });
    },
  });
}

export function useSetVehicleStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, status }: { id: string; status: VehicleStatus }) =>
      (await http.put<Vehicle>(`/vehicles/${id}/status`, { status })).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: vehiclesKeys.all }),
  });
}

/** Sửa bộ phận — P-08. Bộ phận lấy từ danh mục Unity nên Portal không thêm mới. */
export function useSaveComponent(vehicleId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ componentId, body }: { componentId: string; body: VehicleComponentInput }) =>
      (await http.put<VehicleComponent>(`/vehicles/${vehicleId}/components/${componentId}`, body)).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: vehiclesKeys.detail(vehicleId) }),
  });
}

/** Ngừng dùng / dùng lại bộ phận: bộ phận ngừng dùng không gửi cho client. */
export function useSetComponentStatus(vehicleId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ componentId, status }: { componentId: string; status: VehicleStatus }) =>
      (
        await http.put<VehicleComponent>(`/vehicles/${vehicleId}/components/${componentId}/status`, {
          status,
        })
      ).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: vehiclesKeys.detail(vehicleId) }),
  });
}
