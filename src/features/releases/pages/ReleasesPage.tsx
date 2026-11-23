import { Copy, Upload } from 'lucide-react';
import { useState } from 'react';
import { useSearchParams } from 'react-router';
import { toast } from 'sonner';

import { toApiError } from '@/api/client';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { NativeSelect } from '@/components/ui/native-select';
import { PageHeader } from '@/features/portal';
import { ConfirmDialog } from '@/shared/components/ConfirmDialog';
import { DataTable, type DataTableColumn } from '@/shared/components/DataTable';
import { FormField } from '@/shared/components/FormField';
import { describeApiError } from '@/shared/utils/apiErrors';
import { formatBytes, formatDateTime } from '@/shared/utils/format';

import { useClientReleases, useRollbackRelease } from '../api/releasesApi';
import { UploadReleaseDialog } from '../components/UploadReleaseDialog';
import { APP_LABELS, STATUS_LABELS, type ClientRelease, type ReleaseApp, type ReleaseStatus } from '../types';

const STATUS_VARIANT: Record<ReleaseStatus, 'success' | 'secondary' | 'destructive'> = {
  PUBLISHED: 'success',
  SUPERSEDED: 'secondary',
  WITHDRAWN: 'destructive',
};

/** W-15 Client Releases (SRS 3.5.6, chỉ Admin): lịch sử bản phát hành, phát hành bản mới (UC-04), thu hồi (UC-05). */
export function ReleasesPage() {
  const [params, setParams] = useSearchParams();
  const [uploadState, setUploadState] = useState(false);
  // ?upload=1 (nút "Phát hành bản mới" trên thanh trên Portal) mở sẵn hộp thoại phát hành
  const uploadOpen = uploadState || params.get('upload') === '1';
  const [rollbackTarget, setRollbackTarget] = useState<ClientRelease | null>(null);
  const app = (params.get('app') as ReleaseApp | null) ?? undefined;
  const page = Number(params.get('page') ?? 1) || 1;
  const releases = useClientReleases({ app, page, pageSize: 20 });
  const rollback = useRollbackRelease();

  function setUploadOpen(open: boolean) {
    setUploadState(open);
    if (!open && params.has('upload')) setParam('upload', '');
  }

  function setParam(key: string, value: string) {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    if (key !== 'page') next.delete('page');
    setParams(next, { replace: true });
  }

  async function copySha(sha: string) {
    try {
      await navigator.clipboard.writeText(sha);
      toast.success('Đã chép SHA-256.');
    } catch {
      toast.error('Không chép được. Bôi đen mã rồi chép thủ công.');
    }
  }

  async function runRollback() {
    if (!rollbackTarget) return;
    try {
      const restored = await rollback.mutateAsync(rollbackTarget.id);
      toast.success(
        `Đã thu hồi ${rollbackTarget.version}. ${APP_LABELS[restored.app]} ${restored.version} phát hành lại.`,
      );
    } catch (err) {
      const code = toApiError(err)?.code;
      toast.error(
        code === 'NO_PREVIOUS_RELEASE'
          ? 'Không có bản trước để phát hành lại, nên chưa thu hồi được bản này.'
          : code === 'INVALID_STATE'
            ? 'Bản này không còn đang phát hành. Tải lại danh sách.'
            : describeApiError(err),
      );
      throw err; // giữ hộp xác nhận mở
    }
  }

  const columns: DataTableColumn<ClientRelease>[] = [
    {
      key: 'version',
      header: 'Phiên bản',
      cell: (r) => (
        <div className="grid gap-0.5">
          <span className="font-mono font-medium">{r.version}</span>
          <span className="text-xs text-muted-foreground">{APP_LABELS[r.app]}</span>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Trạng thái',
      cell: (r) => (
        <div className="flex flex-wrap gap-1">
          <Badge variant={STATUS_VARIANT[r.status]}>{STATUS_LABELS[r.status]}</Badge>
          {r.mandatory ? <Badge variant="info">Bắt buộc</Badge> : null}
          {r.app === 'LAUNCHER' && !r.signed ? <Badge variant="destructive">Chưa ký</Badge> : null}
        </div>
      ),
    },
    {
      key: 'file',
      header: 'Gói cài',
      className: 'hidden md:table-cell',
      cell: (r) => (
        <div className="grid min-w-0 gap-0.5">
          <a href={r.downloadUrl} className="truncate underline-offset-2 hover:underline" download>
            {r.fileName}
          </a>
          <span className="font-mono text-xs text-muted-foreground">{formatBytes(r.sizeBytes)}</span>
        </div>
      ),
    },
    {
      key: 'sha',
      header: 'SHA-256',
      className: 'hidden lg:table-cell',
      cell: (r) => (
        <Button
          variant="ghost"
          size="sm"
          className="font-mono text-xs"
          title={r.sha256}
          onClick={() => void copySha(r.sha256)}
          aria-label={`Chép SHA-256 của ${r.version}`}
        >
          {r.sha256.slice(0, 12)}… <Copy aria-hidden />
        </Button>
      ),
    },
    {
      key: 'released',
      header: 'Phát hành',
      cell: (r) => (
        <div className="grid gap-0.5">
          <span className="whitespace-nowrap">{formatDateTime(r.releasedAt)}</span>
          <span className="text-xs text-muted-foreground">{r.publishedBy}</span>
        </div>
      ),
    },
    {
      key: 'actions',
      header: <span className="sr-only">Thao tác</span>,
      className: 'text-right',
      cell: (r) =>
        r.status === 'PUBLISHED' ? (
          <Button variant="ghost" size="sm" onClick={() => setRollbackTarget(r)}>
            Thu hồi
          </Button>
        ) : null,
    },
  ];

  return (
    <>
      <PageHeader
        screen="W-15"
        title="Bản phát hành"
        description="Bản Simulation Client và Launcher học viên tải qua Launcher. Mỗi ứng dụng chỉ có một bản đang phát hành."
        actions={
          <Button onClick={() => setUploadOpen(true)}>
            <Upload aria-hidden /> Phát hành bản mới
          </Button>
        }
      />
      <form
        className="mb-6 grid gap-3 rounded-3xl border border-border bg-card p-4 sm:grid-cols-2 sm:p-5 lg:grid-cols-4"
        onSubmit={(e) => e.preventDefault()}
      >
        <FormField id="rel-filter-app" label="Ứng dụng">
          <NativeSelect value={app ?? ''} onChange={(e) => setParam('app', e.target.value)}>
            <option value="">Tất cả</option>
            {(Object.keys(APP_LABELS) as ReleaseApp[]).map((a) => (
              <option key={a} value={a}>
                {APP_LABELS[a]}
              </option>
            ))}
          </NativeSelect>
        </FormField>
      </form>
      <DataTable
        columns={columns}
        rows={releases.data?.items}
        getRowId={(r) => r.id}
        loading={releases.isPending}
        error={releases.isError ? describeApiError(releases.error) : null}
        emptyMessage="Chưa có bản phát hành nào."
        pagination={
          releases.data
            ? {
                page: releases.data.page,
                pageSize: releases.data.pageSize,
                total: releases.data.total,
                onPageChange: (p) => setParam('page', String(p)),
              }
            : undefined
        }
      />
      <UploadReleaseDialog open={uploadOpen} onOpenChange={setUploadOpen} defaultApp={app ?? 'SIMULATOR'} />
      <ConfirmDialog
        open={rollbackTarget !== null}
        onOpenChange={(o) => !o && setRollbackTarget(null)}
        title={`Thu hồi ${rollbackTarget ? `${APP_LABELS[rollbackTarget.app]} ${rollbackTarget.version}` : ''}?`}
        description="Bản này ngừng phát hành và bản trước đó được phát hành lại. Launcher sẽ báo người dùng tải bản trước."
        confirmLabel="Thu hồi"
        destructive
        onConfirm={runRollback}
      />
    </>
  );
}
