import { AlertTriangle, FileUp, LoaderCircle } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';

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
import { FormField } from '@/shared/components/FormField';
import { describeApiError, fieldErrors } from '@/shared/utils/apiErrors';
import { formatBytes } from '@/shared/utils/format';

import { useConfirmManual, usePreviewManual } from '../api/manualsApi';
import type { ManualUploadPreview } from '../types';

import { VehiclePicker } from './VehiclePicker';

interface UploadManualDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/** Tải PDF giáo trình: chọn file → máy chủ đọc mã, lần ban hành, mục lục → xem lại, sửa tên / ngày, chọn xe dùng giáo trình → xác nhận lưu. */
export function UploadManualDialog({ open, onOpenChange }: UploadManualDialogProps) {
  const preview = usePreviewManual();
  const confirm = useConfirmManual();
  const busy = preview.isPending || confirm.isPending;
  return (
    <Dialog open={open} onOpenChange={(next) => !busy && onOpenChange(next)}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] max-w-lg overflow-y-auto">
        {open ? <UploadForm preview={preview} confirm={confirm} onDone={() => onOpenChange(false)} /> : null}
      </DialogContent>
    </Dialog>
  );
}

function UploadForm({
  preview,
  confirm,
  onDone,
}: {
  preview: ReturnType<typeof usePreviewManual>;
  confirm: ReturnType<typeof useConfirmManual>;
  onDone: () => void;
}) {
  const [file, setFile] = useState<File | null>(null);
  const [progress, setProgress] = useState(0);
  const [data, setData] = useState<ManualUploadPreview | null>(null);
  const [title, setTitle] = useState('');
  const [issueDate, setIssueDate] = useState('');
  const [vehicleIds, setVehicleIds] = useState<string[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);

  async function read() {
    if (!file) return setErrors({ file: 'Chọn file PDF giáo trình.' });
    setErrors({});
    setFormError(null);
    try {
      const result = await preview.mutateAsync({ file, onProgress: setProgress });
      setData(result);
      setTitle(result.title ?? '');
      setIssueDate(result.issueDate ?? '');
      // Bản đã gán thì giữ, bản mới thì theo bản mới nhất cùng mã (máy chủ gợi ý)
      setVehicleIds(result.suggestedVehicleIds);
    } catch (err) {
      setErrors(fieldErrors(err));
      setFormError(describeApiError(err));
    }
  }

  async function save() {
    if (!data) return;
    if (title.trim().length < 3) return setErrors({ title: 'Nhập tên giáo trình (3–200 ký tự).' });
    if (!issueDate) return setErrors({ issueDate: 'Nhập ngày ban hành.' });
    if (vehicleIds.length === 0)
      return setErrors({ vehicleIds: 'Chọn ít nhất một xe / thiết bị dùng giáo trình này.' });
    setErrors({});
    setFormError(null);
    try {
      await confirm.mutateAsync({
        uploadId: data.uploadId,
        body: { title: title.trim(), issueDate, vehicleIds },
      });
      toast.success(`Đã lưu ${data.syllabusCode} lần ${data.issue}/${data.revision}.`);
      onDone();
    } catch (err) {
      setErrors(fieldErrors(err));
      setFormError(describeApiError(err));
    }
  }

  return (
    <div className="grid gap-5">
      <DialogHeader>
        <DialogTitle>Tải lên bản giáo trình</DialogTitle>
        <DialogDescription>
          Chọn file PDF giáo trình chính thức (VJC-VJAA-M-095, M-096…). Hệ thống tự đọc lần ban hành, ngày,
          mục lục và số trang; file chỉ xem được sau khi đăng nhập Portal.
        </DialogDescription>
      </DialogHeader>

      {!data ? (
        <FormField
          id="manual-file"
          label="File PDF"
          error={errors['file']}
          hint="Tối đa 90 MB. PDF cần có mục lục (bookmark)."
        >
          <Input
            type="file"
            accept="application/pdf,.pdf"
            disabled={preview.isPending}
            onChange={(e) => {
              setFile(e.target.files?.[0] ?? null);
              setErrors({});
              setFormError(null);
            }}
          />
        </FormField>
      ) : (
        <div className="grid gap-4">
          <dl className="grid grid-cols-2 gap-x-4 gap-y-2 rounded-2xl bg-muted/40 px-4 py-3 text-sm">
            <dt className="text-muted-foreground">Mã giáo trình</dt>
            <dd className="font-mono">{data.syllabusCode}</dd>
            <dt className="text-muted-foreground">Lần ban hành</dt>
            <dd>
              Ban hành <span className="font-mono">{data.issue}</span> / Sửa đổi{' '}
              <span className="font-mono">{data.revision}</span>
            </dd>
            <dt className="text-muted-foreground">Nội dung</dt>
            <dd>
              {data.pageCount} trang · {data.sectionCount} mục
            </dd>
            <dt className="text-muted-foreground">Câu trích tô nền</dt>
            <dd>
              {data.quoteFound} / {data.quoteCount} câu tìm thấy
            </dd>
            {data.latestEdition ? (
              <>
                <dt className="text-muted-foreground">Bản đang có</dt>
                <dd>{data.latestEdition}</dd>
              </>
            ) : null}
            {data.existingSyllabusId ? (
              <>
                <dt className="text-muted-foreground">Kịch bản theo bản này</dt>
                <dd>{data.scenarioCount}</dd>
              </>
            ) : null}
          </dl>
          {data.warnings.length > 0 ? (
            <ul className="grid gap-1.5 rounded-2xl border border-brand/40 bg-brand/10 px-4 py-3 text-sm">
              {data.warnings.map((w) => (
                <li key={w} className="flex gap-2">
                  <AlertTriangle className="mt-0.5 size-4 flex-none text-brand" aria-hidden />
                  <span>{w}</span>
                </li>
              ))}
            </ul>
          ) : null}
          <FormField id="manual-title" label="Tên giáo trình" error={errors['title']}>
            <Input value={title} onChange={(e) => setTitle(e.target.value)} autoComplete="off" />
          </FormField>
          <FormField
            id="manual-date"
            label="Ngày ban hành"
            error={errors['issueDate']}
            hint="Đọc từ đầu trang của lần ban hành mới nhất; sửa nếu sai."
          >
            <DateInput value={issueDate} onValueChange={setIssueDate} />
          </FormField>
          <VehiclePicker
            value={vehicleIds}
            onChange={(ids) => {
              setVehicleIds(ids);
              setErrors((e) => ({ ...e, vehicleIds: '' }));
            }}
            error={errors['vehicleIds'] || undefined}
            disabled={confirm.isPending}
          />
        </div>
      )}

      {preview.isPending ? (
        <p className="flex items-center gap-2 text-sm text-muted-foreground" role="status">
          <LoaderCircle className="size-4 animate-spin" aria-hidden />
          {progress < 100 ? `Đang tải lên ${progress}%…` : 'Đang đọc PDF…'}
        </p>
      ) : null}
      {formError ? (
        <p role="alert" className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {formError}
        </p>
      ) : null}

      <DialogFooter>
        {data ? (
          <>
            <Button variant="outline" onClick={() => setData(null)} disabled={confirm.isPending}>
              Chọn file khác
            </Button>
            <Button onClick={() => void save()} disabled={confirm.isPending}>
              {confirm.isPending ? <LoaderCircle className="animate-spin" aria-hidden /> : null}
              Lưu bản giáo trình
            </Button>
          </>
        ) : (
          <Button onClick={() => void read()} disabled={!file || preview.isPending}>
            <FileUp aria-hidden /> Đọc PDF {file ? `(${formatBytes(file.size)})` : ''}
          </Button>
        )}
      </DialogFooter>
    </div>
  );
}
