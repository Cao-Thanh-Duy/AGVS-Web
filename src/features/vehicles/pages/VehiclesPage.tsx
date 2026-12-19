import {
  ArrowLeft,
  CircleAlert,
  Info,
  LoaderCircle,
  Settings2,
  Plus,
  Puzzle,
  RotateCcw,
  Trash2,
  Truck,
  Wrench,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { toast } from 'sonner';

import { toApiError } from '@/api/client';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { buttonVariants } from '@/components/ui/button-variants';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { PageHeader } from '@/features/portal';
import { ConfirmDialog } from '@/shared/components/ConfirmDialog';
import { DataTable, type DataTableColumn } from '@/shared/components/DataTable';
import { FilterPills } from '@/shared/components/FilterPills';
import { MessageDialog } from '@/shared/components/MessageDialog';
import { StateBox } from '@/shared/components/StateBox';
import { VehicleModelView } from '@/shared/components/VehicleModelView';
import { ROUTES } from '@/shared/constants/routes';
import { equipmentStill, vehicleModelId } from '@/shared/constants/vehicleModels';
import { describeApiError } from '@/shared/utils/apiErrors';
import { cn } from '@/shared/utils/cn';
import { formatDateTime } from '@/shared/utils/format';

import { authoringErrors, useDeleteVehicle } from '../api/authoringApi';
import {
  usePurgeVehicle,
  useRestoreVehicle,
  useSetVehicleStatus,
  useTrashedVehicles,
  useTrashVehicle,
  useVehicle,
  useVehicles,
} from '../api/vehiclesApi';
import { ComponentsTab } from '../components/ComponentsTab';
import { VehicleInfoView } from '../components/VehicleInfoView';
import { managePath } from '../utils/managePath';
import { CreateVehicleDialog } from '../components/CreateVehicleDialog';
import { VehicleStatusBadge } from '../components/VehicleStatusBadge';
import { VehicleThumbnail } from '../components/VehicleThumbnail';
import {
  GROUP_LABELS,
  GROUP_NOUNS,
  groupOf,
  isUploaded,
  nounOf,
  type Vehicle,
  type VehicleGroup,
  type VehicleStatus,
} from '../types';

const LAST_ACTIVE = {
  title: 'Không thể ngừng dùng xe',
  description: 'Phải còn ít nhất một xe đang dùng.', // MSG-27
};

type Tab = 'info' | 'components';

/** Lọc trạng thái (Duy 18/12), giá trị trong URL `?status=`. */
type StatusFilter = 'all' | VehicleStatus;
const STATUS_FILTERS: { value: StatusFilter; label: string }[] = [
  { value: 'all', label: 'Tất cả' },
  { value: 'ACTIVE', label: 'Đang dùng' },
  { value: 'RETIRED', label: 'Ngừng dùng' },
  { value: 'DRAFT', label: 'Bản nháp' },
];
const statusFilterOf = (value: string | null): StatusFilter =>
  STATUS_FILTERS.find((f) => f.value === value)?.value ?? 'all';

/** Giá trị trong URL (`?group=`), giữ như link cũ. */
const GROUP_PARAM: Record<VehicleGroup, string> = { VEHICLE: 'vehicles', EQUIPMENT: 'equipment' };

/**
 * W-04 Vehicle Management (SRS 3.4.1, 3.4.2; hội đồng 12/12 điểm 2). Hai nhóm như Unity S-02, theo loại phương tiện. 5 phương tiện có
 * sẵn gắn với bản client nên chỉ sửa chữ; phương tiện tự thêm soạn model và bộ phận ở `/portal/vehicles/:id`.
 * Thùng rác (Duy 17/12, contract.59, `?view=trash`): xe / thiết bị tự thêm đang ngừng dùng xoá vào đây, khôi phục vẫn ngừng dùng.
 */
export function VehiclesPage() {
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const [creating, setCreating] = useState(false);
  const vehicles = useVehicles();
  const trashed = useTrashedVehicles();
  const trash = params.get('view') === 'trash';
  const trashCount = trashed.data?.length ?? 0;
  const all = vehicles.data ?? [];
  const picked = all.find((v) => v.id === params.get('vehicle'));
  // Nhóm theo xe đang chọn trong URL (link cũ chỉ có ?vehicle=) rồi tới ?group=
  const group: VehicleGroup = picked
    ? groupOf(picked)
    : params.get('group') === GROUP_PARAM.EQUIPMENT
      ? 'EQUIPMENT'
      : 'VEHICLE';
  const status = statusFilterOf(params.get('status'));
  const inGroup = all.filter((v) => groupOf(v) === group);
  const list = inGroup.filter((v) => status === 'all' || v.status === status);
  // Xe trong URL không khớp bộ lọc thì mở xe đầu của danh sách đã lọc
  const selectedId = list.some((v) => v.id === picked?.id) ? picked?.id : list[0]?.id;
  const tab: Tab = params.get('tab') === 'components' ? 'components' : 'info';
  const count = (g: VehicleGroup) => all.filter((v) => groupOf(v) === g).length;

  /** Giữ bộ lọc trạng thái khi đổi xe / nhóm. */
  const withStatus = (next: Record<string, string>) => (status === 'all' ? next : { ...next, status });

  function select(id: string, nextTab: Tab = tab) {
    setParams(withStatus({ vehicle: id, tab: nextTab }), { replace: true });
  }

  function filterStatus(next: StatusFilter) {
    const value = { group: GROUP_PARAM[group], tab };
    setParams(next === 'all' ? value : { ...value, status: next }, { replace: true });
  }

  function openTrash(open: boolean) {
    setParams(open ? { view: 'trash' } : { group: GROUP_PARAM[group] }, { replace: true });
  }

  function switchGroup(next: VehicleGroup) {
    const first = all.find((v) => groupOf(v) === next);
    const value = GROUP_PARAM[next];
    setParams(withStatus(first ? { group: value, vehicle: first.id, tab } : { group: value }), {
      replace: true,
    });
  }

  return (
    <>
      <PageHeader
        title={trash ? 'Thùng rác' : 'Xe và thiết bị'}
        titleAddon={
          trash ? undefined : (
            <Tabs value={group} onValueChange={(g) => switchGroup(g as VehicleGroup)}>
              <TabsList aria-label="Loại">
                <TabsTrigger value="VEHICLE">
                  <Truck aria-hidden /> {GROUP_LABELS.VEHICLE}
                  <Badge variant="secondary">{count('VEHICLE')}</Badge>
                </TabsTrigger>
                <TabsTrigger value="EQUIPMENT">
                  <Wrench aria-hidden /> {GROUP_LABELS.EQUIPMENT}
                  <Badge variant="secondary">{count('EQUIPMENT')}</Badge>
                </TabsTrigger>
              </TabsList>
            </Tabs>
          )
        }
        description={
          trash
            ? 'Xe và thiết bị đã xoá khi đang ngừng dùng. Model, bộ phận và hoạt động vẫn giữ; khôi phục thì về danh sách ở trạng thái ngừng dùng, xoá vĩnh viễn thì mất hẳn.'
            : 'Thông tin, thông số và bộ phận học viên xem ở màn Tìm hiểu xe của bản mô phỏng.'
        }
        actions={
          trash ? (
            <Button variant="outline" onClick={() => openTrash(false)}>
              <ArrowLeft aria-hidden /> Xe và thiết bị
            </Button>
          ) : (
            <>
              <Button variant="outline" onClick={() => openTrash(true)}>
                <Trash2 aria-hidden /> Thùng rác
                {trashCount ? (
                  <span className="font-mono text-xs text-muted-foreground">{trashCount}</span>
                ) : null}
              </Button>
              <Button onClick={() => setCreating(true)}>
                <Plus aria-hidden /> Thêm {GROUP_NOUNS[group]}
              </Button>
            </>
          )
        }
      />
      <CreateVehicleDialog
        open={creating}
        group={group}
        onOpenChange={setCreating}
        onCreated={(v) => void navigate(`${ROUTES.vehicles}/${v.id}`)}
      />
      {trash ? (
        <TrashList onRestored={(id) => setParams({ vehicle: id }, { replace: true })} />
      ) : vehicles.isPending ? (
        <StateBox>
          <LoaderCircle className="size-5 animate-spin" aria-hidden /> Đang tải danh sách…
        </StateBox>
      ) : vehicles.isError ? (
        <StateBox tone="error">
          {describeApiError(vehicles.error)}
          <Button variant="outline" size="sm" onClick={() => void vehicles.refetch()}>
            <RotateCcw aria-hidden /> Thử lại
          </Button>
        </StateBox>
      ) : inGroup.length === 0 ? (
        <StateBox>
          Chưa có {GROUP_LABELS[group].toLowerCase()} nào. Bấm Thêm {GROUP_NOUNS[group]} để tạo.
        </StateBox>
      ) : (
        <div className="grid gap-4">
          <FilterPills
            label="Lọc theo trạng thái"
            options={STATUS_FILTERS.map((f) => ({
              value: f.value,
              label: `${f.label} (${f.value === 'all' ? inGroup.length : inGroup.filter((v) => v.status === f.value).length})`,
            }))}
            value={status}
            onChange={filterStatus}
          />
          {list.length === 0 ? (
            <StateBox>Không có {GROUP_NOUNS[group]} nào ở trạng thái này.</StateBox>
          ) : (
            <div className="grid gap-6 lg:grid-cols-[18rem_1fr]">
              <nav
                aria-label={group === 'VEHICLE' ? 'Chọn xe' : 'Chọn thiết bị'}
                // Danh sách dài thì cuộn riêng và đứng yên khi cuộn trang: chọn xe cuối danh sách vẫn thấy ngay chi tiết, nút Quản lý
                className="relative grid content-start gap-2 lg:sticky lg:top-24 lg:max-h-[calc(100dvh-7rem)] lg:overflow-y-auto lg:pr-1"
              >
                {list.map((v) => (
                  <VehicleCard
                    key={v.id}
                    vehicle={v}
                    selected={v.id === selectedId}
                    onSelect={() => select(v.id)}
                  />
                ))}
              </nav>
              {selectedId ? (
                <VehiclePanel
                  key={selectedId}
                  id={selectedId}
                  tab={tab}
                  onTabChange={(t) => select(selectedId, t)}
                  activeCount={all.filter((v) => v.drivable && v.status === 'ACTIVE').length}
                  onTrashed={() => setParams(withStatus({ group: GROUP_PARAM[group] }), { replace: true })}
                />
              ) : null}
            </div>
          )}
        </div>
      )}
    </>
  );
}

function TrashList({ onRestored }: { onRestored: (id: string) => void }) {
  const trashed = useTrashedVehicles();
  const restore = useRestoreVehicle();
  const purge = usePurgeVehicle();
  const [purgeTarget, setPurgeTarget] = useState<Vehicle | null>(null);

  async function runRestore(v: Vehicle) {
    try {
      await restore.mutateAsync(v.id);
      toast.success(`Đã khôi phục ${v.name}. ${nounOf(v)} đang ngừng dùng, bấm Dùng lại khi cần.`);
      onRestored(v.id);
    } catch (error) {
      toast.error(describeApiError(error));
    }
  }

  const columns: DataTableColumn<Vehicle>[] = [
    {
      key: 'name',
      header: 'Tên',
      cell: (v) => (
        <div className="grid gap-0.5">
          <span className="font-medium">{v.name}</span>
          <span className="text-xs text-muted-foreground">
            <span className="font-mono">{v.code}</span> · {v.type?.name ?? '—'}
          </span>
        </div>
      ),
    },
    { key: 'group', header: 'Nhóm', cell: (v) => GROUP_LABELS[groupOf(v)] },
    {
      key: 'deleted',
      header: 'Xoá lúc',
      cell: (v) => (
        <span className="whitespace-nowrap">{v.deletedAt ? formatDateTime(v.deletedAt) : '—'}</span>
      ),
    },
    {
      key: 'actions',
      header: <span className="sr-only">Thao tác</span>,
      className: 'text-right',
      cell: (v) => (
        <div className="flex justify-end gap-1">
          <Button variant="ghost" size="sm" disabled={restore.isPending} onClick={() => void runRestore(v)}>
            <RotateCcw aria-hidden /> Khôi phục
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="text-destructive hover:text-destructive"
            onClick={() => setPurgeTarget(v)}
          >
            <Trash2 aria-hidden /> Xoá vĩnh viễn
          </Button>
        </div>
      ),
    },
  ];

  return (
    <>
      <DataTable
        columns={columns}
        rows={trashed.data}
        getRowId={(v) => v.id}
        loading={trashed.isPending}
        error={trashed.isError ? describeApiError(trashed.error) : null}
        emptyMessage="Thùng rác trống."
      />
      <ConfirmDialog
        open={purgeTarget !== null}
        onOpenChange={(o) => !o && setPurgeTarget(null)}
        title={`Xoá vĩnh viễn ${purgeTarget?.name ?? ''}?`}
        description="Xoá hẳn cùng mọi bản model, bộ phận, hoạt động và file 3D trên máy chủ. Không khôi phục được."
        confirmLabel="Xoá vĩnh viễn"
        destructive
        onConfirm={async () => {
          if (!purgeTarget) return;
          try {
            await purge.mutateAsync(purgeTarget.id);
            toast.success(`Đã xoá vĩnh viễn ${purgeTarget.name}.`);
            setPurgeTarget(null);
          } catch (error) {
            toast.error(describeApiError(error));
            throw error;
          }
        }}
      />
    </>
  );
}

function VehicleCard({
  vehicle,
  selected,
  onSelect,
}: {
  vehicle: Vehicle;
  selected: boolean;
  onSelect: () => void;
}) {
  const uploaded = isUploaded(vehicle);
  const model = uploaded ? undefined : vehicleModelId(vehicle.code);
  const still = model ? undefined : equipmentStill(vehicle.code);
  const ref = useRef<HTMLButtonElement>(null);
  // Xe đang chọn nằm ngoài vùng nhìn của danh sách (mở từ đường dẫn) thì cuộn danh sách tới, không cuộn cả trang
  useEffect(() => {
    const card = ref.current;
    const list = card?.parentElement;
    if (!selected || !card || !list || list.scrollHeight <= list.clientHeight) return;
    if (card.offsetTop < list.scrollTop) list.scrollTop = card.offsetTop;
    else if (card.offsetTop + card.offsetHeight > list.scrollTop + list.clientHeight)
      list.scrollTop = card.offsetTop + card.offsetHeight - list.clientHeight;
  }, [selected]);
  return (
    <button
      ref={ref}
      type="button"
      onClick={onSelect}
      aria-current={selected ? 'true' : undefined}
      className={cn(
        'grid cursor-pointer gap-3 rounded-3xl border p-3 text-left transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring',
        selected
          ? 'border-primary bg-primary text-primary-foreground'
          : 'border-border bg-card hover:bg-muted',
      )}
    >
      <span className="block aspect-[16/10] overflow-hidden rounded-2xl bg-[radial-gradient(70%_55%_at_50%_65%,var(--p-card),var(--p-surface))]">
        {uploaded ? (
          <VehicleThumbnail path={vehicle.thumbnailPath} />
        ) : model ? (
          <VehicleModelView vehicle={model} />
        ) : still ? (
          <img src={still} alt="" loading="lazy" className="size-full object-contain p-3" />
        ) : (
          <span className="grid size-full place-items-center">
            <Wrench
              className={cn('size-10', selected ? 'text-on-ink-muted' : 'text-muted-foreground')}
              aria-hidden
            />
          </span>
        )}
      </span>
      <span className="grid min-w-0 gap-1 px-1 pb-1">
        <span className="truncate text-base font-semibold">{vehicle.name}</span>
        <span className={cn('text-xs', selected ? 'text-on-ink-muted' : 'text-muted-foreground')}>
          <span className="font-mono">{vehicle.code}</span> · {vehicle.type?.name ?? '—'}
        </span>
        <VehicleStatusBadge status={vehicle.status} onInk={selected} />
      </span>
    </button>
  );
}

interface VehiclePanelProps {
  id: string;
  tab: Tab;
  onTabChange: (tab: Tab) => void;
  activeCount: number;
  /** Xoá vào thùng rác xong: trang chọn xe khác cùng nhóm. */
  onTrashed: () => void;
}

function VehiclePanel({ id, tab, onTabChange, activeCount, onTrashed }: VehiclePanelProps) {
  const vehicle = useVehicle(id);
  const setStatus = useSetVehicleStatus();
  const remove = useDeleteVehicle();
  const trashVehicle = useTrashVehicle();
  const [confirmTrash, setConfirmTrash] = useState(false);
  const [confirmRetire, setConfirmRetire] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [message, setMessage] = useState<typeof LAST_ACTIVE | null>(null);

  if (vehicle.isPending) {
    return (
      <StateBox>
        <LoaderCircle className="size-5 animate-spin" aria-hidden /> Đang tải thông tin…
      </StateBox>
    );
  }
  if (vehicle.isError) {
    return (
      <StateBox tone="error">
        {describeApiError(vehicle.error)}
        <Button variant="outline" size="sm" onClick={() => void vehicle.refetch()}>
          <RotateCcw aria-hidden /> Thử lại
        </Button>
      </StateBox>
    );
  }

  const v = vehicle.data;
  const active = v.status === 'ACTIVE';
  // Thiết bị kéo đẩy không có kịch bản / bài tập và không tính vào "còn ít nhất một xe đang dùng" (MSG-27)
  const drivable = v.drivable;
  const uploaded = isUploaded(v);
  const draft = v.status === 'DRAFT';

  async function retire() {
    try {
      await setStatus.mutateAsync({ id: v.id, status: 'RETIRED' });
      toast.success(`Đã ngừng dùng ${v.name}.`);
    } catch (error) {
      if (toApiError(error)?.code === 'LAST_ACTIVE_VEHICLE') {
        setConfirmRetire(false);
        setMessage(LAST_ACTIVE);
        return;
      }
      toast.error(describeApiError(error));
      throw error;
    }
  }

  async function reactivate() {
    try {
      await setStatus.mutateAsync({ id: v.id, status: 'ACTIVE' });
      toast.success(`${v.name} đã dùng lại.`);
    } catch (error) {
      toast.error(uploaded ? authoringErrors(error).join(' ') : describeApiError(error));
    }
  }

  return (
    <section aria-labelledby="vehicle-title" className="grid content-start gap-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="grid gap-1">
          <h2 id="vehicle-title" className="text-lg font-semibold">
            {v.name}
          </h2>
          <VehicleStatusBadge status={v.status} />
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to={managePath(v.id, 'info')} className={buttonVariants()}>
            <Settings2 aria-hidden /> Quản lý
          </Link>
          {draft ? (
            <Button variant="outline" onClick={() => setConfirmDelete(true)}>
              <Trash2 aria-hidden /> Xoá bản nháp
            </Button>
          ) : active ? (
            <Button
              variant="outline"
              onClick={() =>
                drivable && activeCount <= 1 ? setMessage(LAST_ACTIVE) : setConfirmRetire(true)
              }
            >
              Ngừng dùng
            </Button>
          ) : (
            <>
              <Button variant="outline" onClick={() => void reactivate()} disabled={setStatus.isPending}>
                {setStatus.isPending ? <LoaderCircle className="animate-spin" aria-hidden /> : null}
                Dùng lại
              </Button>
              {/* 5 xe / thiết bị có sẵn gắn kịch bản trong bản mô phỏng: chỉ ngừng dùng, không xoá */}
              {uploaded ? (
                <Button
                  variant="outline"
                  className="text-destructive hover:text-destructive"
                  onClick={() => setConfirmTrash(true)}
                >
                  <Trash2 aria-hidden /> Xoá
                </Button>
              ) : null}
            </>
          )}
        </div>
      </div>
      {!active ? (
        <p className="flex gap-2 rounded-md bg-muted px-3 py-2 text-sm text-muted-foreground">
          <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
          {draft
            ? 'Bản nháp: chỉ Training Manager thấy. Soạn xong model và bộ phận rồi bấm Đưa vào sử dụng ở màn soạn.'
            : uploaded
              ? `Đang ngừng dùng: học viên không thấy ${nounOf(v)} này trong bản mô phỏng.`
              : drivable
                ? 'Xe đang ngừng dùng: học viên không thấy xe này cùng kịch bản và bài tập của nó. Lịch sử phiên tập vẫn giữ.'
                : 'Thiết bị đang ngừng dùng: chỉ ẩn trên Portal, không ảnh hưởng kịch bản và bài tập.'}
        </p>
      ) : null}

      {/* Chỉ xem kết quả; sửa thông tin, bộ phận ở màn Quản lý (Duy 18/12) */}
      <Tabs value={tab} onValueChange={(t) => onTabChange(t as Tab)}>
        <TabsList>
          <TabsTrigger value="info">
            <Info aria-hidden /> Thông tin
          </TabsTrigger>
          <TabsTrigger value="components">
            <Puzzle aria-hidden /> Bộ phận
            <Badge variant="secondary">{v.components.length}</Badge>
          </TabsTrigger>
        </TabsList>
        <TabsContent value="info">
          <VehicleInfoView vehicle={v} />
        </TabsContent>
        <TabsContent value="components">
          <ComponentsTab vehicle={v} readOnly />
        </TabsContent>
      </Tabs>

      <ConfirmDialog
        open={confirmRetire}
        onOpenChange={setConfirmRetire}
        title={`Ngừng dùng ${nounOf(v)}`}
        description={
          drivable
            ? `Bạn có chắc muốn ngừng dùng ${v.name}? Học viên sẽ không thấy xe này cùng kịch bản và bài tập của nó; bài đã giao còn mở vẫn hiện tới khi đóng.`
            : uploaded
              ? `Học viên sẽ không thấy ${v.name} trong bản mô phỏng nữa; người đang mở xem tiếp được tới khi thoát. Bạn có thể dùng lại bất cứ lúc nào.`
              : `Bạn có chắc muốn ngừng dùng ${v.name}? Thiết bị sẽ hiện là ngừng dùng trên Portal; kịch bản và bài tập không đổi.`
        }
        confirmLabel="Ngừng dùng"
        destructive
        onConfirm={retire}
      />
      <ConfirmDialog
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        title="Xoá bản nháp"
        description={`Xoá ${v.name} cùng model, bộ phận và hoạt động đã soạn? Không khôi phục được.`}
        confirmLabel="Xoá"
        destructive
        onConfirm={async () => {
          try {
            await remove.mutateAsync(v.id);
            toast.success(`Đã xoá ${v.name}.`);
          } catch (error) {
            toast.error(authoringErrors(error).join(' '));
            throw error;
          }
        }}
      />
      <ConfirmDialog
        open={confirmTrash}
        onOpenChange={setConfirmTrash}
        title={`Xoá ${v.name}?`}
        description={`${nounOf(v)} chuyển vào thùng rác, model, bộ phận và hoạt động vẫn giữ. Khôi phục được từ Thùng rác, khôi phục xong vẫn ở trạng thái ngừng dùng.`}
        confirmLabel="Chuyển vào thùng rác"
        destructive
        onConfirm={async () => {
          try {
            await trashVehicle.mutateAsync(v.id);
            toast.success(`Đã chuyển ${v.name} vào thùng rác.`);
            onTrashed();
          } catch (error) {
            toast.error(describeApiError(error));
            throw error;
          }
        }}
      />
      <MessageDialog message={message} onClose={() => setMessage(null)} />
    </section>
  );
}
