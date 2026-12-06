import { Trash2, UserPlus } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { ConfirmDialog } from '@/shared/components/ConfirmDialog';
import { DataTable, type DataTableColumn } from '@/shared/components/DataTable';
import { FormField } from '@/shared/components/FormField';
import { describeApiError } from '@/shared/utils/apiErrors';
import { formatDate } from '@/shared/utils/format';

import { useAddMembers, useMembers, useRemoveMember } from '../api/classesApi';
import type { AddMembersResult, ClassMember } from '../types';

/** Tách danh sách tên đăng nhập dán vào (xuống dòng, phẩy, chấm phẩy, khoảng trắng). */
function parseUsernames(text: string): string[] {
  return [
    ...new Set(
      text
        .split(/[\s,;]+/)
        .map((s) => s.trim())
        .filter(Boolean),
    ),
  ];
}

/** canEdit = lớp do người đang đăng nhập tạo (Duy 06/12: Training Manager chỉ xem lớp của người khác). */
export function MembersPanel({
  classId,
  archived,
  canEdit,
}: {
  classId: string;
  archived: boolean;
  canEdit: boolean;
}) {
  const members = useMembers(classId);
  const remove = useRemoveMember();
  const [adding, setAdding] = useState(false);
  const [removing, setRemoving] = useState<ClassMember | null>(null);

  const columns: DataTableColumn<ClassMember>[] = [
    { key: 'name', header: 'Họ tên', cell: (m) => m.fullName },
    {
      key: 'user',
      header: 'Tên đăng nhập',
      cell: (m) => <span className="font-mono text-xs">{m.username}</span>,
    },
    {
      key: 'joined',
      header: 'Vào lớp',
      cell: (m) => formatDate(m.joinedAt),
      className: 'hidden sm:table-cell',
    },
    ...((canEdit
      ? [
          {
            key: 'actions',
            header: <span className="sr-only">Thao tác</span>,
            className: 'text-right',
            cell: (m) => (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setRemoving(m)}
                aria-label={`Xoá ${m.fullName} khỏi lớp`}
              >
                <Trash2 aria-hidden />
              </Button>
            ),
          },
        ]
      : []) satisfies DataTableColumn<ClassMember>[]),
  ];

  return (
    <section className="grid gap-3" aria-labelledby="members-h">
      <div className="flex items-center justify-between gap-2">
        <h2 id="members-h" className="text-lg font-semibold">
          Học viên
        </h2>
        {canEdit ? (
          <Button size="sm" onClick={() => setAdding(true)} disabled={archived}>
            <UserPlus aria-hidden /> Thêm học viên
          </Button>
        ) : null}
      </div>
      <DataTable
        columns={columns}
        rows={members.data}
        getRowId={(m) => m.userId}
        loading={members.isPending}
        error={members.isError ? describeApiError(members.error) : null}
        emptyMessage="Lớp chưa có học viên."
      />
      <AddMembersDialog classId={classId} open={adding} onOpenChange={setAdding} />
      <ConfirmDialog
        open={removing !== null}
        onOpenChange={(o) => !o && setRemoving(null)}
        title="Xoá học viên khỏi lớp?"
        description={`${removing?.fullName ?? ''} sẽ không còn thấy bài giao của lớp này. Kết quả đã làm vẫn được giữ.`}
        confirmLabel="Xoá khỏi lớp"
        destructive
        onConfirm={async () => {
          if (!removing) return;
          try {
            await remove.mutateAsync({ id: classId, userId: removing.userId });
            toast.success('Đã xoá học viên khỏi lớp.');
          } catch (err) {
            toast.error(describeApiError(err));
            throw err;
          }
        }}
      />
    </section>
  );
}

function AddMembersDialog({
  classId,
  open,
  onOpenChange,
}: {
  classId: string;
  open: boolean;
  onOpenChange: (o: boolean) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        {open ? <AddMembersForm classId={classId} onClose={() => onOpenChange(false)} /> : null}
      </DialogContent>
    </Dialog>
  );
}

function AddMembersForm({ classId, onClose }: { classId: string; onClose: () => void }) {
  const add = useAddMembers();
  const [text, setText] = useState('');
  const [error, setError] = useState<string>();
  const [result, setResult] = useState<AddMembersResult>();

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const usernames = parseUsernames(text);
    if (usernames.length === 0) return setError('Nhập ít nhất một tên đăng nhập.'); // MSG-06
    if (usernames.length > 500) return setError('Mỗi lần thêm tối đa 500 tên đăng nhập.');
    setError(undefined);
    try {
      setResult(await add.mutateAsync({ id: classId, usernames }));
    } catch (err) {
      setError(describeApiError(err));
    }
  }

  if (result) {
    // MSG-32: tóm tắt số thêm được và từng tên bị bỏ qua kèm lý do
    return (
      <div className="grid gap-4">
        <DialogHeader>
          <DialogTitle>Kết quả thêm học viên</DialogTitle>
          <DialogDescription>
            Đã thêm {result.added.length} học viên, bỏ qua {result.skipped.length}.
          </DialogDescription>
        </DialogHeader>
        {result.skipped.length > 0 ? (
          <ul className="grid max-h-60 gap-1 overflow-auto rounded-md border p-3 text-sm">
            {result.skipped.map((s, i) => (
              <li key={`${s.field}-${i}`}>
                <span className="font-mono text-xs">{s.field}</span>: {s.message}
              </li>
            ))}
          </ul>
        ) : null}
        <DialogFooter>
          <Button onClick={onClose}>Đóng</Button>
        </DialogFooter>
      </div>
    );
  }

  return (
    <form onSubmit={(e) => void submit(e)} noValidate className="grid gap-4">
      <DialogHeader>
        <DialogTitle>Thêm học viên</DialogTitle>
        <DialogDescription>
          Dán tên đăng nhập, mỗi tên một dòng hoặc cách nhau bằng dấu phẩy.
        </DialogDescription>
      </DialogHeader>
      <FormField id="members-text" label="Tên đăng nhập" error={error}>
        <Textarea rows={6} value={text} onChange={(e) => setText(e.target.value)} className="font-mono" />
      </FormField>
      <DialogFooter>
        <Button type="button" variant="outline" onClick={onClose}>
          Huỷ
        </Button>
        <Button type="submit" disabled={add.isPending}>
          Thêm
        </Button>
      </DialogFooter>
    </form>
  );
}
