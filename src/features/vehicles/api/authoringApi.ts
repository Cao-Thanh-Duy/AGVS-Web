import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';

import { http, toApiError } from '@/api/client';
import { describeApiError } from '@/shared/utils/apiErrors';

import type {
  ActionType,
  ActivateModelRequest,
  ActiveStatus,
  ComponentAction,
  ComponentActionInput,
  ComponentTreeItem,
  CreateVehicleRequest,
  ExtractStructureResult,
  ModelInspection,
  VehicleComponent,
  VehicleComponentInput,
  VehicleDetail,
  VehicleModel,
  VehicleReadiness,
  VehicleType,
  VehicleTypeInput,
  Vector,
} from '../types';

import { vehiclesKeys } from './vehiclesApi';

// Phương tiện tự thêm (contract.54, hội đồng 12/12 điểm 2): chỉ Training Manager.

export const authoringKeys = {
  types: ['vehicles', 'types'] as const,
  models: (id: string) => ['vehicles', 'models', id] as const,
  readiness: (id: string) => ['vehicles', 'readiness', id] as const,
  actionTypes: ['vehicles', 'action-types'] as const,
  actions: (id: string) => ['vehicles', 'actions', id] as const,
  file: (path: string) => ['vehicle-files', path] as const,
};

/**
 * Câu báo lỗi của Backend cho phần soạn phương tiện đã viết cho người dùng (nêu đúng mảnh, bộ phận, cách xuất lại file) nên hiện
 * nguyên `details[]`; không có thì về câu chung.
 */
export function authoringErrors(error: unknown): string[] {
  const details = toApiError(error)?.details ?? [];
  return details.length > 0 ? details.map((d) => d.message) : [describeApiError(error)];
}

/** Sửa bộ phận, model, trạng thái đều có thể đổi danh sách, chi tiết, phần còn thiếu. */
function refresh(qc: QueryClient, id: string) {
  return Promise.all([
    qc.invalidateQueries({ queryKey: vehiclesKeys.detail(id) }),
    qc.invalidateQueries({ queryKey: vehiclesKeys.list() }),
    qc.invalidateQueries({ queryKey: authoringKeys.readiness(id) }),
    qc.invalidateQueries({ queryKey: authoringKeys.models(id) }),
    qc.invalidateQueries({ queryKey: authoringKeys.actions(id) }),
  ]);
}

/**
 * Dành cho thao tác hiện trước rồi lưu sau, bấm nhanh nhiều lần: chỉ tải lại khi lần cuối đã lưu. Tải lại giữa chừng sẽ đưa màn hình về
 * trạng thái của lần bấm đầu và lần bấm kế tiếp tính sai.
 */
function refreshAfterLast(qc: QueryClient, id: string, mutationKey: readonly unknown[]) {
  return qc.isMutating({ mutationKey }) === 1 ? refresh(qc, id) : undefined;
}

export function useVehicleTypes() {
  return useQuery({
    queryKey: authoringKeys.types,
    queryFn: async () => (await http.get<VehicleType[]>('/vehicle-types')).data,
  });
}

export function useCreateVehicleType() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: VehicleTypeInput) => (await http.post<VehicleType>('/vehicle-types', body)).data,
    onSuccess: (type) => {
      qc.setQueryData<VehicleType[]>(authoringKeys.types, (old) => [...(old ?? []), type]);
    },
  });
}

export function useCreateVehicle() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: CreateVehicleRequest) =>
      (await http.post<VehicleDetail>('/vehicles', body)).data,
    onSuccess: (v) => {
      qc.setQueryData(vehiclesKeys.detail(v.id), v);
      void qc.invalidateQueries({ queryKey: vehiclesKeys.list() });
    },
  });
}

export function useDeleteVehicle() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => void (await http.delete(`/vehicles/${id}`)),
    onSuccess: (_, id) => {
      qc.removeQueries({ queryKey: vehiclesKeys.detail(id) });
      return qc.invalidateQueries({ queryKey: vehiclesKeys.list() });
    },
  });
}

