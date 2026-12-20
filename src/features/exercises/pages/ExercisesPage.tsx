import {
  ArrowDown,
  ArrowDownAZ,
  ArrowUp,
  ArrowUpDown,
  Ban,
  Copy,
  Eye,
  Pencil,
  Search,
  Send,
  Trash2,
  Undo2,
} from 'lucide-react';
import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { toast } from 'sonner';

import { toApiError } from '@/api/client';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { NativeSelect } from '@/components/ui/native-select';
import { useCurrentUser } from '@/features/auth';
import { PageHeader } from '@/features/portal';
import { useVehicles } from '@/features/vehicles';
import { ConfirmDialog } from '@/shared/components/ConfirmDialog';
import { DataTable, type DataTableColumn } from '@/shared/components/DataTable';
import { FilterPills, type FilterPillOption } from '@/shared/components/FilterPills';
import { ROUTES } from '@/shared/constants/routes';
import { describeApiError } from '@/shared/utils/apiErrors';
import { formatDate } from '@/shared/utils/format';
import { cn } from '@/shared/utils/cn';
import { scenarioDisplayCode } from '@/shared/utils/scenarioCode';

import {
  useDeleteExercise,
  useDuplicateExercise,
  useExercises,
  useLifecycle,
  type LifecycleAction,
} from '../api/exercisesApi';
import {
  PURPOSE_LABELS,
  STATUS_LABELS,
  type ExerciseFilters,
  type ExercisePurpose,
  type ExerciseSummary,
  type ExerciseVersionStatus,
} from '../types';

const PAGE_SIZE = 20;
const STATUS_OPTIONS: FilterPillOption<ExerciseVersionStatus | ''>[] = [
  { value: '', label: 'Tất cả' },
  ...(Object.keys(STATUS_LABELS) as ExerciseVersionStatus[]).map((s) => ({
    value: s,
    label: STATUS_LABELS[s],
  })),
];

/** Mới nhất trước (Duy 19/12: bài vừa tạo / sửa lên đầu); `updatedAt` = cũ nhất trước; `code` = theo mã bài như Unity (Duy 01/12). */
const SORTS = ['-updatedAt', 'updatedAt', 'code'] as const;
type Sort = (typeof SORTS)[number];
const DEFAULT_SORT: Sort = '-updatedAt';

