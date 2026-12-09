import { BookOpen, Eye, LoaderCircle, RotateCcw, X } from 'lucide-react';
import { useCallback, useMemo, useState, type ReactNode } from 'react';
import { useNavigate, useParams } from 'react-router';

import { Button } from '@/components/ui/button';
import {
  buildReferenceTree,
  ReferencePanel,
  useScenarioLessonVersion,
  useVersionReferences,
  type StageInfo,
} from '@/features/manuals';
import { ActiveStatusBadge } from '@/shared/components/ActiveStatusBadge';
import { LessonPreview } from '@/shared/components/LessonPreview';
import { StateBox } from '@/shared/components/StateBox';
import { ROUTES } from '@/shared/constants/routes';
import { describeApiError } from '@/shared/utils/apiErrors';
import { cn } from '@/shared/utils/cn';

import { useScenario } from '../api/scenariosApi';
import {
  ScenarioParticipantsCard,
  ScenarioScoringSection,
  ScenarioSpeedCard,
  ScenarioStepsSection,
} from '../components/ScenarioSections';
import { GROUP_LABELS, type Scenario } from '../types';
import { scenarioDisplayCode } from '@/shared/utils/scenarioCode';

const TABS = ['Thông tin', 'Các bước', 'Chấm điểm'] as const;

/**
 * W-05 chi tiết kịch bản (/portal/scenarios/:id) — chỉ xem, cùng bố cục trình soạn bài W-08 (đầu trang, hàng số liệu, tab
 * dạng viên, Xem trước bên phải). Kịch bản do đội phát triển dựng sẵn cùng bản client nên Portal không sửa (BR-09, Duy 25/11);
 * điểm trừ riêng chỉnh ở W-06. Tham chiếu giáo trình đọc qua bài học cùng mã (API tra theo phiên bản bài).
 */
export function ScenarioDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const scenario = useScenario(id);
  const s = scenario.data;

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
                <span className="font-mono">{scenarioDisplayCode(s.code)}</span>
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
        <ScenarioView key={s.id} scenario={s} />
      )}
    </>
  );
}

