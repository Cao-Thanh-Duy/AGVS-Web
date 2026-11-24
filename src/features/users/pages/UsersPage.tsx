import {
  FileUp,
  KeyRound,
  MoreHorizontal,
  Pencil,
  Plus,
  Power,
  RotateCcw,
  Search,
  UserCog,
} from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router';
import { toast } from 'sonner';

import { toApiError } from '@/api/client';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';
import { ROLE_LABELS } from '@/features/auth';
import { PageHeader } from '@/features/portal';
import { ConfirmDialog } from '@/shared/components/ConfirmDialog';
import { DataTable, type DataTableColumn } from '@/shared/components/DataTable';
import { FormField } from '@/shared/components/FormField';
import { MessageDialog } from '@/shared/components/MessageDialog';
import { describeApiError } from '@/shared/utils/apiErrors';
import { formatDateTime } from '@/shared/utils/format';

import { useResetPassword, useUpdateUser, useUsers } from '../api/usersApi';
import { ImportDialog } from '../components/ImportDialog';
import { RoleDialog } from '../components/RoleDialog';
import { TemporaryPasswordDialog } from '../components/TemporaryPasswordDialog';
import { UserEditorDialog } from '../components/UserEditorDialog';
import {
  ROLES,
  STATUS_LABELS,
  type AccountStatus,
  type TemporaryPassword,
  type User,
  type UserFilters,
  type UserRole,
} from '../types';
import { lastAdminMessage } from '../utils/messages';

/** Tài khoản hệ thống của Backend (chủ bài định sẵn), không phải người dùng thật. */
const SYSTEM_USERNAME = 'agvs-system';
const PAGE_SIZE = 20;
const SORTS = [
  { value: '-createdAt', label: 'Mới tạo trước' },
  { value: 'fullName', label: 'Họ tên A–Z' },
  { value: 'username', label: 'Tên đăng nhập A–Z' },
  { value: '-lastLoginAt', label: 'Đăng nhập gần nhất' },
] as const;

type Message = { title: string; description: string };

