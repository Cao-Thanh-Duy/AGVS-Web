import { ArrowLeft, ArrowRight, Columns3, LoaderCircle, Play, Rows3, Save, Send, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { toast } from 'sonner';

import { toApiError } from '@/api/client';
import { Button } from '@/components/ui/button';
import { useCurrentUser } from '@/features/auth';
import { useScoreRules, useWeatherPresets, type ScoringSettings } from '@/features/simulation-settings';
import { useVehicles } from '@/features/vehicles';
import { ConfirmDialog } from '@/shared/components/ConfirmDialog';
import { MessageDialog } from '@/shared/components/MessageDialog';
import { StateBox } from '@/shared/components/StateBox';
import { describeApiError, fieldErrors } from '@/shared/utils/apiErrors';
import { cn } from '@/shared/utils/cn';
import { ROUTES } from '@/shared/constants/routes';

import {
  useCreateExercise,
  useExercise,
  useSaveDraft,
  useSubmitVersion,
  validateVersion,
} from '../api/exercisesApi';
import { EnvironmentStep } from '../components/EnvironmentStep';
import { InfoStep } from '../components/InfoStep';
import { ReviewStep } from '../components/ReviewStep';
import { RulesStep } from '../components/RulesStep';
import { StageCanvas } from '../components/StageCanvas';
import { useStageScenarios } from '../hooks/useStageScenarios';
import {
  STATUS_LABELS,
  TIME_OF_DAY_LABELS,
  type ExerciseDetail,
  type ExerciseValidationResult,
  type ExerciseVersion,
  type ExerciseVersionInput,
} from '../types';
import type { Orientation } from '../utils/stageLayout';
import {
  emptyDraft,
  normalizeRules,
  stepOfField,
  validateEnvironment,
  validateInfo,
  validateRules,
  validateStages,
  type Draft,
  type Errors,
} from '../utils/draft';

/** Đường dẫn mở AGVS Launcher (Launcher đăng ký khi cài, plugin deep-link). */
const LAUNCHER_SCHEME = 'agvs-launcher://';

const STEPS = ['Thông tin', 'Giai đoạn', 'Môi trường', 'Quy tắc chấm điểm', 'Xem lại'] as const;

/** Chỉ giữ các field của ExerciseVersionInput khi gửi lên (bản đọc về có thêm trạng thái, tác giả…). */
function toInput(v: ExerciseVersion | Draft): Draft {
  return {
    name: v.name,
    learningObjective: v.learningObjective,
    referenceProcedure: v.referenceProcedure,
    timeOfDay: v.timeOfDay,
    timeLimitMin: v.timeLimitMin,
    speedLimitKmh: v.speedLimitKmh,
    passThreshold: v.passThreshold,
    stages: v.stages,
    rowVersion: v.rowVersion ?? null,
  } satisfies ExerciseVersionInput;
}

/** W-08 Compose Exercise: 5 bước (SRS 3.6.2, WF-01). Chờ nạp xong dữ liệu rồi mới dựng form để khỏi đồng bộ state bằng effect. */
export function ExerciseEditorPage() {
  const { id: routeId } = useParams();
  // Bài mới lưu lần đầu: giữ nguyên form (không dựng lại) để không mất bước đang đứng.
  const [createdId, setCreatedId] = useState<string>();
  const id = routeId ?? createdId;
  const [formKey] = useState(routeId ?? 'new');
  const existing = useExercise(createdId ? undefined : id);
  const scoring = useScoreRules();
  const vehicles = useVehicles();
  const presets = useWeatherPresets();

  const error = existing.error ?? scoring.error ?? vehicles.error ?? presets.error;
  if (error) return <StateBox tone="error">{describeApiError(error)}</StateBox>;
  const latest = existing.data?.latestVersion;
  if (!scoring.data || !vehicles.data || !presets.data || (id && !createdId && !existing.data)) {
    return (
      <StateBox>
        <LoaderCircle className="size-5 animate-spin" aria-hidden /> Đang tải…
      </StateBox>
    );
  }
  const vehicleId = vehicles.data.find((v) => v.code === existing.data?.vehicleCode)?.id ?? '';
  return (
    <EditorForm
      key={formKey}
      id={id}
      onCreated={setCreatedId}
      detail={existing.data}
      scoring={scoring.data}
      initial={{
        draft: latest ? toInput(latest) : emptyDraft(scoring.data),
        vehicleId,
        versionId: latest?.id,
        status: latest?.status,
      }}
    />
  );
}

interface EditorFormProps {
  id: string | undefined;
  detail: ExerciseDetail | undefined;
  scoring: ScoringSettings;
  onCreated: (id: string) => void;
  initial: { draft: Draft; vehicleId: string; versionId?: string; status?: ExerciseVersion['status'] };
}

function EditorForm({ id, detail, scoring: scoringSettings, onCreated, initial }: EditorFormProps) {
  const navigate = useNavigate();
  const user = useCurrentUser();
  const presetsQuery = useWeatherPresets();
  const vehicles = useVehicles();
  const create = useCreateExercise();
  const saveDraft = useSaveDraft();
  const submit = useSubmitVersion();

  const [draft, setDraft] = useState<Draft>(initial.draft);
  const [vehicleId, setVehicleId] = useState(initial.vehicleId);
  const [versionId, setVersionId] = useState<string | undefined>(initial.versionId);
  const [status, setStatus] = useState<ExerciseVersion['status'] | undefined>(initial.status);
  const [step, setStep] = useState(0);
  const [errors, setErrors] = useState<Errors>({});
  const [validation, setValidation] = useState<ExerciseValidationResult | null>(null);
  const [message, setMessage] = useState<{ title: string; description: string } | null>(null);
  const [confirmSubmit, setConfirmSubmit] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [orientation, setOrientation] = useState<Orientation>('h');

  const presets = useMemo(() => presetsQuery.data ?? [], [presetsQuery.data]);

  const stageScenarios = useStageScenarios(draft.stages);
  const vehicle = vehicles.data?.find((v) => v.id === vehicleId);
  const vehicleLabel = vehicle ? `${vehicle.name} (${vehicle.code})` : '—';
  const speedCap = useMemo(() => {
    let cap = 0;
    for (const s of stageScenarios.values())
      for (const z of s.speedZones ?? []) cap = Math.max(cap, z.limitKmh);
    return cap || 40;
  }, [stageScenarios]);
  const readOnly =
    status === 'PENDING' ||
    Boolean(detail?.isPredefined) ||
    (detail != null && detail.ownerUsername !== user.username && user.role !== 'TRAINING_MANAGER');

  const change = (patch: Partial<Draft>) => {
    setDraft({ ...draft, ...patch });
    setDirty(true);
  };

  function check(forStep: number): Errors {
    switch (forStep) {
      case 0:
        return validateInfo(draft, vehicleId);
      case 1:
        return validateStages(draft, vehicle?.code ?? '');
      case 2:
        return validateEnvironment(draft, scoringSettings, speedCap);
      case 3:
        return validateRules(draft, scoringSettings);
      default:
        return {};
    }
  }

  function goTo(next: number) {
    if (next > step) {
      const found = check(step);
      setErrors(found);
      if (Object.keys(found).length > 0) return;
    } else setErrors({});
    setStep(next);
  }

  /** Lưu nháp; trả version đã lưu hoặc null nếu lỗi (đã báo). */
  async function save(): Promise<ExerciseVersion | null> {
    const infoErrors = validateInfo(draft, vehicleId);
    if (infoErrors['name'] || infoErrors['vehicleId']) {
      setErrors(infoErrors);
      setStep(0);
      return null;
    }
    // quy tắc theo bảng của kịch bản (BE-RULES): bỏ quy tắc hết áp dụng, thêm quy tắc bắt buộc còn thiếu
    const body = normalizeRules(draft, stageScenarios, presets, scoringSettings);
    try {
      let saved: ExerciseVersion;
      if (id) {
        saved = await saveDraft.mutateAsync({ id, body });
      } else {
        const detail = await create.mutateAsync(body);
        saved = detail.latestVersion as ExerciseVersion;
        onCreated(detail.id);
        void navigate(`${ROUTES.exercises}/${detail.id}/edit`, { replace: true });
      }
      setDraft(toInput(saved));
      setVersionId(saved.id);
      setStatus(saved.status);
      setDirty(false);
      setErrors({});
      return saved;
    } catch (error) {
      const api = toApiError(error);
      if (api?.code === 'DUPLICATE') {
        setErrors({ name: 'Đã có bài tập trùng tên. Chọn tên khác.' }); // MSG-08
        setStep(0);
      } else if (api?.code === 'CONCURRENT_EDIT') {
        setMessage({
          title: 'Bài đã bị sửa ở nơi khác',
          description: 'Người khác vừa lưu bài này. Tải lại trang để lấy bản mới rồi sửa tiếp.',
        });
      } else if (api?.code === 'INVALID_STATE') {
        setMessage({
          title: 'Không sửa được bài',
          description: 'Bài đang chờ duyệt nên không thể sửa lúc này.',
        });
      } else if (api?.code === 'STAGES_VEHICLE_MISMATCH') {
        setErrors({ stages: 'Mọi giai đoạn phải dùng kịch bản của cùng một xe.' }); // MSG-71
        setStep(1);
      } else {
        const fe = fieldErrors(error);
        const first = Object.keys(fe)[0];
        if (first) {
          setErrors(fe);
          setStep(stepOfField(first) - 1);
        }
        toast.error(describeApiError(error));
      }
      return null;
    }
  }

  async function onSave() {
    const saved = await save();
    if (saved) toast.success('Đã lưu bản nháp.'); // MSG-09
  }

  async function onSubmit() {
    for (let i = 0; i < 4; i += 1) {
      const found = check(i);
      if (Object.keys(found).length > 0) {
        setErrors(found);
        setStep(i);
        return;
      }
    }
    const saved = await save();
    if (!saved) return;
    const result = await validateVersion(saved.id);
    setValidation(result);
    if (!result.valid) {
      setStep(4);
      return; // MSG-49: danh sách thiếu hiện ở bước Xem lại
    }
    setConfirmSubmit(true);
  }

  /**
   * Chạy thử (BR-30): lưu bản nháp nếu còn thay đổi, rồi mở AGVS Launcher bằng đường dẫn agvs-launcher:// — Launcher đã cài
   * tự lên trước; trong mô phỏng bài nằm ở mục Chạy thử. Trình duyệt không cho biết đường dẫn có mở được app hay không,
   * nên luôn kèm lời nhắc tải Launcher.
   */
  async function onTestRun() {
    let target = versionId;
    if (!id || dirty) {
      const saved = await save();
      if (!saved) return;
      target = saved.id;
    }
    window.location.href = `${LAUNCHER_SCHEME}test-run?exercise=${encodeURIComponent(target ?? '')}`;
    toast.info('Đang mở AGVS Launcher…', {
      description: 'Vào mô phỏng ▸ Chạy thử để mở bài này. Máy chưa có Launcher thì tải ở trang giới thiệu.',
      action: {
        label: 'Tải Launcher',
        onClick: () => window.open(`${ROUTES.home}#tai-launcher`, '_blank', 'noopener'),
      },
      duration: 10_000,
    });
  }

  async function doSubmit() {
    if (!versionId) return;
    try {
      await submit.mutateAsync({ versionId });
      toast.success('Đã nộp bài tập để duyệt.'); // MSG-50
      void navigate(ROUTES.exercises);
    } catch (error) {
      toast.error(describeApiError(error));
      throw error;
    }
  }

  const busy = create.isPending || saveDraft.isPending || submit.isPending;
  const editsNewVersion = id && status && status !== 'DRAFT' && !readOnly;
  const isLast = step === STEPS.length - 1;

  const stats: [string, string][] = [
    ['Xe', vehicle?.code ?? '—'],
    ['Giai đoạn', String(draft.stages.length)],
    ['Thời gian', `${draft.timeLimitMin} phút`],
    ['Ngưỡng đạt', `${draft.passThreshold} điểm`],
    ['Thời gian trong ngày', TIME_OF_DAY_LABELS[draft.timeOfDay]],
  ];

  return (
    <>
      <div className="mb-5 grid gap-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex min-w-0 items-center gap-4">
            <button
              type="button"
              onClick={() => void navigate(ROUTES.exercises)}
              aria-label="Đóng, về danh sách bài tập"
              title="Về danh sách bài tập"
              className="grid size-12 flex-none cursor-pointer place-items-center rounded-full bg-card shadow-sm outline-none hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring"
            >
              <X className="size-5" aria-hidden />
            </button>
            <div className="min-w-0">
              <p className="text-xs text-muted-foreground">
                {detail?.code ? <span className="font-mono">{detail.code} · </span> : null}
                {status ? STATUS_LABELS[status] : 'Bài mới'}
              </p>
              <h1 className="truncate text-2xl font-semibold tracking-tight sm:text-3xl">
                {draft.name || (id ? 'Bài tập' : 'Soạn bài tập mới')}
              </h1>
            </div>
          </div>
          {readOnly ? null : (
            <div className="grid justify-items-end gap-2">
              <div className="flex flex-wrap gap-2">
                <Button
                  variant="outline"
                  className="rounded-full"
                  onClick={() => void onSave()}
                  disabled={busy || (!dirty && Boolean(id))}
                >
                  {busy ? <LoaderCircle className="animate-spin" aria-hidden /> : <Save aria-hidden />} Lưu
                  nháp
                </Button>
                <Button className="rounded-full" onClick={() => void onSubmit()} disabled={busy}>
                  <Send aria-hidden /> Nộp duyệt
                </Button>
              </div>
              <button
                type="button"
                onClick={() => void onTestRun()}
                disabled={busy}
                title="Mở AGVS Launcher để chạy thử bài này trong mô phỏng. Lượt chạy thử được chấm nhưng không tính kết quả học viên."
                className="group inline-flex h-11 cursor-pointer items-center gap-2.5 rounded-full border border-border bg-card py-1 pr-4 pl-1 text-left shadow-sm outline-none transition-[transform,box-shadow,border-color] hover:-translate-y-px hover:border-foreground/25 hover:shadow-md focus-visible:ring-2 focus-visible:ring-ring active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0"
              >
                <span className="relative grid size-9 flex-none place-items-center rounded-full bg-primary text-primary-foreground">
                  <span
                    aria-hidden
                    className="absolute inset-0 rounded-full bg-primary opacity-0 group-hover:animate-ping group-hover:opacity-25 motion-reduce:animate-none"
                  />
                  <Play className="relative size-4 translate-x-px fill-current" aria-hidden />
                </span>
                <span className="grid leading-tight">
                  <span className="text-sm font-semibold">Chạy thử trong mô phỏng</span>
                  <span className="text-[11px] text-muted-foreground">Mở AGVS Launcher</span>
                </span>
              </button>
            </div>
          )}
        </div>

        <dl className="flex flex-wrap gap-x-10 gap-y-3">
          {stats.map(([label, value]) => (
            <div key={label} className="grid gap-0.5">
              <dt className="text-xs text-muted-foreground">{label}</dt>
              <dd className="text-xl font-normal">{value}</dd>
            </div>
          ))}
        </dl>

        {readOnly || editsNewVersion ? (
          <p className="text-sm text-muted-foreground">
            {readOnly
              ? 'Bài này chỉ xem được: đang chờ duyệt, là bài định sẵn hoặc của người khác.'
              : 'Bài đã duyệt: lưu sẽ tạo phiên bản nháp mới, bài đang giao vẫn dùng phiên bản cũ.'}
          </p>
        ) : null}

        {status === 'RETURNED' && detail?.latestVersion?.returnReason ? (
          <div role="note" className="rounded-2xl border border-destructive/40 bg-destructive/10 p-3 text-sm">
            <p className="font-medium text-destructive">Bài bị trả lại, cần sửa:</p>
            <p>{detail.latestVersion.returnReason}</p>
          </div>
        ) : null}

        <div className="flex flex-wrap items-center justify-between gap-3">
          <ol className="flex flex-wrap gap-2" aria-label="Các bước">
            {STEPS.map((label, i) => (
              <li key={label}>
                <button
                  type="button"
                  onClick={() => goTo(i)}
                  aria-current={i === step ? 'step' : undefined}
                  className={cn(
                    'inline-flex h-11 cursor-pointer items-center gap-2 rounded-full pr-4 pl-1.5 text-sm font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring',
                    i === step ? 'bg-primary text-primary-foreground' : 'bg-card hover:bg-secondary',
                  )}
                >
                  <span
                    className={cn(
                      'grid size-8 place-items-center rounded-full text-xs',
                      i === step ? 'bg-primary-foreground text-primary' : 'bg-secondary',
                    )}
                  >
                    {i + 1}
                  </span>
                  {label}
                </button>
              </li>
            ))}
          </ol>
          {step === 1 ? <OrientationToggle value={orientation} onChange={setOrientation} /> : null}
        </div>
      </div>

      <div className="min-w-0">
        {step === 0 ? (
          <InfoStep
            draft={draft}
            vehicleId={vehicleId}
            vehicleLocked={draft.stages.length > 0}
            errors={errors}
            readOnly={readOnly}
            onChange={change}
            onVehicleChange={setVehicleId}
          />
        ) : null}
        {step === 1 ? (
          <StageCanvas
            draft={draft}
            vehicleId={vehicleId}
            scenarios={stageScenarios}
            presets={presets}
            scoring={scoringSettings}
            errors={errors}
            readOnly={readOnly}
            orientation={orientation}
            fullscreenBar={
              <>
                <span className="grid min-w-0 pr-1 leading-tight">
                  <span className="max-w-64 truncate text-sm font-semibold">
                    {draft.name || 'Bài tập mới'}
                  </span>
                  <span className="text-[11px] text-muted-foreground">
                    {vehicle?.code ?? '—'} · {draft.stages.length} giai đoạn · {draft.timeLimitMin} phút · đạt
                    từ {draft.passThreshold}
                  </span>
                </span>
                <OrientationToggle value={orientation} onChange={setOrientation} />
                {readOnly ? null : (
                  <>
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-9 rounded-full"
                      onClick={() => void onSave()}
                      disabled={busy || (!dirty && Boolean(id))}
                    >
                      <Save aria-hidden /> Lưu nháp
                    </Button>
                    <Button
                      size="sm"
                      className="h-9 rounded-full"
                      onClick={() => void onSubmit()}
                      disabled={busy}
                    >
                      <Send aria-hidden /> Nộp duyệt
                    </Button>
                  </>
                )}
              </>
            }
            onStagesChange={(stages) => {
              change({ stages });
              setErrors({}); // lỗi cũ (vd. MSG-71) hết hiệu lực khi người dùng sửa giai đoạn
            }}
            onEditRules={(index) => {
              goTo(3);
              // đợi bước 4 dựng xong rồi cuộn tới giai đoạn
              requestAnimationFrame(() =>
                document.getElementById(`rules-stage-${index}`)?.scrollIntoView({ block: 'start' }),
              );
            }}
          />
        ) : null}
        {step === 2 ? (
          <EnvironmentStep
            draft={draft}
            scoring={scoringSettings}
            speedCap={speedCap}
            errors={errors}
            readOnly={readOnly}
            onChange={change}
          />
        ) : null}
        {step === 3 ? (
          <RulesStep
            draft={draft}
            presets={presets}
            scenarios={stageScenarios}
            scoring={scoringSettings}
            errors={errors}
            readOnly={readOnly}
            onStagesChange={(stages) => {
              change({ stages });
              setErrors({}); // lỗi cũ (vd. MSG-71) hết hiệu lực khi người dùng sửa giai đoạn
            }}
          />
        ) : null}
        {step === 4 ? (
          <ReviewStep
            draft={draft}
            vehicleLabel={vehicleLabel}
            scenarios={stageScenarios}
            presets={presets}
            validation={validation}
          />
        ) : null}
      </div>

      <div className="mt-6 flex items-center justify-between gap-3 rounded-full bg-card p-1.5 shadow-sm">
        {step > 0 ? (
          <Button variant="ghost" className="rounded-full" onClick={() => goTo(step - 1)}>
            <ArrowLeft aria-hidden /> {STEPS[step - 1]}
          </Button>
        ) : (
          <span />
        )}
        {isLast ? (
          readOnly ? null : (
            <Button className="rounded-full" onClick={() => void onSubmit()} disabled={busy}>
              <Send aria-hidden /> Nộp duyệt
            </Button>
          )
        ) : (
          <Button className="rounded-full" onClick={() => goTo(step + 1)}>
            {STEPS[step + 1]} <ArrowRight aria-hidden />
          </Button>
        )}
      </div>

      <ConfirmDialog
        open={confirmSubmit}
        onOpenChange={setConfirmSubmit}
        title="Nộp bài tập để duyệt?"
        description="Sau khi nộp bạn không sửa được bài cho tới khi Quản lý đào tạo duyệt hoặc trả lại."
        confirmLabel="Nộp duyệt"
        onConfirm={doSubmit}
      />
      <MessageDialog message={message} onClose={() => setMessage(null)} />
    </>
  );
}

/** Chọn bố cục sơ đồ giai đoạn: Ngang / Dọc (dùng ở đầu bước 2 và thanh toàn màn hình). */
function OrientationToggle({
  value,
  onChange,
}: {
  value: Orientation;
  onChange: (value: Orientation) => void;
}) {
  return (
    <div
      role="group"
      aria-label="Bố cục sơ đồ giai đoạn"
      className="flex items-center gap-0.5 rounded-full bg-secondary p-1"
    >
      {(
        [
          ['h', 'Ngang', Columns3],
          ['v', 'Dọc', Rows3],
        ] as const
      ).map(([option, label, Icon]) => (
        <button
          key={option}
          type="button"
          aria-pressed={value === option}
          onClick={() => onChange(option)}
          className={cn(
            'inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full px-3 text-xs font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring',
            value === option ? 'bg-card shadow-sm' : 'text-muted-foreground hover:text-foreground',
          )}
        >
          <Icon className="size-3.5" aria-hidden /> {label}
        </button>
      ))}
    </div>
  );
}
