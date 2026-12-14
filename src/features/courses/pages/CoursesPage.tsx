import { LoaderCircle, Pencil, Plus } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';

import { Button } from '@/components/ui/button';
import { useCurrentUser } from '@/features/auth';
import { PageHeader } from '@/features/portal';
import { FilterPills, type FilterPillOption } from '@/shared/components/FilterPills';
import { ROUTES } from '@/shared/constants/routes';
import { describeApiError } from '@/shared/utils/apiErrors';
import { cn } from '@/shared/utils/cn';

import { useCourses } from '../api/coursesApi';
import { CourseDialog } from '../components/CourseDialog';
import { COURSE_STATUS_LABELS, courseSpan, type Course, type CourseStatus } from '../types';

const STATUS_OPTIONS: FilterPillOption<CourseStatus | ''>[] = [
  { value: '', label: 'Tất cả' },
  ...(Object.keys(COURSE_STATUS_LABELS) as CourseStatus[]).map((s) => ({
    value: s,
    label: COURSE_STATUS_LABELS[s],
  })),
];

/**
 * Khoá học (nhận xét hội đồng 12/12): gom các lớp cùng đợt đào tạo. Training Manager tạo / sửa / kết thúc;
 * giảng viên xem để chọn khoá khi tạo lớp và xem báo cáo khoá (chỉ lớp của mình).
 */
export function CoursesPage() {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const [dialog, setDialog] = useState<{ value: Course | null } | null>(null);
  const status = (params.get('status') as CourseStatus | null) ?? undefined;
  const user = useCurrentUser();
  const isManager = user.role === 'TRAINING_MANAGER';
  const list = useCourses(status);

  function setStatus(value: string) {
    const next = new URLSearchParams(params);
    if (value) next.set('status', value);
    else next.delete('status');
    setParams(next, { replace: true });
  }

  return (
    <>
      <PageHeader
        title="Khoá học"
        description={
          isManager
            ? 'Mỗi lớp thuộc một khoá học. Tạo khoá cho từng đợt đào tạo, xem báo cáo tổng kết của khoá.'
            : 'Khoá học do Training Manager tạo. Chọn khoá khi tạo lớp, xem báo cáo các lớp của bạn trong khoá.'
        }
        actions={
          isManager ? (
            <Button onClick={() => setDialog({ value: null })}>
              <Plus aria-hidden /> Tạo khoá học
            </Button>
          ) : undefined
        }
      />
      <section
        aria-label="Danh sách khoá học"
        className="grid gap-4 rounded-3xl border border-border bg-card p-4 sm:p-5"
      >
        <FilterPills
          label="Lọc theo trạng thái"
          options={STATUS_OPTIONS}
          value={status ?? ''}
          onChange={setStatus}
        />

        {list.isPending ? (
          <p className="flex items-center gap-2 py-10 text-sm text-muted-foreground">
            <LoaderCircle className="size-4 animate-spin" aria-hidden /> Đang tải…
          </p>
        ) : list.isError ? (
          <p className="py-10 text-sm text-destructive">{describeApiError(list.error)}</p>
        ) : list.data.length === 0 ? (
          <p className="py-10 text-center text-sm text-muted-foreground">
            {isManager ? 'Chưa có khoá học nào. Chọn “Tạo khoá học” để bắt đầu.' : 'Chưa có khoá học nào.'}
          </p>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {list.data.map((c) => {
              const active = c.status === 'ACTIVE';
              const span = courseSpan(c);
              return (
                <li key={c.id} className="relative">
                  <Link
                    to={`${ROUTES.courses}/${c.id}`}
                    className={cn(
                      'flex h-full items-center gap-3 rounded-2xl border border-border p-3 outline-none transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring',
                      isManager && 'pr-12',
                    )}
                  >
                    <span
                      className={cn(
                        'grid h-12 min-w-12 flex-none place-items-center rounded-2xl px-2 font-mono text-[11px] font-bold tracking-wider',
                        active ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground',
                      )}
                    >
                      {c.code}
                    </span>
                    <span className="grid min-w-0 gap-0.5">
                      <span className="truncate text-sm font-semibold">{c.name}</span>
                      <span className="truncate text-xs text-muted-foreground">
                        {c.classCount} lớp · {c.traineeCount} học viên
                        {span ? ` · ${span}` : ''}
                        {active ? '' : ` · ${COURSE_STATUS_LABELS[c.status]}`}
                      </span>
                    </span>
                  </Link>
                  {isManager ? (
                    <Button
                      variant="ghost"
                      size="icon"
                      className="absolute top-1/2 right-2 size-8 -translate-y-1/2"
                      onClick={() => setDialog({ value: c })}
                      aria-label={`Sửa ${c.name}`}
                      title="Sửa khoá học"
                    >
                      <Pencil aria-hidden />
                    </Button>
                  ) : null}
                </li>
              );
            })}
          </ul>
        )}
      </section>
      <CourseDialog
        open={dialog !== null}
        value={dialog?.value ?? null}
        onOpenChange={(open) => !open && setDialog(null)}
        onSaved={(c) => !dialog?.value && void navigate(`${ROUTES.courses}/${c.id}`)}
      />
    </>
  );
}
