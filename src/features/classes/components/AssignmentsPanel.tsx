import { Eye, Plus } from 'lucide-react';
import { useState } from 'react';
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
import { useAssignableExercises } from '@/features/exercises';
import { ConfirmDialog } from '@/shared/components/ConfirmDialog';
import { DataTable, type DataTableColumn } from '@/shared/components/DataTable';
import { FormField } from '@/shared/components/FormField';
import { ROUTES } from '@/shared/constants/routes';
import { describeApiError } from '@/shared/utils/apiErrors';
import { formatDateTime } from '@/shared/utils/format';

import {
  useAssignExercise,
  useAssignments,
  useCancelAssignment,
  useUpdateAssignment,
} from '../api/classesApi';
import { ASSIGNMENT_STATUS_LABELS, type Assignment } from '../types';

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

type Dialog =
  { kind: 'assign' } | { kind: 'due'; value: Assignment } | { kind: 'cancel'; value: Assignment } | null;

export function AssignmentsPanel({ classId, archived }: { classId: string; archived: boolean }) {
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
          <span className="text-xs text-muted-foreground">Phiên bản {a.versionNumber}</span>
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
          {a.status === 'OPEN' ? (
            <>
              <Button
                variant="ghost"
                size="sm"
                onClick={(e) => {
                  e.stopPropagation();
                  setDialog({ kind: 'due', value: a });
                }}
              >
                Đổi hạn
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
        <Button size="sm" onClick={() => setDialog({ kind: 'assign' })} disabled={archived}>
          <Plus aria-hidden /> Giao bài
        </Button>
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
        <DialogContent className="max-w-lg">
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
  const [exerciseId, setExerciseId] = useState('');
  const [due, setDue] = useState('');
  const [errors, setErrors] = useState<{ exercise?: string; due?: string; form?: string }>({});

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const next = { exercise: exerciseId ? undefined : 'Chọn một bài tập.', due: checkDue(due) ?? undefined };
    setErrors(next);
    if (next.exercise || next.due) return;
    try {
      await assign.mutateAsync({ classId, exerciseId, dueAt: due ? new Date(due).toISOString() : null });
      toast.success('Đã giao bài cho lớp.');
      onClose();
    } catch (err) {
      const code = toApiError(err)?.code;
      if (code === 'CLASS_EMPTY')
        setErrors({ form: 'Lớp chưa có học viên. Thêm học viên trước khi giao bài.' });
      else if (code === 'EXERCISE_NOT_READY')
        setErrors({ exercise: 'Bài này chưa sẵn sàng để giao (cần đã duyệt).' }); // MSG-55
      else if (code === 'DUPLICATE') setErrors({ exercise: 'Bài này đã được giao cho lớp.' });
      else setErrors({ form: describeApiError(err) });
    }
  }

  return (
    <form onSubmit={(e) => void submit(e)} noValidate className="grid gap-4">
      <DialogHeader>
        <DialogTitle>Giao bài cho lớp</DialogTitle>
        <DialogDescription>Chỉ bài đã duyệt (Sẵn sàng hoặc Đã đăng) giao được.</DialogDescription>
      </DialogHeader>
      <FormField id="assign-ex" label="Bài tập" error={errors.exercise}>
        <NativeSelect value={exerciseId} onChange={(e) => setExerciseId(e.target.value)} disabled={isPending}>
          <option value="">{isPending ? 'Đang tải…' : 'Chọn bài tập'}</option>
          {exercises.map((x) => (
            <option key={x.id} value={x.id}>
              {x.name}
            </option>
          ))}
        </NativeSelect>
      </FormField>
      <FormField id="assign-due" label="Hạn nộp (tuỳ chọn)" error={errors.due}>
        <Input type="datetime-local" value={due} onChange={(e) => setDue(e.target.value)} />
      </FormField>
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

function DueForm({ assignment, onClose }: { assignment: Assignment; onClose: () => void }) {
  const update = useUpdateAssignment();
  const [due, setDue] = useState(toLocalInput(assignment.dueAt));
  const [error, setError] = useState<string>();

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const bad = checkDue(due);
    if (bad) return setError(bad);
    try {
      await update.mutateAsync({ id: assignment.id, dueAt: due ? new Date(due).toISOString() : null });
      toast.success('Đã lưu thành công.');
      onClose();
    } catch (err) {
      setError(describeApiError(err));
    }
  }

  return (
    <form onSubmit={(e) => void submit(e)} noValidate className="grid gap-4">
      <DialogHeader>
        <DialogTitle>Đổi hạn nộp</DialogTitle>
        <DialogDescription>{assignment.exerciseName}</DialogDescription>
      </DialogHeader>
      <FormField id="due-edit" label="Hạn nộp" error={error} hint="Để trống nếu không đặt hạn.">
        <Input type="datetime-local" value={due} onChange={(e) => setDue(e.target.value)} />
      </FormField>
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
