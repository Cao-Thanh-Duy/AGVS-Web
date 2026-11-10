import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { http } from '@/api/client';

import type {
  UpdateVehicleRequest,
  Vehicle,
  VehicleComponent,
  VehicleComponentInput,
  VehicleDetail,
  VehicleStatus,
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

/** Thêm (componentId undefined) hoặc sửa bộ phận — P-08. */
export function useSaveComponent(vehicleId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ componentId, body }: { componentId?: string; body: VehicleComponentInput }) => {
      const url = `/vehicles/${vehicleId}/components`;
      const { data } = componentId
        ? await http.put<VehicleComponent>(`${url}/${componentId}`, body)
        : await http.post<VehicleComponent>(url, body);
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: vehiclesKeys.detail(vehicleId) }),
  });
}

export function useDeleteComponent(vehicleId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (componentId: string) => http.delete(`/vehicles/${vehicleId}/components/${componentId}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: vehiclesKeys.detail(vehicleId) }),
  });
}
