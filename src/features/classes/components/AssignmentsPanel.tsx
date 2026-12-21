import { Check, Eye, Plus, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { toast } from 'sonner';

import { toApiError } from '@/api/client';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { NativeSelect } from '@/components/ui/native-select';
import { useCurrentUser } from '@/features/auth';
import {
  EXERCISE_PURPOSE_LABELS,
  EXERCISE_STATUS_LABELS,
  useAssignableExercises,
  useVersionList,
} from '@/features/exercises';
import { ConfirmDialog } from '@/shared/components/ConfirmDialog';
import { FilterPills } from '@/shared/components/FilterPills';
import { RoundCheck } from '@/shared/components/RoundCheck';
import { DataTable, type DataTableColumn } from '@/shared/components/DataTable';
import { FormField } from '@/shared/components/FormField';
import { ROUTES } from '@/shared/constants/routes';
import { describeApiError } from '@/shared/utils/apiErrors';
import { cn } from '@/shared/utils/cn';
import { formatDateTime } from '@/shared/utils/format';

import {
  useAssignExercise,
  useAssignments,
  useCancelAssignment,
  useUpdateAssignment,
} from '../api/classesApi';
import {
  ASSIGNMENT_STATUS_LABELS,
  SCORING_METHODS,
  type Assignment,
  type AssignmentOptions,
  type ScoringMethod,
} from '../types';

import { AssignmentResults } from './AssignmentResults';

/** Giá trị <input type="datetime-local"> (giờ máy) ↔ ISO UTC. */
function toLocalInput(iso?: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** W-11 + P-12: bài đã giao cho lớp. Trả về null nếu hợp lệ, ngược lại là câu báo lỗi. */
function checkDue(local: string): string | null {
  if (!local) return null;
  return new Date(local).getTime() > Date.now() ? null : 'Hạn nộp phải ở tương lai.'; // MSG-31
}

const DEFAULT_OPTIONS: AssignmentOptions = {
  maxAttempts: null,
  scoringMethod: 'BEST',
  allowLate: true,
  weight: 1,
};

/** Ô "Số lần làm" (chuỗi để gõ được) → số, null = không giới hạn; trả lỗi khi ngoài 1 – 20. */
function parseAttempts(text: string): { value: number | null; error?: string } {
  const s = text.trim();
  if (!s) return { value: null };
  const n = Number(s);
  return Number.isInteger(n) && n >= 1 && n <= 20
    ? { value: n }
    : { value: null, error: 'Số lần làm từ 1 đến 20, để trống nếu không giới hạn.' };
}

/** Tóm tắt tuỳ chọn ở bảng: "3 lần · Trung bình các lượt". */
function optionsSummary(a: Assignment): string {
  const times = a.maxAttempts ? `${a.maxAttempts} lần` : 'Không giới hạn';
  const weight = (a.weight ?? 1) > 1 ? ` · trọng số ×${a.weight}` : '';
  return `${times} · ${SCORING_METHODS[a.scoringMethod ?? 'BEST'].label}${weight}`;
}

type Dialog =
  { kind: 'assign' } | { kind: 'due'; value: Assignment } | { kind: 'cancel'; value: Assignment } | null;

/**
 * `canAssign`: chỉ người tạo lớp mới giao / đổi hạn / huỷ giao (Hoàng 03/12) — Training Manager xem được lớp của người khác
 * nhưng không giao bài vào đó. Backend cũng chặn (403 FORBIDDEN).
 */
export function AssignmentsPanel({
  classId,
  archived,
  canAssign,
}: {
  classId: string;
  archived: boolean;
  canAssign: boolean;
}) {
  const list = useAssignments(classId);
  const cancel = useCancelAssignment();
  const [dialog, setDialog] = useState<Dialog>(null);
  // bài giao đang xem kết quả (Duy 28/11: xem người giao, nhận xét, người nhận xét)
  const [openId, setOpenId] = useState<string | null>(null);
  const opened = list.data?.find((a) => a.id === openId);

  const columns: DataTableColumn<Assignment>[] = [
    {
      key: 'exercise',
      header: 'Bài tập',
      cell: (a) => (
        <div className="grid gap-0.5">
          <span className="font-medium">{a.exerciseName}</span>
          <span className="text-xs text-muted-foreground">v{a.versionNumber}</span>
        </div>
      ),
    },
    {
      key: 'by',
      header: 'Người giao',
      cell: (a) => <span className="font-mono text-xs">{a.assignedBy}</span>,
      className: 'hidden md:table-cell',
    },
    {
      key: 'due',
      header: 'Hạn nộp',
      cell: (a) => (a.dueAt ? formatDateTime(a.dueAt) : 'Không hạn'),
      className: 'hidden sm:table-cell',
    },
    {
      key: 'options',
      header: 'Số lần · Cách tính điểm',
      cell: (a) => (
        <div className="grid gap-0.5 text-sm">
          <span>{optionsSummary(a)}</span>
          {a.allowLate === false && a.dueAt ? (
            <span className="text-xs text-muted-foreground">Không nhận làm trễ</span>
          ) : null}
        </div>
      ),
      className: 'hidden lg:table-cell',
    },
    {
      key: 'done',
      header: 'Đạt / học viên',
      cell: (a) => `${a.passedCount} / ${a.traineeCount}`,
      className: 'w-32',
    },
    {
      key: 'status',
      header: 'Trạng thái',
      cell: (a) => (
        <Badge variant={a.status === 'OPEN' ? 'default' : 'secondary'}>
          {ASSIGNMENT_STATUS_LABELS[a.status]}
        </Badge>
      ),
    },
    {
      key: 'actions',
      header: <span className="sr-only">Thao tác</span>,
      className: 'text-right',
      cell: (a) => (
        <div className="flex justify-end gap-1">
          {/* Duy 28/11: xem nội dung bài đã giao (mở trang bài tập, tab Thông tin) */}
          <Button asChild variant="ghost" size="sm">
            <Link to={`${ROUTES.exercises}/${a.exerciseId}/edit`} onClick={(e) => e.stopPropagation()}>
              <Eye aria-hidden /> Xem bài
            </Link>
          </Button>
          {a.status === 'OPEN' && canAssign ? (
            <>
              <Button
                variant="ghost"
                size="sm"
                onClick={(e) => {
                  e.stopPropagation();
                  setDialog({ kind: 'due', value: a });
                }}
              >
                Hạn &amp; tuỳ chọn
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={(e) => {
                  e.stopPropagation();
                  setDialog({ kind: 'cancel', value: a });
                }}
              >
                Huỷ giao
              </Button>
            </>
          ) : null}
        </div>
      ),
    },
  ];

  return (
    <section className="grid gap-3" aria-labelledby="assign-h">
      <div className="flex items-center justify-between gap-2">
        <h2 id="assign-h" className="text-lg font-semibold">
          Bài đã giao
        </h2>
        {canAssign ? (
          <Button size="sm" onClick={() => setDialog({ kind: 'assign' })} disabled={archived}>
            {/* lớp sắp mở hoặc đã kết thúc chưa giao bài được (contract.56) */}
            <Plus aria-hidden /> Giao bài
          </Button>
        ) : (
          <span className="text-sm text-muted-foreground">Chỉ người tạo lớp mới giao bài cho lớp này.</span>
        )}
      </div>
      <DataTable
        columns={columns}
        rows={list.data}
        getRowId={(a) => a.id}
        loading={list.isPending}
        error={list.isError ? describeApiError(list.error) : null}
        emptyMessage="Lớp chưa được giao bài nào."
        onRowClick={(a) => setOpenId((cur) => (cur === a.id ? null : a.id))}
        caption="Bấm một bài để xem kết quả và nhận xét của từng học viên."
      />
      {opened ? (
        <AssignmentResults classId={classId} assignment={opened} onClose={() => setOpenId(null)} />
      ) : (
        <p className="text-sm text-muted-foreground">
          Bấm một bài để xem kết quả và nhận xét của từng học viên.
        </p>
      )}
      <Dialog
        open={dialog?.kind === 'assign' || dialog?.kind === 'due'}
        onOpenChange={(o) => !o && setDialog(null)}
      >
        {/* Duy 21/12: hộp giao bài rộng, có danh sách bài để tìm / lọc khi có nhiều bài */}
        <DialogContent
          className={
            dialog?.kind === 'assign' ? 'max-h-[calc(100dvh-2rem)] max-w-5xl overflow-y-auto' : 'max-w-lg'
          }
        >
          {dialog?.kind === 'assign' ? (
            <AssignForm classId={classId} onClose={() => setDialog(null)} />
          ) : null}
          {dialog?.kind === 'due' ? (
            <DueForm assignment={dialog.value} onClose={() => setDialog(null)} />
          ) : null}
        </DialogContent>
      </Dialog>
      <ConfirmDialog
        open={dialog?.kind === 'cancel'}
        onOpenChange={(o) => !o && setDialog(null)}
        title="Huỷ giao bài này?"
        description="Học viên sẽ không còn thấy bài giao. Các lượt đã làm vẫn được giữ."
        confirmLabel="Huỷ giao"
        destructive
        onConfirm={async () => {
          if (dialog?.kind !== 'cancel') return;
          try {
            await cancel.mutateAsync(dialog.value.id);
            toast.success('Đã huỷ bài giao.');
          } catch (err) {
            toast.error(describeApiError(err));
            throw err;
          }
        }}
      />
    </section>
  );
}

function AssignForm({ classId, onClose }: { classId: string; onClose: () => void }) {
  const { exercises: approved, isPending, error: loadError } = useAssignableExercises();
  // Duy 27/11: chỉ giao bài tập — bài học quy trình (LEARN) chạy chế độ học, kết quả không vào bài giao (Backend cũng chặn)
  const exercises = approved.filter((e) => e.purpose !== 'LEARN');
  const assign = useAssignExercise();
  const me = useCurrentUser();
  const assigned = useAssignments(classId);
  const [exerciseId, setExerciseId] = useState('');
  const [versionPick, setVersionPick] = useState('');
  const [due, setDue] = useState('');
  const [options, setOptions] = useState(DEFAULT_OPTIONS);
  const [attempts, setAttempts] = useState('');
  const [errors, setErrors] = useState<{
    exercise?: string;
    version?: string;
    due?: string;
    attempts?: string;
    form?: string;
  }>({});

  // Duy 10/12: giao được mọi phiên bản đã duyệt (READY / PUBLISHED), kể cả bản cũ hơn bản hiện hành; bản bị trả lại,
  // nháp, chờ duyệt, đã ngừng không hiện. Bài của người khác chỉ giao được bản Đã đăng (Backend chặn 403).
  const exercise = exercises.find((x) => x.id === exerciseId);
  const mine = exercise?.ownerUsername.toLowerCase() === me.username.toLowerCase();
  const versionList = useVersionList(exerciseId || undefined);
  const versions = (versionList.data ?? [])
    .filter((v) => v.status === 'PUBLISHED' || (mine && v.status === 'READY'))
    .sort((a, b) => b.versionNumber - a.versionNumber);
  const openVersionIds = new Set(
    (assigned.data ?? []).filter((a) => a.status === 'OPEN').map((a) => a.exerciseVersionId),
  );
  // mặc định bản hiện hành, chưa giao thì lấy; không thì bản đã duyệt mới nhất chưa giao
  const versionId =
    versionPick ||
    [versions.find((v) => v.id === exercise?.currentApprovedVersionId), ...versions].find(
      (v) => v && !openVersionIds.has(v.id),
    )?.id ||
    '';

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const parsed = parseAttempts(attempts);
    const next = {
      exercise: exerciseId ? undefined : 'Chọn một bài tập.',
      version: !exerciseId || versionId ? undefined : 'Chọn một phiên bản đã duyệt chưa giao cho lớp.',
      due: checkDue(due) ?? undefined,
      attempts: parsed.error,
    };
    setErrors(next);
    if (next.exercise || next.version || next.due || next.attempts) return;
    try {
      await assign.mutateAsync({
        classId,
        exerciseId,
        versionId,
        dueAt: due ? new Date(due).toISOString() : null,
        options: { ...options, maxAttempts: parsed.value },
      });
      toast.success('Đã giao bài cho lớp.');
      onClose();
    } catch (err) {
      const code = toApiError(err)?.code;
      if (code === 'CLASS_EMPTY')
        setErrors({ form: 'Lớp chưa có học viên. Thêm học viên trước khi giao bài.' });
      else if (code === 'EXERCISE_NOT_READY')
        setErrors({ version: 'Phiên bản này chưa sẵn sàng để giao (cần đã duyệt).' }); // MSG-55
      else if (code === 'DUPLICATE') setErrors({ version: 'Phiên bản này đã được giao cho lớp.' });
      else setErrors({ form: describeApiError(err) });
    }
  }

  return (
    <form onSubmit={(e) => void submit(e)} noValidate className="grid gap-4">
      <DialogHeader>
        <DialogTitle>Giao bài cho lớp</DialogTitle>
        <DialogDescription>
          Chỉ phiên bản đã duyệt (Sẵn sàng hoặc Đã đăng) giao được, kể cả bản cũ hơn. Số lần làm và cách tính
          điểm đổi được sau khi giao.
        </DialogDescription>
      </DialogHeader>
      <div className="grid gap-5 md:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <ExercisePicker
          exercises={exercises}
          loading={isPending}
          value={exerciseId}
          error={errors.exercise}
          onChange={(id) => {
            setExerciseId(id);
            setVersionPick('');
          }}
        />
        <div className="grid content-start gap-4">
          {exercise ? (
            <div className="grid gap-0.5 rounded-2xl bg-muted px-4 py-3">
              <span className="text-xs text-muted-foreground">Bài đã chọn</span>
              <span className="font-semibold">{exercise.name}</span>
            </div>
          ) : (
            <p className="rounded-2xl border border-dashed border-border px-4 py-3 text-sm text-muted-foreground">
              Chọn một bài ở danh sách bên trái.
            </p>
          )}
          {exerciseId ? (
            <FormField id="assign-ver" label="Phiên bản" error={errors.version}>
              <NativeSelect
                value={versionId}
                onChange={(e) => setVersionPick(e.target.value)}
                disabled={versionList.isPending}
              >
                {versionList.isPending ? <option value="">Đang tải…</option> : null}
                {!versionList.isPending && versions.length === 0 ? (
                  <option value="">Không có phiên bản giao được</option>
                ) : null}
                {versions.map((v) => {
                  const taken = openVersionIds.has(v.id);
                  const current = v.id === exercise?.currentApprovedVersionId ? ' (hiện hành)' : '';
                  return (
                    <option key={v.id} value={v.id} disabled={taken}>
                      {`v${v.versionNumber} · ${EXERCISE_STATUS_LABELS[v.status]}${current}${taken ? ' — đã giao' : ''}`}
                    </option>
                  );
                })}
              </NativeSelect>
            </FormField>
          ) : null}
          <FormField id="assign-due" label="Hạn nộp (tuỳ chọn)" error={errors.due}>
            <Input type="datetime-local" value={due} onChange={(e) => setDue(e.target.value)} />
          </FormField>
          <OptionsFields
            idPrefix="assign"
            attempts={attempts}
            onAttempts={setAttempts}
            attemptsError={errors.attempts}
            options={options}
            onOptions={setOptions}
            hasDue={Boolean(due)}
          />
        </div>
      </div>
      {loadError || errors.form ? (
        <p role="alert" className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {errors.form ?? describeApiError(loadError)}
        </p>
      ) : null}
      <DialogFooter>
        <Button type="button" variant="outline" onClick={onClose}>
          Huỷ
        </Button>
        <Button type="submit" disabled={assign.isPending}>
          Giao bài
        </Button>
      </DialogFooter>
    </form>
  );
}

type Exercise = ReturnType<typeof useAssignableExercises>['exercises'][number];
type SourceFilter = 'ALL' | 'MINE' | 'PRACTICE' | 'CUSTOM';

const SOURCE_OPTIONS = [
  { value: 'ALL', label: 'Tất cả' },
  { value: 'MINE', label: 'Của tôi' },
  { value: 'PRACTICE', label: 'Luyện tập' },
  { value: 'CUSTOM', label: 'Tự soạn' },
] as const;

/** Duy 21/12: danh sách bài giao được — tìm theo tên / mã / người soạn, lọc theo xe và nguồn bài, mới cập nhật lên đầu. */
function ExercisePicker({
  exercises,
  loading,
  value,
  error,
  onChange,
}: {
  exercises: Exercise[];
  loading: boolean;
  value: string;
  error?: string;
  onChange: (id: string) => void;
}) {
  const me = useCurrentUser();
  const [q, setQ] = useState('');
  const [vehicle, setVehicle] = useState('ALL');
  const [source, setSource] = useState<SourceFilter>('ALL');
  const vehicles = useMemo(() => [...new Set(exercises.map((e) => e.vehicleCode))].sort(), [exercises]);
  const shown = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return exercises
      .filter((e) => vehicle === 'ALL' || e.vehicleCode === vehicle)
      .filter((e) =>
        source === 'ALL'
          ? true
          : source === 'MINE'
            ? e.ownerUsername.toLowerCase() === me.username.toLowerCase()
            : e.purpose === source,
      )
      .filter(
        (e) =>
          !needle ||
          [e.name, e.code, e.ownerName ?? '', e.ownerUsername].some((s) => s.toLowerCase().includes(needle)),
      )
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }, [exercises, vehicle, source, q, me.username]);

  return (
    <div className="grid content-start gap-3">
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-sm font-medium">Bài tập</span>
        <span className="text-xs text-muted-foreground">
          {loading ? 'Đang tải…' : `${shown.length} / ${exercises.length} bài`}
        </span>
      </div>
      <div className="relative">
        <Search
          className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden
        />
        <Input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Tìm theo tên, mã bài hoặc người soạn"
          aria-label="Tìm bài tập"
          className="pl-10"
        />
      </div>
      <div className="flex flex-wrap gap-2">
        <FilterPills label="Nguồn bài" options={SOURCE_OPTIONS} value={source} onChange={setSource} />
        {vehicles.length > 1 ? (
          <FilterPills
            label="Xe"
            options={[{ value: 'ALL', label: 'Mọi xe' }, ...vehicles.map((v) => ({ value: v, label: v }))]}
            value={vehicle}
            onChange={setVehicle}
          />
        ) : null}
      </div>
      <div
        role="listbox"
        aria-label="Bài tập giao được"
        aria-invalid={Boolean(error)}
        className="grid max-h-[22rem] content-start gap-1.5 overflow-y-auto rounded-2xl border border-border p-1.5"
      >
        {loading ? (
          <p className="px-3 py-6 text-center text-sm text-muted-foreground">Đang tải bài tập…</p>
        ) : shown.length === 0 ? (
          <p className="px-3 py-6 text-center text-sm text-muted-foreground">
            {exercises.length === 0 ? 'Chưa có bài tập nào đã duyệt.' : 'Không có bài nào khớp bộ lọc.'}
          </p>
        ) : (
          shown.map((e) => {
            const selected = e.id === value;
            return (
              <button
                key={e.id}
                type="button"
                role="option"
                aria-selected={selected}
                onClick={() => onChange(e.id)}
                className={cn(
                  'flex w-full cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 text-left outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring',
                  selected ? 'bg-primary text-primary-foreground' : 'hover:bg-muted',
                )}
              >
                <span className="grid min-w-0 flex-1 gap-0.5">
                  <span className="truncate text-sm font-semibold">{e.name}</span>
                  <span
                    className={cn(
                      'truncate text-xs',
                      selected ? 'text-primary-foreground/75' : 'text-muted-foreground',
                    )}
                  >
                    {[
                      e.code,
                      e.vehicleCode,
                      EXERCISE_PURPOSE_LABELS[e.purpose],
                      e.ownerName ?? e.ownerUsername,
                      `cập nhật ${formatDateTime(e.updatedAt)}`,
                    ].join(' · ')}
                  </span>
                </span>
                {selected ? <Check className="size-4 flex-none" aria-hidden /> : null}
              </button>
            );
          })
        )}
      </div>
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  );
}

