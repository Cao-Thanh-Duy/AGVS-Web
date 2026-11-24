import { BookOpen, Check, FileText, LoaderCircle, Undo2 } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';

import { toApiError } from '@/api/client';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { FormField } from '@/shared/components/FormField';
import { StateBox } from '@/shared/components/StateBox';
import { describeApiError } from '@/shared/utils/apiErrors';

import { useReviewVersion, useVersion, useVersionList } from '../api/exercisesApi';
import type { ExerciseVersionSummary } from '../types';
import { diffVersions } from '../utils/versionDiff';

import { ManualReferences } from './ManualReferences';
import { VersionView } from './VersionView';

const MIN_REASON = 10;

interface ReviewPanelProps {
  item: ExerciseVersionSummary;
  onClose: () => void;
}

/** P-10 Review Exercise (SRS 3.6.4) ở cột phải W-09: xem bài, so với bản trước, Duyệt hoặc Trả lại kèm lý do ≥ 10 ký tự. */
export function ReviewPanel({ item, onClose }: ReviewPanelProps) {
  return <ReviewBody key={item.id} item={item} onClose={onClose} />;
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
          ? 'Bài này đã được duyệt hoặc trả lại. Bỏ chọn để tải lại danh sách.'
          : describeApiError(e),
      );
    }
  }

  return (
    <>
      <div className="grid gap-1">
        <p className="font-mono text-xs font-semibold text-muted-foreground">
          XEM XÉT · PHIÊN BẢN {item.versionNumber}
        </p>
        <h2 className="text-2xl font-semibold tracking-tight">{item.exerciseName ?? 'Bài tập'}</h2>
        <p className="text-sm text-muted-foreground">
          Phiên bản {item.versionNumber}, tác giả {item.authorUsername ?? '—'}. Kiểm tra quy tắc và nội dung
          trước khi quyết định.
        </p>
      </div>

      {version.isPending ? (
        <StateBox>
          <LoaderCircle className="size-5 animate-spin" aria-hidden /> Đang tải bài tập…
        </StateBox>
      ) : version.isError ? (
        <StateBox tone="error">{describeApiError(version.error)}</StateBox>
      ) : (
        <Tabs defaultValue="content">
          <TabsList>
            <TabsTrigger value="content">
              <FileText aria-hidden /> Nội dung
            </TabsTrigger>
            <TabsTrigger value="references">
              <BookOpen aria-hidden /> Tham chiếu giáo trình
            </TabsTrigger>
          </TabsList>
          <TabsContent value="content">
            <VersionView version={version.data} changes={changes} />
          </TabsContent>
          <TabsContent value="references">
            <ManualReferences versionId={item.id} />
          </TabsContent>
        </Tabs>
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

      <div className="flex flex-wrap justify-end gap-2">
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
      </div>
    </>
  );
}
