import { CircleCheck, CircleX, Download, FileUp, LoaderCircle } from 'lucide-react';
import { useRef, useState } from 'react';
import { toast } from 'sonner';

import { toApiError } from '@/api/client';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { describeApiError } from '@/shared/utils/apiErrors';
import { formatBytes } from '@/shared/utils/format';

import { downloadImportTemplate, useConfirmImport, useImportPreview } from '../api/usersApi';
import { IMPORT_MAX_MB, type UserImportPreview, type UserImportResult } from '../types';
import { saveBlob, toCsv } from '../utils/files';

const FILE_RULE = `File phải là .csv hoặc .xlsx, theo đúng mẫu và không quá ${IMPORT_MAX_MB} MB.`; // MSG-28
const FIELD_LABELS: Record<string, string> = {
  fullName: 'Họ tên',
  userName: 'Tên đăng nhập',
  email: 'Email',
};

interface ImportDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/** P-07 Import Accounts (SRS 3.3.2): chọn file → xem trước từng dòng → xác nhận tạo các dòng hợp lệ (BR-31). */
export function ImportDialog({ open, onOpenChange }: ImportDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] max-w-3xl overflow-y-auto">
        {/* mở lại là bắt đầu từ đầu: không giữ file / kết quả lần trước */}
        {open ? <ImportFlow onClose={() => onOpenChange(false)} /> : null}
      </DialogContent>
    </Dialog>
  );
}