/** W-03 User Management (SRS 3.3): tìm, lọc, tạo, sửa, vô hiệu hoá, đổi vai trò, mật khẩu tạm, import. */
export function UsersPage() {
  const [params, setParams] = useSearchParams();
  const filters: UserFilters = {
    page: Math.max(1, Number(params.get('page')) || 1),
    pageSize: PAGE_SIZE,
    q: params.get('q') ?? undefined,
    role: (params.get('role') as UserRole | null) ?? undefined,
    status: (params.get('status') as AccountStatus | null) ?? undefined,
    sort: params.get('sort') ?? undefined,
  };
  const users = useUsers(filters);
  const update = useUpdateUser();
  const reset = useResetPassword();
  // mốc "bây giờ" cố định khi mở trang, để đánh dấu tài khoản đang bị khoá mà render vẫn thuần
  const [now] = useState(() => Date.now());

  const [editing, setEditing] = useState<User | 'new' | null>(null);
  const [importing, setImporting] = useState(false);
  const [roleUser, setRoleUser] = useState<User | null>(null);
  const [toggling, setToggling] = useState<User | null>(null);
  const [resetting, setResetting] = useState<User | null>(null);
  const [password, setPassword] = useState<{ user: User; password: TemporaryPassword } | null>(null);
  const [message, setMessage] = useState<Message | null>(null);
  const [search, setSearch] = useState(filters.q ?? '');

  function setFilter(key: 'q' | 'role' | 'status' | 'sort' | 'page', value: string) {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    // đổi bộ lọc thì về trang 1
    if (key !== 'page') next.delete('page');
    setParams(next, { replace: key !== 'page' });
  }

  function onSearch(e: FormEvent) {
    e.preventDefault();
    setFilter('q', search.trim());
  }

  async function toggleStatus() {
    if (!toggling) return;
    const next: AccountStatus = toggling.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
    try {
      await update.mutateAsync({
        id: toggling.id,
        body: {
          fullName: toggling.fullName,
          email: toggling.email,
          status: next,
          rowVersion: toggling.rowVersion,
        },
      });
      toast.success('Đã lưu thành công.'); // MSG-09
    } catch (error) {
      if (toApiError(error)?.code === 'LAST_ADMIN') {
        setToggling(null);
        setMessage(lastAdminMessage);
        return;
      }
      toast.error(describeApiError(error));
      throw error;
    }
  }

  async function resetPassword() {
    if (!resetting) return;
    try {
      const result = await reset.mutateAsync(resetting.id);
      setPassword({ user: resetting, password: result });
    } catch (error) {
      toast.error(describeApiError(error));
      throw error;
    }
  }

  // Chủ của 29 bài định sẵn do Backend tạo (ContentSeedService), luôn vô hiệu: chỉ để xem, không thao tác
  const isSystem = (u: User) => u.username === SYSTEM_USERNAME;

  const columns: DataTableColumn<User>[] = [
    {
      key: 'name',
      header: 'Người dùng',
      cell: (u) => (
        <div className="grid gap-0.5">
          <span className="flex flex-wrap items-center gap-2 font-medium">
            {u.fullName}
            {isSystem(u) ? <Badge variant="secondary">Tài khoản hệ thống</Badge> : null}
          </span>
          <span className="font-mono text-xs break-all text-muted-foreground">{u.username}</span>
        </div>
      ),
    },
    {
      key: 'email',
      header: 'Email',
      cell: (u) => <span className="break-all">{u.email}</span>,
      className: 'hidden md:table-cell',
    },
    { key: 'role', header: 'Vai trò', cell: (u) => ROLE_LABELS[u.role], className: 'hidden sm:table-cell' },
    {
      key: 'status',
      header: 'Trạng thái',
      cell: (u) => (
        <div className="flex flex-wrap gap-1">
          {u.status === 'ACTIVE' ? (
            <Badge variant="success">{STATUS_LABELS.ACTIVE}</Badge>
          ) : (
            <Badge variant="secondary">{STATUS_LABELS.INACTIVE}</Badge>
          )}
          {u.lockedUntil && new Date(u.lockedUntil).getTime() > now ? (
            <Badge variant="destructive">Đang khoá</Badge>
          ) : null}
          {u.mustChangePassword ? <Badge variant="info">Chờ đổi mật khẩu</Badge> : null}
        </div>
      ),
    },
    {
      key: 'lastLogin',
      header: 'Đăng nhập gần nhất',
      cell: (u) => (
        <span className="font-mono text-xs">
          {u.lastLoginAt ? formatDateTime(u.lastLoginAt) : 'Chưa đăng nhập'}
        </span>
      ),
      className: 'hidden lg:table-cell',
    },
    {
      key: 'actions',
      header: <span className="sr-only">Thao tác</span>,
      className: 'w-12 text-right',
      cell: (u) =>
        isSystem(u) ? null : (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="sm" aria-label={`Thao tác với ${u.username}`}>
                <MoreHorizontal aria-hidden />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onSelect={() => setEditing(u)}>
                <Pencil aria-hidden /> Sửa
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => setRoleUser(u)}>
                <UserCog aria-hidden /> Đổi vai trò
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => setResetting(u)}>
                <KeyRound aria-hidden /> Cấp mật khẩu tạm
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              {u.status === 'ACTIVE' ? (
                <DropdownMenuItem variant="destructive" onSelect={() => setToggling(u)}>
                  <Power aria-hidden /> Vô hiệu hoá
                </DropdownMenuItem>
              ) : (
                <DropdownMenuItem onSelect={() => setToggling(u)}>
                  <RotateCcw aria-hidden /> Kích hoạt lại
                </DropdownMenuItem>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        ),
    },
  ];

  const hasFilter = Boolean(filters.q || filters.role || filters.status);

  return (
    <>
      <PageHeader
        title="Người dùng"
        description="Tài khoản của quản trị viên, quản lý đào tạo, giảng viên và học viên. Tài khoản không bị xoá, chỉ vô hiệu hoá."
        actions={
          <>
            <Button variant="outline" onClick={() => setImporting(true)}>
              <FileUp aria-hidden /> Import
            </Button>
            <Button onClick={() => setEditing('new')}>
              <Plus aria-hidden /> Tạo tài khoản
            </Button>
          </>
        }
      />

      <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_1fr]">
        <form onSubmit={onSearch} role="search" className="grid gap-2">
          <Label htmlFor="filter-q">Tìm kiếm</Label>
          <div className="flex gap-2">
            <Input
              id="filter-q"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Họ tên, tên đăng nhập hoặc email"
              type="search"
            />
            <Button type="submit" variant="outline" aria-label="Tìm">
              <Search aria-hidden />
            </Button>
          </div>
        </form>
        <FormField id="filter-role" label="Vai trò">
          <NativeSelect value={filters.role ?? ''} onChange={(e) => setFilter('role', e.target.value)}>
            <option value="">Mọi vai trò</option>
            {ROLES.map((r) => (
              <option key={r} value={r}>
                {ROLE_LABELS[r]}
              </option>
            ))}
          </NativeSelect>
        </FormField>
        <FormField id="filter-status" label="Trạng thái">
          <NativeSelect value={filters.status ?? ''} onChange={(e) => setFilter('status', e.target.value)}>
            <option value="">Mọi trạng thái</option>
            <option value="ACTIVE">{STATUS_LABELS.ACTIVE}</option>
            <option value="INACTIVE">{STATUS_LABELS.INACTIVE}</option>
          </NativeSelect>
        </FormField>
        <FormField id="filter-sort" label="Sắp xếp">
          <NativeSelect
            value={filters.sort ?? '-createdAt'}
            onChange={(e) => setFilter('sort', e.target.value)}
          >
            {SORTS.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </NativeSelect>
        </FormField>
      </div>

      <DataTable
        columns={columns}
        rows={users.data?.items}
        getRowId={(u) => u.id}
        loading={users.isFetching}
        error={users.isError ? describeApiError(users.error) : null}
        emptyMessage={hasFilter ? 'Không có tài khoản khớp bộ lọc.' : 'Chưa có tài khoản nào.'}
        caption="Danh sách người dùng"
        pagination={
          users.data
            ? {
                page: users.data.page,
                pageSize: users.data.pageSize,
                total: users.data.total,
                onPageChange: (page) => setFilter('page', String(page)),
              }
            : undefined
        }
      />

      <UserEditorDialog
        open={editing !== null}
        user={editing === 'new' ? null : editing}
        onOpenChange={(open) => !open && setEditing(null)}
        onBlocked={setMessage}
      />
      <RoleDialog user={roleUser} onClose={() => setRoleUser(null)} onBlocked={setMessage} />
      <ImportDialog open={importing} onOpenChange={setImporting} />
      <ConfirmDialog
        open={toggling !== null}
        onOpenChange={(open) => !open && setToggling(null)}
        title={toggling?.status === 'ACTIVE' ? 'Vô hiệu hoá tài khoản' : 'Kích hoạt lại tài khoản'}
        // MSG-10
        description={
          toggling?.status === 'ACTIVE'
            ? `Bạn có chắc muốn vô hiệu hoá ${toggling.fullName} (${toggling.username})? Người này bị đăng xuất ngay và không đăng nhập được tới khi kích hoạt lại.`
            : `Bạn có chắc muốn kích hoạt lại ${toggling?.fullName ?? ''} (${toggling?.username ?? ''})?`
        }
        confirmLabel={toggling?.status === 'ACTIVE' ? 'Vô hiệu hoá' : 'Kích hoạt lại'}
        destructive={toggling?.status === 'ACTIVE'}
        onConfirm={toggleStatus}
      />
      <ConfirmDialog
        open={resetting !== null}
        onOpenChange={(open) => !open && setResetting(null)}
        title="Cấp mật khẩu tạm"
        description={`Cấp mật khẩu tạm cho ${resetting?.fullName ?? ''}? Mật khẩu cũ hết hiệu lực, tài khoản được mở khoá và người này phải đổi mật khẩu khi đăng nhập. Mật khẩu tạm có hiệu lực 72 giờ.`}
        confirmLabel="Cấp mật khẩu tạm"
        onConfirm={resetPassword}
      />
      <TemporaryPasswordDialog result={password} onClose={() => setPassword(null)} />
      <MessageDialog message={message} onClose={() => setMessage(null)} />
    </>
  );
}