function ScenarioView({ scenario: s }: { scenario: Scenario }) {
  const [tab, setTab] = useState(0);
  const [refsOpen, setRefsOpen] = useState(false);
  const closeRefs = useCallback(() => setRefsOpen(false), []);

  // bài học cùng mã: một giai đoạn, mọi bước là bước bắt buộc
  const lesson = useScenarioLessonVersion(s.code);
  const versionId = lesson.data ?? undefined;
  const refStages = useMemo<StageInfo[]>(
    () => [
      {
        number: 1,
        scenarioCode: s.code,
        scenarioName: s.name,
        steps: [...s.steps]
          .sort((a, b) => a.order - b.order)
          .map((st) => ({ order: st.order, instruction: st.instruction })),
        rules: s.ruleOptions.map((o) => o.ruleKey),
      },
    ],
    [s.code, s.name, s.steps, s.ruleOptions],
  );
  const references = useVersionReferences(versionId);
  const referenceCount = useMemo(
    () => (references.data ? buildReferenceTree(references.data, refStages, 'scenario').total : undefined),
    [references.data, refStages],
  );

  const maxSpeed = Math.max(0, ...(s.speedZones ?? []).map((z) => z.limitKmh));
  const manual = [s.syllabusCode, s.manualSection && `§${s.manualSection}`, s.manualPages]
    .filter(Boolean)
    .join(' · ');

  return (
    <div className="grid min-w-0 items-start gap-8 xl:grid-cols-[minmax(0,1fr)_minmax(20rem,30rem)]">
      <div className="grid min-w-0 gap-5">
        {/* một hàng như W-08: thiếu chỗ thì chữ và khoảng cách thu theo bề rộng (cqi) */}
        <div className="@container min-w-0 overflow-x-auto">
          <dl
            className="flex flex-nowrap"
            style={{
              columnGap: 'clamp(0.5rem, 3cqi, 2.5rem)',
              ['--stat-size' as string]: 'clamp(0.8rem, 2.6cqi, 1.25rem)',
              ['--stat-label' as string]: 'clamp(0.625rem, 1.7cqi, 0.75rem)',
            }}
          >
            <Stat label="Xe">{s.vehicleCode}</Stat>
            <Stat label="Nhóm bài">{GROUP_LABELS[s.exerciseGroup]}</Stat>
            <Stat label="Số bước">{s.steps.length}</Stat>
            <Stat label="Sự cố">{s.faultOptions.length}</Stat>
            <Stat label="Tốc độ tối đa">{maxSpeed ? `${maxSpeed} km/h` : '—'}</Stat>
            <Stat label="Loại lỗi chấm">{s.ruleOptions.length}</Stat>
          </dl>
        </div>

        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <Eye className="size-4 flex-none" aria-hidden /> Kịch bản do đội phát triển dựng sẵn cùng bản mô
          phỏng, chỉ xem được.
        </p>

        <ol className="flex flex-wrap gap-2" aria-label="Nội dung kịch bản">
          {TABS.map((label, i) => (
            <li key={label}>
              <button
                type="button"
                onClick={() => setTab(i)}
                aria-current={i === tab ? 'page' : undefined}
                className={cn(
                  'inline-flex h-11 cursor-pointer items-center gap-2 rounded-full pr-4 pl-1.5 text-sm font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring',
                  i === tab ? 'bg-primary text-primary-foreground' : 'bg-card hover:bg-secondary',
                )}
              >
                <span
                  className={cn(
                    'grid size-8 place-items-center rounded-full text-xs',
                    i === tab ? 'bg-primary-foreground text-primary' : 'bg-secondary',
                  )}
                >
                  {i + 1}
                </span>
                {label}
              </button>
            </li>
          ))}
        </ol>

        <div className="min-w-0">
          {tab === 0 ? (
            <div className="grid gap-6">
              <div className="grid max-w-2xl gap-5">
                <Field label="Tên kịch bản">{s.name}</Field>
                <Field label="Mô tả" multiline>
                  {s.description}
                </Field>
                <div className="grid gap-5 sm:grid-cols-2">
                  <Field label="Tuyến" mono>
                    {(s.routeCodes ?? []).join(', ')}
                  </Field>
                  <Field label="Điểm xuất phát" mono>
                    {(s.startPointCodes ?? []).join(', ')}
                  </Field>
                </div>
                <div className="flex flex-col gap-2.5 sm:flex-row sm:items-start">
                  <Field
                    label="Giáo trình"
                    mono
                    hint={`${s.syllabusEdition ? `Kịch bản dựng theo ${s.syllabusEdition}. ` : ''}Bản đồ ${s.mapCode}.`}
                    className="min-w-0 flex-1"
                  >
                    {manual}
                  </Field>
                  <button
                    type="button"
                    onClick={() => setRefsOpen(true)}
                    disabled={!versionId}
                    title={
                      versionId
                        ? 'Xem các mục M-095 / M-096 kịch bản này trích, theo từng bước và quy tắc'
                        : lesson.isPending
                          ? 'Đang tìm bài học của kịch bản…'
                          : 'Kịch bản chưa có bài học đã đăng để tra tham chiếu'
                    }
                    className="inline-flex h-10 flex-none cursor-pointer items-center gap-2 rounded-full bg-card pr-4 pl-1 text-sm font-medium whitespace-nowrap outline-none hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-card sm:mt-[1.625rem]"
                  >
                    <span className="grid size-8 place-items-center rounded-full bg-secondary">
                      <BookOpen className="size-4" aria-hidden />
                    </span>
                    Tham chiếu giáo trình
                    {referenceCount !== undefined ? (
                      <span className="text-muted-foreground">· {referenceCount}</span>
                    ) : null}
                  </button>
                </div>
              </div>
              <ScenarioSpeedCard scenario={s} />
              <ScenarioParticipantsCard scenario={s} />
            </div>
          ) : null}
          {tab === 1 ? <ScenarioStepsSection scenario={s} /> : null}
          {tab === 2 ? <ScenarioScoringSection scenario={s} /> : null}
        </div>
      </div>

      <section aria-label="Xem trước kịch bản" className="grid gap-2 xl:sticky xl:top-4">
        <h2 className="text-sm font-semibold xl:sr-only">Xem trước</h2>
        <LessonPreview codes={[s.code]} />
      </section>

      {refsOpen && versionId ? (
        <ReferencePanel
          versionId={versionId}
          exerciseCode={scenarioDisplayCode(s.code)}
          exerciseName={s.name}
          stages={refStages}
          subject="scenario"
          onClose={closeRefs}
        />
      ) : null}
    </div>
  );
}

function Stat({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid gap-0.5">
      <dt className="text-[length:var(--stat-label,0.75rem)] whitespace-nowrap text-muted-foreground">
        {label}
      </dt>
      <dd className="flex h-9 items-center whitespace-nowrap text-[length:var(--stat-size,1.25rem)]">
        {children}
      </dd>
    </div>
  );
}

/** Ô chỉ xem: cùng nhãn / khung bo như ô nhập của W-08 nhưng là chữ thường, không bấm vào sửa được. */
function Field({
  label,
  hint,
  mono,
  multiline,
  className,
  children,
}: {
  label: string;
  hint?: string;
  mono?: boolean;
  multiline?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={cn('grid content-start gap-2', className)}>
      <span className="text-sm font-medium">{label}</span>
      <p
        className={cn(
          'rounded-xl bg-secondary/60 px-3.5 py-2.5 text-sm break-words',
          multiline ? 'min-h-24 whitespace-pre-line' : 'min-h-10',
          mono && 'font-mono',
        )}
      >
        {children || '—'}
      </p>
      {hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
    </div>
  );
}
