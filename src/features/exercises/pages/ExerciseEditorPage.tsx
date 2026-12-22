import {
  ArrowLeft,
  ClipboardCheck,
  Columns3,
  Copy,
  LoaderCircle,
  Play,
  Rows3,
  Save,
  Send,
  X,
} from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useBlocker, useNavigate, useParams, type Blocker } from 'react-router';
import { toast } from 'sonner';

import { toApiError } from '@/api/client';
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { useCurrentUser } from '@/features/auth';
import {
  buildReferenceTree,
  ReferencePanel,
  referencesKeys,
  useVersionReferences,
  type StageInfo,
} from '@/features/manuals';
import { useScoreRules, useWeatherPresets, type ScoringSettings } from '@/features/simulation-settings';
import { useVehicles } from '@/features/vehicles';
import { ConfirmDialog } from '@/shared/components/ConfirmDialog';
import { LessonPreview } from '@/shared/components/LessonPreview';
import { MessageDialog } from '@/shared/components/MessageDialog';
import { StateBox } from '@/shared/components/StateBox';
import { describeApiError, fieldErrors } from '@/shared/utils/apiErrors';
import { cn } from '@/shared/utils/cn';
import { formatDateTime } from '@/shared/utils/format';
import { ROUTES, siteHref } from '@/shared/constants/routes';

import {
  useCreateExercise,
  useDuplicateExercise,
  useExercise,
  useSaveDraft,
  useSubmitVersion,
  useVersion,
  validateVersion,
} from '../api/exercisesApi';
import {
  ContinuityChip,
  IssuesChip,
  NumberStat,
  TimeOfDayStat,
  type Issue,
} from '../components/EditorHeader';
import { checkContinuity } from '../utils/continuity';
import { InfoStep } from '../components/InfoStep';
import { ReviewActions } from '../components/ReviewActions';
import { VersionHistory } from '../components/VersionHistory';
import { StageCanvas, type StageFocus } from '../components/StageCanvas';
import { useStageScenarios } from '../hooks/useStageScenarios';
import {
  STATUS_LABELS,
  type ExerciseDetail,
  type ExerciseValidationResult,
  type ExerciseVersion,
  type ExerciseVersionInput,
} from '../types';
import type { Orientation } from '@/shared/utils/stageLayout';
import { scenarioDisplayCode } from '@/shared/utils/scenarioCode';
import {
  emptyDraft,
  estimatedTotal,
  exerciseSpeedCap,
  locateField,
  normalizeRules,
  targetLabel,
  validateEnvironment,
  validateInfo,
  validateRules,
  validateStages,
  type Draft,
  type EnvField,
  type Errors,
  type FieldTarget,
} from '../utils/draft';

/** Đường dẫn mở AGVS Launcher (Launcher đăng ký khi cài, plugin deep-link). */
const LAUNCHER_SCHEME = 'agvs-launcher://';

/**
 * Bố cục A (Duy 24/11): môi trường sửa ở hàng số liệu trên đầu, quy tắc và điều kiện hoàn thành ở bảng chỉnh của từng giai
 * đoạn, chip vấn đề thay bước Xem lại.
 */
const STEPS = ['Thông tin', 'Sơ đồ giai đoạn'] as const;

/** Đổi tên field dạng Backend (`stages[0].rules[1].penalty`) sang khoá lỗi của form (`stages.0.rules.1.penalty`). */
function normalizeErrorField(path: string): string {
  return path.replace(/\[(\d+)\]/g, '.$1');
}

/** Khoá lỗi thuộc các trường vừa sửa trong `patch` (để xoá lỗi máy chủ cũ ngay khi người dùng chỉnh lại). */
function matchesDraftPatch(field: string, patchKeys: readonly string[]): boolean {
  return patchKeys.includes(field) || (patchKeys.includes('stages') && field.startsWith('stages.'));
}

/** Chuyển danh sách vấn đề của `validateVersion` thành map lỗi theo từng trường. */
function problemErrors(result: ExerciseValidationResult): Errors {
  const fe: Errors = {};
  for (const pr of result.problems) fe[normalizeErrorField(pr.field)] ??= pr.message;
  return fe;
}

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

/** W-08 Compose Exercise (SRS 3.6.2, WF-01): tab Thông tin + sơ đồ giai đoạn. Chờ nạp xong dữ liệu rồi mới dựng form để khỏi đồng bộ state bằng effect. */
const EDITOR_PATH = new RegExp(`^${ROUTES.exercises}/(new|[^/]+/edit)$`);

