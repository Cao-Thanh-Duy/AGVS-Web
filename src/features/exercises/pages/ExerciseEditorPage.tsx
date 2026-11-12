import { ArrowLeft, ArrowRight, LoaderCircle, Save, Send } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { toast } from 'sonner';

import { toApiError } from '@/api/client';
import { Button } from '@/components/ui/button';
import { useCurrentUser } from '@/features/auth';
import { PageHeader } from '@/features/portal';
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
import { StagesStep } from '../components/StagesStep';
import { useStageScenarios } from '../hooks/useStageScenarios';
import type {
  ExerciseDetail,
  ExerciseValidationResult,
  ExerciseVersion,
  ExerciseVersionInput,
} from '../types';
import {
  emptyDraft,
  stepOfField,
  validateEnvironment,
  validateInfo,
  validateRules,
  validateStages,
  type Draft,
  type Errors,
} from '../utils/draft';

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
    try {
      let saved: ExerciseVersion;
      if (id) {
        saved = await saveDraft.mutateAsync({ id, body: draft });
      } else {
        const detail = await create.mutateAsync(draft);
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

  return (
    <>
      <PageHeader
        screen="W-08"
        title={id ? `Soạn bài: ${draft.name || 'Bài tập'}` : 'Soạn bài tập mới'}
        description={
          readOnly
            ? 'Bài này chỉ xem được: đang chờ duyệt, là bài định sẵn hoặc của người khác.'
            : editsNewVersion
              ? 'Bài đã duyệt: lưu sẽ tạo phiên bản nháp mới, bài đang giao vẫn dùng phiên bản cũ.'
              : undefined
        }
        actions={
          <Button variant="outline" onClick={() => void navigate(ROUTES.exercises)}>
            Về danh sách
          </Button>
        }
      />

      {status === 'RETURNED' && detail?.latestVersion?.returnReason ? (
        <div
          role="note"
          className="mb-4 rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm"
        >
          <p className="font-medium text-destructive">Bài bị trả lại, cần sửa:</p>
          <p>{detail.latestVersion.returnReason}</p>
        </div>
      ) : null}
      <ol className="mb-6 flex flex-wrap gap-2" aria-label="Các bước">
        {STEPS.map((label, i) => (
          <li key={label}>
            <button
              type="button"
              onClick={() => goTo(i)}
              aria-current={i === step ? 'step' : undefined}
              className={cn(
                'cursor-pointer rounded-full border px-3 py-1.5 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring',
                i === step
                  ? 'border-primary bg-primary text-primary-foreground'
                  : 'border-border hover:bg-accent',
              )}
            >
              {i + 1}. {label}
            </button>
          </li>
        ))}
      </ol>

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
          <StagesStep
            draft={draft}
            vehicleId={vehicleId}
            scenarios={stageScenarios}
            presets={presets}
            scoring={scoringSettings}
            errors={errors}
            readOnly={readOnly}
            onStagesChange={(stages) => {
              change({ stages });
              setErrors({}); // lỗi cũ (vd. MSG-71) hết hiệu lực khi người dùng sửa giai đoạn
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

      <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
        <Button variant="outline" onClick={() => goTo(step - 1)} disabled={step === 0}>
          <ArrowLeft aria-hidden /> Quay lại
        </Button>
        <div className="flex flex-wrap gap-2">
          {readOnly ? null : (
            <Button
              variant="outline"
              onClick={() => void onSave()}
              disabled={busy || (!dirty && Boolean(id))}
            >
              {busy ? <LoaderCircle className="animate-spin" aria-hidden /> : <Save aria-hidden />} Lưu nháp
            </Button>
          )}
          {isLast ? (
            readOnly ? null : (
              <Button onClick={() => void onSubmit()} disabled={busy}>
                <Send aria-hidden /> Nộp duyệt
              </Button>
            )
          ) : (
            <Button onClick={() => goTo(step + 1)}>
              Tiếp tục <ArrowRight aria-hidden />
            </Button>
          )}
        </div>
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
