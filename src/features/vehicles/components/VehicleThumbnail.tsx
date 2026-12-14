import { Box } from 'lucide-react';

import { cn } from '@/shared/utils/cn';

import { useThumbnail } from '../api/authoringApi';

/** Ảnh đại diện của phương tiện tự thêm; chưa có thì biểu tượng khối 3D. */
export function VehicleThumbnail({ path, className }: { path?: string | null; className?: string }) {
  const image = useThumbnail(path);
  return image.data ? (
    <img src={image.data} alt="" className={cn('size-full object-contain p-2', className)} />
  ) : (
    <span className={cn('grid size-full place-items-center text-muted-foreground', className)}>
      <Box className="size-10" aria-hidden />
    </span>
  );
}