function ImportFlow({ onClose }: { onClose: () => void }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const preview = useImportPreview();
  const confirm = useConfirmImport();
  const [file, setFile] = useState<File | null>(null);
  const [data, setData] = useState<UserImportPreview | null>(null);
  const [result, setResult] = useState<UserImportResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function pick(next: File | undefined) {
    setError(null);
    setData(null);
    setFile(next ?? null);
    if (!next) return;
    // kiểm tra sớm trên trình duyệt; Backend vẫn kiểm lại loại file, tiêu đề cột, số dòng
    const ext = next.name.toLowerCase().split('.').pop();
    if ((ext !== 'csv' && ext !== 'xlsx') || next.size > IMPORT_MAX_MB * 1024 * 1024) {
      setError(FILE_RULE);
      return;
    }
    try {
      setData(await preview.mutateAsync(next));
    } catch (e) {
      const api = toApiError(e);
      // lỗi của cả file (sai tiêu đề, quá 2.000 dòng, file hỏng) nằm ở details[field=file]
      const fileError = api?.details.find((d) => d.field === 'file')?.message;
      setError(fileError ? `${fileError}. ${FILE_RULE}` : describeApiError(e));
    }
  }

  async function template(format: 'XLSX' | 'CSV') {
    try {
      saveBlob(await downloadImportTemplate(format), `mau-import-tai-khoan.${format.toLowerCase()}`);
    } catch (e) {
      toast.error(describeApiError(e));
    }
  }

  async function submit() {
    if (!data) return;
    setError(null);
    try {
      const created = await confirm.mutateAsync(data.previewId);
      setResult(created);
      toast.success(`Đã thêm ${created.createdCount} tài khoản.`);
    } catch (e) {
      setError(
        toApiError(e)?.code === 'NOT_FOUND'
          ? 'Bản xem trước đã hết hạn (30 phút). Chọn lại file để kiểm tra lại.'
          : describeApiError(e),
      );
    }
  }

  if (result && data) return <ImportResult preview={data} result={result} onClose={onClose} />;

  const invalidRows = data?.rows.filter((r) => !r.valid) ?? [];

  return (
    <div className="grid gap-5">
      <DialogHeader>
        <DialogTitle>Import tài khoản học viên</DialogTitle>
        <DialogDescription>
          File gồm 3 cột fullName, userName, email (tối đa 2.000 dòng). Để trống userName thì hệ thống tự tạo
          dạng AGVS.dạng AGVS.CT-Duy theo họ tênlt;chữ đầu họ và đệmdạng AGVS.CT-Duy theo họ têngt;-dạng
          AGVS.CT-Duy theo họ tênlt;têndạng AGVS.CT-Duy theo họ têngt; theo họ tên (vd. Lê Minh Khoa →
          AGVS.LM-Khoa). Tài khoản tạo ra là Học viên, mỗi người có mật khẩu khởi tạo riêng và phải đổi khi
          đăng nhập lần đầu.
        </DialogDescription>
      </DialogHeader>

      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="outline" size="sm" onClick={() => void template('XLSX')}>
          <Download aria-hidden /> Mẫu Excel
        </Button>
        <Button type="button" variant="outline" size="sm" onClick={() => void template('CSV')}>
          <Download aria-hidden /> Mẫu CSV
        </Button>
      </div>

      <div className="grid gap-2">
        <input
          ref={inputRef}
          id="import-file"
          type="file"
          accept=".csv,.xlsx,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
          className="sr-only"
          onChange={(e) => {
            void pick(e.target.files?.[0]);
            // chọn lại đúng file đó (đã sửa) vẫn phát sự kiện change
            e.target.value = '';
          }}
        />
        <Button
          type="button"
          variant="outline"
          className="h-auto justify-start border-dashed py-4"
          onClick={() => inputRef.current?.click()}
          disabled={preview.isPending}
        >
          {preview.isPending ? <LoaderCircle className="animate-spin" aria-hidden /> : <FileUp aria-hidden />}
          {file ? (
            <span className="truncate">
              {file.name} <span className="text-muted-foreground">· {formatBytes(file.size)}</span>
            </span>
          ) : (
            'Chọn file .csv hoặc .xlsx'
          )}
        </Button>
      </div>

      {error ? (
        <p role="alert" className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {error}
        </p>
      ) : null}

      {data ? (
        <div className="grid gap-3">
          <p className="flex flex-wrap gap-2 text-sm" aria-live="polite">
            <Badge variant="success">{data.validCount} dòng hợp lệ</Badge>
            <Badge variant={data.invalidCount > 0 ? 'destructive' : 'secondary'}>
              {data.invalidCount} dòng lỗi
            </Badge>
            {data.invalidCount > 0 ? (
              <span className="text-muted-foreground">Dòng lỗi sẽ bị bỏ qua.</span>
            ) : null}
          </p>
          <div className="max-h-80 overflow-auto rounded-lg border border-border">
            <Table>
              <caption className="sr-only">Xem trước dữ liệu import</caption>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="w-14">Dòng</TableHead>
                  <TableHead>Tài khoản</TableHead>
                  <TableHead className="hidden sm:table-cell">Email</TableHead>
                  <TableHead className="min-w-40">Kết quả</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.rows.map((r) => (
                  <TableRow key={r.rowNumber} className={r.valid ? undefined : 'bg-destructive/5'}>
                    <TableCell className="font-mono">{r.rowNumber}</TableCell>
                    <TableCell>
                      <div className="grid gap-0.5">
                        <span>{r.fullName}</span>
                        <span className="flex flex-wrap items-center gap-1.5 font-mono text-xs break-all text-muted-foreground">
                          {r.username}
                          {r.usernameGenerated ? (
                            <span className="rounded-full bg-info/10 px-1.5 py-px font-sans text-[0.6875rem] text-info">
                              tự tạo
                            </span>
                          ) : null}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell className="hidden break-all sm:table-cell">{r.email}</TableCell>
                    <TableCell>
                      {r.valid ? (
                        <span className="inline-flex items-center gap-1 text-success">
                          <CircleCheck className="size-4" aria-hidden /> Hợp lệ
                        </span>
                      ) : (
                        <ul className="grid gap-0.5 text-destructive">
                          {r.errors.map((e) => (
                            <li key={e.field + e.message} className="flex gap-1">
                              <CircleX className="mt-0.5 size-4 shrink-0" aria-hidden />
                              <span>
                                {FIELD_LABELS[e.field] ?? e.field}: {e.message}
                              </span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          {invalidRows.length > 0 && data.validCount === 0 ? (
            <p className="text-sm text-muted-foreground">Không có dòng hợp lệ nào. Sửa file rồi chọn lại.</p>
          ) : null}
        </div>
      ) : null}

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onClose} disabled={confirm.isPending}>
          Huỷ
        </Button>
        {/* BR-31: chưa xác nhận thì chưa tạo tài khoản nào; không có dòng hợp lệ thì không xác nhận được */}
        <Button
          type="button"
          onClick={() => void submit()}
          disabled={!data || data.validCount === 0 || confirm.isPending}
        >
          {confirm.isPending ? <LoaderCircle className="animate-spin" aria-hidden /> : null}
          Tạo {data && data.validCount > 0 ? data.validCount : ''} tài khoản
        </Button>
      </DialogFooter>
    </div>
  );
}

function ImportResult({
  preview,
  result,
  onClose,
}: {
  preview: UserImportPreview;
  result: UserImportResult;
  onClose: () => void;
}) {
  const skipped = preview.rows.filter((r) => !r.valid).map((r) => r.rowNumber);
  // MSG-32
  const summary =
    `Đã thêm ${result.createdCount} dòng, bỏ qua ${skipped.length} dòng.` +
    (skipped.length > 0 ? ` Dòng bị bỏ qua: ${skipped.join(', ')}.` : '');

  function download() {
    saveBlob(
      toCsv(
        ['fullName', 'userName', 'initialPassword'],
        result.accounts.map((a) => [a.fullName, a.username, a.initialPassword]),
      ),
      `ket-qua-import-${new Date().toISOString().slice(0, 10)}.csv`,
    );
  }

  return (
    <div className="grid gap-5">
      <DialogHeader>
        <DialogTitle>Đã import tài khoản</DialogTitle>
        <DialogDescription>{summary}</DialogDescription>
      </DialogHeader>
      <p className="rounded-md border border-brand/40 bg-brand/8 px-3 py-2 text-sm">
        Mật khẩu khởi tạo chỉ có ở lần này. Tải file kết quả trước khi đóng, rồi gửi mật khẩu cho từng học
        viên qua kênh riêng.
      </p>
      <DialogFooter>
        <Button type="button" variant="outline" onClick={onClose}>
          Đóng
        </Button>
        <Button type="button" onClick={download} disabled={result.accounts.length === 0}>
          <Download aria-hidden /> Tải file kết quả
        </Button>
      </DialogFooter>
    </div>
  );
}
