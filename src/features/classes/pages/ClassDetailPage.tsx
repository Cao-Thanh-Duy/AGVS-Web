import {
  ArrowLeft,
  ClipboardList,
  Copy,
  DoorClosed,
  DoorOpen,
  Eye,
  Flag,
  ChartNoAxesColumn,
  GraduationCap,
  Pencil,
  Play,
  RefreshCw,
  RotateCcw,
  Users,
} from 'lucide-react';
import { useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router';
import { toast } from 'sonner';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useCurrentUser } from '@/features/auth';
import { PageHeader } from '@/features/portal';
import { ConfirmDialog } from '@/shared/components/ConfirmDialog';
import { StateBox } from '@/shared/components/StateBox';
import { ROUTES } from '@/shared/constants/routes';
import { describeApiError } from '@/shared/utils/apiErrors';

import {
  useAssignments,
  useClass,
  useClassAction,
  useMembers,
  useSaveClass,
  type ClassAction,
} from '../api/classesApi';
import { AssignmentsPanel } from '../components/AssignmentsPanel';
import { ClassDialog } from '../components/ClassDialog';
import { MembersPanel } from '../components/MembersPanel';
import { ProgressPanel } from '../components/ProgressPanel';
import { CLASS_STATUS_LABELS } from '../types';

type Tab = 'members' | 'assignments' | 'progress';

type Confirm = ClassAction | 'joining';

const CONFIRM: Record<
  Confirm,
  {
    title: (open: boolean) => string;
    description: (open: boolean) => string;
    label: (open: boolean) => string;
  }
> = {
  start: {
    title: () => 'Bắt đầu lớp?',
    description: () => 'Lớp chuyển sang Đang học và giao bài được. Học viên đã vào lớp giữ nguyên.',
    label: () => 'Bắt đầu lớp',
  },
  archive: {
    title: () => 'Kết thúc lớp này?',
    description: () =>
      'Lớp chuyển sang Đã kết thúc: không sửa, không thêm học viên, không giao bài mới, học viên không vào lớp được nữa. Bài giao đang mở vẫn mở và kết quả được giữ. Mở lại được khi khoá học còn mở.',
    label: () => 'Kết thúc lớp',
  },
  reopen: {
    title: () => 'Mở lại lớp đã kết thúc?',
    description: () =>
      'Lớp trở lại Đang học: sửa, thêm học viên và giao bài được như trước. Khoá học của lớp phải còn mở.',
    label: () => 'Mở lại lớp',
  },
  'class-code': {
    title: () => 'Tạo mã lớp mới?',
    description: () => 'Mã cũ hết hiệu lực ngay. Học viên đã vào lớp không bị ảnh hưởng.',
    label: () => 'Tạo mã mới',
  },
  joining: {
    title: (open) => (open ? 'Đóng lớp?' : 'Mở lại lớp?'),
    description: (open) =>
      open
        ? 'Học viên không vào lớp bằng mã được nữa. Bạn vẫn giao bài, đổi hạn và thêm học viên bằng tay như bình thường.'
        : 'Học viên lại vào lớp được bằng mã lớp.',
    label: (open) => (open ? 'Đóng lớp' : 'Mở lại lớp'),
  },
};

/**
 * W-11: chi tiết lớp — mã lớp; tab Học viên · Bài đã giao (Duy 28/11) · Tiến độ (hội đồng 12/12), giữ trên URL `?tab=`.
 * Đóng lớp / Kết thúc ở đầu trang.
 */
