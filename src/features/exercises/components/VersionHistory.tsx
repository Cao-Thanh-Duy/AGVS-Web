import { History } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router';

import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { ROUTES } from '@/shared/constants/routes';
import { describeApiError } from '@/shared/utils/apiErrors';
import { cn } from '@/shared/utils/cn';
import { formatDateTime } from '@/shared/utils/format';

import { useVersionList } from '../api/exercisesApi';
import { STATUS_LABELS, type ExerciseVersionSummary } from '../types';

/** Một dòng phụ: đã duyệt / bị trả lại / nộp lúc nào, ai. */
function versionNote(v: ExerciseVersionSummary): string | null {
  if (v.status === 'RETURNED')
    return `Trả lại${v.reviewedBy ? ` bởi ${v.reviewedBy}` : ''}${v.reviewedAt ? ` lúc ${formatDateTime(v.reviewedAt)}` : ''}${v.returnReason ? `: ${v.returnReason}` : ''}`;
  if (v.reviewedAt)
    return `Duyệt${v.reviewedBy ? ` bởi ${v.reviewedBy}` : ''} lúc ${formatDateTime(v.reviewedAt)}`;
  if (v.submittedAt) return `Nộp lúc ${formatDateTime(v.submittedAt)}`;
  return null;
}

/**
 * Duy 10/12: xem mọi phiên bản của bài ở W-08 — số, trạng thái, ai duyệt / trả lại, lý do; bấm một bản để xem (bản cũ chỉ xem).
 * Danh sách theo quyền xem của Backend (tác giả thấy mọi bản, Training Manager thấy bản đã nộp, người khác thấy bản đã đăng).
 */
export function VersionHistory({
  exerciseId,
  viewingId,
  latestId,
  currentApprovedId,
}: {
  exerciseId: string;
  /** phiên bản đang mở trên màn */
  viewingId?: string;
  /** phiên bản mới nhất (mở ở màn soạn bài, các bản khác mở chỉ xem) */
  latestId?: string;
  currentApprovedId?: string | null;
}) {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const list = useVersionList(open ? exerciseId : undefined);
  const versions = [...(list.data ?? [])].sort((a, b) => b.versionNumber - a.versionNumber);

  function openVersion(v: ExerciseVersionSummary) {
    setOpen(false);
    if (v.id === viewingId) return;
    void navigate(
      v.id === latestId
        ? `${ROUTES.exercises}/${exerciseId}/edit`
        : `${ROUTES.exercises}/${exerciseId}/versions/${v.id}`,
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex cursor-pointer items-center gap-1 rounded-full font-medium text-foreground underline-offset-2 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring"
      >
        <History className="size-3.5" aria-hidden /> Các phiên bản
      </button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Các phiên bản</DialogTitle>
            <DialogDescription>
              Bản đã duyệt (Sẵn sàng giao hoặc Đã đăng) giao được cho lớp. Bấm một phiên bản để xem; bản cũ
              chỉ xem, không sửa.
            </DialogDescription>
          </DialogHeader>
          {list.error ? (
            <p role="alert" className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {describeApiError(list.error)}
            </p>
          ) : list.isPending ? (
            <p className="text-sm text-muted-foreground">Đang tải…</p>
          ) : (
            <ul className="grid max-h-[60vh] gap-2 overflow-y-auto">
              {versions.map((v) => {
                const note = versionNote(v);
                const viewing = v.id === viewingId;
                return (
                  <li key={v.id}>
                    <button
                      type="button"
                      onClick={() => openVersion(v)}
                      aria-current={viewing ? 'true' : undefined}
                      className={cn(
                        'grid w-full cursor-pointer gap-1 rounded-2xl border px-4 py-3 text-left outline-none hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring',
                        viewing && 'border-foreground/40 bg-secondary',
                      )}
                    >
                      <span className="flex flex-wrap items-center gap-2">
                        <span className="font-medium">Phiên bản {v.versionNumber}</span>
                        <Badge
                          variant={v.status === 'PUBLISHED' || v.status === 'READY' ? 'default' : 'secondary'}
                        >
                          {STATUS_LABELS[v.status]}
                        </Badge>
                        {v.id === currentApprovedId ? <Badge variant="outline">Hiện hành</Badge> : null}
                        {viewing ? <span className="text-xs text-muted-foreground">Đang xem</span> : null}
                      </span>
                      {note ? <span className="text-xs text-muted-foreground">{note}</span> : null}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
