import { LoaderCircle, Pencil, RotateCcw, TriangleAlert } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { toast } from 'sonner';

import { toApiError } from '@/api/client';
import { Button } from '@/components/ui/button';
import { NativeSelect } from '@/components/ui/native-select';
import { PageHeader } from '@/features/portal';
import { useVehicles } from '@/features/vehicles';
import { ActiveStatusBadge } from '@/shared/components/ActiveStatusBadge';
import { ConfirmDialog } from '@/shared/components/ConfirmDialog';
import { DataTable, type DataTableColumn } from '@/shared/components/DataTable';
import { FilterPills } from '@/shared/components/FilterPills';
import { MessageDialog } from '@/shared/components/MessageDialog';
import { describeApiError } from '@/shared/utils/apiErrors';
import { ROUTES } from '@/shared/constants/routes';
import { formatDate } from '@/shared/utils/format';

import { useScenarios, useSetScenarioStatus } from '../api/scenariosApi';
import { FaultOptionsDialog } from '../components/FaultOptionsDialog';
import { ScenarioEditorDialog } from '../components/ScenarioEditorDialog';
import {
  GROUP_LABELS,
  type ExerciseGroup,
  type ScenarioFilters,
  type ScenarioStatus,
  type ScenarioSummary,
} from '../types';

const GROUPS = Object.keys(GROUP_LABELS) as ExerciseGroup[];

/**
 * W-05 Scenario Management (SRS 3.4.3). Không có “Thêm kịch bản” (BR-09): kịch bản đến cùng bản phát hành client.
 * Chỉ Sửa, Sự cố, Ngừng dùng / Dùng lại.
 */
