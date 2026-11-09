import { Link } from 'react-router';

import { Button } from '@/components/ui/button';
import { ROUTES } from '@/shared/constants/routes';

export function PortalNotFoundPage() {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-3 py-16 text-center">
      <p className="font-mono text-sm text-muted-foreground">404</p>
      <h1 className="text-xl font-semibold">Không tìm thấy trang</h1>
      <p className="text-sm text-muted-foreground">Đường dẫn này không tồn tại hoặc đã được đổi.</p>
      <Button asChild variant="outline">
        <Link to={ROUTES.portal}>Về trang tổng quan</Link>
      </Button>
    </div>
  );
}