function DueForm({ assignment, onClose }: { assignment: Assignment; onClose: () => void }) {
  const update = useUpdateAssignment();
  const initialDue = toLocalInput(assignment.dueAt);
  const [due, setDue] = useState(initialDue);
  const [options, setOptions] = useState<AssignmentOptions>({
    maxAttempts: assignment.maxAttempts ?? null,
    scoringMethod: assignment.scoringMethod ?? 'BEST',
    allowLate: assignment.allowLate ?? true,
    weight: assignment.weight ?? 1,
  });
  const [attempts, setAttempts] = useState(assignment.maxAttempts ? String(assignment.maxAttempts) : '');
  const [error, setError] = useState<string>();
  const [attemptsError, setAttemptsError] = useState<string>();

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    // hạn cũ đã qua mà không đổi thì vẫn lưu được tuỳ chọn khác (Backend cũng cho)
    const bad = due === initialDue ? null : checkDue(due);
    const parsed = parseAttempts(attempts);
    setError(bad ?? undefined);
    setAttemptsError(parsed.error);
    if (bad || parsed.error) return;
    try {
      await update.mutateAsync({
        id: assignment.id,
        dueAt: due ? new Date(due).toISOString() : null,
        options: { ...options, maxAttempts: parsed.value },
      });
      toast.success('Đã lưu thành công.');
      onClose();
    } catch (err) {
      setError(describeApiError(err));
    }
  }

  return (
    <form onSubmit={(e) => void submit(e)} noValidate className="grid gap-4">
      <DialogHeader>
        <DialogTitle>Hạn nộp và tuỳ chọn</DialogTitle>
        <DialogDescription>{assignment.exerciseName}</DialogDescription>
      </DialogHeader>
      <FormField id="due-edit" label="Hạn nộp" error={error} hint="Để trống nếu không đặt hạn.">
        <Input type="datetime-local" value={due} onChange={(e) => setDue(e.target.value)} />
      </FormField>
      <OptionsFields
        idPrefix="edit"
        attempts={attempts}
        onAttempts={setAttempts}
        attemptsError={attemptsError}
        options={options}
        onOptions={setOptions}
        hasDue={Boolean(due)}
        changeNote
      />
      <DialogFooter>
        <Button type="button" variant="outline" onClick={onClose}>
          Huỷ
        </Button>
        <Button type="submit" disabled={update.isPending}>
          Lưu
        </Button>
      </DialogFooter>
    </form>
  );
}

