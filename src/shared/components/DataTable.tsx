import { ChevronLeft, ChevronRight, LoaderCircle } from 'lucide-react';
import type { ReactNode } from 'react';

import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { cn } from '@/shared/utils/cn';

export interface DataTableColumn<T> {
  key: string;
  header: ReactNode;
  cell: (row: T) => ReactNode;
  className?: string;
}

/** Khớp phân trang chuẩn của API: `{ items, total, page, pageSize }` (page bắt đầu từ 1). */
export interface DataTablePagination {
  page: number;
  pageSize: number;
  total: number;
  onPageChange: (page: number) => void;
}

interface DataTableProps<T> {
  columns: readonly DataTableColumn<T>[];
  rows: readonly T[] | undefined;
  getRowId: (row: T) => string;
  loading?: boolean;
  /** Thông báo lỗi đã ánh xạ theo `code` (không đưa message kỹ thuật thô). */
  error?: string | null;
  emptyMessage?: string;
  pagination?: DataTablePagination;
  onRowClick?: (row: T) => void;
  caption?: string;
  /** Bộ lọc / tiêu đề đặt trong cùng thẻ, phía trên bảng (Portal v2). */
  toolbar?: ReactNode;
}

/** Bảng dữ liệu Portal: trạng thái tải / lỗi / rỗng + phân trang. Ưu tiên dễ đọc, không hiệu ứng. */
export function DataTable<T>({
  columns,
  rows,
  getRowId,
  loading = false,
  error,
  emptyMessage = 'Chưa có dữ liệu.',
  pagination,
  onRowClick,
  caption,
  toolbar,
}: DataTableProps<T>) {
  const status = (message: ReactNode) => (
    <TableRow className="hover:bg-transparent">
      <TableCell colSpan={columns.length} className="h-28 text-center text-muted-foreground">
        {message}
      </TableCell>
    </TableRow>
  );

  let body: ReactNode;
  if (loading && !rows) {
    body = status(
      <span className="inline-flex items-center gap-2">
        <LoaderCircle className="size-4 animate-spin" aria-hidden /> Đang tải…
      </span>,
    );
  } else if (error) {
    body = status(<span className="text-destructive">{error}</span>);
  } else if (!rows || rows.length === 0) {
    body = status(emptyMessage);
  } else {
    body = rows.map((row) => (
      <TableRow
        key={getRowId(row)}
        className={cn(onRowClick && 'cursor-pointer')}
        onClick={onRowClick ? () => onRowClick(row) : undefined}
      >
        {columns.map((col) => (
          <TableCell key={col.key} className={col.className}>
            {col.cell(row)}
          </TableCell>
        ))}
      </TableRow>
    ));
  }

  const pageCount = pagination ? Math.max(1, Math.ceil(pagination.total / pagination.pageSize)) : 1;

  return (
    <div className="grid gap-3">
      <div className="min-w-0 overflow-hidden rounded-3xl border border-border bg-card px-2">
        {toolbar ? <div className="grid gap-3 px-3 pt-4 pb-2">{toolbar}</div> : null}
        <Table aria-busy={loading || undefined}>
          {caption ? <caption className="sr-only">{caption}</caption> : null}
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              {columns.map((col) => (
                <TableHead key={col.key} className={col.className}>
                  {col.header}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>{body}</TableBody>
        </Table>
      </div>
      {pagination && pagination.total > 0 ? (
        <div className="flex items-center justify-between gap-3 text-sm text-muted-foreground">
          <span>
            Trang {pagination.page} / {pageCount} · {pagination.total} dòng
          </span>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={pagination.page <= 1 || loading}
              onClick={() => pagination.onPageChange(pagination.page - 1)}
            >
              <ChevronLeft aria-hidden /> Trước
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={pagination.page >= pageCount || loading}
              onClick={() => pagination.onPageChange(pagination.page + 1)}
            >
              Sau <ChevronRight aria-hidden />
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