export function useReadiness(id: string) {
  return useQuery({
    queryKey: authoringKeys.readiness(id),
    queryFn: async () => (await http.get<VehicleReadiness>(`/vehicles/${id}/readiness`)).data,
  });
}

export function usePublishVehicle(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async () => (await http.post<VehicleDetail>(`/vehicles/${id}/publish`)).data,
    onSettled: () => refresh(qc, id),
  });
}

// ─────────────── model

export function useVehicleModels(id: string) {
  return useQuery({
    queryKey: authoringKeys.models(id),
    queryFn: async () => (await http.get<VehicleModel[]>(`/vehicles/${id}/models`)).data,
  });
}

const multipart = { headers: { 'Content-Type': 'multipart/form-data' } };

export function useUploadModel() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: { id: string; file: File; onProgress?: (ratio: number) => void }) => {
      const form = new FormData();
      form.append('file', input.file);
      return (
        await http.post<VehicleModel>(`/vehicles/${input.id}/models`, form, {
          ...multipart,
          timeout: 0, // file tới 50 MB, mạng chậm vẫn phải tải xong
          onUploadProgress: (e) => e.total && input.onProgress?.(e.loaded / e.total),
        })
      ).data;
    },
    onSuccess: (_, { id }) => refresh(qc, id),
  });
}

/** Đọc thử file GLB, không lưu (contract.62): hộp Thêm xe / thiết bị hiện cấu trúc ngay khi chọn file. */
export function useInspectModel() {
  return useMutation({
    mutationFn: async (file: File) => {
      const form = new FormData();
      form.append('file', file);
      return (
        await http.post<ModelInspection>('/vehicles/models/inspect', form, { ...multipart, timeout: 0 })
      ).data;
    },
  });
}

export function useActivateModel(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ modelId, body }: { modelId: string; body: ActivateModelRequest }) =>
      (await http.post<VehicleModel>(`/vehicles/${id}/models/${modelId}/activate`, body)).data,
    onSuccess: () => refresh(qc, id),
  });
}

export function useDeleteModel(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (modelId: string) => void (await http.delete(`/vehicles/${id}/models/${modelId}`)),
    onSuccess: () => refresh(qc, id),
  });
}

/**
 * Lấy cấu trúc từ model đang dùng (contract.58): tạo / cập nhật bộ phận theo node P_, thêm hoạt động nháp cho bộ phận chưa có. Gọi lại
 * không nhân đôi.
 */
/** Như `useExtractStructure` nhưng biết id lúc gọi: hộp Thêm vừa tạo xe xong lấy cấu trúc luôn. */
export function useExtractStructureOf() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) =>
      (await http.post<ExtractStructureResult>(`/vehicles/${id}/structure/extract`)).data,
    onSettled: (_, __, id) => refresh(qc, id),
  });
}

export function useExtractStructure(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async () =>
      (await http.post<ExtractStructureResult>(`/vehicles/${id}/structure/extract`)).data,
    onSettled: () => refresh(qc, id),
  });
}

export const modelFilePath = (vehicleId: string, modelId: string) =>
  `/vehicles/${vehicleId}/models/${modelId}/file`;

export async function downloadModel(path: string): Promise<ArrayBuffer> {
  // Model của xe có sẵn là file tĩnh của Web (/media/…), không qua API
  if (path.startsWith('/media/')) {
    const res = await fetch(path);
    if (!res.ok) throw new Error(`Không tải được ${path}`);
    return res.arrayBuffer();
  }
  return (await http.get<ArrayBuffer>(path, { responseType: 'arraybuffer', timeout: 0 })).data;
}