/**
 * Tuỳ chọn bài giao (Duy 28/11): số lần làm (1 – 20, trống = không giới hạn), cách tính điểm khi làm nhiều lượt,
 * có nhận làm trễ khi quá hạn không.
 */
function OptionsFields({
  idPrefix,
  attempts,
  onAttempts,
  attemptsError,
  options,
  onOptions,
  hasDue,
  changeNote = false,
}: {
  idPrefix: string;
  attempts: string;
  onAttempts: (v: string) => void;
  attemptsError?: string;
  options: AssignmentOptions;
  onOptions: (o: AssignmentOptions) => void;
  hasDue: boolean;
  changeNote?: boolean;
}) {
  const single = attempts.trim() === '1';
  return (
    <fieldset className="grid gap-4 rounded-2xl border border-border p-4">
      <legend className="px-1 text-sm font-medium">Lượt làm và điểm</legend>
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          id={`${idPrefix}-attempts`}
          label="Số lần làm tối đa"
          error={attemptsError}
          hint="Từ 1 đến 20. Để trống nếu không giới hạn."
        >
          <Input
            type="number"
            inputMode="numeric"
            min={1}
            max={20}
            step={1}
            placeholder="Không giới hạn"
            value={attempts}
            onChange={(e) => onAttempts(e.target.value)}
          />
        </FormField>
        <FormField
          id={`${idPrefix}-scoring`}
          label="Cách tính điểm"
          hint={
            single
              ? 'Chỉ 1 lượt nên cách tính nào cũng như nhau.'
              : SCORING_METHODS[options.scoringMethod].hint
          }
        >
          <NativeSelect
            value={options.scoringMethod}
            onChange={(e) => onOptions({ ...options, scoringMethod: e.target.value as ScoringMethod })}
          >
            {(Object.keys(SCORING_METHODS) as ScoringMethod[]).map((m) => (
              <option key={m} value={m}>
                {SCORING_METHODS[m].label}
              </option>
            ))}
          </NativeSelect>
        </FormField>
      </div>
      <FormField
        id={`${idPrefix}-weight`}
        label="Trọng số trong điểm tổng kết"
        hint="Bài quan trọng hơn thì đặt cao hơn. Điểm trung bình của học viên, lớp, khoá tính theo trọng số."
      >
        <NativeSelect
          value={String(options.weight)}
          onChange={(e) => onOptions({ ...options, weight: Number(e.target.value) })}
        >
          {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
            <option key={n} value={n}>
              ×{n}
              {n === 1 ? ' (mặc định)' : ''}
            </option>
          ))}
        </NativeSelect>
      </FormField>
      <label className="flex cursor-pointer items-start gap-3 text-sm">
        <RoundCheck
          checked={options.allowLate}
          onChange={(e) => onOptions({ ...options, allowLate: e.target.checked })}
        />
        <span className="grid gap-0.5">
          <span className="font-medium">Cho làm sau hạn nộp</span>
          <span className="text-xs text-muted-foreground">
            {hasDue
              ? options.allowLate
                ? 'Quá hạn học viên vẫn làm được, lượt đó ghi là nộp trễ.'
                : 'Quá hạn học viên không bắt đầu được lượt mới.'
              : 'Chỉ có tác dụng khi đặt hạn nộp.'}
          </span>
        </span>
      </label>
      {changeNote ? (
        <p className="text-xs text-muted-foreground">
          Đổi cách tính điểm thì điểm và kết quả của mọi học viên tính lại ngay theo các lượt đã làm.
        </p>
      ) : null}
    </fieldset>
  );
}
