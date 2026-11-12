import { Copy, Pencil, Plus } from 'lucide-react';
import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { toast } from 'sonner';

import { toApiError } from '@/api/client';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { NativeSelect } from '@/components/ui/native-select';
import { PageHeader } from '@/features/portal';
import { useVehicles } from '@/features/vehicles';
import { DataTable, type DataTableColumn } from '@/shared/components/DataTable';
import { FormField } from '@/shared/components/FormField';
import { ROUTES } from '@/shared/constants/routes';
import { describeApiError } from '@/shared/utils/apiErrors';
import { formatDate } from '@/shared/utils/format';

import { useDuplicateExercise, useExercises } from '../api/exercisesApi';
import {
  STATUS_LABELS,
  type ExerciseFilters,
  type ExerciseSummary,
  type ExerciseVersionStatus,
} from '../types';

const PAGE_SIZE = 20;
const STATUSES = Object.keys(STATUS_LABELS) as ExerciseVersionStatus[];

/** W-07 Exercise Management (SRS 3.6.1): danh sách, lọc, tạo mới, sửa, nhân bản (BR-39). */
export function ExercisesPage() {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const [q, setQ] = useState(params.get('q') ?? '');
  const filters: ExerciseFilters = {
    page: Number(params.get('page') ?? 1) || 1,
    pageSize: PAGE_SIZE,
    q: params.get('q') ?? undefined,
    vehicleId: params.get('vehicle') ?? undefined,
    status: (params.get('status') as ExerciseVersionStatus | null) ?? undefined,
  };
  const list = useExercises(filters);
  const vehicles = useVehicles();
  const duplicate = useDuplicateExercise();

  function setFilter(key: string, value: string) {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    next.delete('page');
    setParams(next, { replace: true });
  }

  async function onDuplicate(e: ExerciseSummary) {
    try {
      const copy = await duplicate.mutateAsync({ id: e.id, name: `${e.name} (bản sao)` });
      toast.success(`Đã nhân bản thành ${copy.code}.`);
      void navigate(`${ROUTES.exercises}/${copy.id}/edit`);
    } catch (error) {
      toast.error(
        toApiError(error)?.code === 'DUPLICATE' ? 'Đã có bài tập tên này.' : describeApiError(error),
      );
    }
  }

  const columns: DataTableColumn<ExerciseSummary>[] = [
    {
      key: 'name',
      header: 'Bài tập',
      cell: (e) => (
        <div className="grid gap-0.5">
          <span className="font-medium">{e.name}</span>
          <span className="font-mono text-xs text-muted-foreground">{e.code}</span>
        </div>
      ),
    },
    {
      key: 'vehicle',
      header: 'Xe',
      cell: (e) => <span className="font-mono">{e.vehicleCode}</span>,
      className: 'w-20',
    },
    {
      key: 'stages',
      header: 'Giai đoạn',
      cell: (e) => e.stageCount ?? '—',
      className: 'hidden w-24 md:table-cell',
    },
    {
      key: 'status',
      header: 'Trạng thái',
      cell: (e) => (
        <div className="flex flex-wrap gap-1">
          <Badge variant={e.status === 'PUBLISHED' || e.status === 'READY' ? 'default' : 'secondary'}>
            {STATUS_LABELS[e.status]}
          </Badge>
          {e.isPredefined ? <Badge variant="outline">Định sẵn</Badge> : null}
        </div>
      ),
    },
    {
      key: 'updated',
      header: 'Cập nhật',
      cell: (e) => <span className="font-mono text-xs">{formatDate(e.updatedAt)}</span>,
      className: 'hidden w-28 lg:table-cell',
    },
    {
      key: 'actions',
      header: <span className="sr-only">Thao tác</span>,
      className: 'text-right',
      cell: (e) => (
        <div className="flex flex-wrap justify-end gap-1">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => void navigate(`${ROUTES.exercises}/${e.id}/edit`)}
            aria-label={`${e.isPredefined ? 'Xem' : 'Sửa'} ${e.code}`}
          >
            <Pencil aria-hidden /> {e.isPredefined ? 'Xem' : 'Sửa'}
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => void onDuplicate(e)}
            disabled={duplicate.isPending}
            aria-label={`Nhân bản ${e.code}`}
          >
            <Copy aria-hidden /> Nhân bản
          </Button>
        </div>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        screen="W-07"
        title="Bài tập"
        description="Soạn bài nhiều giai đoạn từ kịch bản định sẵn. Bài định sẵn chỉ xem và nhân bản."
        actions={
          <Button onClick={() => void navigate(`${ROUTES.exercises}/new`)}>
            <Plus aria-hidden /> Tạo bài tập
          </Button>
        }
      />
      <form
        className="mb-4 grid gap-3 sm:grid-cols-[minmax(0,2fr)_1fr_1fr]"
        onSubmit={(e) => {
          e.preventDefault();
          setFilter('q', q.trim());
        }}
      >
        <FormField id="filter-q" label="Tìm theo tên hoặc mã">
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Nhập rồi nhấn Enter" />
        </FormField>
        <FormField id="filter-vehicle" label="Xe">
          <NativeSelect
            value={filters.vehicleId ?? ''}
            onChange={(e) => setFilter('vehicle', e.target.value)}
          >
            <option value="">Tất cả xe</option>
            {(vehicles.data ?? []).map((v) => (
              <option key={v.id} value={v.id}>
                {v.code} · {v.name}
              </option>
            ))}
          </NativeSelect>
        </FormField>
        <FormField id="filter-status" label="Trạng thái">
          <NativeSelect value={filters.status ?? ''} onChange={(e) => setFilter('status', e.target.value)}>
            <option value="">Tất cả</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {STATUS_LABELS[s]}
              </option>
            ))}
          </NativeSelect>
        </FormField>
      </form>
      <DataTable
        columns={columns}
        rows={list.data?.items}
        getRowId={(e) => e.id}
        loading={list.isPending}
        error={list.isError ? describeApiError(list.error) : null}
        emptyMessage="Chưa có bài tập nào khớp bộ lọc."
        pagination={
          list.data
            ? {
                page: list.data.page,
                pageSize: list.data.pageSize,
                total: list.data.total,
                onPageChange: (p) => {
                  const next = new URLSearchParams(params);
                  next.set('page', String(p));
                  setParams(next, { replace: true });
                },
              }
            : undefined
        }
      />
    </>
  );
}
