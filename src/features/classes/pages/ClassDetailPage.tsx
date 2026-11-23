import { ArrowLeft, Copy, Pencil, RefreshCw } from 'lucide-react';
import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { toast } from 'sonner';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { PageHeader } from '@/features/portal';
import { ConfirmDialog } from '@/shared/components/ConfirmDialog';
import { StateBox } from '@/shared/components/StateBox';
import { ROUTES } from '@/shared/constants/routes';
import { describeApiError } from '@/shared/utils/apiErrors';

import { useClass, useClassAction } from '../api/classesApi';
import { AssignmentsPanel } from '../components/AssignmentsPanel';
import { ClassDialog } from '../components/ClassDialog';
import { MembersPanel } from '../components/MembersPanel';
import { CLASS_STATUS_LABELS } from '../types';

/** W-11: chi tiết lớp — mã lớp, học viên, bài giao. */
export function ClassDetailPage() {
  const { id = '' } = useParams();
  const cls = useClass(id);
  const action = useClassAction();
  const [editing, setEditing] = useState(false);
  const [confirm, setConfirm] = useState<'archive' | 'class-code' | null>(null);

  if (cls.isPending) return <StateBox>Đang tải…</StateBox>;
  if (cls.isError || !cls.data) return <StateBox tone="error">{describeApiError(cls.error)}</StateBox>;
  const c = cls.data;
  const archived = c.status === 'ARCHIVED';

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
        screen="W-11"
        title={c.name}
        description={c.description ?? undefined}
        actions={
          <>
            <Button variant="outline" onClick={() => setEditing(true)} disabled={archived}>
              <Pencil aria-hidden /> Sửa
            </Button>
            <Button variant="outline" onClick={() => setConfirm('archive')} disabled={archived}>
              Lưu trữ lớp
            </Button>
          </>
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
        </div>
        <div className="flex flex-wrap gap-2">
          <Badge variant={archived ? 'secondary' : 'default'}>{CLASS_STATUS_LABELS[c.status]}</Badge>
          <Badge variant="secondary">{c.joiningOpen ? 'Đang nhận thành viên' : 'Đóng nhận thành viên'}</Badge>
        </div>
      </div>
      <div className="grid items-start gap-6 2xl:grid-cols-2">
        <MembersPanel classId={id} archived={archived} />
        <AssignmentsPanel classId={id} archived={archived} />
      </div>
      <ClassDialog open={editing} value={c} onOpenChange={setEditing} />
      <ConfirmDialog
        open={confirm !== null}
        onOpenChange={(o) => !o && setConfirm(null)}
        title={confirm === 'archive' ? 'Lưu trữ lớp này?' : 'Tạo mã lớp mới?'}
        description={
          confirm === 'archive'
            ? 'Học viên không vào lớp được nữa. Bài giao đang mở vẫn mở.'
            : 'Mã cũ hết hiệu lực ngay. Học viên đã vào lớp không bị ảnh hưởng.'
        }
        confirmLabel={confirm === 'archive' ? 'Lưu trữ' : 'Tạo mã mới'}
        destructive={confirm === 'archive'}
        onConfirm={async () => {
          if (!confirm) return;
          try {
            await action.mutateAsync({ id, action: confirm });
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
