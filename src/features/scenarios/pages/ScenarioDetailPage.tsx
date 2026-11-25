import { LoaderCircle, RotateCcw, X } from 'lucide-react';
import { useNavigate, useParams, useSearchParams } from 'react-router';

import { Button } from '@/components/ui/button';
import { ActiveStatusBadge } from '@/shared/components/ActiveStatusBadge';
import { StateBox } from '@/shared/components/StateBox';
import { ROUTES } from '@/shared/constants/routes';
import { describeApiError } from '@/shared/utils/apiErrors';

import { useScenario } from '../api/scenariosApi';
import { ScenarioCanvas, type ScenarioTab } from '../components/ScenarioCanvas';
import { GROUP_LABELS } from '../types';

const TABS: readonly ScenarioTab[] = ['info', 'steps', 'faults', 'speed', 'rules'];

/**
 * W-05 chi tiết kịch bản (/portal/scenarios/:id) — sơ đồ kịch bản như sơ đồ giai đoạn của W-08; xem và sửa phần được phép trong
 * bảng chỉnh nổi (thay hộp thoại Sửa kịch bản / Sự cố cũ). `?panel=` mở sẵn một tab (nút Sửa / Sự cố của danh sách).
 */
export function ScenarioDetailPage() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const scenario = useScenario(id);
  const s = scenario.data;
  const panel = TABS.find((t) => t === params.get('panel')) ?? null;

  return (
    <>
      <div className="mb-5 flex min-w-0 items-center gap-4">
        <button
          type="button"
          onClick={() => void navigate(ROUTES.scenarios)}
          aria-label="Đóng, về danh sách kịch bản"
          title="Về danh sách kịch bản"
          className="grid size-12 flex-none cursor-pointer place-items-center rounded-full bg-card shadow-sm outline-none hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring"
        >
          <X className="size-5" aria-hidden />
        </button>
        <div className="min-w-0">
          <p className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            {s ? (
              <>
                <span className="font-mono">{s.code}</span>· {s.vehicleCode} · {GROUP_LABELS[s.exerciseGroup]}
                <ActiveStatusBadge status={s.status} />
              </>
            ) : (
              'Kịch bản'
            )}
          </p>
          <h1 className="truncate text-2xl font-semibold tracking-tight sm:text-3xl">
            {s?.name ?? 'Kịch bản'}
          </h1>
        </div>
      </div>

      {scenario.isPending ? (
        <StateBox>
          <LoaderCircle className="size-5 animate-spin" aria-hidden /> Đang tải kịch bản…
        </StateBox>
      ) : scenario.isError || !s ? (
        <StateBox tone="error">
          {describeApiError(scenario.error)}
          <Button variant="outline" size="sm" onClick={() => void scenario.refetch()}>
            <RotateCcw aria-hidden /> Thử lại
          </Button>
        </StateBox>
      ) : (
        <>
          {/* key theo kịch bản: đổi kịch bản thì bảng chỉnh / tab mở lại từ đầu */}
          <ScenarioCanvas key={s.id} scenario={s} initialTab={panel} />
          {/* sơ đồ là hình: danh sách bước cho trình đọc màn hình */}
          <ol className="sr-only" aria-label={`Các bước của kịch bản ${s.code}`}>
            {[...s.steps]
              .sort((a, b) => a.order - b.order)
              .map((st) => (
                <li key={st.order}>{st.instruction}</li>
              ))}
          </ol>
        </>
      )}
    </>
  );
}
