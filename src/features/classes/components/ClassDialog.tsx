import { LoaderCircle } from 'lucide-react';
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
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { FormField } from '@/shared/components/FormField';
import { describeApiError } from '@/shared/utils/apiErrors';

import { useSaveClass } from '../api/classesApi';
import type { TrainingClass } from '../types';

interface ClassDialogProps {
  open: boolean;
  /** null = tạo mới. */
  value: TrainingClass | null;
  onOpenChange: (open: boolean) => void;
  onSaved?: (saved: TrainingClass) => void;
}

/** P-11 Create / Edit Class (SRS 3.7.1): tên lớp (duy nhất trong các lớp của giảng viên), mô tả, mở / đóng nhận thành viên. */
export function ClassDialog({ open, value, onOpenChange, onSaved }: ClassDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        {open ? (
          <ClassForm key={value?.id ?? 'new'} value={value} onOpenChange={onOpenChange} onSaved={onSaved} />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

function ClassForm({ value, onOpenChange, onSaved }: Omit<ClassDialogProps, 'open'>) {
  const save = useSaveClass();
  const [name, setName] = useState(value?.name ?? '');
  const [description, setDescription] = useState(value?.description ?? '');
  const [joiningOpen, setJoiningOpen] = useState(value?.joiningOpen ?? true);
  const [error, setError] = useState<string>();
  const [formError, setFormError] = useState<string>();

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return setError('Ô Tên lớp là bắt buộc.'); // MSG-06
    if (trimmed.length < 3 || trimmed.length > 120) return setError('Tên lớp dài 3–120 ký tự.'); // MSG-07
    setError(undefined);
    setFormError(undefined);
    try {
      const saved = await save.mutateAsync({
        id: value?.id,
        body: {
          name: trimmed,
          description: description.trim() || null,
          joiningOpen,
          rowVersion: value?.rowVersion ?? null,
        },
      });
      toast.success('Đã lưu thành công.'); // MSG-09
      onSaved?.(saved);
      onOpenChange(false);
    } catch (err) {
      const code = toApiError(err)?.code;
      if (code === 'DUPLICATE')
        setError('Bạn đã có lớp trùng tên. Chọn tên khác.'); // MSG-08
      else setFormError(describeApiError(err));
    }
  }

  return (
    <form onSubmit={(e) => void submit(e)} noValidate className="grid gap-5">
      <DialogHeader>
        <DialogTitle>{value ? 'Sửa lớp' : 'Tạo lớp'}</DialogTitle>
        <DialogDescription>
          Mã lớp do hệ thống tạo sau khi lưu. Học viên dùng mã này để vào lớp.
        </DialogDescription>
      </DialogHeader>
      <FormField id="class-name" label="Tên lớp" error={error}>
        <Input value={name} onChange={(e) => setName(e.target.value)} autoComplete="off" />
      </FormField>
      <FormField id="class-desc" label="Mô tả (tuỳ chọn)">
        <Textarea rows={3} value={description} onChange={(e) => setDescription(e.target.value)} />
      </FormField>
      <label className="flex cursor-pointer items-center gap-2 text-sm">
        <input
          type="checkbox"
          className="size-4 cursor-pointer accent-primary"
          checked={joiningOpen}
          onChange={(e) => setJoiningOpen(e.target.checked)}
        />
        Cho học viên vào lớp bằng mã
      </label>
      {formError ? (
        <p role="alert" className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {formError}
        </p>
      ) : null}
      <DialogFooter>
        <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
          Huỷ
        </Button>
        <Button type="submit" disabled={save.isPending}>
          {save.isPending ? <LoaderCircle className="animate-spin" aria-hidden /> : null} Lưu
        </Button>
      </DialogFooter>
    </form>
  );
}
