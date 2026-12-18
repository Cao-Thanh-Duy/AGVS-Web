import { ArrowRight, Boxes, Check, LoaderCircle, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { NativeSelect } from '@/components/ui/native-select';
import { ConfirmDialog } from '@/shared/components/ConfirmDialog';
import { formatBytes, formatDateTime } from '@/shared/utils/format';

import {
  authoringErrors,
  useActivateModel,
  useDeleteModel,
  useExtractStructure,
  useUploadModel,
} from '../api/authoringApi';
import type { VehicleDetail, VehicleModel } from '../types';
import { checkModelFile } from '../utils/modelFile';

import { ErrorList, FileDrop, UploadProgress } from './FileDrop';
import { ModelKitGuide } from './ModelKitGuide';

interface ModelDialogProps {
  vehicle: VehicleDetail;
  models: VehicleModel[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const dimension = (m: VehicleModel) =>
  [2, 0, 1]
    .map((i) => (m.bounds.max[i] ?? 0) - (m.bounds.min[i] ?? 0))
    .map((v) => v.toLocaleString('vi-VN', { maximumFractionDigits: 2 }))
    .join(' × ');

/** Các bản model của phương tiện: tải bản mới, chuyển sang dùng (gán lại mảnh đã đổi tên), xoá bản cũ. */
const structureNote = (r: { created: number; updated: number; actionsCreated: number }) =>
  `Tạo ${r.created}, cập nhật ${r.updated} bộ phận, thêm ${r.actionsCreated} hoạt động.` +
  // Bộ phận mới ẩn sẵn với học viên (contract.61)
  (r.created > 0
    ? ` Bộ phận mới đang ẩn với học viên: bật con mắt ở bộ phận muốn cho xem rồi điền vị trí, chức năng.`
    : '');

export function ModelDialog({ vehicle, models, open, onOpenChange }: ModelDialogProps) {
  const upload = useUploadModel();
  const activate = useActivateModel(vehicle.id);
  const extract = useExtractStructure(vehicle.id);
  const [progress, setProgress] = useState<number | null>(null);
  const [messages, setMessages] = useState<string[]>([]);

  async function send(file: File) {
    const problem = checkModelFile(file);
    if (problem) return setMessages([problem]);
    setMessages([]);
    setProgress(0);
    try {
      const saved = await upload.mutateAsync({ id: vehicle.id, file, onProgress: setProgress });
      // Model theo quy ước (node P_): tự chuyển sang bản mới và lấy cấu trúc + hoạt động (Duy 17/12). Xe học viên đang dùng
      // thì vẫn để người soạn tự bấm Dùng bản này; bản còn thiếu tên đang dùng cũng phải gán lại trước (trừ bản nháp).
      let current = saved.current;
      const canSwitch =
        vehicle.status !== 'ACTIVE' && (vehicle.status === 'DRAFT' || saved.missing.length === 0);
      if (!current && saved.parts.length > 0 && canSwitch) {
        await activate.mutateAsync({ modelId: saved.id, body: { renames: [] } });
        current = true;
      }
      if (current && saved.parts.length > 0) {
        const r = await extract.mutateAsync();
        toast.success(`Đã tải và dùng bản ${saved.version}. ${structureNote(r)}`);
      } else {
        toast.success(
          current ? 'Đã tải model.' : `Đã tải bản ${saved.version}. Bấm Dùng bản này để chuyển sang.`,
        );
      }
    } catch (error) {
      setMessages(authoringErrors(error));
    } finally {
      setProgress(null);
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) =>
        !upload.isPending && !activate.isPending && !extract.isPending && onOpenChange(next)
      }
    >
      <DialogContent className="max-h-[calc(100dvh-2rem)] max-w-2xl content-start overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Model 3D</DialogTitle>
          <DialogDescription>
            Bản mới không thay ngay: học viên vẫn dùng bản hiện tại tới khi bạn bấm Dùng bản này.
          </DialogDescription>
        </DialogHeader>
        <FileDrop
          id="model-file"
          file={null}
          disabled={upload.isPending}
          onPick={(file) => void send(file)}
        />
        {progress !== null ? <UploadProgress ratio={progress} /> : null}
        <ErrorList messages={messages} />
        <ModelKitGuide />
        <ul className="m-0 grid list-none gap-3 p-0">
          {models.map((m) => (
            <ModelRow key={m.id} vehicle={vehicle} model={m} />
          ))}
        </ul>
      </DialogContent>
    </Dialog>
  );
}

function ModelRow({ vehicle, model: m }: { vehicle: VehicleDetail; model: VehicleModel }) {
  const activate = useActivateModel(vehicle.id);
  const remove = useDeleteModel(vehicle.id);
  const extract = useExtractStructure(vehicle.id);
  const [mapping, setMapping] = useState<Record<string, string>>({});
  const [messages, setMessages] = useState<string[]>([]);
  const [confirm, setConfirm] = useState(false);
  const missing = m.current ? [] : m.missing;
  const keyOf = (x: VehicleModel['missing'][number]) => `${x.kind}:${x.name}`;
  const renames = missing.flatMap((x) => {
    const to = mapping[keyOf(x)];
    return to ? [{ kind: x.kind, from: x.name, to }] : [];
  });
  // Bản nháp được chuyển dù còn thiếu (soạn tiếp rồi gán); đã đưa vào sử dụng thì phải gán đủ, máy chủ cũng chặn
  const blocked = vehicle.status !== 'DRAFT' && renames.length < missing.length;

  async function use() {
    setMessages([]);
    try {
      await activate.mutateAsync({ modelId: m.id, body: { renames } });
      if (m.parts.length > 0) {
        // Bản theo quy ước: lấy luôn bộ phận và hoạt động, không bắt bấm thêm Lấy cấu trúc
        const r = await extract.mutateAsync();
        toast.success(`Đang dùng bản ${m.version}. ${structureNote(r)}`);
      } else toast.success(`Đang dùng bản ${m.version}.`);
    } catch (error) {
      setMessages(authoringErrors(error));
    }
  }

  // Model theo quy ước (node P_): Backend dựng bộ phận + hoạt động, giữ phần chữ đã soạn. Tải / chuyển bản đã tự gọi; nút này để lấy lại.
  async function pullStructure() {
    setMessages([]);
    try {
      const r = await extract.mutateAsync();
      toast.success(structureNote(r));
    } catch (error) {
      setMessages(authoringErrors(error));
    }
  }

  return (
    <li className="grid gap-3 rounded-2xl border border-border p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="grid min-w-0 gap-1">
          <span className="flex flex-wrap items-center gap-2 text-sm font-semibold">
            Bản {m.version}
            {m.current ? <Badge variant="success">Đang dùng</Badge> : null}
          </span>
          <span className="font-mono text-xs break-all text-muted-foreground">{m.fileName}</span>
          <span className="text-xs text-muted-foreground">
            {formatBytes(m.sizeBytes)} · {m.triangleCount.toLocaleString('vi-VN')} tam giác ·{' '}
            {m.nodes.filter((n) => n.hasMesh).length} mảnh ·{' '}
            {m.parts.length > 0 ? `${m.parts.length} bộ phận · ` : ''}
            {m.clips.length} animation · {dimension(m)} m
          </span>
          <span className="text-xs text-muted-foreground">
            {m.uploadedBy}, {formatDateTime(m.uploadedAt)}
          </span>
        </div>
        {m.current ? (
          m.parts.length > 0 ? (
            <Button
              size="sm"
              variant="outline"
              onClick={() => void pullStructure()}
              disabled={extract.isPending}
            >
              {extract.isPending ? (
                <LoaderCircle className="animate-spin" aria-hidden />
              ) : (
                <Boxes aria-hidden />
              )}
              Lấy cấu trúc từ model
            </Button>
          ) : null
        ) : (
          <div className="flex gap-1">
            <Button size="sm" onClick={() => void use()} disabled={blocked || activate.isPending}>
              {activate.isPending ? (
                <LoaderCircle className="animate-spin" aria-hidden />
              ) : (
                <Check aria-hidden />
              )}
              Dùng bản này
            </Button>
            <Button
              size="icon"
              variant="ghost"
              className="size-8"
              aria-label={`Xoá bản ${m.version}`}
              title="Xoá"
              onClick={() => setConfirm(true)}
            >
              <Trash2 aria-hidden />
            </Button>
          </div>
        )}
      </div>
      {m.warnings.map((w) => (
        <p key={w} className="rounded-xl bg-muted px-3 py-2 text-xs">
          {w}
        </p>
      ))}
      {m.missingParts.length > 0 ? (
        <p className="rounded-xl bg-muted px-3 py-2 text-xs">
          Bản này không còn bộ phận: {m.missingParts.join(', ')}. Hoạt động của các bộ phận này sẽ báo thiếu.
        </p>
      ) : null}
      {missing.length > 0 ? (
        <div className="grid gap-2 rounded-xl bg-muted/60 p-3">
          <p className="text-xs">
            Bản này không có {missing.length} tên đang dùng. Chọn mảnh thay thế
            {vehicle.status === 'DRAFT'
              ? ', hoặc chuyển luôn rồi gán lại sau.'
              : ' cho tất cả rồi mới chuyển được.'}
          </p>
          {missing.map((x) => {
            const options =
              x.kind === 'CLIP'
                ? m.clips.map((c) => c.name)
                : m.nodes.filter((n) => n.hasMesh).map((n) => n.name);
            return (
              <div key={keyOf(x)} className="grid items-center gap-2 sm:grid-cols-[1fr_auto_1fr]">
                <span className="grid min-w-0">
                  <span className="truncate font-mono text-xs">{x.name}</span>
                  <span className="truncate text-xs text-muted-foreground">{x.usedBy.join(', ')}</span>
                </span>
                <ArrowRight className="size-4 text-muted-foreground max-sm:hidden" aria-hidden />
                <NativeSelect
                  aria-label={`Thay ${x.name} bằng`}
                  value={mapping[keyOf(x)] ?? ''}
                  onChange={(e) => setMapping((old) => ({ ...old, [keyOf(x)]: e.target.value }))}
                >
                  <option value="">Chưa chọn</option>
                  {options.map((n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
                </NativeSelect>
              </div>
            );
          })}
        </div>
      ) : null}
      <ErrorList messages={messages} />
      <ConfirmDialog
        open={confirm}
        onOpenChange={setConfirm}
        title={`Xoá bản ${m.version}`}
        description="File model của bản này sẽ bị xoá khỏi máy chủ và không khôi phục được."
        confirmLabel="Xoá"
        destructive
        onConfirm={async () => {
          try {
            await remove.mutateAsync(m.id);
            toast.success('Đã xoá bản model.');
          } catch (error) {
            toast.error(authoringErrors(error).join(' '));
            throw error;
          }
        }}
      />
    </li>
  );
}
