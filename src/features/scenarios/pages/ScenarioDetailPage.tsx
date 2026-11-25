import { LoaderCircle, Pencil, RotateCcw, TriangleAlert, X } from 'lucide-react';
import { useState } from 'react';
import { useNavigate, useParams } from 'react-router';

import { Button } from '@/components/ui/button';
import { ActiveStatusBadge } from '@/shared/components/ActiveStatusBadge';
import { LessonPreview } from '@/shared/components/LessonPreview';
import { StateBox } from '@/shared/components/StateBox';
import { ROUTES } from '@/shared/constants/routes';
import { describeApiError } from '@/shared/utils/apiErrors';

import { useScenario } from '../api/scenariosApi';
import { FaultOptionsDialog } from '../components/FaultOptionsDialog';
import { ScenarioCanvas } from '../components/ScenarioCanvas';
import { ScenarioEditorDialog } from '../components/ScenarioEditorDialog';
import { GROUP_LABELS } from '../types';

/**
 * W-05 chi tiết kịch bản (/portal/scenarios/:id): sơ đồ node chỉ xem (kịch bản do đội phát triển dựng sẵn, BR-09) và hoạt cảnh xem
 * trước; Sửa / Sự cố mở đúng hộp thoại của danh sách W-05 (chỉ phần Portal được phép sửa).
 */
export function ScenarioDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const scenario = useScenario(id);
  const [editing, setEditing] = useState(false);
  const [faults, setFaults] = useState(false);
  const s = scenario.data;

  return (
    <>
      <div className="mb-5 flex flex-wrap items-start justify-between gap-4">
        <div className="flex min-w-0 items-center gap-4">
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
                  <span className="font-mono">{s.code}</span>· {s.vehicleCode} ·{' '}
                  {GROUP_LABELS[s.exerciseGroup]}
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
        {s ? (
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" className="rounded-full" onClick={() => setFaults(true)}>
              <TriangleAlert aria-hidden /> Sự cố
            </Button>
            <Button className="rounded-full" onClick={() => setEditing(true)}>
              <Pencil aria-hidden /> Sửa
            </Button>
          </div>
        ) : null}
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
        <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_22rem]">
          <ScenarioCanvas scenario={s} />
          <aside className="grid gap-4">
            <LessonPreview codes={[s.code]} />
            {/* danh sách đủ cho trình đọc màn hình và để chép chữ (sơ đồ là hình) */}
            <section
              aria-labelledby="scenario-steps"
              className="grid gap-2 rounded-3xl border border-border bg-card p-4"
            >
              <h2 id="scenario-steps" className="text-sm font-semibold">
                Các bước ({s.steps.length})
              </h2>
              <ol className="grid max-h-72 gap-1.5 overflow-y-auto text-xs">
                {[...s.steps]
                  .sort((a, b) => a.order - b.order)
                  .map((st) => (
                    <li key={st.order} className="flex gap-2">
                      <span className="w-5 flex-none text-right text-muted-foreground tabular-nums">
                        {st.order}.
                      </span>
                      <span>
                        {st.instruction}
                        {st.manualReference ? (
                          <span className="ml-1 font-mono text-[10px] text-muted-foreground">
                            ({st.manualReference})
                          </span>
                        ) : null}
                      </span>
                    </li>
                  ))}
              </ol>
            </section>
          </aside>
        </div>
      )}

      <ScenarioEditorDialog
        scenarioId={editing && s ? s.id : null}
        onOpenChange={(o) => !o && setEditing(false)}
      />
      <FaultOptionsDialog
        scenarioId={faults && s ? s.id : null}
        onOpenChange={(o) => !o && setFaults(false)}
      />
    </>
  );
}