/** W-07 Exercise Management (SRS 3.6.1): danh sách, lọc, tạo mới, sửa, nhân bản (BR-39). */
export function ExercisesPage() {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const [q, setQ] = useState(params.get('q') ?? '');
  const sortParam = params.get('sort');
  const sort: Sort = SORTS.find((s) => s === sortParam) ?? DEFAULT_SORT;
  const filters: ExerciseFilters = {
    page: Number(params.get('page') ?? 1) || 1,
    pageSize: PAGE_SIZE,
    q: params.get('q') ?? undefined,
    vehicleId: params.get('vehicle') ?? undefined,
    status: (params.get('status') as ExerciseVersionStatus | null) ?? undefined,
    purpose: (params.get('purpose') as ExercisePurpose | null) ?? undefined,
    sort,
  };
  const list = useExercises(filters);
  const vehicles = useVehicles();
  const duplicate = useDuplicateExercise();
  const lifecycle = useLifecycle();
  const remove = useDeleteExercise();
  const [deleting, setDeleting] = useState<ExerciseSummary | null>(null);
  const me = useCurrentUser();
  const isManager = me.role === 'TRAINING_MANAGER';
  // Username so không phân biệt hoa thường (BE lưu đúng chữ hoa, đăng nhập không phân biệt)
  const isMine = (e: ExerciseSummary) => e.ownerUsername.toLowerCase() === me.username.toLowerCase();
  const [pending, setPending] = useState<{ exercise: ExerciseSummary; action: LifecycleAction } | null>(null);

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

  const COPY: Record<
    LifecycleAction,
    { title: string; confirm: string; done: string; text: (n: string) => string }
  > = {
    publish: {
      title: 'Đăng bài vào thư viện luyện tập?',
      confirm: 'Đăng bài',
      done: 'Đã đăng bài tập.',
      text: (n) => `Mọi học viên sẽ luyện được “${n}” mà không cần vào lớp.`,
    },
    withdraw: {
      title: 'Rút bài khỏi thư viện luyện tập?',
      confirm: 'Rút bài',
      done: 'Đã rút bài về trạng thái sẵn sàng giao.',
      text: (n) => `Học viên không còn tự luyện “${n}” được nữa. Bài vẫn giao được cho lớp.`,
    },
    retire: {
      title: 'Ngừng dùng bài tập?',
      confirm: 'Ngừng dùng',
      done: 'Đã ngừng dùng bài tập.',
      // MSG-61: ngừng dùng đóng các bài giao còn mở
      text: (n) =>
        `“${n}” sẽ không giao hay luyện được nữa, và các bài giao còn mở của bài này sẽ bị đóng. Học viên đã làm vẫn giữ kết quả.`,
    },
  };

  /** Bài định sẵn, đang chờ duyệt hoặc của người khác: trang soạn chỉ mở ở chế độ xem (khớp `readOnly` của ExerciseEditorPage). */
  const viewOnly = (e: ExerciseSummary) => e.isPredefined || e.status === 'PENDING' || !isMine(e);

  /**
   * Bài của chính mình: nháp / bị trả lại chưa từng duyệt, hoặc Sẵn sàng giao (Duy 09/12). Backend kiểm lại và từ chối bài
   * đã giao lớp hoặc có học viên làm.
   */
  const canDelete = (e: ExerciseSummary) =>
    isMine(e) &&
    !e.isPredefined &&
    (e.status === 'READY' ||
      (!e.currentApprovedVersionId && (e.status === 'DRAFT' || e.status === 'RETURNED')));

  async function runDelete() {
    if (!deleting) return;
    try {
      await remove.mutateAsync(deleting.id);
      toast.success(`Đã xoá bài ${scenarioDisplayCode(deleting.code)}.`);
    } catch (error) {
      toast.error(
        toApiError(error)?.code === 'INVALID_STATE'
          ? deleting.status === 'READY'
            ? 'Bài đã giao cho lớp hoặc có học viên làm nên không xoá được. Hãy dùng Ngừng dùng để giữ kết quả học viên.'
            : 'Bài đã được nộp hoặc duyệt nên không xoá được. Tải lại danh sách rồi thử lại.'
          : describeApiError(error),
      );
      throw error;
    }
  }

  async function runLifecycle() {
    if (!pending) return;
    const { exercise, action } = pending;
    const versionId = exercise.currentApprovedVersionId;
    if (!versionId) return;
    try {
      await lifecycle.mutateAsync({ versionId, action });
      toast.success(COPY[action].done);
    } catch (error) {
      toast.error(
        toApiError(error)?.code === 'INVALID_STATE'
          ? 'Trạng thái bài đã thay đổi. Tải lại danh sách rồi thử lại.'
          : describeApiError(error),
      );
      throw error;
    }
  }

  const columns: DataTableColumn<ExerciseSummary>[] = [
    {
      key: 'name',
      header: (
        <SortButton
          label="Bài tập"
          active={sort === 'code'}
          icon={sort === 'code' ? ArrowDownAZ : ArrowUpDown}
          title={sort === 'code' ? 'Đang xếp theo mã bài, bấm để về mới nhất trước' : 'Xếp theo mã bài'}
          onClick={() => setFilter('sort', sort === 'code' ? '' : 'code')}
        />
      ),
      cell: (e) => (
        <div className="grid gap-0.5">
          <span className="font-medium">{e.name}</span>
          <span className="text-xs text-muted-foreground">
            <span className="font-mono">{scenarioDisplayCode(e.code)}</span>
            {/* Duy 10/12: số phiên bản (contract.50); bản mới chưa duyệt mà còn bản đã duyệt thì ghi bản đang giao được */}
            {e.versionNumber ? ` · v${e.versionNumber}` : null}
            {e.currentApprovedVersionNumber && e.currentApprovedVersionNumber !== e.versionNumber
              ? ` · đang giao được v${e.currentApprovedVersionNumber}`
              : null}
          </span>
        </div>
      ),
    },
    {
      key: 'vehicle',
      header: 'Xe',
      cell: (e) => <span className="font-mono">{e.vehicleCode}</span>,
      // UI issue #04: màn hẹp bỏ cột Xe để cột Trạng thái không bị cắt
      className: 'hidden w-20 sm:table-cell',
    },
    {
      // Duy 28/11: biết ai soạn bài; bài của chính người xem thêm "(tôi)"
      key: 'owner',
      header: 'Người soạn',
      cell: (e) => (
        <div className="grid gap-0.5">
          <span className="whitespace-nowrap">
            {e.ownerName ?? e.ownerUsername}
            {isMine(e) ? <span className="text-muted-foreground"> (tôi)</span> : null}
          </span>
          <span className="font-mono text-xs text-muted-foreground">{e.ownerUsername}</span>
        </div>
      ),
      className: 'hidden w-48 sm:table-cell',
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
      className: 'lg:w-64',
      cell: (e) => (
        <div className="flex flex-wrap gap-1">
          <Badge variant={e.status === 'PUBLISHED' || e.status === 'READY' ? 'default' : 'secondary'}>
            {STATUS_LABELS[e.status]}
          </Badge>
          {e.isPredefined ? <Badge variant="outline">Định sẵn</Badge> : null}
          {/* bản đang soạn: đủ điều kiện nộp duyệt thì mới chạy thử được trong mô phỏng (Duy 28/11) */}
          {e.draftIssueCount != null ? (
            e.draftIssueCount > 0 ? (
              <Badge
                variant="outline"
                className="border-brand/50 text-brand"
                title="Bài còn thiếu nội dung nên chưa chạy thử được trong mô phỏng. Mở bài để xem danh sách vấn đề."
              >
                Đang soạn · thiếu {e.draftIssueCount}
              </Badge>
            ) : (
              <Badge
                variant="outline"
                className="border-success/50 text-success"
                title="Bài đủ điều kiện: chạy thử được trong mô phỏng và nộp duyệt được."
              >
                Sẵn sàng chạy thử
              </Badge>
            )
          ) : null}
          {e.outdatedSyllabus ? (
            <Badge variant="secondary" title="Kịch bản của bài theo bản giáo trình đã có bản mới hơn">
              Theo giáo trình cũ
            </Badge>
          ) : null}
        </div>
      ),
    },
    {
      key: 'updated',
      header: (
        <SortButton
          label="Thời gian"
          active={sort !== 'code'}
          icon={sort === 'updatedAt' ? ArrowUp : sort === '-updatedAt' ? ArrowDown : ArrowUpDown}
          title={
            sort === '-updatedAt' ? 'Mới nhất trước, bấm để xếp cũ nhất trước' : 'Bấm để xếp mới nhất trước'
          }
          onClick={() => setFilter('sort', sort === '-updatedAt' ? 'updatedAt' : '')}
        />
      ),
      cell: (e) => <span className="font-mono text-xs">{formatDate(e.updatedAt)}</span>,
      className: 'hidden w-32 whitespace-nowrap lg:table-cell',
    },
    {
      key: 'actions',
      header: <span className="sr-only">Thao tác</span>,
      // Bề rộng cố định đủ cho dòng nhiều nút nhất (Sửa, Rút bài, Ngừng dùng, Nhân bản): đổi cách xếp thì cột không xô lệch (Duy 20/12)
      className: 'text-right lg:w-[28rem]',
      cell: (e) => (
        // bấm cả dòng mở bài; nút thao tác không mở theo
        <div className="flex flex-wrap justify-end gap-1" onClick={(ev) => ev.stopPropagation()}>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => void navigate(`${ROUTES.exercises}/${e.id}/edit`)}
            aria-label={`${viewOnly(e) ? 'Xem' : 'Sửa'} ${e.code}`}
          >
            {viewOnly(e) ? <Eye aria-hidden /> : <Pencil aria-hidden />} {viewOnly(e) ? 'Xem' : 'Sửa'}
          </Button>
          {/* Duy 06/12: chỉ người tạo bài (Training Manager) đăng / rút / ngừng dùng */}
          {isManager && isMine(e) && !e.isPredefined && e.currentApprovedVersionId
            ? [
                // mỗi nút một icon như Sửa / Nhân bản (Duy 28/11)
                e.status === 'READY' ? (['publish', 'Đăng bài', Send] as const) : null,
                e.status === 'PUBLISHED' ? (['withdraw', 'Rút bài', Undo2] as const) : null,
                e.status === 'READY' || e.status === 'PUBLISHED'
                  ? (['retire', 'Ngừng dùng', Ban] as const)
                  : null,
              ].map((a) =>
                a ? (
                  <Button
                    key={a[0]}
                    variant="ghost"
                    size="sm"
                    onClick={() => setPending({ exercise: e, action: a[0] })}
                    aria-label={`${a[1]} ${e.code}`}
                  >
                    <ActionIcon icon={a[2]} /> {a[1]}
                  </Button>
                ) : null,
              )
            : null}
          <Button
            variant="ghost"
            size="sm"
            onClick={() => void onDuplicate(e)}
            disabled={duplicate.isPending}
            aria-label={`Nhân bản ${e.code}`}
          >
            <Copy aria-hidden /> Nhân bản
          </Button>
          {canDelete(e) ? (
            <Button
              variant="ghost"
              size="sm"
              className="text-destructive hover:text-destructive"
              onClick={() => setDeleting(e)}
              aria-label={`Xoá ${e.code}`}
            >
              <Trash2 aria-hidden /> Xoá
            </Button>
          ) : null}
        </div>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title="Bài tập"
        description="Soạn bài nhiều giai đoạn từ kịch bản định sẵn. Bài định sẵn chỉ xem và nhân bản."
      />
      <DataTable
        toolbar={
          <>
            <form
              role="search"
              className="flex flex-wrap gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                setFilter('q', q.trim());
              }}
            >
              <label className="relative min-w-0 flex-1 basis-full sm:basis-auto sm:max-w-80">
                <span className="sr-only">Tìm theo tên hoặc mã</span>
                <Search
                  className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden
                />
                <Input
                  type="search"
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder="Tìm tên hoặc mã, nhấn Enter"
                  className="rounded-full bg-muted pl-10"
                />
              </label>
              <div className="w-44">
                <NativeSelect
                  aria-label="Lọc theo xe"
                  value={filters.vehicleId ?? ''}
                  onChange={(e) => setFilter('vehicle', e.target.value)}
                  className="rounded-full"
                >
                  <option value="">Tất cả xe</option>
                  {(vehicles.data ?? []).map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.code} · {v.name}
                    </option>
                  ))}
                </NativeSelect>
              </div>
              <div className="w-40">
                <NativeSelect
                  aria-label="Lọc theo loại bài"
                  value={filters.purpose ?? ''}
                  onChange={(e) => setFilter('purpose', e.target.value)}
                  className="rounded-full"
                >
                  <option value="">Mọi loại bài</option>
                  {(Object.keys(PURPOSE_LABELS) as ExercisePurpose[]).map((p) => (
                    <option key={p} value={p}>
                      {PURPOSE_LABELS[p]}
                    </option>
                  ))}
                </NativeSelect>
              </div>
            </form>
            <FilterPills
              label="Lọc theo trạng thái"
              options={STATUS_OPTIONS}
              value={filters.status ?? ''}
              onChange={(v) => setFilter('status', v)}
            />
          </>
        }
        columns={columns}
        onRowClick={(e) => void navigate(`${ROUTES.exercises}/${e.id}/edit`)}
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
      <ConfirmDialog
        open={pending !== null}
        onOpenChange={(open) => !open && setPending(null)}
        title={pending ? COPY[pending.action].title : ''}
        description={pending ? COPY[pending.action].text(pending.exercise.name) : ''}
        confirmLabel={pending ? COPY[pending.action].confirm : ''}
        destructive={pending?.action === 'retire'}
        onConfirm={runLifecycle}
      />
      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(open) => !open && setDeleting(null)}
        title={deleting?.status === 'READY' ? 'Xoá bài sẵn sàng giao?' : 'Xoá bài nháp?'}
        description={
          deleting
            ? `“${deleting.name}” (${deleting.code}) và các lượt chạy thử của bài sẽ bị xoá hẳn, không khôi phục được.`
            : ''
        }
        confirmLabel="Xoá bài"
        destructive
        onConfirm={runDelete}
      />
    </>
  );
}

function ActionIcon({ icon: Icon }: { icon: typeof Send }) {
  return <Icon aria-hidden />;
}

/** Tiêu đề cột bấm được để đổi cách xếp; mũi tên cho biết đang xếp theo cột này và chiều nào. */
function SortButton({
  label,
  active,
  icon: Icon,
  title,
  onClick,
}: {
  label: string;
  active: boolean;
  icon: typeof ArrowDown;
  title: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={title}
      aria-label={`${label}: ${title}`}
      className={cn(
        '-mx-1.5 inline-flex cursor-pointer items-center gap-1 rounded-md px-1.5 py-0.5 outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring',
        active ? 'text-foreground' : 'text-muted-foreground',
      )}
    >
      {label}
      <Icon className={cn('size-3.5', !active && 'opacity-60')} aria-hidden />
    </button>
  );
}
