import { Download } from 'lucide-react';
import { isAxiosError } from 'axios';
import { useState } from 'react';
import { useSearchParams } from 'react-router';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { NativeSelect } from '@/components/ui/native-select';
import { ROLE_LABELS } from '@/features/auth';
import { PageHeader } from '@/features/portal';
import { useUsers } from '@/features/users';
import { DataTable, type DataTableColumn } from '@/shared/components/DataTable';
import { FormField } from '@/shared/components/FormField';
import { describeApiError } from '@/shared/utils/apiErrors';
import { saveBlob } from '@/shared/utils/files';
import { formatDateTime } from '@/shared/utils/format';

import { exportAuditLogs, useAuditLogs } from '../api/auditApi';
import {
  ACTION_LABELS,
  TARGET_LABELS,
  type AuditAction,
  type AuditFilters,
  type AuditLogEntry,
} from '../types';

const dayStart = (d: string) => new Date(`${d}T00:00:00`).toISOString();
const dayEnd = (d: string) => new Date(`${d}T23:59:59.999`).toISOString();
const MAX_RANGE_DAYS = 366;

/** Đọc `code` từ thân Blob của request tải file bị lỗi. */
async function exportErrorCode(error: unknown): Promise<string | undefined> {
  if (!isAxiosError(error) || !(error.response?.data instanceof Blob)) return undefined;
  try {
    return (JSON.parse(await error.response.data.text()) as { code?: string }).code;
  } catch {
    return undefined;
  }
}

