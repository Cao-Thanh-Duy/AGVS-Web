import { useState } from 'react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { FormField } from '@/shared/components/FormField';
import { describeApiError } from '@/shared/utils/apiErrors';

import { useSaveComment } from '../api/resultsApi';

const MAX = 1000;

/** Nhận xét của giảng viên cho phiên (≤ 1.000 ký tự; để trống = xoá nhận xét). */
export function CommentBox({
  sessionId,
  initial,
  author,
}: {
  sessionId: string;
  initial: string;
  /** "Nhận xét của … · thời điểm" của nhận xét đang lưu (contract.29). */
  author?: string | null;
}) {
  const save = useSaveComment(sessionId);
  const [text, setText] = useState(initial);
  const [error, setError] = useState<string>();

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (text.length > MAX) return setError(`Nhận xét tối đa ${MAX} ký tự.`);
    setError(undefined);
    try {
      await save.mutateAsync(text.trim());
      toast.success('Đã lưu nhận xét.');
    } catch (err) {
      setError(describeApiError(err));
    }
  }

  return (
    <form onSubmit={(e) => void submit(e)} noValidate className="grid gap-3">
      <FormField
        id="session-comment"
        label="Nhận xét của giảng viên"
        error={error}
        hint={author ? `${author} · ${text.length} / ${MAX} ký tự` : `${text.length} / ${MAX} ký tự`}
      >
        <Textarea rows={4} value={text} onChange={(e) => setText(e.target.value)} />
      </FormField>
      <div>
        <Button type="submit" disabled={save.isPending || text.trim() === initial.trim()}>
          Lưu nhận xét
        </Button>
      </div>
    </form>
  );
}
