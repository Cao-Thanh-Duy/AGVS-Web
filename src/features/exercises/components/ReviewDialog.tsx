import { Check, LoaderCircle, Undo2 } from 'lucide-react';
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
import { StateBox } from '@/shared/components/StateBox';
import { describeApiError } from '@/shared/utils/apiErrors';

import { useReviewVersion, useVersion, useVersionList } from '../api/exercisesApi';
import type { ExerciseVersionSummary } from '../types';
import { diffVersions } from '../utils/versionDiff';

import { VersionView } from './VersionView';

const MIN_REASON = 10;

interface ReviewDialogProps {
  item: ExerciseVersionSummary | null;
  onClose: () => void;
}

/** P-10 Review Exercise (SRS 3.6.4): xem bài, so với bản trước, Duyệt hoặc Trả lại kèm lý do ≥ 10 ký tự. */
export function ReviewDialog({ item, onClose }: ReviewDialogProps) {
  return (
    <Dialog open={item !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90vh] max-w-4xl overflow-y-auto">
        {item ? <ReviewBody key={item.id} item={item} onClose={onClose} /> : null}
      </DialogContent>
    </Dialog>
  );
}

function ReviewBody({ item, onClose }: { item: ExerciseVersionSummary; onClose: () => void }) {
  const version = useVersion(item.id);
  const list = useVersionList(item.exerciseId);
  const previous = list.data
    ?.filter((v) => v.versionNumber < item.versionNumber)
    .sort((a, b) => b.versionNumber - a.versionNumber)[0];
  const previousVersion = useVersion(previous?.id);
  const review = useReviewVersion();
  const [returning, setReturning] = useState(false);
  const [reason, setReason] = useState('');
  const [reasonError, setReasonError] = useState<string>();
  const [error, setError] = useState<string>();

  const changes = !list.data
    ? undefined
    : !previous
      ? null
      : version.data && previousVersion.data
        ? diffVersions(previousVersion.data, version.data)
        : undefined;

  async function decide(decision: 'APPROVE' | 'RETURN') {
    if (decision === 'RETURN' && reason.trim().length < MIN_REASON) {
      setReasonError(`Lý do trả lại cần ít nhất ${MIN_REASON} ký tự để tác giả biết cần sửa gì.`); // MSG-51
      return;
    }
    setError(undefined);
    try {
      await review.mutateAsync({ versionId: item.id, decision, reason: reason.trim() || undefined });
      toast.success(decision === 'APPROVE' ? 'Đã duyệt bài tập.' : 'Đã trả bài tập về cho tác giả.');
      onClose();
    } catch (e) {
      const code = toApiError(e)?.code;
      setError(
        code === 'INVALID_STATE'
          ? 'Bài này đã được duyệt hoặc trả lại. Đóng hộp thoại để tải lại danh sách.'
          : describeApiError(e),
      );
    }
  }

  return (
    <>
      <DialogHeader>
        <DialogTitle>Duyệt bài: {item.exerciseName ?? 'Bài tập'}</DialogTitle>
        <DialogDescription>
          Phiên bản {item.versionNumber}, tác giả {item.authorUsername ?? '—'}. Kiểm tra quy tắc và nội dung
          trước khi quyết định.
        </DialogDescription>
      </DialogHeader>

      {version.isPending ? (
        <StateBox>
          <LoaderCircle className="size-5 animate-spin" aria-hidden /> Đang tải bài tập…
        </StateBox>
      ) : version.isError ? (
        <StateBox tone="error">{describeApiError(version.error)}</StateBox>
      ) : (
        <VersionView version={version.data} changes={changes} />
      )}

      {returning ? (
        <FormField
          id="return-reason"
          label="Lý do trả lại"
          error={reasonError}
          hint={`Ít nhất ${MIN_REASON} ký tự.`}
        >
          <Textarea
            rows={3}
            value={reason}
            onChange={(e) => {
              setReason(e.target.value);
              setReasonError(undefined);
            }}
          />
        </FormField>
      ) : null}
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}

      <DialogFooter>
        <Button variant="outline" onClick={onClose} disabled={review.isPending}>
          Đóng
        </Button>
        {returning ? (
          <Button variant="destructive" onClick={() => void decide('RETURN')} disabled={review.isPending}>
            <Undo2 aria-hidden /> Xác nhận trả lại
          </Button>
        ) : (
          <Button
            variant="outline"
            onClick={() => setReturning(true)}
            disabled={!version.data || review.isPending}
          >
            <Undo2 aria-hidden /> Trả lại
          </Button>
        )}
        <Button
          onClick={() => void decide('APPROVE')}
          disabled={!version.data || review.isPending || returning}
        >
          {review.isPending ? <LoaderCircle className="animate-spin" aria-hidden /> : <Check aria-hidden />}{' '}
          Duyệt
        </Button>
      </DialogFooter>
    </>
  );
}
