import { LoaderCircle } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';

import { toApiError } from '@/api/client';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { NativeSelect } from '@/components/ui/native-select';
import { Textarea } from '@/components/ui/textarea';
import { ROLE_LABELS } from '@/features/auth';
import { ConfirmDialog } from '@/shared/components/ConfirmDialog';
import { FormField } from '@/shared/components/FormField';
import { describeApiError } from '@/shared/utils/apiErrors';

import { useAssignRole } from '../api/usersApi';
import { ASSIGNABLE_ROLES, type User, type UserRole } from '../types';
import { lastAdminMessage } from '../utils/messages';

interface RoleDialogProps {
  user: User | null;
  onClose: () => void;
  onBlocked: (message: { title: string; description: string }) => void;
}

/** Đổi vai trò (SRS 3.3.3): chọn vai trò mới → xác nhận MSG-69 → Backend thu hồi phiên của người đó (BR-36). */
export function RoleDialog({ user, onClose, onBlocked }: RoleDialogProps) {
  return (
    <Dialog open={user !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-md">
        {user ? <RoleForm key={user.id} user={user} onClose={onClose} onBlocked={onBlocked} /> : null}
      </DialogContent>
    </Dialog>
  );
}

function RoleForm({ user, onClose, onBlocked }: RoleDialogProps & { user: User }) {
  const assign = useAssignRole();
  const [role, setRole] = useState<UserRole>(ASSIGNABLE_ROLES.find((r) => r !== user.role) ?? 'TRAINEE');
  const [reason, setReason] = useState('');
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    setError(null);
    try {
      await assign.mutateAsync({
        id: user.id,
        body: { role, reason: reason.trim() || undefined, rowVersion: user.rowVersion },
      });
      toast.success('Đã lưu thành công.'); // MSG-09
      onClose();
    } catch (e) {
      setConfirming(false);
      if (toApiError(e)?.code === 'LAST_ADMIN') {
        onClose();
        onBlocked(lastAdminMessage);
        return;
      }
      setError(describeApiError(e));
    }
  }

  return (
    <form
      noValidate
      className="grid gap-5"
      onSubmit={(e) => {
        e.preventDefault();
        setConfirming(true);
      }}
    >
      <DialogHeader>
        <DialogTitle>Đổi vai trò</DialogTitle>
        <DialogDescription>
          <span className="font-medium text-foreground">{user.fullName}</span> ·{' '}
          <span className="font-mono">{user.username}</span> đang là {ROLE_LABELS[user.role]}.
        </DialogDescription>
      </DialogHeader>
      <FormField id="role-new" label="Vai trò mới">
        <NativeSelect value={role} onChange={(e) => setRole(e.target.value as UserRole)}>
          {ASSIGNABLE_ROLES.filter((r) => r !== user.role).map((r) => (
            <option key={r} value={r}>
              {ROLE_LABELS[r]}
            </option>
          ))}
        </NativeSelect>
      </FormField>
      <FormField id="role-reason" label="Lý do (không bắt buộc)" hint="Ghi vào nhật ký kiểm tra.">
        <Textarea value={reason} onChange={(e) => setReason(e.target.value)} rows={2} maxLength={500} />
      </FormField>
      {error ? (
        <p role="alert" className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {error}
        </p>
      ) : null}
      <DialogFooter>
        <Button type="button" variant="outline" onClick={onClose} disabled={assign.isPending}>
          Huỷ
        </Button>
        <Button type="submit" disabled={assign.isPending}>
          {assign.isPending ? <LoaderCircle className="animate-spin" aria-hidden /> : null}
          Đổi vai trò
        </Button>
      </DialogFooter>
      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title="Xác nhận đổi vai trò"
        // MSG-69
        description={`Đổi vai trò của ${user.fullName} từ ${ROLE_LABELS[user.role]} sang ${ROLE_LABELS[role]}? Người này sẽ bị đăng xuất và phải đăng nhập lại.`}
        confirmLabel="Đổi vai trò"
        onConfirm={submit}
      />
    </form>
  );
}