export function ClassDetailPage() {
  const { id = '' } = useParams();
  const [params, setParams] = useSearchParams();
  const tabParam = params.get('tab');
  const tab: Tab = tabParam === 'assignments' || tabParam === 'progress' ? tabParam : 'members';
  const user = useCurrentUser();
  const cls = useClass(id);
  const members = useMembers(id);
  const assignments = useAssignments(id);
  const action = useClassAction();
  const save = useSaveClass();
  const [editing, setEditing] = useState(false);
  const [confirm, setConfirm] = useState<Confirm | null>(null);

  if (cls.isPending) return <StateBox>Đang tải…</StateBox>;
  if (cls.isError || !cls.data) return <StateBox tone="error">{describeApiError(cls.error)}</StateBox>;
  const c = cls.data;
  const archived = c.status === 'ARCHIVED';
  const planned = c.status === 'PLANNED';
  // lớp do người đang đăng nhập tạo (tên đăng nhập không phân biệt hoa thường)
  const isOwner = c.instructorUsername.toLowerCase() === user.username.toLowerCase();

  async function copyCode() {
    try {
      await navigator.clipboard.writeText(c.classCode);
      toast.success('Đã chép mã lớp.');
    } catch {
      toast.error('Không chép được. Hãy chọn mã và chép tay.');
    }
  }

  return (
    <>
      <Link
        to={ROUTES.classes}
        className="mb-3 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" aria-hidden /> Về danh sách lớp
      </Link>
      <PageHeader
        title={c.name}
        description={c.description ?? undefined}
        actions={
          // Duy 06/12: lớp của giảng viên khác — Training Manager chỉ xem, không sửa / đóng / kết thúc
          isOwner ? (
            <>
              <Button variant="outline" onClick={() => setEditing(true)} disabled={archived}>
                <Pencil aria-hidden /> Sửa
              </Button>
              {/* Duy 28/11: Đóng lớp = không nhận học viên mới (vào bằng mã) nhưng vẫn giao bài; Kết thúc = lưu trữ lớp */}
              {archived ? null : (
                <Button variant="outline" onClick={() => setConfirm('joining')}>
                  {c.joiningOpen ? <DoorClosed aria-hidden /> : <DoorOpen aria-hidden />}
                  {c.joiningOpen ? 'Đóng lớp' : 'Mở lại lớp'}
                </Button>
              )}
              {/* hội đồng 12/12: Sắp mở → Đang học → Đã kết thúc, mở lại được (contract.56) */}
              {planned ? (
                <Button onClick={() => setConfirm('start')}>
                  <Play aria-hidden /> Bắt đầu lớp
                </Button>
              ) : archived ? (
                <Button variant="outline" onClick={() => setConfirm('reopen')}>
                  <RotateCcw aria-hidden /> Mở lại lớp
                </Button>
              ) : (
                <Button variant="outline" onClick={() => setConfirm('archive')}>
                  <Flag aria-hidden /> Kết thúc
                </Button>
              )}
            </>
          ) : (
            <Badge variant="secondary" className="gap-1.5">
              <Eye aria-hidden /> Chỉ xem · lớp của giảng viên khác
            </Badge>
          )
        }
      />
      <div className="mb-6 flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-2 rounded-full bg-primary py-2 pr-2 pl-5 text-primary-foreground">
          <span className="grid">
            <span className="text-[10px] tracking-[0.12em] text-on-ink-muted">MÃ LỚP</span>
            <span
              className="font-mono text-lg font-bold tracking-[0.12em]"
              aria-label={`Mã lớp ${c.classCode}`}
            >
              {c.classCode}
            </span>
          </span>
          <button
            type="button"
            onClick={() => void copyCode()}
            aria-label="Chép mã lớp"
            title="Chép mã lớp"
            className="ml-2 grid size-9 cursor-pointer place-items-center rounded-full bg-primary-foreground/12 outline-none hover:bg-primary-foreground/20 focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Copy className="size-4" aria-hidden />
          </button>
          {isOwner ? (
            <button
              type="button"
              onClick={() => setConfirm('class-code')}
              disabled={archived}
              aria-label="Tạo mã lớp mới"
              title="Tạo mã lớp mới"
              className="grid size-9 cursor-pointer place-items-center rounded-full bg-primary-foreground/12 outline-none hover:bg-primary-foreground/20 focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-40"
            >
              <RefreshCw className="size-4" aria-hidden />
            </button>
          ) : null}
        </div>
        {/* Duy 21/12: các viên cùng cao h-8 — viên có biểu tượng không còn kéo cao hàng, viên Khoá trong link không lệch */}
        <div className="flex flex-wrap items-center gap-2">
          <Link
            to={`${ROUTES.courses}/${c.courseId}`}
            title="Xem báo cáo khoá học"
            className="inline-flex rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Badge variant="secondary" className="h-8 px-3 hover:bg-muted">
              Khoá: {c.courseCode} · {c.courseName}
            </Badge>
          </Link>
          <Badge variant="secondary" className="h-8 gap-1.5 px-3">
            <GraduationCap className="size-4" aria-hidden /> Giảng viên: {c.instructorName}
          </Badge>
          <Badge variant={c.status === 'ACTIVE' ? 'default' : 'secondary'} className="h-8 px-3">
            {CLASS_STATUS_LABELS[c.status]}
          </Badge>
          <Badge variant="secondary" className="h-8 px-3">
            {c.joiningOpen ? 'Đang nhận học viên' : 'Đã đóng · không nhận học viên mới'}
          </Badge>
        </div>
      </div>
      <Tabs
        className="min-w-0"
        value={tab}
        onValueChange={(t) => setParams(t === 'members' ? {} : { tab: t }, { replace: true })}
      >
        <TabsList className="h-auto w-full flex-wrap justify-start gap-1.5 rounded-3xl p-1.5 sm:w-fit">
          <TabsTrigger value="members" className="h-auto gap-2 rounded-2xl px-4 py-2">
            <Users aria-hidden /> Học viên
            <span className="font-mono text-xs opacity-70">{members.data?.length ?? '…'}</span>
          </TabsTrigger>
          <TabsTrigger value="assignments" className="h-auto gap-2 rounded-2xl px-4 py-2">
            <ClipboardList aria-hidden /> Bài đã giao
            <span className="font-mono text-xs opacity-70">{assignments.data?.length ?? '…'}</span>
          </TabsTrigger>
          <TabsTrigger value="progress" className="h-auto gap-2 rounded-2xl px-4 py-2">
            <ChartNoAxesColumn aria-hidden /> Tiến độ
          </TabsTrigger>
        </TabsList>
        <TabsContent value="members" className="mt-4 min-w-0">
          <MembersPanel classId={id} archived={archived} canEdit={isOwner} />
        </TabsContent>
        <TabsContent value="assignments" className="mt-4 min-w-0">
          <AssignmentsPanel classId={id} archived={archived || planned} canAssign={isOwner} />
        </TabsContent>
        <TabsContent value="progress" className="mt-4 min-w-0">
          <ProgressPanel classId={id} />
        </TabsContent>
      </Tabs>
      <ClassDialog open={editing} value={c} onOpenChange={setEditing} />
      <ConfirmDialog
        open={confirm !== null}
        onOpenChange={(o) => !o && setConfirm(null)}
        title={CONFIRM[confirm ?? 'class-code'].title(c.joiningOpen)}
        description={CONFIRM[confirm ?? 'class-code'].description(c.joiningOpen)}
        confirmLabel={CONFIRM[confirm ?? 'class-code'].label(c.joiningOpen)}
        destructive={confirm === 'archive'}
        onConfirm={async () => {
          if (!confirm) return;
          try {
            if (confirm === 'joining')
              await save.mutateAsync({
                id,
                body: {
                  name: c.name,
                  description: c.description ?? null,
                  joiningOpen: !c.joiningOpen,
                  rowVersion: c.rowVersion ?? null,
                },
              });
            else await action.mutateAsync({ id, action: confirm });
            toast.success('Đã lưu thành công.');
          } catch (err) {
            toast.error(describeApiError(err));
            throw err;
          }
        }}
      />
    </>
  );
}
