import { BookOpen, LoaderCircle, Truck, Upload } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { PageHeader } from '@/features/portal';
import { DataTable, type DataTableColumn } from '@/shared/components/DataTable';
import { describeApiError } from '@/shared/utils/apiErrors';
import { formatDate, formatDateTime } from '@/shared/utils/format';

import { useManuals, useOpenManualPdf } from '../api/manualsApi';
import { ManualVehiclesDialog } from '../components/ManualVehiclesDialog';
import { UploadManualDialog } from '../components/UploadManualDialog';
import type { ManualSummary } from '../types';

/**
 * Giáo trình (Duy 27/11): mỗi bản giáo trình (mã + lần ban hành + sửa đổi + ngày) một dòng, kèm số kịch bản đang theo bản đó.
 * Training Manager tải PDF lên — máy chủ đọc mục lục, lưu nguyên file (không tạo ảnh). Có giáo trình mới thì đội phát triển phát hành
 * bộ kịch bản mới theo bản đó; bộ cũ ngừng dùng nhưng giữ để truy vết.
 */
export function ManualsPage() {
  const manuals = useManuals();
  const openPdf = useOpenManualPdf();
  const [open, setOpen] = useState(false);
  const [assigning, setAssigning] = useState<ManualSummary | null>(null);

  const columns: DataTableColumn<ManualSummary>[] = [
    {
      key: 'code',
      header: 'Giáo trình',
      cell: (m) => (
        <div className="grid gap-0.5">
          <span className="font-mono text-sm font-medium whitespace-nowrap">{m.syllabusCode}</span>
          <span className="text-xs text-muted-foreground">{m.title}</span>
        </div>
      ),
    },
    {
      key: 'edition',
      header: 'Lần ban hành',
      cell: (m) => (
        <div className="grid gap-1">
          <span className="whitespace-nowrap">
            Ban hành <span className="font-mono">{m.issue}</span> / Sửa đổi{' '}
            <span className="font-mono">{m.revision}</span>
          </span>
          <span className="text-xs text-muted-foreground">{formatDate(m.issueDate)}</span>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Trạng thái',
      cell: (m) => (
        <div className="flex flex-wrap gap-1">
          {m.isLatest ? <Badge variant="success">Mới nhất</Badge> : <Badge variant="secondary">Bản cũ</Badge>}
          {m.hasImages ? (
            <Badge variant="info">Đã có PDF</Badge>
          ) : (
            <Badge variant="destructive">Chưa có PDF</Badge>
          )}
        </div>
      ),
    },
    {
      // Duy 20/12: giáo trình gán cho một hoặc nhiều xe (contract.67)
      key: 'vehicles',
      header: 'Dùng cho',
      cell: (m) => (
        <div className="flex flex-wrap items-center gap-1">
          {m.vehicles.length > 0 ? (
            m.vehicles.map((v) => (
              <Badge key={v.id} variant="secondary" title={v.name}>
                {v.name}
              </Badge>
            ))
          ) : (
            <span className="text-xs text-muted-foreground">Chưa gán xe</span>
          )}
          <Button
            variant="ghost"
            size="sm"
            className="h-7 px-2 text-xs"
            onClick={() => setAssigning(m)}
            aria-label={`Gán xe cho ${m.syllabusCode} lần ${m.issue}/${m.revision}`}
          >
            <Truck aria-hidden /> Gán xe
          </Button>
        </div>
      ),
    },
    {
      key: 'scenarios',
      header: 'Kịch bản',
      cell: (m) =>
        m.scenarioCount > 0 ? (
          <span>{m.scenarioCount} kịch bản</span>
        ) : (
          <span className="text-xs text-muted-foreground">
            Chưa có — chờ đội phát triển phát hành bộ kịch bản theo bản này
          </span>
        ),
    },
    {
      key: 'pdf',
      header: 'PDF',
      className: 'hidden md:table-cell',
      cell: (m) =>
        m.hasImages ? (
          <div className="grid gap-0.5">
            <span className="whitespace-nowrap">
              {m.pageCount} trang · {m.sectionCount} mục
            </span>
            <span className="text-xs text-muted-foreground">
              {m.uploadedAt ? formatDateTime(m.uploadedAt) : ''}
              {/* UI issue #11: tên tài khoản không bị gãy đôi */}
              {m.uploadedBy ? <span className="block whitespace-nowrap">{m.uploadedBy}</span> : null}
            </span>
          </div>
        ) : (
          <span className="text-xs text-muted-foreground">—</span>
        ),
    },
    {
      // Duy 28/11: xem toàn bộ tài liệu (mở PDF ở thẻ mới, trình xem PDF của trình duyệt có mục lục, tìm, in)
      key: 'open',
      header: <span className="sr-only">Xem tài liệu</span>,
      className: 'text-right',
      cell: (m) =>
        m.hasImages ? (
          <Button
            variant="outline"
            size="sm"
            disabled={openPdf.isPending && openPdf.variables === m.syllabusId}
            onClick={() =>
              openPdf.mutate(m.syllabusId, {
                onError: (error) => toast.error(describeApiError(error)),
              })
            }
          >
            {openPdf.isPending && openPdf.variables === m.syllabusId ? (
              <LoaderCircle className="animate-spin" aria-hidden />
            ) : (
              <BookOpen aria-hidden />
            )}
            Xem tài liệu
          </Button>
        ) : null,
    },
  ];

  return (
    <>
      <PageHeader
        title="Giáo trình"
        description="Mỗi bộ kịch bản được dựng theo một bản giáo trình. Tải PDF lên để xem tham chiếu theo đúng trang, đúng mục."
        actions={
          <Button onClick={() => setOpen(true)}>
            <Upload aria-hidden /> Tải lên bản giáo trình
          </Button>
        }
      />
      <DataTable
        columns={columns}
        rows={manuals.data}
        getRowId={(m) => m.syllabusId}
        loading={manuals.isPending}
        error={manuals.isError ? describeApiError(manuals.error) : null}
        emptyMessage="Chưa có giáo trình nào."
      />
      <UploadManualDialog open={open} onOpenChange={setOpen} />
      <ManualVehiclesDialog manual={assigning} onClose={() => setAssigning(null)} />
    </>
  );
}
