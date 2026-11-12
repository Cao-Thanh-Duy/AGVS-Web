import { Pencil, Plus } from 'lucide-react';
import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { NativeSelect } from '@/components/ui/native-select';
import { PageHeader } from '@/features/portal';
import { DataTable, type DataTableColumn } from '@/shared/components/DataTable';
import { FormField } from '@/shared/components/FormField';
import { ROUTES } from '@/shared/constants/routes';
import { describeApiError } from '@/shared/utils/apiErrors';

import { useClasses } from '../api/classesApi';
import { ClassDialog } from '../components/ClassDialog';
import { CLASS_STATUS_LABELS, type ClassStatus, type TrainingClass } from '../types';

/** W-10 Class Management (SRS 3.7.1): lớp của tôi (Training Manager thấy mọi lớp). */
export function ClassesPage() {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const [q, setQ] = useState(params.get('q') ?? '');
  const [dialog, setDialog] = useState<{ value: TrainingClass | null } | null>(null);
  const status = (params.get('status') as ClassStatus | null) ?? undefined;
  const page = Number(params.get('page') ?? 1) || 1;
  const list = useClasses({ page, pageSize: 20, q: params.get('q') ?? undefined, status });

  function setParam(key: string, value: string) {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    if (key !== 'page') next.delete('page');
    setParams(next, { replace: true });
  }

  const columns: DataTableColumn<TrainingClass>[] = [
    {
      key: 'name',
      header: 'Lớp',
      cell: (c) => (
        <div className="grid gap-0.5">
          <span className="font-medium">{c.name}</span>
          <span className="font-mono text-xs text-muted-foreground">{c.classCode}</span>
        </div>
      ),
    },
    { key: 'members', header: 'Học viên', cell: (c) => c.memberCount, className: 'w-24' },
    {
      key: 'open',
      header: 'Bài giao mở',
      cell: (c) => c.openAssignmentCount,
      className: 'hidden w-28 md:table-cell',
    },
    {
      key: 'status',
      header: 'Trạng thái',
      cell: (c) => (
        <Badge variant={c.status === 'ACTIVE' ? 'default' : 'secondary'}>
          {CLASS_STATUS_LABELS[c.status]}
        </Badge>
      ),
    },
    {
      key: 'actions',
      header: <span className="sr-only">Thao tác</span>,
      className: 'text-right',
      cell: (c) => (
        <div className="flex flex-wrap justify-end gap-1">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => void navigate(`${ROUTES.classes}/${c.id}`)}
            aria-label={`Mở ${c.name}`}
          >
            Mở lớp
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setDialog({ value: c })}
            aria-label={`Sửa ${c.name}`}
          >
            <Pencil aria-hidden /> Sửa
          </Button>
        </div>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        screen="W-10"
        title="Lớp học"
        description="Tạo lớp, đưa học viên vào bằng mã lớp và giao bài."
        actions={
          <Button onClick={() => setDialog({ value: null })}>
            <Plus aria-hidden /> Tạo lớp
          </Button>
        }
      />
      <form
        className="mb-4 grid gap-3 sm:grid-cols-[minmax(0,2fr)_1fr]"
        onSubmit={(e) => {
          e.preventDefault();
          setParam('q', q.trim());
        }}
      >
        <FormField id="class-q" label="Tìm theo tên lớp">
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Nhập rồi nhấn Enter" />
        </FormField>
        <FormField id="class-status" label="Trạng thái">
          <NativeSelect value={status ?? ''} onChange={(e) => setParam('status', e.target.value)}>
            <option value="">Tất cả</option>
            {(Object.keys(CLASS_STATUS_LABELS) as ClassStatus[]).map((s) => (
              <option key={s} value={s}>
                {CLASS_STATUS_LABELS[s]}
              </option>
            ))}
          </NativeSelect>
        </FormField>
      </form>
      <DataTable
        columns={columns}
        rows={list.data?.items}
        getRowId={(c) => c.id}
        loading={list.isPending}
        error={list.isError ? describeApiError(list.error) : null}
        emptyMessage="Chưa có lớp nào. Chọn “Tạo lớp” để bắt đầu."
        pagination={
          list.data
            ? {
                page: list.data.page,
                pageSize: list.data.pageSize,
                total: list.data.total,
                onPageChange: (p) => setParam('page', String(p)),
              }
            : undefined
        }
      />
      <ClassDialog
        open={dialog !== null}
        value={dialog?.value ?? null}
        onOpenChange={(open) => !open && setDialog(null)}
        onSaved={(c) => !dialog?.value && void navigate(`${ROUTES.classes}/${c.id}`)}
      />
    </>
  );
}
