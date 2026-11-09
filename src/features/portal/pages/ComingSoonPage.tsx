import { Construction } from 'lucide-react';

import { PageHeader } from '../components/PageHeader';

/** Chỗ giữ route cho màn hình chưa làm — mỗi task WEB-xx thay bằng trang thật. */
export function ComingSoonPage({ title, screen }: { title: string; screen?: string }) {
  return (
    <>
      <PageHeader title={title} screen={screen} />
      <div className="flex flex-col items-center gap-3 rounded-lg border border-dashed border-border py-16 text-center">
        <Construction className="size-8 text-muted-foreground" aria-hidden />
        <p className="font-medium">Màn hình này đang được xây dựng</p>
        <p className="max-w-sm text-sm text-muted-foreground">
          Chức năng sẽ có trong các bản cập nhật tới của Portal.
        </p>
      </div>
    </>
  );
}
