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
import { DateInput } from '@/components/ui/date-input';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { FormField } from '@/shared/components/FormField';
import { describeApiError } from '@/shared/utils/apiErrors';

import { useSaveCourse } from '../api/coursesApi';
import { DEFAULT_COURSE_CODE, type Course } from '../types';

interface CourseDialogProps {
  open: boolean;
  /** null = tạo mới. */
  value: Course | null;
  onOpenChange: (open: boolean) => void;
  onSaved?: (saved: Course) => void;
}

/** Tạo / sửa khoá học (Training Manager): mã ngắn duy nhất, tên, mô tả, ngày bắt đầu / kết thúc. */
export function CourseDialog({ open, value, onOpenChange, onSaved }: CourseDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        {open ? (
          <CourseForm key={value?.id ?? 'new'} value={value} onOpenChange={onOpenChange} onSaved={onSaved} />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

const CODE_PATTERN = /^[A-Za-z0-9._-]+$/;

function CourseForm({ value, onOpenChange, onSaved }: Omit<CourseDialogProps, 'open'>) {
  const save = useSaveCourse();
  const [code, setCode] = useState(value?.code ?? '');
  const [name, setName] = useState(value?.name ?? '');
  const [description, setDescription] = useState(value?.description ?? '');
  const [startsOn, setStartsOn] = useState(value?.startsOn ?? '');
  const [endsOn, setEndsOn] = useState(value?.endsOn ?? '');
  const [errors, setErrors] = useState<Partial<Record<'code' | 'name' | 'endsOn', string>>>({});
  const [formError, setFormError] = useState<string>();
  const isDefault = value?.code === DEFAULT_COURSE_CODE;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const c = code.trim();
    const n = name.trim();
    const next: typeof errors = {};
    if (!c) next.code = 'Ô Mã khoá học là bắt buộc.';
    else if (c.length > 16 || !CODE_PATTERN.test(c))
      next.code = 'Mã tối đa 16 ký tự, chỉ chữ không dấu, số, dấu chấm, gạch dưới, gạch nối.';
    if (!n) next.name = 'Ô Tên khoá học là bắt buộc.';
    else if (n.length > 100) next.name = 'Tên khoá học tối đa 100 ký tự.';
    if (startsOn && endsOn && endsOn < startsOn) next.endsOn = 'Ngày kết thúc phải sau ngày bắt đầu.';
    setErrors(next);
    setFormError(undefined);
    if (Object.keys(next).length > 0) return;
    try {
      const saved = await save.mutateAsync({
        id: value?.id,
        body: {
          code: c,
          name: n,
          description: description.trim() || null,
          startsOn: startsOn || null,
          endsOn: endsOn || null,
          rowVersion: value?.rowVersion ?? null,
        },
      });
      toast.success('Đã lưu thành công.');
      onSaved?.(saved);
      onOpenChange(false);
    } catch (err) {
      const api = toApiError(err);
      if (api?.code === 'DUPLICATE') {
        const field = api.details?.[0]?.field === 'name' ? 'name' : 'code';
        setErrors({ [field]: field === 'name' ? 'Đã có khoá học trùng tên.' : 'Đã có khoá học trùng mã.' });
      } else setFormError(describeApiError(err));
    }
  }

  return (
    <form onSubmit={(e) => void submit(e)} noValidate className="grid gap-5">
      <DialogHeader>
        <DialogTitle>{value ? 'Sửa khoá học' : 'Tạo khoá học'}</DialogTitle>
        <DialogDescription>
          Giảng viên chọn khoá khi tạo lớp. Một khoá có thể gồm cả lớp F4D và F16D.
        </DialogDescription>
      </DialogHeader>
      <div className="grid gap-5 sm:grid-cols-[10rem_1fr]">
        <FormField
          id="course-code"
          label="Mã khoá"
          error={errors.code}
          hint={isDefault ? 'Mã của Khoá chung không đổi được.' : undefined}
        >
          <Input
            value={code}
            onChange={(e) => setCode(e.target.value)}
            autoComplete="off"
            placeholder="K18"
            disabled={isDefault}
            className="font-mono uppercase"
          />
        </FormField>
        <FormField id="course-name" label="Tên khoá học" error={errors.name}>
          <Input value={name} onChange={(e) => setName(e.target.value)} autoComplete="off" />
        </FormField>
      </div>
      <FormField id="course-desc" label="Mô tả (tuỳ chọn)">
        <Textarea rows={3} value={description} onChange={(e) => setDescription(e.target.value)} />
      </FormField>
      <div className="grid gap-5 sm:grid-cols-2">
        <FormField id="course-start" label="Ngày bắt đầu (tuỳ chọn)">
          <DateInput value={startsOn} onValueChange={setStartsOn} />
        </FormField>
        <FormField id="course-end" label="Ngày kết thúc (tuỳ chọn)" error={errors.endsOn}>
          <DateInput value={endsOn} onValueChange={setEndsOn} />
        </FormField>
      </div>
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
