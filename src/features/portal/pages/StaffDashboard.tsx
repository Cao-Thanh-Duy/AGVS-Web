import { ClipboardCheck, PencilLine, Plus } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';

import { ROLE_LABELS, useCurrentUser } from '@/features/auth';
import { EXERCISE_STATUS_LABELS, useExercises, useReviewQueue } from '@/features/exercises';
import { MODE_LABELS, OUTCOME_LABELS, useInProgress } from '@/features/results';
import { useScenarios } from '@/features/scenarios';
import { useVehicles, type Vehicle } from '@/features/vehicles';
import { StateBox } from '@/shared/components/StateBox';
import { VehicleModelView } from '@/shared/components/VehicleModelView';
import { vehicleModelId } from '@/shared/constants/vehicleModels';
import { ROUTES } from '@/shared/constants/routes';
import { describeApiError } from '@/shared/utils/apiErrors';
import { cn } from '@/shared/utils/cn';
import { formatDateTime, formatLongDate } from '@/shared/utils/format';

import { useDashboard, type Dashboard } from '../api/dashboardApi';
import { CardTitle, Stat, dashboardCard } from '../components/DashboardParts';
import { DASHBOARD_TILES } from '../dashboardTiles';
import { scenarioDisplayCode } from '@/shared/utils/scenarioCode';

const initials = (name: string) =>
  name
    .split(/[\s._-]+/)
    .filter(Boolean)
    .slice(-2)
    .map((w) => w[0]?.toUpperCase())
    .join('');

/** W-02 của Training Manager / Instructor (thiết kế Portal v2): số liệu, hàng chờ / bài của tôi, phương tiện, phiên gần đây, đang tập. */
export function StaffDashboard() {
  const user = useCurrentUser();
  const dashboard = useDashboard();
  const isManager = user.role === 'TRAINING_MANAGER';
  const tiles = user.role === 'TRAINEE' ? [] : DASHBOARD_TILES[user.role];
  const returned = dashboard.data?.myReturnedCount ?? 0;

  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="grid gap-1">
          <p className="text-xs font-medium text-muted-foreground">{ROLE_LABELS[user.role]}</p>
          <h1 className="text-2xl font-semibold tracking-tight">Xin chào, {user.fullName}</h1>
        </div>
        <p className="text-sm text-muted-foreground">{formatLongDate(new Date())}</p>
      </div>

      {dashboard.isError ? <StateBox tone="error">{describeApiError(dashboard.error)}</StateBox> : null}
      {returned > 0 ? <ReturnedNotice count={returned} /> : null}

      <dl className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        {tiles.map((t) => (
          <Stat key={t.key} label={t.label} value={dashboard.data?.[t.key]} />
        ))}
      </dl>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)_minmax(0,1fr)]">
        <RecentSessions data={dashboard.data} pending={dashboard.isPending} />
        {isManager ? <PendingCard /> : <MyExercisesCard />}
        <VehiclesCard />
        <LiveCard />
      </div>
    </div>
  );
}

/**
 * MSG-52: bài bị trả lại. Một bài thì mở thẳng trang soạn của bài đó (lý do trả lại hiện ở đầu trang); nhiều bài thì mở
 * danh sách đã lọc "Bị trả lại" (Duy 09/12).
 */
function ReturnedNotice({ count }: { count: number }) {
  const returned = useExercises({ page: 1, pageSize: 2, mine: true, status: 'RETURNED' });
  const only = count === 1 && returned.data?.items.length === 1 ? returned.data.items[0] : undefined;
  return (
    <p role="status" className="rounded-2xl border border-destructive/30 bg-destructive/8 px-4 py-3 text-sm">
      {only ? (
        <>
          Bài <span className="font-semibold">“{only.name}”</span> ({scenarioDisplayCode(only.code)}) bị trả
          lại.{' '}
          <Link
            to={`${ROUTES.exercises}/${only.id}/edit`}
            className="font-semibold underline underline-offset-2"
          >
            Mở bài
          </Link>{' '}
          để xem lý do và sửa.
        </>
      ) : (
        <>
          Bạn có {count} bài tập bị trả lại.{' '}
          <Link
            to={`${ROUTES.exercises}?status=RETURNED`}
            className="font-semibold underline underline-offset-2"
          >
            Mở danh sách bài bị trả lại
          </Link>{' '}
          để xem lý do và sửa.
        </>
      )}
    </p>
  );
}