/** Hỏi lưu khi rời trình soạn bài còn thay đổi chưa lưu: Lưu nháp rồi thoát · Thoát không lưu · Ở lại. */
function LeaveDialog({
  blocker,
  isNew,
  saving,
  onSave,
}: {
  blocker: Blocker;
  isNew: boolean;
  saving: boolean;
  onSave: () => Promise<ExerciseVersion | null>;
}) {
  const open = blocker.state === 'blocked';

  async function saveAndLeave() {
    const saved = await onSave();
    if (blocker.state !== 'blocked') return;
    if (saved) {
      toast.success('Đã lưu bản nháp.'); // MSG-09
      blocker.proceed();
    } else blocker.reset(); // lỗi đã báo ở ô / thông báo, ở lại để sửa
  }

  return (
    <AlertDialog open={open} onOpenChange={(next) => !next && !saving && blocker.reset?.()}>
      {/* ba nút trên một hàng: rộng hơn hộp xác nhận thường */}
      <AlertDialogContent className="max-w-xl">
        <AlertDialogHeader>
          <AlertDialogTitle>Lưu thay đổi trước khi thoát?</AlertDialogTitle>
          <AlertDialogDescription>
            {isNew
              ? 'Bài tập mới chưa được lưu. Thoát không lưu thì mọi nội dung vừa soạn sẽ mất.'
              : 'Bài có thay đổi chưa lưu. Thoát không lưu thì các thay đổi này sẽ mất.'}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter className="gap-2">
          <Button
            variant="ghost"
            className="rounded-full"
            disabled={saving}
            onClick={() => blocker.reset?.()}
          >
            Ở lại
          </Button>
          <Button
            variant="outline"
            className="rounded-full text-destructive hover:text-destructive"
            disabled={saving}
            onClick={() => blocker.proceed?.()}
          >
            Thoát không lưu
          </Button>
          <Button className="rounded-full" disabled={saving} onClick={() => void saveAndLeave()}>
            {saving ? <LoaderCircle className="animate-spin" aria-hidden /> : <Save aria-hidden />} Lưu nháp
            rồi thoát
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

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

/**
 * W-09 / P-10 xem xét bài chờ duyệt (Duy 27/11): cùng bố cục xem bài tập — hàng số liệu, tab Thông tin + Sơ đồ giai đoạn, Xem trước,
 * Tham chiếu giáo trình — ở chế độ chỉ xem, đúng phiên bản đang chờ duyệt; nút Duyệt / Trả lại và thay đổi so với bản trước trên đầu.
 */
export function ExerciseReviewPage() {
  const { versionId } = useParams();
  const version = useVersion(versionId);
  const existing = useExercise(version.data?.exerciseId);
  const scoring = useScoreRules();
  const vehicles = useVehicles();
  const presets = useWeatherPresets();

  const error = version.error ?? existing.error ?? scoring.error ?? vehicles.error ?? presets.error;
  if (error) return <StateBox tone="error">{describeApiError(error)}</StateBox>;
  if (!version.data || !existing.data || !scoring.data || !vehicles.data || !presets.data) {
    return (
      <StateBox>
        <LoaderCircle className="size-5 animate-spin" aria-hidden /> Đang tải bài chờ duyệt…
      </StateBox>
    );
  }
  const vehicleId = vehicles.data.find((v) => v.code === existing.data.vehicleCode)?.id ?? '';
  return (
    <EditorForm
      key={version.data.id}
      id={version.data.exerciseId}
      onCreated={() => undefined}
      detail={existing.data}
      scoring={scoring.data}
      review={version.data}
      initial={{
        draft: toInput(version.data),
        vehicleId,
        versionId: version.data.id,
        status: version.data.status,
      }}
    />
  );
}

/**
 * Duy 10/12: xem một phiên bản cũ của bài (mở từ Các phiên bản ở W-08) — cùng bố cục màn soạn bài, chỉ xem.
 * /portal/exercises/:id/versions/:versionId; bản mới nhất mở ở /:id/edit.
 */
export function ExerciseVersionPage() {
  const { versionId } = useParams();
  const version = useVersion(versionId);
  const existing = useExercise(version.data?.exerciseId);
  const scoring = useScoreRules();
  const vehicles = useVehicles();
  const presets = useWeatherPresets();

  const error = version.error ?? existing.error ?? scoring.error ?? vehicles.error ?? presets.error;
  if (error) return <StateBox tone="error">{describeApiError(error)}</StateBox>;
  if (!version.data || !existing.data || !scoring.data || !vehicles.data || !presets.data) {
    return (
      <StateBox>
        <LoaderCircle className="size-5 animate-spin" aria-hidden /> Đang tải phiên bản…
      </StateBox>
    );
  }
  const vehicleId = vehicles.data.find((v) => v.code === existing.data.vehicleCode)?.id ?? '';
  return (
    <EditorForm
      key={version.data.id}
      id={version.data.exerciseId}
      onCreated={() => undefined}
      detail={existing.data}
      scoring={scoring.data}
      viewing={version.data}
      initial={{
        draft: toInput(version.data),
        vehicleId,
        versionId: version.data.id,
        status: version.data.status,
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
  /** Đang xem xét phiên bản chờ duyệt (W-09): chỉ xem, nút Duyệt / Trả lại thay Lưu / Nộp. */
  review?: ExerciseVersion;
  /** Đang xem một phiên bản cũ (Các phiên bản): chỉ xem, có nút về bản mới nhất. */
  viewing?: ExerciseVersion;
}

function EditorForm({
  id,
  detail,
  scoring: scoringSettings,
  onCreated,
  initial,
  review,
  viewing,
}: EditorFormProps) {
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
  // Các ô đã lộ lỗi Portal (sau Nộp duyệt / Chạy thử / Lưu nháp lỗi / bấm vấn đề) và lỗi riêng từ máy chủ.
  // Lỗi hiển thị luôn đối chiếu liveErrors nên sửa hợp lệ là hết báo đỏ ngay (khớp chip "Đủ điều kiện nộp").
  const [revealedErrors, setRevealedErrors] = useState<ReadonlySet<string>>(() => new Set());
  const [serverErrors, setServerErrors] = useState<Errors>({});
  const [validation, setValidation] = useState<ExerciseValidationResult | null>(null);
  const [message, setMessage] = useState<{ title: string; description: string } | null>(null);
  const [confirmSubmit, setConfirmSubmit] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [orientation, setOrientation] = useState<Orientation>('h');
  const [issuesOpen, setIssuesOpen] = useState(false);
  const [stageFocus, setStageFocus] = useState<StageFocus | null>(null);
  const [envOpen, setEnvOpen] = useState<{ field: EnvField; n: number } | null>(null);
  const [refsOpen, setRefsOpen] = useState(false);
  const queryClient = useQueryClient();

  const presets = useMemo(() => presetsQuery.data ?? [], [presetsQuery.data]);

  const stageScenarios = useStageScenarios(draft.stages);
  const vehicle = vehicles.data?.find((v) => v.id === vehicleId);
  // mã kịch bản từng giai đoạn cho hoạt cảnh xem trước cả bài (chiếu lần lượt như S-10 của Unity)
  // liền mạch giữa các giai đoạn (GĐ3): tính lại ngay khi đổi giai đoạn / cách làm, chỉ cảnh báo
  const continuity = useMemo(
    () => checkContinuity(draft.stages, stageScenarios),
    [draft.stages, stageScenarios],
  );
  // nhánh của từng giai đoạn cho hoạt cảnh (GĐ6): nhánh tác giả chọn, để trống thì nhánh hệ thống gợi ý cho cả chuỗi
  const preview = useMemo(() => {
    const suggested = new Map<number, string | null>();
    for (const c of continuity) {
      suggested.set(c.fromStage, c.fromBranch ?? null);
      suggested.set(c.toStage, c.toBranch ?? null);
    }
    const stages = draft.stages.filter((s) => !!stageScenarios.get(s.scenarioId)?.code);
    return {
      codes: stages.map((s) => stageScenarios.get(s.scenarioId)!.code),
      branches: stages.map((s) => s.branch || suggested.get(s.stageNumber) || null),
    };
  }, [draft.stages, stageScenarios, continuity]);
  const previewCodes = preview.codes;
  // cây tham chiếu giáo trình: giai đoạn + bước bắt buộc theo bài đang soạn, mục trích theo bản đã lưu
  const refStages = useMemo<StageInfo[]>(
    () =>
      draft.stages.map((s) => {
        const scenario = stageScenarios.get(s.scenarioId);
        const required = new Set(s.requiredStepOrders);
        return {
          number: s.stageNumber,
          scenarioCode: scenario?.code,
          scenarioName: scenario?.name,
          steps: (scenario?.steps ?? [])
            .filter((st) => required.has(st.order))
            .map((st) => ({ order: st.order, instruction: st.instruction })),
          rules: s.rules.flatMap((r) => (r.mistakeType ? [r.mistakeType] : [])),
        };
      }),
    [draft.stages, stageScenarios],
  );
  const references = useVersionReferences(versionId);
  const referenceCount = useMemo(
    () => (references.data ? buildReferenceTree(references.data, refStages).total : undefined),
    [references.data, refStages],
  );
  const closeRefs = useCallback(() => setRefsOpen(false), []);
  // tab Thông tin có giai đoạn: Xem trước bài là cột phải ngang hàng số liệu
  const showAside = step === 0 && previewCodes.length > 0;
  const speedCap = useMemo(() => exerciseSpeedCap(stageScenarios.values()), [stageScenarios]);
  const readOnly =
    Boolean(review) ||
    Boolean(viewing) ||
    status === 'PENDING' ||
    Boolean(detail?.isPredefined) ||
    // Duy 06/12: chỉ người tạo bài sửa được — Training Manager cũng chỉ xem bài của người khác
    (detail != null && detail.ownerUsername !== user.username);

  const change = (patch: Partial<Draft>) => {
    setDraft((d) => ({ ...d, ...patch }));
    setDirty(true);
    const patchKeys = Object.keys(patch);
    if (patchKeys.length === 0) return;
    // xoá lỗi máy chủ / kiểm tra cũ của đúng trường vừa sửa (lỗi Portal tự cập nhật theo liveErrors)
    setServerErrors((prev) => {
      if (Object.keys(prev).length === 0) return prev;
      const next: Errors = {};
      let removed = false;
      for (const [k, v] of Object.entries(prev)) {
        if (matchesDraftPatch(k, patchKeys)) removed = true;
        else next[k] = v;
      }
      return removed ? next : prev;
    });
    setValidation((prev) => {
      if (!prev || prev.valid) return prev;
      const remaining = prev.problems.filter(
        (p) => !matchesDraftPatch(normalizeErrorField(p.field), patchKeys),
      );
      if (remaining.length === prev.problems.length) return prev;
      return remaining.length === 0 ? null : { ...prev, problems: remaining };
    });
  };

  // contract.40 (Duy 07/12): mỗi giai đoạn có thời gian ước tính của kịch bản; thời gian cả bài không nhỏ hơn tổng
  const estimated = useMemo(
    () => estimatedTotal(draft.stages, stageScenarios),
    [draft.stages, stageScenarios],
  );
  // thêm / đổi giai đoạn làm tổng vượt thời gian cả bài thì nâng theo; chỉ khi đang soạn (mở bài cũ thiếu giờ thì chỉ báo lỗi)
  const lastEstimated = useRef(estimated);
  useEffect(() => {
    const grew = estimated > lastEstimated.current;
    lastEstimated.current = estimated;
    if (grew && dirty && !readOnly && draft.timeLimitMin < estimated)
      setDraft((d) => ({ ...d, timeLimitMin: estimated }));
  }, [estimated, dirty, readOnly, draft.timeLimitMin]);

  // mọi lỗi Portal tính lại theo bài đang soạn; lỗi đỏ ở từng ô chỉ hiện sau lần Nộp duyệt hoặc khi bấm một vấn đề
  const liveErrors = useMemo<Errors>(
    () => ({
      ...validateInfo(draft, vehicleId),
      ...validateStages(draft, vehicle?.code ?? ''),
      ...validateEnvironment(draft, scoringSettings, speedCap, estimated),
      ...validateRules(draft, scoringSettings),
    }),
    [draft, vehicleId, vehicle?.code, scoringSettings, speedCap, estimated],
  );
  // lỗi hiện ở từng ô: chỉ giữ các ô đã lộ lỗi mà hiện tại vẫn sai trong liveErrors + lỗi riêng từ máy chủ
  const errors = useMemo<Errors>(() => {
    const next: Errors = {};
    for (const field of revealedErrors) {
      const msg = liveErrors[field];
      if (msg) next[field] = msg;
    }
    return { ...next, ...serverErrors };
  }, [revealedErrors, serverErrors, liveErrors]);
  const clearErrors = () => {
    setRevealedErrors(new Set());
    setServerErrors({});
  };
  const gaps = useMemo(() => continuity.filter((c) => !c.matches), [continuity]);
  const openStage = (stageNumber: number) => {
    const index = draft.stages.findIndex((s) => s.stageNumber === stageNumber);
    if (index < 0) return;
    setStep(1);
    setStageFocus((f) => ({ stage: index, section: 'start', n: (f?.n ?? 0) + 1 }));
  };
  const issues = useMemo<Issue[]>(() => {
    const numbers = draft.stages.map((x) => x.stageNumber);
    const list: Issue[] = Object.entries(liveErrors).map(([field, message]) => {
      const target = locateField(field);
      return { message, target, where: targetLabel(target, numbers) };
    });
    // vấn đề Backend báo khi kiểm tra (MSG-49), bỏ dòng trùng với lỗi Portal đã có
    const seen = new Set(list.map((x) => x.message));
    for (const pr of validation && !validation.valid ? validation.problems : []) {
      if (seen.has(pr.message)) continue;
      const target = locateField(pr.field);
      list.push({ message: pr.message, target, where: targetLabel(target, numbers) });
    }
    return list;
  }, [liveErrors, validation, draft.stages]);

  /** Tới đúng chỗ sửa: tab Thông tin, ô số liệu trên đầu, hoặc bảng chỉnh của giai đoạn. */
  function goToTarget(target: FieldTarget, explicitErrors?: Errors) {
    if (explicitErrors) {
      setServerErrors(explicitErrors);
      setRevealedErrors((prev) => new Set([...prev, ...Object.keys(explicitErrors)]));
    } else {
      setRevealedErrors(new Set(Object.keys(liveErrors)));
    }
    if (target.kind === 'info') setStep(0);
    else if (target.kind === 'env') setEnvOpen((o) => ({ field: target.field, n: (o?.n ?? 0) + 1 }));
    else {
      setStep(1);
      if (target.kind === 'stage')
        setStageFocus((f) => ({
          stage: target.stage,
          section: target.section,
          anchor: target.anchor,
          n: (f?.n ?? 0) + 1,
        }));
    }
  }

  /** Lưu nháp; trả version đã lưu hoặc null nếu lỗi (đã báo). */
  async function save(leaving = false): Promise<ExerciseVersion | null> {
    const infoErrors = validateInfo(draft, vehicleId);
    if (infoErrors['name'] || infoErrors['vehicleId']) {
      setRevealedErrors((prev) => new Set([...prev, ...Object.keys(infoErrors)]));
      setStep(0);
      return null;
    }
    setValidation(null);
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
        // đang rời trang (hộp hỏi lưu khi thoát) thì không chuyển sang trang sửa của bài vừa tạo
        if (!leaving) void navigate(`${ROUTES.exercises}/${detail.id}/edit`, { replace: true });
      }
      setDraft(toInput(saved));
      setVersionId(saved.id);
      // nháp lưu đè cùng phiên bản: tham chiếu giáo trình phải tải lại
      void queryClient.invalidateQueries({ queryKey: referencesKeys.version(saved.id) });
      setStatus(saved.status);
      setDirty(false);
      clearErrors();
      return saved;
    } catch (error) {
      const api = toApiError(error);
      if (api?.code === 'DUPLICATE') {
        setServerErrors({ name: 'Đã có bài tập trùng tên. Chọn tên khác.' }); // MSG-08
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
        setServerErrors({ stages: 'Mọi giai đoạn phải dùng kịch bản của cùng một xe.' }); // MSG-71
        setStep(1);
      } else {
        const fe = fieldErrors(error);
        const first = Object.keys(fe)[0];
        if (first) goToTarget(locateField(first), fe);
        toast.error(describeApiError(error));
      }
      return null;
    }
  }

  // Duy 28/11: còn thay đổi chưa lưu mà rời trình soạn bài (nút đóng, menu, nút Back) thì hỏi có lưu không.
  // Đổi /new sang /:id/edit sau lần lưu đầu là cùng trang, không hỏi.
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      dirty &&
      !readOnly &&
      currentLocation.pathname !== nextLocation.pathname &&
      !EDITOR_PATH.test(nextLocation.pathname),
  );
  // tải lại / đóng tab: hộp hỏi của trình duyệt
  useEffect(() => {
    if (!dirty || readOnly) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty, readOnly]);

  async function onSave() {
    const saved = await save();
    if (saved) toast.success('Đã lưu bản nháp.'); // MSG-09
  }

  async function onSubmit() {
    if (Object.keys(liveErrors).length > 0) {
      setRevealedErrors(new Set(Object.keys(liveErrors)));
      setIssuesOpen(true);
      return;
    }
    const saved = await save();
    if (!saved) return;
    const result = await validateVersion(saved.id);
    setValidation(result);
    if (!result.valid) {
      setServerErrors(problemErrors(result));
      setIssuesOpen(true);
      return; // MSG-49: danh sách thiếu hiện ở chip vấn đề
    }
    setConfirmSubmit(true);
  }

  /**
   * Chạy thử (BR-30): lưu bản nháp nếu còn thay đổi, rồi mở AGVS Launcher bằng đường dẫn agvs-launcher:// — Launcher đã cài
   * tự lên trước; trong mô phỏng bài nằm ở mục Chạy thử. Trình duyệt không cho biết đường dẫn có mở được app hay không,
   * nên luôn kèm lời nhắc tải Launcher.
   */
  async function onTestRun() {
    // bài chưa đủ điều kiện (cùng kiểm tra khi Nộp duyệt) thì mô phỏng không cho chạy thử — báo ở đây luôn (Duy 28/11)
    if (Object.keys(liveErrors).length > 0) {
      setRevealedErrors(new Set(Object.keys(liveErrors)));
      setIssuesOpen(true);
      toast.warning('Bài còn thiếu nội dung nên chưa chạy thử được.', {
        description: 'Sửa các vấn đề trong danh sách rồi chạy thử lại.',
      });
      return;
    }
    let target = versionId;
    if (!id || dirty) {
      const saved = await save();
      if (!saved) return;
      target = saved.id;
    }
    // máy chủ kiểm lại đủ điều kiện (như Nộp duyệt) — mô phỏng chỉ chạy thử bản đủ điều kiện (QA 03/12)
    if (target) {
      const result = await validateVersion(target);
      setValidation(result);
      if (!result.valid) {
        setServerErrors(problemErrors(result));
        setIssuesOpen(true);
        toast.warning('Bài còn thiếu nội dung nên chưa chạy thử được.', {
          description: 'Sửa các vấn đề trong danh sách rồi chạy thử lại.',
        });
        return;
      }
    }
    openLauncherTestRun(target ?? '', user.id, 'Vào mô phỏng ▸ Bài Soạn để mở bài này.');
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

  // phiên bản đang hiện trên màn: bản chờ duyệt, bản cũ đang xem, hoặc bản mới nhất
  const shown = review ?? viewing ?? detail?.latestVersion;
  // Duy 20/12: mở lại trang duyệt sau khi đã duyệt / trả lại (Back, tải lại) thì không còn nút Duyệt / Trả lại
  const reviewDone = review !== undefined && review.status !== 'PENDING';
  const reviewOutcome = reviewDone
    ? `v${review.versionNumber} ${review.status === 'RETURNED' ? 'đã bị trả lại' : `đã xử lý · ${STATUS_LABELS[review.status]}`}${review.reviewedBy ? ` bởi ${review.reviewedBy}` : ''}${review.reviewedAt ? ` lúc ${formatDateTime(review.reviewedAt)}` : ''}.`
    : null;
  const authorName = shown?.authorName;
  const duplicate = useDuplicateExercise();
  // Duy 06/12: xem bài của người khác thì thay Nộp duyệt bằng Nhân bản (bản sao là bài nháp của mình)
  const canDuplicate = Boolean(detail?.currentApprovedVersionId); // Backend chỉ nhân bản bản đã duyệt
  async function onDuplicate() {
    if (!detail) return;
    try {
      const copy = await duplicate.mutateAsync({ id: detail.id, name: `${detail.name} (bản sao)` });
      toast.success(`Đã nhân bản thành ${copy.code}.`);
      void navigate(`${ROUTES.exercises}/${copy.id}/edit`);
    } catch (error) {
      toast.error(
        toApiError(error)?.code === 'DUPLICATE' ? 'Đã có bài tập tên này.' : describeApiError(error),
      );
    }
  }
  // Duy 06/12: bài mình soạn phải chờ Training Manager khác duyệt
  const ownReview = Boolean(
    review && detail && detail.ownerUsername.toLowerCase() === user.username.toLowerCase(),
  );
  // Hoàng 07/12: Training Manager mở bài chờ duyệt của người khác từ tab Bài tập thì có lối sang trang duyệt (trước chỉ "chỉ xem được")
  const canReviewHere = Boolean(
    !review &&
    !viewing &&
    status === 'PENDING' &&
    versionId &&
    user.role === 'TRAINING_MANAGER' &&
    detail &&
    detail.ownerUsername.toLowerCase() !== user.username.toLowerCase(),
  );
  const busy = create.isPending || saveDraft.isPending || submit.isPending;
  const editsNewVersion = id && status && status !== 'DRAFT' && !readOnly;
  const time = scoringSettings.timeLimitMin;
  const pass = scoringSettings.passThreshold;
  const envSignal = (f: EnvField) => (envOpen?.field === f ? envOpen.n : undefined);

  return (
    <>
      <div className="mb-5 grid gap-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex min-w-0 items-center gap-4">
            <button
              type="button"
              onClick={() => void navigate(review ? ROUTES.reviews : ROUTES.exercises)}
              aria-label={review ? 'Đóng, về hàng chờ duyệt' : 'Đóng, về danh sách bài tập'}
              title={review ? 'Về hàng chờ duyệt' : 'Về danh sách bài tập'}
              className="grid size-12 flex-none cursor-pointer place-items-center rounded-full bg-card shadow-sm outline-none hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring"
            >
              <X className="size-5" aria-hidden />
            </button>
            <div className="min-w-0">
              <p className="text-xs text-muted-foreground">
                {detail?.code ? (
                  <span className="font-mono">{scenarioDisplayCode(detail.code)} · </span>
                ) : null}
                {/* Duy 10/12: ghi phiên bản đang xem, mở danh sách mọi phiên bản */}
                {shown && id ? <span>v{shown.versionNumber} · </span> : null}
                {status ? STATUS_LABELS[status] : 'Bài mới'}
                {id && detail ? (
                  <>
                    <span aria-hidden> · </span>
                    <VersionHistory
                      exerciseId={id}
                      viewingId={shown?.id}
                      latestId={detail.latestVersion?.id}
                      currentApprovedId={detail.currentApprovedVersionId}
                    />
                  </>
                ) : null}
              </p>
              <h1 className="truncate text-2xl font-semibold tracking-tight sm:text-3xl">
                {draft.name || (id ? 'Bài tập' : 'Soạn bài tập mới')}
              </h1>
              {/* contract.39 (Duy 06/12): tên người tạo bài dưới tên bài */}
              {authorName ? (
                <p className="mt-1 truncate text-sm text-muted-foreground">Người tạo: {authorName}</p>
              ) : null}
            </div>
          </div>
          {viewing ? (
            <div className="flex flex-wrap items-center justify-end gap-2">
              <ContinuityChip gaps={gaps} onPick={openStage} />
              <Button
                variant="outline"
                className="rounded-full"
                onClick={() => void navigate(`${ROUTES.exercises}/${viewing.exerciseId}/edit`)}
              >
                <ArrowLeft aria-hidden /> Về bản mới nhất
              </Button>
            </div>
          ) : review ? (
            <div className="grid justify-items-end gap-2">
              <div className="flex flex-wrap items-center justify-end gap-2">
                <ContinuityChip gaps={gaps} onPick={openStage} />
                {reviewDone ? (
                  <span className="text-sm text-muted-foreground">Không còn chờ duyệt</span>
                ) : ownReview ? (
                  <span className="text-sm text-muted-foreground">
                    Bài của bạn — cần Training Manager khác duyệt
                  </span>
                ) : (
                  <ReviewActions version={review} onDone={() => void navigate(ROUTES.reviews)} />
                )}
              </div>
              {/* Duy 04/12: Training Manager chạy thử bài chờ duyệt trước khi quyết định (mô phỏng ▸ Bài chờ duyệt) */}
              {reviewDone ? null : (
                <TestRunButton
                  onClick={() =>
                    openLauncherTestRun(review.id, user.id, 'Vào mô phỏng ▸ Bài chờ duyệt để mở bài này.')
                  }
                  title="Mở AGVS Launcher để chạy thử bài đang chờ duyệt trong mô phỏng. Lượt chạy thử được chấm nhưng không tính kết quả học viên."
                />
              )}
            </div>
          ) : readOnly ? (
            <div className="flex flex-wrap items-center justify-end gap-2">
              <ContinuityChip gaps={gaps} onPick={openStage} />
              {canReviewHere ? (
                <Button
                  className="rounded-full"
                  onClick={() => void navigate(`${ROUTES.reviews}/${versionId}`)}
                  title="Mở trang duyệt để Duyệt hoặc Trả lại phiên bản đang chờ duyệt"
                >
                  <ClipboardCheck aria-hidden /> Duyệt bài này
                </Button>
              ) : null}
              {canDuplicate ? (
                <Button
                  className="rounded-full"
                  onClick={() => void onDuplicate()}
                  disabled={duplicate.isPending}
                >
                  <Copy aria-hidden /> Nhân bản
                </Button>
              ) : null}
            </div>
          ) : (
            <div className="grid justify-items-end gap-2">
              <div className="flex flex-wrap items-center justify-end gap-2">
                <ContinuityChip gaps={gaps} onPick={openStage} />
                <IssuesChip
                  issues={issues}
                  open={issuesOpen}
                  onOpenChange={setIssuesOpen}
                  onPick={(issue) => goToTarget(issue.target)}
                />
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
              <TestRunButton onClick={() => void onTestRun()} disabled={busy} />
            </div>
          )}
        </div>
      </div>

      {/* tab Thông tin: Xem trước bài nằm cột phải, ngang hàng số liệu (Xe, Giai đoạn…) tới hết nội dung */}
      <div
        className={cn(
          'min-w-0',
          showAside && 'grid items-start gap-8 xl:grid-cols-[minmax(0,1fr)_minmax(20rem,30rem)]',
        )}
      >
        <div className="grid min-w-0 gap-5">
          {/* một hàng: thiếu chỗ thì chữ và khoảng cách thu theo bề rộng (cqi); màn rất hẹp thì cuộn ngang trong hàng */}
          <div className="flex items-start">
            <div className="@container min-w-0 flex-1 overflow-x-auto">
              <div
                className="flex flex-nowrap"
                style={{
                  columnGap: 'clamp(0.5rem, 3cqi, 2.5rem)',
                  ['--stat-size' as string]: 'clamp(0.8rem, 2.6cqi, 1.25rem)',
                  ['--stat-label' as string]: 'clamp(0.625rem, 1.7cqi, 0.75rem)',
                }}
              >
                <div className="grid gap-0.5">
                  <span className="text-[length:var(--stat-label,0.75rem)] whitespace-nowrap text-muted-foreground">
                    Xe
                  </span>
                  <span className="flex h-9 items-center whitespace-nowrap text-[length:var(--stat-size,1.25rem)]">
                    {vehicle?.code ?? '—'}
                  </span>
                </div>
                <div className="grid gap-0.5">
                  <span className="text-[length:var(--stat-label,0.75rem)] whitespace-nowrap text-muted-foreground">
                    Giai đoạn
                  </span>
                  <span className="flex h-9 items-center whitespace-nowrap text-[length:var(--stat-size,1.25rem)]">
                    {draft.stages.length}
                  </span>
                </div>
                <NumberStat
                  label="Thời gian cả bài"
                  unit="phút"
                  value={draft.timeLimitMin}
                  hint={`Từ ${Math.max(time.min, estimated)} đến ${time.max} phút — không nhỏ hơn tổng ước tính các giai đoạn.`}
                  note={estimated > 0 ? `Ước tính ${estimated} phút` : undefined}
                  error={errors['timeLimitMin']}
                  readOnly={readOnly}
                  openSignal={envSignal('timeLimitMin')}
                  onChange={(v) => change({ timeLimitMin: v })}
                />
                <NumberStat
                  label="Ngưỡng đạt"
                  unit="điểm"
                  value={draft.passThreshold}
                  hint={`Từ ${pass.min} đến ${pass.max} điểm.`}
                  error={errors['passThreshold']}
                  readOnly={readOnly}
                  openSignal={envSignal('passThreshold')}
                  onChange={(v) => change({ passThreshold: v })}
                />
                <NumberStat
                  label="Tốc độ tối đa"
                  unit="km/h"
                  value={draft.speedLimitKmh}
                  hint={`Tối đa ${speedCap} km/h theo mục tiêu và vùng tốc độ của các kịch bản đã chọn.`}
                  error={errors['speedLimitKmh']}
                  readOnly={readOnly}
                  openSignal={envSignal('speedLimitKmh')}
                  onChange={(v) => change({ speedLimitKmh: v })}
                />
                <TimeOfDayStat
                  value={draft.timeOfDay}
                  readOnly={readOnly}
                  onChange={(timeOfDay) => change({ timeOfDay })}
                />
              </div>
            </div>
          </div>

          {reviewOutcome ? (
            <p className="text-sm text-muted-foreground">
              {reviewOutcome} Phiên bản này không còn chờ duyệt, chỉ xem.
            </p>
          ) : review ? (
            <p className="text-sm text-muted-foreground">
              Đang xem xét v{review.versionNumber} của {review.authorUsername ?? '—'}
              {review.submittedAt ? `, nộp lúc ${formatDateTime(review.submittedAt)}` : ''}. Xem thông tin, sơ
              đồ giai đoạn (bấm từng giai đoạn để xem quy tắc chấm) và tham chiếu giáo trình trước khi quyết
              định.
            </p>
          ) : viewing ? (
            <p className="text-sm text-muted-foreground">
              Đang xem v{viewing.versionNumber} ({STATUS_LABELS[viewing.status]}), chỉ xem.
              {detail?.latestVersion ? ` Bản mới nhất là v${detail.latestVersion.versionNumber}.` : ''}
            </p>
          ) : readOnly || editsNewVersion ? (
            <p className="text-sm text-muted-foreground">
              {canReviewHere
                ? 'Bài đang chờ duyệt. Bấm Duyệt bài này để mở trang duyệt (Duyệt / Trả lại).'
                : readOnly
                  ? 'Bài này chỉ xem được: đang chờ duyệt, là bài định sẵn hoặc của người khác.'
                  : 'Bài đã duyệt: lưu sẽ tạo phiên bản nháp mới, bài đang giao vẫn dùng phiên bản cũ.'}
            </p>
          ) : null}

          {status === 'RETURNED' && shown?.returnReason ? (
            <div
              role="note"
              className="rounded-2xl border border-destructive/40 bg-destructive/10 p-3 text-sm"
            >
              <p className="font-medium text-destructive">
                {viewing ? `Lý do trả lại v${viewing.versionNumber}:` : 'Bài bị trả lại, cần sửa:'}
              </p>
              <p>{shown.returnReason}</p>
            </div>
          ) : null}

          <div className="flex flex-wrap items-center justify-between gap-3">
            <ol className="flex flex-wrap gap-2" aria-label="Các bước">
              {STEPS.map((label, i) => (
                <li key={label}>
                  <button
                    type="button"
                    onClick={() => setStep(i)}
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

          <div className="min-w-0">
            {step === 0 ? (
              <div className="max-w-2xl">
                <InfoStep
                  draft={draft}
                  vehicleId={vehicleId}
                  vehicleLocked={draft.stages.length > 0}
                  errors={errors}
                  readOnly={readOnly}
                  onChange={change}
                  onVehicleChange={(v) => {
                    setVehicleId(v);
                    // đã đổi xe thì bỏ dòng báo riêng "chọn xe" (lỗi Portal tự cập nhật qua liveErrors)
                    setServerErrors(({ vehicleId: _, ...rest }) => rest);
                  }}
                  onOpenReferences={versionId ? () => setRefsOpen(true) : undefined}
                  referenceCount={referenceCount}
                />
              </div>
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
                continuity={continuity}
                onPickVehicle={() => {
                  // về tab Thông tin, ô Xe đỏ để thấy ngay chỗ cần chọn
                  setServerErrors({ vehicleId: 'Chọn xe để lọc kịch bản cho các giai đoạn.' });
                  setStep(0);
                }}
                fullscreenBar={
                  <>
                    <span className="grid min-w-0 pr-1 leading-tight">
                      <span className="max-w-64 truncate text-sm font-semibold">
                        {draft.name || 'Bài tập mới'}
                      </span>
                      <span className="text-[11px] text-muted-foreground">
                        {vehicle?.code ?? '—'} · {draft.stages.length} giai đoạn · {draft.timeLimitMin} phút ·
                        đạt từ {draft.passThreshold}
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
                }}
                focusRequest={stageFocus}
              />
            ) : null}
          </div>
        </div>
        {showAside ? (
          <section aria-label="Xem trước bài" className="grid gap-2 xl:sticky xl:top-4">
            <h2 className="text-sm font-semibold xl:sr-only">Xem trước bài</h2>
            <LessonPreview codes={previewCodes} branches={preview.branches} />
          </section>
        ) : null}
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
      <LeaveDialog blocker={blocker} isNew={!id} saving={busy} onSave={() => save(true)} />
      {refsOpen && versionId ? (
        <ReferencePanel
          versionId={versionId}
          exerciseCode={scenarioDisplayCode(detail?.code)}
          exerciseName={draft.name}
          stages={refStages}
          dirty={dirty}
          onClose={closeRefs}
        />
      ) : null}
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

/**
 * Mở AGVS Launcher bằng đường dẫn agvs-launcher:// (Launcher đã cài tự lên trước, mở mô phỏng thẳng tới bài). Trình duyệt không cho
 * biết đường dẫn có mở được app hay không, nên luôn kèm lời nhắc tải Launcher. Gửi kèm id tài khoản: Launcher đang đăng nhập tài khoản
 * khác thì hỏi đăng xuất trước khi chạy thử.
 */
function openLauncherTestRun(versionId: string, userId: string, where: string) {
  window.location.href = `${LAUNCHER_SCHEME}test-run?exercise=${encodeURIComponent(versionId)}&user=${encodeURIComponent(userId)}`;
  toast.info('Đang mở AGVS Launcher…', {
    description: `${where} Máy chưa có Launcher thì tải ở trang giới thiệu.`,
    action: {
      label: 'Tải Launcher',
      onClick: () => window.open(`${siteHref()}#tai-launcher`, '_blank', 'noopener'),
    },
    duration: 10_000,
  });
}

interface TestRunButtonProps {
  onClick: () => void;
  disabled?: boolean;
  title?: string;
}

/** Nút "Chạy thử trong mô phỏng" (soạn bài và duyệt bài). */
function TestRunButton({
  onClick,
  disabled,
  title = 'Mở AGVS Launcher để chạy thử bài này trong mô phỏng. Lượt chạy thử được chấm nhưng không tính kết quả học viên.',
}: TestRunButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={title}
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
  );
}