export function ScenariosPage() {
  const [params, setParams] = useSearchParams();
  const filters: ScenarioFilters = {
    vehicleId: params.get('vehicle') ?? undefined,
    exerciseGroup: (params.get('group') as ExerciseGroup | null) ?? undefined,
    status: (params.get('status') as ScenarioStatus | null) ?? undefined,
  };
  const scenarios = useScenarios(filters);
  const vehicles = useVehicles();
  const setStatus = useSetScenarioStatus();

  const [editingId, setEditingId] = useState<string | null>(null);
  const [faultsId, setFaultsId] = useState<string | null>(null);
  const [retiring, setRetiring] = useState<ScenarioSummary | null>(null);
  const [message, setMessage] = useState<{ title: string; description: string } | null>(null);

  const rows = useMemo(
    () =>
      scenarios.data
        ? [...scenarios.data].sort(
            (a, b) => a.vehicleCode.localeCompare(b.vehicleCode) || a.code.localeCompare(b.code),
          )
        : undefined,
    [scenarios.data],
  );

  function setFilter(key: 'vehicle' | 'group' | 'status', value: string) {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
  }

  async function retire() {
    if (!retiring) return;
    try {
      await setStatus.mutateAsync({ id: retiring.id, status: 'RETIRED' });
      toast.success(`Đã ngừng dùng ${retiring.code}.`);
    } catch (error) {
      const api = toApiError(error);
      if (api?.code === 'IN_USE') {
        const count = api.details.find((d) => d.field === 'count')?.message ?? 'một số';
        setRetiring(null);
        setMessage({
          title: 'Không thể ngừng dùng kịch bản',
          // MSG-66
          description: `Kịch bản này đang được dùng trong ${count} bài tập đã duyệt nên không thể ngừng dùng.`,
        });
        return;
      }
      toast.error(describeApiError(error));
      throw error;
    }
  }

  async function reactivate(s: ScenarioSummary) {
    try {
      await setStatus.mutateAsync({ id: s.id, status: 'ACTIVE' });
      toast.success(`${s.code} đã dùng lại.`);
    } catch (error) {
      toast.error(describeApiError(error));
    }
  }

  const columns: DataTableColumn<ScenarioSummary>[] = [
    {
      key: 'name',
      header: 'Kịch bản',
      cell: (s) => (
        <div className="grid gap-0.5">
          {/* mở sơ đồ kịch bản (chỉ xem) */}
          <Link
            to={`${ROUTES.scenarios}/${s.id}`}
            className="font-medium underline-offset-4 outline-none hover:underline focus-visible:underline"
          >
            {s.name}
          </Link>
          <span className="font-mono text-xs break-all text-muted-foreground">{s.code}</span>
        </div>
      ),
    },
    {
      key: 'vehicle',
      header: 'Xe',
      cell: (s) => <span className="font-mono">{s.vehicleCode}</span>,
      className: 'w-20',
    },
    {
      key: 'group',
      header: 'Nhóm bài',
      cell: (s) => GROUP_LABELS[s.exerciseGroup],
      className: 'hidden md:table-cell',
    },
    {
      key: 'status',
      header: 'Trạng thái',
      cell: (s) => <ActiveStatusBadge status={s.status} />,
      className: 'w-28',
    },
    {
      key: 'updated',
      header: 'Cập nhật',
      cell: (s) => <span className="font-mono text-xs">{formatDate(s.updatedAt)}</span>,
      className: 'hidden lg:table-cell w-28',
    },
    {
      key: 'actions',
      header: <span className="sr-only">Thao tác</span>,
      className: 'text-right',
      cell: (s) => (
        <div className="flex flex-wrap justify-end gap-1">
          <Button variant="ghost" size="sm" onClick={() => setEditingId(s.id)} aria-label={`Sửa ${s.code}`}>
            <Pencil aria-hidden /> Sửa
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setFaultsId(s.id)}
            aria-label={`Sự cố của ${s.code}`}
          >
            <TriangleAlert aria-hidden /> Sự cố
          </Button>
          {s.status === 'ACTIVE' ? (
            <Button variant="ghost" size="sm" onClick={() => setRetiring(s)}>
              Ngừng dùng
            </Button>
          ) : (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => void reactivate(s)}
              disabled={setStatus.isPending}
            >
              {setStatus.isPending && setStatus.variables.id === s.id ? (
                <LoaderCircle className="animate-spin" aria-hidden />
              ) : (
                <RotateCcw aria-hidden />
              )}
              Dùng lại
            </Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title="Kịch bản"
        description="Kịch bản định sẵn theo xe và nhóm bài. Kịch bản mới đến cùng bản phát hành client, Portal không thêm kịch bản."
      />

      <DataTable
        toolbar={
          <div className="flex flex-wrap items-center gap-2">
            <FilterPills
              label="Lọc theo xe"
              options={[
                { value: '', label: 'Tất cả xe' },
                ...(vehicles.data ?? []).map((v) => ({ value: v.id, label: v.code })),
              ]}
              value={filters.vehicleId ?? ''}
              onChange={(v) => setFilter('vehicle', v)}
            />
            <div className="w-48">
              <NativeSelect
                aria-label="Lọc theo nhóm bài"
                className="rounded-full"
                value={filters.exerciseGroup ?? ''}
                onChange={(e) => setFilter('group', e.target.value)}
              >
                <option value="">Tất cả nhóm</option>
                {GROUPS.map((g) => (
                  <option key={g} value={g}>
                    {GROUP_LABELS[g]}
                  </option>
                ))}
              </NativeSelect>
            </div>
            <FilterPills
              label="Lọc theo trạng thái"
              options={[
                { value: '', label: 'Mọi trạng thái' },
                { value: 'ACTIVE', label: 'Đang dùng' },
                { value: 'RETIRED', label: 'Ngừng dùng' },
              ]}
              value={filters.status ?? ''}
              onChange={(v) => setFilter('status', v)}
            />
            {rows ? (
              <span className="ml-auto text-sm text-muted-foreground">{rows.length} kịch bản</span>
            ) : null}
          </div>
        }
        columns={columns}
        rows={rows}
        getRowId={(s) => s.id}
        loading={scenarios.isFetching}
        error={scenarios.isError ? describeApiError(scenarios.error) : null}
        emptyMessage="Không có kịch bản khớp bộ lọc."
        caption="Danh sách kịch bản"
      />

      <ScenarioEditorDialog scenarioId={editingId} onOpenChange={(open) => !open && setEditingId(null)} />
      <FaultOptionsDialog scenarioId={faultsId} onOpenChange={(open) => !open && setFaultsId(null)} />
      <ConfirmDialog
        open={retiring !== null}
        onOpenChange={(open) => !open && setRetiring(null)}
        title="Ngừng dùng kịch bản"
        description={`Bạn có chắc muốn ngừng dùng ${retiring?.code ?? ''}? Giảng viên sẽ không tạo được bài tập mới từ kịch bản này.`}
        confirmLabel="Ngừng dùng"
        destructive
        onConfirm={retire}
      />
      <MessageDialog message={message} onClose={() => setMessage(null)} />
    </>
  );
}
