import { ShieldX } from 'lucide-react';
import { Link } from 'react-router';

import { Button } from '@/components/ui/button';
import { ROUTES } from '@/shared/constants/routes';

/** MSG-30 trong khung Portal: vai trò hiện tại không được mở màn hình này. */
export function NoAccess() {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-3 py-16 text-center">
      <ShieldX className="size-10 text-destructive" aria-hidden />
      <h1 className="text-xl font-semibold">Bạn không có quyền truy cập màn hình này</h1>
      <p className="text-sm text-muted-foreground">
        Vai trò của bạn không được dùng chức năng này. Cần quyền thì liên hệ quản trị viên.
      </p>
      <Button asChild variant="outline">
        <Link to={ROUTES.portal}>Về trang tổng quan</Link>
      </Button>
    </div>
  );
}