/** Ảnh đại diện phải kèm token nên không đặt thẳng vào `src`: tải về rồi tạo địa chỉ tạm. */
export function useThumbnail(path: string | null | undefined) {
  return useQuery({
    queryKey: authoringKeys.file(path ?? ''),
    queryFn: async () =>
      URL.createObjectURL((await http.get<Blob>(path ?? '', { responseType: 'blob' })).data),
    enabled: Boolean(path),
    staleTime: Infinity,
    gcTime: Infinity, // địa chỉ tạm còn sống tới khi đóng tab; ảnh đổi thì useSetThumbnail làm mới
    retry: false,
  });
}

export function useSetThumbnail(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ modelId, image }: { modelId: string; image: Blob }) => {
      const form = new FormData();
      form.append('file', image, 'thumbnail.png');
      await http.put(`/vehicles/${id}/models/${modelId}/thumbnail`, form, multipart);
      return `/vehicles/${id}/models/${modelId}/thumbnail`;
    },
    onSuccess: async (path) => {
      await qc.invalidateQueries({ queryKey: authoringKeys.file(path) });
      await refresh(qc, id);
    },
  });
}

// ─────────────── bộ phận

/** Thân PUT từ dữ liệu đang có: `nodes: null` nghĩa là giữ mảnh cũ. */
export function componentBody(c: VehicleComponent): VehicleComponentInput {
  return {
    code: c.code ?? null,
    name: c.name,
    location: c.location,
    zone: c.zone,
    function: c.function,
    operation: c.operation ?? null,
    inspection: c.inspection ?? null,
    safetyNote: c.safetyNote ?? null,
    highlightKey: c.highlightKey ?? '',
    displayOrder: c.displayOrder,
    nodes: null,
  };
}

export function useCreateComponent(vehicleId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: VehicleComponentInput) =>
      (await http.post<VehicleComponent>(`/vehicles/${vehicleId}/components`, body)).data,
    onSuccess: () => refresh(qc, vehicleId),
  });
}

export function useUpdateComponent(vehicleId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ componentId, body }: { componentId: string; body: VehicleComponentInput }) =>
      (await http.put<VehicleComponent>(`/vehicles/${vehicleId}/components/${componentId}`, body)).data,
    onSuccess: () => refresh(qc, vehicleId),
  });
}

/**
 * Gán / bỏ mảnh: hiện ngay, lưu từng lần. Danh sách mới tính từ bộ nhớ đệm và ghi lại vào đó ngay trong lúc bấm, không tính từ dữ liệu của
 * lần vẽ trước: bấm hai mảnh liền nhau thì lần sau phải thấy kết quả lần trước. `scope` xếp hàng để máy chủ nhận đúng thứ tự.
 */
export function useTogglePiece(vehicleId: string) {
  const qc = useQueryClient();
  const key = vehiclesKeys.detail(vehicleId);
  const mutationKey = ['vehicle-pieces', vehicleId];
  const save = useMutation({
    mutationKey,
    scope: { id: mutationKey.join() },
    mutationFn: async (component: VehicleComponent) =>
      (
        await http.put<VehicleComponent>(`/vehicles/${vehicleId}/components/${component.id}`, {
          ...componentBody(component),
          nodes: component.nodes ?? [],
        })
      ).data,
    onSettled: () => refreshAfterLast(qc, vehicleId, mutationKey),
  });

  /** Trả về tên bộ phận đang giữ mảnh khi không gán được. */
  return function toggle(componentId: string, piece: string, onError: (error: unknown) => void) {
    const components = qc.getQueryData<VehicleDetail>(key)?.components ?? [];
    const current = components.find((c) => c.id === componentId);
    if (!current) return null;
    const mine = current.nodes ?? [];
    const taken = components.find((c) => c.id !== componentId && c.nodes?.includes(piece));
    if (taken) return taken.name;
    const next = {
      ...current,
      nodes: mine.includes(piece) ? mine.filter((p) => p !== piece) : [...mine, piece],
    };
    void qc.cancelQueries({ queryKey: key }); // hoàn lại đồng bộ nên phải gọi trước khi ghi
    qc.setQueryData<VehicleDetail>(
      key,
      (v) => v && { ...v, components: v.components.map((c) => (c.id === componentId ? next : c)) },
    );
    save.mutate(next, { onError });
    return null;
  };
}

