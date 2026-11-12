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
      <div className="mb-6 flex flex-wrap items-center gap-3 rounded-lg border p-4">
        <div className="grid gap-1">
          <span className="text-xs text-muted-foreground">Mã lớp</span>
          <span className="font-mono text-2xl tracking-widest" aria-label={`Mã lớp ${c.classCode}`}>
            {c.classCode}
          </span>
        </div>
        <Button variant="outline" size="sm" onClick={() => void copyCode()}>
          <Copy aria-hidden /> Chép mã
        </Button>
        <Button variant="outline" size="sm" onClick={() => setConfirm('class-code')} disabled={archived}>
          <RefreshCw aria-hidden /> Tạo mã mới
        </Button>
        <div className="ml-auto flex flex-wrap gap-2">
          <Badge variant={archived ? 'secondary' : 'default'}>{CLASS_STATUS_LABELS[c.status]}</Badge>
          <Badge variant="secondary">{c.joiningOpen ? 'Đang nhận thành viên' : 'Đóng nhận thành viên'}</Badge>
        </div>
      </div>
      <div className="grid gap-8">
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
