import { ArrowUp, Ban, Pencil, Play, Plus, RotateCcw, Trash2 } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { toast } from 'sonner';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/shared/components/ConfirmDialog';

import { authoringErrors, useDeleteAction, useSaveAction, useSetActionStatus } from '../api/authoringApi';
import type { ComponentAction } from '../types';
import { MAX_ACTIONS, swapped, toBody, toDraft } from '../utils/actionDraft';
import { actionDuration } from '../utils/actionTimeline';

interface ActionListProps {
  vehicleId: string;
  /** Của bộ phận đang chọn, đã xếp thứ tự. */
  actions: ComponentAction[];
  hasModel: boolean;
  /** Model theo quy ước: hoạt động lấy từ clip, không sửa / thêm / đổi thứ tự trên Web. */
  clipModel?: boolean;
  onPlay: (action: ComponentAction) => void;
  onEdit: (action: ComponentAction) => void;
  onCreate: () => void;
}

/** Tab Hoạt động của một bộ phận: thứ tự ở đây là thứ tự phím 1 – 9 trong bản mô phỏng. */
export function ActionList({
  vehicleId,
  actions,
  hasModel,
  clipModel = false,
  onPlay,
  onEdit,
  onCreate,
}: ActionListProps) {
  const save = useSaveAction(vehicleId);
  const setStatus = useSetActionStatus(vehicleId);
  const remove = useDeleteAction(vehicleId);
  const [deleting, setDeleting] = useState<ComponentAction | null>(null);
  const busy = save.isPending || setStatus.isPending;
  const used = actions.filter((a) => a.status === 'ACTIVE').length;
  const showError = (error: unknown) => toast.error(authoringErrors(error).join(' '));

  /** Đánh lại số theo chỗ mới và chỉ lưu hoạt động đổi số, nên lỡ hỏng giữa chừng thì bấm lại là đúng. */
  async function moveUp(index: number) {
    try {
      for (const [order, action] of swapped(actions, index, -1).entries())
        if (action.displayOrder !== order)
          await save.mutateAsync({
            componentId: action.componentId,
            actionId: action.id,
            body: { ...toBody(toDraft(action)), displayOrder: order },
          });
    } catch (error) {
      showError(error);
    }
  }

  return (
    <div className="grid gap-3">
      {actions.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          {!hasModel
            ? 'Tải model 3D lên trước rồi mới soạn hoạt động được.'
            : clipModel
              ? 'Bộ phận này không có hoạt động. Hoạt động lấy từ clip trong model: thêm clip trong Blender rồi tải model lại, hoặc bấm Lấy cấu trúc từ model ở hộp Model.'
              : 'Chưa có hoạt động. Thêm để học viên xem bộ phận này chạy: mở cửa, xoay bánh, bật đèn.'}
        </p>
      ) : (
        <ol className="m-0 grid list-none gap-2 p-0">
          {actions.map((a, i) => (
            <li key={a.id} className="grid gap-2 rounded-2xl border border-border p-3">
              <div className="flex items-start gap-2">
                <div className="grid min-w-0 flex-1 gap-0.5">
                  <span className="text-sm font-medium break-words">
                    {a.title} {a.status === 'RETIRED' ? <Badge variant="secondary">Ngừng dùng</Badge> : null}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {a.steps.length} bước ·{' '}
                    {actionDuration(a.steps).toLocaleString('vi-VN', { maximumFractionDigits: 1 })} giây
                  </span>
                </div>
                {clipModel ? null : (
                  <Button size="sm" variant="outline" disabled={!hasModel} onClick={() => onPlay(a)}>
                    <Play aria-hidden /> Chạy thử
                  </Button>
                )}
              </div>
              {clipModel ? (
                // Duy 21/12: chỉ hiện tên các bước, không phát hoạt cảnh trên Web
                <ol className="m-0 grid list-decimal gap-1 pl-5 text-sm marker:text-muted-foreground">
                  {a.steps.map((s, n) => (
                    <li key={n} className="break-words">
                      {s.caption || `Bước ${n + 1}`}
                    </li>
                  ))}
                </ol>
              ) : null}
              <div className="flex gap-1">
                {clipModel ? null : (
                  <Button size="sm" variant="ghost" disabled={!hasModel} onClick={() => onEdit(a)}>
                    <Pencil aria-hidden /> Sửa
                  </Button>
                )}
                <span className="flex-1" />
                {clipModel ? null : (
                  <Tool
                    label={`Đưa ${a.title} lên`}
                    disabled={i === 0 || busy || !hasModel}
                    onClick={() => void moveUp(i)}
                  >
                    <ArrowUp aria-hidden />
                  </Tool>
                )}
                <Tool
                  label={a.status === 'ACTIVE' ? `Ngừng dùng ${a.title}` : `Dùng lại ${a.title}`}
                  disabled={busy}
                  onClick={() =>
                    setStatus.mutate(
                      { actionId: a.id, status: a.status === 'ACTIVE' ? 'RETIRED' : 'ACTIVE' },
                      { onError: showError },
                    )
                  }
                >
                  {a.status === 'ACTIVE' ? <Ban aria-hidden /> : <RotateCcw aria-hidden />}
                </Tool>
                <Tool label={`Xoá ${a.title}`} onClick={() => setDeleting(a)}>
                  <Trash2 aria-hidden />
                </Tool>
              </div>
            </li>
          ))}
        </ol>
      )}
      {used > MAX_ACTIONS ? (
        <p className="rounded-xl bg-muted px-3 py-2 text-xs">
          Bản mô phỏng chỉ hiện {MAX_ACTIONS} hoạt động đầu của mỗi bộ phận.
        </p>
      ) : null}
      {clipModel ? (
        <p className="text-xs text-muted-foreground">
          Web chỉ liệt kê các bước. Muốn xem chuyển động thì mở bản mô phỏng (Tìm hiểu xe). Hoạt động chạy
          theo clip làm sẵn trong model: muốn đổi chuyển động thì sửa clip trong Blender rồi tải model lại.
        </p>
      ) : (
        <Button size="sm" className="w-fit" disabled={!hasModel} onClick={onCreate}>
          <Plus aria-hidden /> Thêm hoạt động
        </Button>
      )}
      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(open) => !open && setDeleting(null)}
        title="Xoá hoạt động"
        description={`Xoá “${deleting?.title ?? ''}” và mọi bước của nó? Không khôi phục được. Muốn tạm ẩn thì dùng Ngừng dùng.`}
        confirmLabel="Xoá"
        destructive
        onConfirm={async () => {
          if (!deleting) return;
          try {
            await remove.mutateAsync(deleting.id);
            toast.success('Đã xoá hoạt động.');
          } catch (error) {
            showError(error);
            throw error;
          }
        }}
      />
    </div>
  );
}

function Tool({
  label,
  disabled,
  onClick,
  children,
}: {
  label: string;
  disabled?: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <Button
      size="icon"
      variant="ghost"
      className="size-8"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
    >
      {children}
    </Button>
  );
}
