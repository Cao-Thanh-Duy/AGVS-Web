import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { http } from '@/api/client';

import type {
  ActiveStatus,
  UpdateVehicleRequest,
  Vehicle,
  VehicleComponent,
  VehicleComponentInput,
  VehicleDetail,
} from '../types';

export const vehiclesKeys = {
  all: ['vehicles'] as const,
  list: () => ['vehicles', 'list'] as const,
  trash: () => ['vehicles', 'trash'] as const,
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

/** Thùng rác (contract.59): xe / thiết bị tự thêm đã xoá khi đang ngừng dùng. Chỉ Training Manager có dữ liệu. */
export function useTrashedVehicles() {
  return useQuery({
    queryKey: vehiclesKeys.trash(),
    queryFn: async () => (await http.get<Vehicle[]>('/vehicles', { params: { trash: true } })).data,
  });
}

/** Chuyển xe / thiết bị tự thêm đang ngừng dùng vào thùng rác: giữ model, bộ phận, hoạt động. */
export function useTrashVehicle() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => (await http.post<Vehicle>(`/vehicles/${id}/trash`)).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: vehiclesKeys.all }),
  });
}

/** Khôi phục từ thùng rác: về danh sách, vẫn ngừng dùng. */
export function useRestoreVehicle() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => (await http.post<Vehicle>(`/vehicles/${id}/restore`)).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: vehiclesKeys.all }),
  });
}

/** Xoá vĩnh viễn từ thùng rác (contract.60): xoá hẳn model, bộ phận, hoạt động và file GLB trên máy chủ. */
export function usePurgeVehicle() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await http.delete(`/vehicles/${id}/purge`);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: vehiclesKeys.all }),
  });
}

export function useVehicles() {
  return useQuery({ queryKey: vehiclesKeys.list(), queryFn: listVehicles });
}

/** Chỉ xe lái được (F16D, F4D) — cho bộ lọc / chọn xe của màn khác; thiết bị và phương tiện tự thêm không có kịch bản, bài tập. */
export function useDrivableVehicles() {
  return useQuery({
    queryKey: vehiclesKeys.list(),
    queryFn: listVehicles,
    select: (list: Vehicle[]) => list.filter((v) => v.drivable),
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
    mutationFn: async ({ id, status }: { id: string; status: ActiveStatus }) =>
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
    onSuccess: () => qc.invalidateQueries({ queryKey: vehiclesKeys.all }),
  });
}

/** Ngừng dùng / dùng lại bộ phận: bộ phận ngừng dùng không gửi cho client. */
export function useSetComponentStatus(vehicleId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ componentId, status }: { componentId: string; status: ActiveStatus }) =>
      (
        await http.put<VehicleComponent>(`/vehicles/${vehicleId}/components/${componentId}/status`, {
          status,
        })
      ).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: vehiclesKeys.all }),
  });
}
