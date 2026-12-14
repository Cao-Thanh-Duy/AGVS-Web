import { LoaderCircle, Pencil, Plus, Search } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { useCurrentUser } from '@/features/auth';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { NativeSelect } from '@/components/ui/native-select';
import { useCourses } from '@/features/courses';
import { PageHeader } from '@/features/portal';
import { FilterPills, type FilterPillOption } from '@/shared/components/FilterPills';
import { ROUTES } from '@/shared/constants/routes';
import { describeApiError } from '@/shared/utils/apiErrors';
import { cn } from '@/shared/utils/cn';

import { useClasses } from '../api/classesApi';
import { ClassDialog } from '../components/ClassDialog';
import { CLASS_STATUS_LABELS, type ClassStatus, type TrainingClass } from '../types';

const STATUS_OPTIONS: FilterPillOption<ClassStatus | ''>[] = [
  { value: '', label: 'Tất cả' },
  ...(Object.keys(CLASS_STATUS_LABELS) as ClassStatus[]).map((s) => ({
    value: s,
    label: CLASS_STATUS_LABELS[s],
  })),
];

/** W-10 Class Management (SRS 3.7.1): lớp của tôi (Training Manager thấy mọi lớp), dạng lưới thẻ (Portal v2). */
export function ClassesPage() {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const [q, setQ] = useState(params.get('q') ?? '');
  const [dialog, setDialog] = useState<{ value: TrainingClass | null } | null>(null);
  const status = (params.get('status') as ClassStatus | null) ?? undefined;
  const courseId = params.get('course') ?? undefined;
  const courses = useCourses();
  const page = Number(params.get('page') ?? 1) || 1;
  const user = useCurrentUser();
  const list = useClasses({ page, pageSize: 24, q: params.get('q') ?? undefined, status, courseId });

  function setParam(key: string, value: string) {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    if (key !== 'page') next.delete('page');
    setParams(next, { replace: true });
  }

  const pageCount = list.data ? Math.max(1, Math.ceil(list.data.total / list.data.pageSize)) : 1;

  return (
    <>
      <PageHeader
        title="Lớp học"
        description="Tạo lớp, đưa học viên vào bằng mã lớp và giao bài."
        actions={
          <Button onClick={() => setDialog({ value: null })}>
            <Plus aria-hidden /> Tạo lớp
          </Button>
        }
      />
      <section
        aria-label="Danh sách lớp"
        className="grid gap-4 rounded-3xl border border-border bg-card p-4 sm:p-5"
      >
        <div className="flex flex-wrap items-center gap-2">
          <form
            role="search"
            className="min-w-56 flex-1 sm:max-w-80"
            onSubmit={(e) => {
              e.preventDefault();
              setParam('q', q.trim());
            }}
          >
            <label className="relative block">
              <span className="sr-only">Tìm theo tên lớp</span>
              <Search
                className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden
              />
              <Input
                type="search"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Tìm tên lớp, nhấn Enter"
                className="rounded-full bg-muted pl-10"
              />
            </label>
          </form>
          <label className="w-full sm:w-52">
            <span className="sr-only">Lọc theo khoá học</span>
            <NativeSelect value={courseId ?? ''} onChange={(e) => setParam('course', e.target.value)}>
              <option value="">Mọi khoá học</option>
              {courses.data?.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.code} · {c.name}
                </option>
              ))}
            </NativeSelect>
          </label>
          <FilterPills
            label="Lọc theo trạng thái"
            options={STATUS_OPTIONS}
            value={status ?? ''}
            onChange={(v) => setParam('status', v)}
          />
        </div>

        {list.isPending ? (
          <p className="flex items-center gap-2 py-10 text-sm text-muted-foreground">
            <LoaderCircle className="size-4 animate-spin" aria-hidden /> Đang tải…
          </p>
        ) : list.isError ? (
          <p className="py-10 text-sm text-destructive">{describeApiError(list.error)}</p>
        ) : list.data.items.length === 0 ? (
          <p className="py-10 text-center text-sm text-muted-foreground">
            Chưa có lớp nào. Chọn “Tạo lớp” để bắt đầu.
          </p>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {list.data.items.map((c) => {
              const active = c.status === 'ACTIVE';
              // Duy 06/12: Training Manager thấy mọi lớp nhưng chỉ sửa lớp do mình tạo
              const isOwner = c.instructorUsername.toLowerCase() === user.username.toLowerCase();
              return (
                <li key={c.id} className="relative">
                  <Link
                    to={`${ROUTES.classes}/${c.id}`}
                    className="flex h-full items-center gap-3 rounded-2xl border border-border p-3 pr-12 outline-none transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <span
                      className={cn(
                        'grid h-12 min-w-12 flex-none place-items-center rounded-2xl px-2 font-mono text-[11px] font-bold tracking-wider',
                        active ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground',
                      )}
                    >
                      {c.classCode}
                    </span>
                    <span className="grid min-w-0 gap-0.5">
                      <span className="truncate text-sm font-semibold">{c.name}</span>
                      <span className="truncate text-xs text-muted-foreground">
                        {c.courseCode} · {isOwner ? '' : `${c.instructorName} · `}
                        {c.memberCount} học viên · {c.openAssignmentCount} bài giao mở
                        {active ? '' : ` · ${CLASS_STATUS_LABELS[c.status]}`}
                      </span>
                    </span>
                  </Link>
                  {isOwner ? (
                    <Button
                      variant="ghost"
                      size="icon"
                      className="absolute top-1/2 right-2 size-8 -translate-y-1/2"
                      onClick={() => setDialog({ value: c })}
                      aria-label={`Sửa ${c.name}`}
                      title="Sửa lớp"
                    >
                      <Pencil aria-hidden />
                    </Button>
                  ) : null}
                </li>
              );
            })}
          </ul>
        )}

        {pageCount > 1 ? (
          <div className="flex items-center justify-between gap-2 text-sm text-muted-foreground">
            <span>
              Trang {page} / {pageCount}
            </span>
            <span className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={page <= 1}
                onClick={() => setParam('page', String(page - 1))}
              >
                Trước
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={page >= pageCount}
                onClick={() => setParam('page', String(page + 1))}
              >
                Sau
              </Button>
            </span>
          </div>
        ) : null}
      </section>
      <ClassDialog
        open={dialog !== null}
        value={dialog?.value ?? null}
        onOpenChange={(open) => !open && setDialog(null)}
        onSaved={(c) => !dialog?.value && void navigate(`${ROUTES.classes}/${c.id}`)}
        defaultCourseId={courseId}
      />
    </>
  );
}