function RecentSessions({ data, pending }: { data: Dashboard | undefined; pending: boolean }) {
  const rows = data?.recentSessions ?? [];
  return (
    <section
      aria-labelledby="recent-title"
      className={cn(dashboardCard, 'grid content-start gap-2 xl:row-span-2')}
    >
      <CardTitle id="recent-title" to={ROUTES.results} link="Kết quả học viên">
        Phiên tập gần đây
      </CardTitle>
      {rows.length === 0 ? (
        <p className="py-8 text-center text-sm text-muted-foreground">
          {pending ? 'Đang tải…' : 'Chưa có phiên tập nào của học viên.'}
        </p>
      ) : (
        <ul className="grid gap-1">
          {rows.map((r) => {
            const passed = r.outcome === 'PASSED' || r.outcome === 'COMPLETED';
            return (
              <li key={r.sessionId}>
                <Link
                  to={`${ROUTES.results}/sessions/${r.sessionId}`}
                  className="flex items-center gap-3 rounded-2xl px-2.5 py-2 outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <span className="grid size-10 flex-none place-items-center rounded-full bg-muted text-xs font-bold">
                    {initials(r.traineeUsername ?? '?')}
                  </span>
                  <span className="grid min-w-0 flex-1 gap-0.5">
                    <span className="truncate text-sm font-semibold">{r.traineeUsername}</span>
                    <span className="truncate text-xs text-muted-foreground">
                      {r.exerciseName ?? scenarioDisplayCode(r.scenarioCode) ?? MODE_LABELS[r.mode]} ·{' '}
                      {formatDateTime(r.startedAt)}
                    </span>
                  </span>
                  <span className="w-10 text-right text-sm font-bold tabular-nums">{r.score ?? '—'}</span>
                  <span
                    className={cn(
                      'w-20 rounded-full px-2 py-1 text-center text-[11px] font-semibold',
                      passed ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground',
                    )}
                  >
                    {OUTCOME_LABELS[r.outcome]}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

function PendingCard() {
  const queue = useReviewQueue(1);
  const items = queue.data?.items ?? [];
  return (
    <section aria-labelledby="pending-title" className={cn(dashboardCard, 'flex flex-col gap-3')}>
      <div className="flex items-center gap-3">
        <span className="grid size-11 place-items-center rounded-full bg-primary text-primary-foreground">
          <ClipboardCheck className="size-5" aria-hidden />
        </span>
        <div className="grid">
          <h2 id="pending-title" className="text-base font-bold">
            Chờ duyệt
          </h2>
          <span className="text-xs text-muted-foreground">
            {queue.isPending ? 'Đang tải…' : `${queue.data?.total ?? 0} bài trong hàng chờ`}
          </span>
        </div>
      </div>
      {queue.isError ? (
        <p className="text-sm text-destructive">{describeApiError(queue.error)}</p>
      ) : items.length === 0 && !queue.isPending ? (
        <p className="py-4 text-center text-sm text-muted-foreground">Không có bài nào chờ duyệt.</p>
      ) : (
        <ul className="grid gap-1">
          {items.slice(0, 4).map((v) => (
            <li key={v.id} className="grid gap-0.5 rounded-2xl px-2.5 py-2 hover:bg-muted">
              <span className="truncate text-sm font-semibold">{v.exerciseName ?? 'Bài tập'}</span>
              <span className="text-xs text-muted-foreground">
                Bản {v.versionNumber} · {v.authorUsername}
                {v.submittedAt ? ` · nộp ${formatDateTime(v.submittedAt)}` : ''}
              </span>
            </li>
          ))}
        </ul>
      )}
      <Link
        to={ROUTES.reviews}
        className="mt-auto inline-flex h-11 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground outline-none hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-ring"
      >
        Mở hàng chờ duyệt
      </Link>
    </section>
  );
}

function MyExercisesCard() {
  const mine = useExercises({ page: 1, pageSize: 4, mine: true });
  const items = mine.data?.items ?? [];
  return (
    <section aria-labelledby="mine-title" className={cn(dashboardCard, 'flex flex-col gap-3')}>
      <div className="flex items-center gap-3">
        <span className="grid size-11 place-items-center rounded-full bg-primary text-primary-foreground">
          <PencilLine className="size-5" aria-hidden />
        </span>
        <div className="grid">
          <h2 id="mine-title" className="text-base font-bold">
            Bài tập của tôi
          </h2>
          <span className="text-xs text-muted-foreground">
            {mine.isPending ? 'Đang tải…' : `${mine.data?.total ?? 0} bài`}
          </span>
        </div>
      </div>
      {mine.isError ? (
        <p className="text-sm text-destructive">{describeApiError(mine.error)}</p>
      ) : items.length === 0 && !mine.isPending ? (
        <p className="py-4 text-center text-sm text-muted-foreground">Bạn chưa soạn bài nào.</p>
      ) : (
        <ul className="grid gap-1">
          {items.map((e) => (
            <li key={e.id}>
              <Link
                to={`${ROUTES.exercises}/${e.id}/edit`}
                className="flex items-center gap-3 rounded-2xl px-2.5 py-2 outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"
              >
                <span className="grid size-10 flex-none place-items-center rounded-xl bg-muted text-[11px] font-extrabold">
                  {e.vehicleCode}
                </span>
                <span className="grid min-w-0 flex-1 gap-0.5">
                  <span className="truncate text-sm font-semibold">{e.name}</span>
                  <span className="text-xs text-muted-foreground">
                    {scenarioDisplayCode(e.code)} · {EXERCISE_STATUS_LABELS[e.status]}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      <Link
        to={`${ROUTES.exercises}/new`}
        className="mt-auto inline-flex h-11 items-center justify-center gap-2 rounded-full bg-primary text-sm font-semibold text-primary-foreground outline-none hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-ring"
      >
        <Plus className="size-4" aria-hidden /> Soạn bài mới
      </Link>
    </section>
  );
}

function VehiclesCard() {
  const vehicles = useVehicles();
  const list = vehicles.data ?? [];
  const [picked, setPicked] = useState<string>();
  const vehicle: Vehicle | undefined = list.find((v) => v.id === picked) ?? list[0];
  const scenarios = useScenarios({ vehicleId: vehicle?.id, status: 'ACTIVE' });
  const model = vehicleModelId(vehicle?.code);

  return (
    <section aria-labelledby="veh-title" className={cn(dashboardCard, 'flex flex-col gap-4 xl:row-span-2')}>
      <CardTitle id="veh-title" to={ROUTES.vehicles} link="Quản lý">
        Xe
      </CardTitle>
      {vehicles.isError ? (
        <p className="text-sm text-destructive">{describeApiError(vehicles.error)}</p>
      ) : !vehicle ? (
        <p className="py-8 text-center text-sm text-muted-foreground">Đang tải…</p>
      ) : (
        <>
          <div
            role="img"
            aria-label={`Model 3D xe ${vehicle.name} trong bản mô phỏng`}
            className="aspect-[4/3] overflow-hidden rounded-2xl bg-[radial-gradient(70%_55%_at_50%_65%,var(--p-card),var(--p-surface))]"
          >
            {model ? <VehicleModelView key={model} vehicle={model} /> : null}
          </div>
          <div className="grid gap-0.5 text-center">
            <span className="text-2xl font-medium tracking-tight">{vehicle.name}</span>
            <span className="text-sm text-fg-2">
              {vehicle.category === 'TOWBAR_TUG' ? 'Kéo đẩy tàu bay' : 'Xe đầu kéo'}
              {vehicle.status === 'ACTIVE' ? '' : ' · ngừng dùng'}
            </span>
          </div>
          {list.length > 1 ? (
            <div role="group" aria-label="Chọn xe" className="flex gap-1 rounded-full bg-muted p-1">
              {list.map((v) => (
                <button
                  key={v.id}
                  type="button"
                  aria-pressed={v.id === vehicle.id}
                  onClick={() => setPicked(v.id)}
                  className={cn(
                    'h-9 flex-1 cursor-pointer rounded-full text-sm font-semibold outline-none focus-visible:ring-2 focus-visible:ring-ring',
                    v.id === vehicle.id ? 'bg-primary text-primary-foreground' : 'text-muted-foreground',
                  )}
                >
                  {v.code}
                </button>
              ))}
            </div>
          ) : null}
          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-1 rounded-2xl border border-border p-4">
              <span className="text-[0.8125rem] text-muted-foreground">Kịch bản</span>
              <span className="text-2xl font-bold">{scenarios.data?.length ?? '—'}</span>
            </div>
            <div className="grid gap-1 rounded-2xl border border-border p-4">
              <span className="text-[0.8125rem] text-muted-foreground">Giáo trình</span>
              <span
                className="font-mono text-sm font-semibold break-all"
                title={vehicle.syllabusCode ?? undefined}
              >
                {vehicle.syllabusCode ?? '—'}
              </span>
            </div>
          </div>
        </>
      )}
    </section>
  );
}

function LiveCard() {
  const live = useInProgress();
  const rows = live.data ?? [];
  return (
    <section
      aria-labelledby="live-title"
      className="grid content-start gap-3 rounded-3xl border border-border bg-card p-5"
    >
      <div className="flex items-center gap-2.5">
        <span className="size-2.5 rounded-full bg-success shadow-[0_0_0_4px_color-mix(in_oklab,var(--p-ok)_20%,transparent)]" />
        <h2 id="live-title" className="flex-1 text-base font-semibold">
          Đang tập ngay
        </h2>
        <span className="text-xs text-muted-foreground">làm mới 30 giây</span>
      </div>
      {live.isError ? (
        <p className="text-sm">{describeApiError(live.error)}</p>
      ) : rows.length === 0 ? (
        <p className="py-4 text-sm text-muted-foreground">
          {live.isPending ? 'Đang tải…' : 'Hiện không có học viên nào đang tập.'}
        </p>
      ) : (
        <ul className="grid gap-2">
          {rows.slice(0, 4).map((r) => (
            <li key={r.sessionId} className="flex items-center gap-3 rounded-2xl bg-muted p-3">
              <span className="grid size-9 flex-none place-items-center rounded-full bg-primary text-[11px] font-extrabold text-primary-foreground">
                {initials(r.traineeName ?? r.traineeUsername)}
              </span>
              <span className="grid min-w-0 flex-1">
                <span className="truncate text-sm font-semibold">{r.traineeName ?? r.traineeUsername}</span>
                <span className="truncate text-xs text-muted-foreground">
                  {r.exerciseName ?? scenarioDisplayCode(r.scenarioCode) ?? MODE_LABELS[r.mode]}
                </span>
              </span>
              <span className="text-xs text-muted-foreground">Giai đoạn {r.currentStage}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
