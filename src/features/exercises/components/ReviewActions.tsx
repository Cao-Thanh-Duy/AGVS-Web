import { Check, GitCompareArrows, LoaderCircle, Undo2 } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';

import { toApiError } from '@/api/client';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { FormField } from '@/shared/components/FormField';
import { describeApiError } from '@/shared/utils/apiErrors';

import { useReviewVersion, useVersion, useVersionList } from '../api/exercisesApi';
import type { ExerciseVersion } from '../types';
import { diffVersions } from '../utils/versionDiff';

const MIN_REASON = 10;

interface ReviewActionsProps {
  version: ExerciseVersion;
  /** Duyệt / trả lại xong (về hàng chờ). */
  onDone: () => void;
}

/**
 * P-10 trên đầu màn xem bài (Duy 27/11: duyệt bài xem như soạn bài, có sơ đồ giai đoạn): thay đổi so với bản trước, Trả lại (lý do
 * ≥ 10 ký tự, MSG-51), Duyệt.
 */
export function ReviewActions({ version, onDone }: ReviewActionsProps) {
  const list = useVersionList(version.exerciseId);
  const previous = list.data
    ?.filter((v) => v.versionNumber < version.versionNumber)
    .sort((a, b) => b.versionNumber - a.versionNumber)[0];
  const previousVersion = useVersion(previous?.id);
  const changes = !list.data
    ? undefined
    : !previous
      ? null
      : previousVersion.data
        ? diffVersions(previousVersion.data, version)
        : undefined;
  const review = useReviewVersion();
  const [changesOpen, setChangesOpen] = useState(false);
  const [returnOpen, setReturnOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [reasonError, setReasonError] = useState<string>();

  async function decide(decision: 'APPROVE' | 'RETURN') {
    if (decision === 'RETURN' && reason.trim().length < MIN_REASON) {
      setReasonError(`Lý do trả lại cần ít nhất ${MIN_REASON} ký tự để tác giả biết cần sửa gì.`); // MSG-51
      return;
    }
    try {
      await review.mutateAsync({ versionId: version.id, decision, reason: reason.trim() || undefined });
      toast.success(decision === 'APPROVE' ? 'Đã duyệt bài tập.' : 'Đã trả bài tập về cho tác giả.');
      setReturnOpen(false);
      onDone();
    } catch (e) {
      const code = toApiError(e)?.code;
      toast.error(
        code === 'INVALID_STATE'
          ? 'Bài này đã được duyệt hoặc trả lại. Về hàng chờ để tải lại.'
          : describeApiError(e),
      );
    }
  }

  const changeLabel =
    changes === undefined
      ? 'Đang so sánh…'
      : changes === null
        ? 'Bản đầu tiên'
        : changes.length === 0
          ? 'Không đổi nội dung'
          : `${changes.length} thay đổi so với v${previous?.versionNumber ?? ''}`;

  return (
    <div className="flex flex-wrap items-center justify-end gap-2">
      <Button variant="outline" className="rounded-full" onClick={() => setChangesOpen(true)}>
        <GitCompareArrows aria-hidden /> {changeLabel}
      </Button>
      <Button
        variant="outline"
        className="rounded-full"
        onClick={() => setReturnOpen(true)}
        disabled={review.isPending}
      >
        <Undo2 aria-hidden /> Trả lại
      </Button>
      <Button className="rounded-full" onClick={() => void decide('APPROVE')} disabled={review.isPending}>
        {review.isPending ? <LoaderCircle className="animate-spin" aria-hidden /> : <Check aria-hidden />}{' '}
        Duyệt
      </Button>

      <Dialog open={changesOpen} onOpenChange={setChangesOpen}>
        <DialogContent className="max-h-[calc(100dvh-2rem)] max-w-lg overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Thay đổi so với bản trước</DialogTitle>
            <DialogDescription>
              Phiên bản {version.versionNumber}
              {previous ? ` so với phiên bản ${previous.versionNumber}` : ''}.
            </DialogDescription>
          </DialogHeader>
          {changes === undefined ? (
            <p className="text-sm text-muted-foreground">Đang so sánh…</p>
          ) : changes === null ? (
            <p className="text-sm text-muted-foreground">Đây là phiên bản đầu tiên của bài.</p>
          ) : changes.length === 0 ? (
            <p className="text-sm text-muted-foreground">Không có thay đổi về nội dung.</p>
          ) : (
            <ul className="grid gap-2 text-sm">
              {changes.map((c) => (
                <li key={c.label} className="grid gap-0.5 rounded-xl bg-muted/40 px-3 py-2">
                  <span className="font-medium">{c.label}</span>
                  <span>
                    <span className="text-muted-foreground line-through">{c.before}</span> → {c.after}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={returnOpen} onOpenChange={(open) => !review.isPending && setReturnOpen(open)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Trả lại bài tập</DialogTitle>
            <DialogDescription>Tác giả thấy lý do này khi mở bài để sửa rồi nộp lại.</DialogDescription>
          </DialogHeader>
          <FormField
            id="return-reason"
            label="Lý do trả lại"
            error={reasonError}
            hint={`Ít nhất ${MIN_REASON} ký tự.`}
          >
            <Textarea
              rows={4}
              value={reason}
              autoFocus
              onChange={(e) => {
                setReason(e.target.value);
                setReasonError(undefined);
              }}
            />
          </FormField>
          <DialogFooter>
            <Button variant="outline" onClick={() => setReturnOpen(false)} disabled={review.isPending}>
              Huỷ
            </Button>
            <Button variant="destructive" onClick={() => void decide('RETURN')} disabled={review.isPending}>
              <Undo2 aria-hidden /> Xác nhận trả lại
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