/** W-14 Audit Log (SRS 3.5.5, chỉ Admin): xem, lọc, xuất CSV. Mặc định Backend lấy 7 ngày gần nhất, tối đa 12 tháng. */
export function AuditLogPage() {
  const [params, setParams] = useSearchParams();
  const [detail, setDetail] = useState<AuditLogEntry | null>(null);
  const [exporting, setExporting] = useState(false);
  const fromDay = params.get('from') ?? '';
  const toDay = params.get('to') ?? '';
  const page = Number(params.get('page') ?? 1) || 1;

  let rangeError: string | undefined;
  if (fromDay && toDay) {
    const days = (Date.parse(toDay) - Date.parse(fromDay)) / 86_400_000;
    if (days < 0)
      rangeError = 'Ngày kết thúc phải sau ngày bắt đầu.'; // MSG-31
    else if (days > MAX_RANGE_DAYS) rangeError = 'Chỉ xem được tối đa 12 tháng mỗi lần.'; // MSG-07
  }

  const filters: AuditFilters = {
    userId: params.get('userId') ?? undefined,
    action: (params.get('action') as AuditAction | null) ?? undefined,
    targetType: params.get('targetType') ?? undefined,
    from: fromDay ? dayStart(fromDay) : undefined,
    to: toDay ? dayEnd(toDay) : undefined,
  };
  const users = useUsers({ page: 1, pageSize: 100 });
  const logs = useAuditLogs({ ...(rangeError ? {} : filters), page, pageSize: 50 });

  function setParam(key: string, value: string) {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    if (key !== 'page') next.delete('page');
    setParams(next, { replace: true });
  }

  async function runExport() {
    setExporting(true);
    try {
      saveBlob(await exportAuditLogs(filters), 'nhat-ky-he-thong.csv');
      toast.success('Đã xuất file.');
    } catch (err) {
      toast.error(
        (await exportErrorCode(err)) === 'EXPORT_TOO_LARGE'
          ? 'Quá nhiều dòng để xuất (tối đa 50.000). Thu hẹp bộ lọc rồi thử lại.' // MSG-48
          : describeApiError(err),
      );
    } finally {
      setExporting(false);
    }
  }

  const columns: DataTableColumn<AuditLogEntry>[] = [
    { key: 'at', header: 'Thời điểm', cell: (l) => formatDateTime(l.at), className: 'whitespace-nowrap' },
    {
      key: 'user',
      header: 'Người thực hiện',
      cell: (l) => (
        <div className="grid gap-0.5">
          <span>{l.username ?? '—'}</span>
          {l.role ? <span className="text-xs text-muted-foreground">{ROLE_LABELS[l.role]}</span> : null}
        </div>
      ),
    },
    { key: 'action', header: 'Hành động', cell: (l) => ACTION_LABELS[l.action] },
    {
      key: 'target',
      header: 'Đối tượng',
      cell: (l) => TARGET_LABELS[l.targetType] ?? l.targetType,
      className: 'hidden md:table-cell',
    },
    {
      key: 'actions',
      header: <span className="sr-only">Chi tiết</span>,
      className: 'text-right',
      cell: (l) => (
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setDetail(l)}
          aria-label={`Chi tiết ${ACTION_LABELS[l.action]}`}
        >
          Chi tiết
        </Button>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title="Nhật ký hệ thống"
        description="Mọi thay đổi dữ liệu và đăng nhập. Mặc định hiện 7 ngày gần nhất."
        actions={
          <Button
            variant="outline"
            disabled={exporting || Boolean(rangeError)}
            onClick={() => void runExport()}
          >
            <Download aria-hidden /> Xuất CSV
          </Button>
        }
      />
      <form
        className="mb-6 grid gap-3 rounded-3xl border border-border bg-card p-4 sm:grid-cols-2 sm:p-5 lg:grid-cols-5"
        onSubmit={(e) => e.preventDefault()}
      >
        <FormField id="au-user" label="Người thực hiện">
          <NativeSelect value={filters.userId ?? ''} onChange={(e) => setParam('userId', e.target.value)}>
            <option value="">Tất cả</option>
            {users.data?.items.map((u) => (
              <option key={u.id} value={u.id}>
                {u.username}
              </option>
            ))}
          </NativeSelect>
        </FormField>
        <FormField id="au-action" label="Hành động">
          <NativeSelect value={filters.action ?? ''} onChange={(e) => setParam('action', e.target.value)}>
            <option value="">Tất cả</option>
            {(Object.keys(ACTION_LABELS) as AuditAction[]).map((a) => (
              <option key={a} value={a}>
                {ACTION_LABELS[a]}
              </option>
            ))}
          </NativeSelect>
        </FormField>
        <FormField id="au-target" label="Loại đối tượng">
          <NativeSelect
            value={filters.targetType ?? ''}
            onChange={(e) => setParam('targetType', e.target.value)}
          >
            <option value="">Tất cả</option>
            {Object.entries(TARGET_LABELS).map(([code, label]) => (
              <option key={code} value={code}>
                {label}
              </option>
            ))}
          </NativeSelect>
        </FormField>
        <FormField id="au-from" label="Từ ngày">
          <Input type="date" value={fromDay} onChange={(e) => setParam('from', e.target.value)} />
        </FormField>
        <FormField id="au-to" label="Đến ngày" error={rangeError}>
          <Input type="date" value={toDay} onChange={(e) => setParam('to', e.target.value)} />
        </FormField>
      </form>
      <DataTable
        columns={columns}
        rows={logs.data?.items}
        getRowId={(l) => l.id}
        loading={logs.isPending}
        error={logs.isError ? describeApiError(logs.error) : null}
        emptyMessage="Không có bản ghi nào trong khoảng này."
        pagination={
          logs.data
            ? {
                page: logs.data.page,
                pageSize: logs.data.pageSize,
                total: logs.data.total,
                onPageChange: (p) => setParam('page', String(p)),
              }
            : undefined
        }
      />
      <Dialog open={detail !== null} onOpenChange={(o) => !o && setDetail(null)}>
        <DialogContent className="max-w-lg">
          {detail ? (
            <>
              <DialogHeader>
                <DialogTitle>{ACTION_LABELS[detail.action]}</DialogTitle>
                <DialogDescription>
                  {formatDateTime(detail.at)} · {detail.username ?? 'hệ thống'} ·{' '}
                  {TARGET_LABELS[detail.targetType] ?? detail.targetType}
                  {detail.targetId ? ` ${detail.targetId}` : ''}
                </DialogDescription>
              </DialogHeader>
              <pre className="max-h-80 overflow-auto rounded-md bg-surface p-3 font-mono text-xs">
                {detail.detail && Object.keys(detail.detail).length > 0
                  ? JSON.stringify(detail.detail, null, 2)
                  : 'Không có chi tiết thêm.'}
              </pre>
            </>
          ) : null}
        </DialogContent>
      </Dialog>
    </>
  );
}