export function useDeleteComponent(vehicleId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (componentId: string) =>
      void (await http.delete(`/vehicles/${vehicleId}/components/${componentId}`)),
    onSuccess: () => refresh(qc, vehicleId),
  });
}

/** Đặt chấm của bộ phận ở màn Tìm hiểu (contract.63); null = bản mô phỏng tự tính. */
export function useSetAnchor(vehicleId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ componentId, anchor }: { componentId: string; anchor: Vector | null }) => {
      await http.put(`/vehicles/${vehicleId}/components/${componentId}/anchor`, { anchor });
    },
    onSettled: () => refresh(qc, vehicleId),
  });
}

export function useMoveComponents(vehicleId: string) {
  const qc = useQueryClient();
  const key = vehiclesKeys.detail(vehicleId);
  const mutationKey = ['vehicle-tree', vehicleId];
  return useMutation({
    mutationKey,
    scope: { id: mutationKey.join() },
    mutationFn: async (items: ComponentTreeItem[]) =>
      (await http.put<VehicleDetail>(`/vehicles/${vehicleId}/components/tree`, { items })).data,
    onMutate: async (items) => {
      await qc.cancelQueries({ queryKey: key });
      const place = new Map(items.map((i) => [i.componentId, i]));
      qc.setQueryData<VehicleDetail>(
        key,
        (v) =>
          v && {
            ...v,
            components: v.components.map((c) => {
              const to = place.get(c.id);
              return to ? { ...c, parentId: to.parentId ?? null, displayOrder: to.displayOrder } : c;
            }),
          },
      );
    },
    onSettled: () => refreshAfterLast(qc, vehicleId, mutationKey),
  });
}

// ─────────────── hoạt động

/** Kiểu chuyển động và các ô nhập của từng kiểu: chỉ đổi khi máy chủ lên bản mới. */
export function useActionTypes() {
  return useQuery({
    queryKey: authoringKeys.actionTypes,
    queryFn: async () => (await http.get<ActionType[]>('/action-types')).data,
    staleTime: Infinity,
  });
}

export function useActions(vehicleId: string) {
  return useQuery({
    queryKey: authoringKeys.actions(vehicleId),
    queryFn: async () => (await http.get<ComponentAction[]>(`/vehicles/${vehicleId}/actions`)).data,
  });
}

/** Lưu trọn một hoạt động: `actionId` null là tạo mới. Đưa kết quả vào bộ nhớ đệm ngay để lần lưu sau có `rowVersion` mới. */
export function useSaveAction(vehicleId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: {
      componentId: string;
      actionId: string | null;
      body: ComponentActionInput;
    }) =>
      input.actionId
        ? (await http.put<ComponentAction>(`/vehicles/${vehicleId}/actions/${input.actionId}`, input.body))
            .data
        : (
            await http.post<ComponentAction>(
              `/vehicles/${vehicleId}/components/${input.componentId}/actions`,
              input.body,
            )
          ).data,
    onSuccess: (saved) => {
      qc.setQueryData<ComponentAction[]>(authoringKeys.actions(vehicleId), (old) => [
        ...(old ?? []).filter((a) => a.id !== saved.id),
        saved,
      ]);
      return refresh(qc, vehicleId);
    },
  });
}

export function useSetActionStatus(vehicleId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ actionId, status }: { actionId: string; status: ActiveStatus }) =>
      (await http.put<ComponentAction>(`/vehicles/${vehicleId}/actions/${actionId}/status`, { status })).data,
    onSuccess: () => refresh(qc, vehicleId),
  });
}

export function useDeleteAction(vehicleId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (actionId: string) =>
      void (await http.delete(`/vehicles/${vehicleId}/actions/${actionId}`)),
    onSuccess: () => refresh(qc, vehicleId),
  });
}
