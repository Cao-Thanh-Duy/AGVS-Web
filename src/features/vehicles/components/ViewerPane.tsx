import { Box, LoaderCircle } from 'lucide-react';
import { lazy, Suspense, type ComponentProps, type ReactNode, type Ref } from 'react';

import { Button } from '@/components/ui/button';
import { describeApiError } from '@/shared/utils/apiErrors';
import { cn } from '@/shared/utils/cn';

import { modelFilePath } from '../api/authoringApi';
import type { VehicleModel } from '../types';

import type { ModelViewer as Viewer, ModelViewerHandle } from './ModelViewer';
import { PlaybackBar } from './PlaybackBar';

// three.js nặng: chỉ nạp khi mở màn soạn
const ModelViewer = lazy(() => import('./ModelViewer').then((m) => ({ default: m.ModelViewer })));

interface ViewerPaneProps extends Omit<ComponentProps<typeof Viewer>, 'path' | 'ref'> {
  vehicleId: string;
  model: VehicleModel | undefined;
  /** File model khác bản của máy chủ (xe có sẵn: model Unity xuất, file tĩnh của Web). */
  path?: string;
  pending: boolean;
  error: unknown;
  onRetry: () => void;
  onUpload: () => void;
  /** Đang có dòng thời gian bên dưới. */
  captionOnly: boolean;
  /** Viền sáng: lần bấm kế tiếp lên model có tác dụng riêng. */
  highlighted: boolean;
  /** Lớp nổi trên model: lời nhắc, menu của mảnh. */
  children?: ReactNode;
  ref?: Ref<ModelViewerHandle>;
  /** Chữ khi chưa có model; có thì không hiện nút Tải model (khung chỉ để xem). */
  emptyText?: string;
}

/** Khung model ở giữa màn soạn, kèm trạng thái chưa có model / đang tải. */
export function ViewerPane({
  vehicleId,
  model,
  path,
  pending,
  error,
  onRetry,
  onUpload,
  captionOnly,
  highlighted,
  children,
  ref,
  emptyText,
  ...viewer
}: ViewerPaneProps) {
  return (
    <section
      aria-label="Model 3D"
      className={cn(
        'relative h-[24rem] min-w-0 overflow-hidden rounded-2xl border bg-[radial-gradient(70%_55%_at_50%_60%,var(--p-card),var(--p-surface))] lg:h-auto lg:flex-1',
        highlighted ? 'border-brand' : 'border-border',
      )}
    >
      {path || model ? (
        <>
          <Suspense fallback={<Centered />}>
            <ModelViewer ref={ref} path={path ?? modelFilePath(vehicleId, model?.id ?? '')} {...viewer} />
          </Suspense>
          <PlaybackBar clock={viewer.clock} captionOnly={captionOnly} />
          {children}
        </>
      ) : pending ? (
        <Centered />
      ) : (
        <div className="grid size-full place-items-center p-6 text-center">
          <div className="grid justify-items-center gap-3">
            <Box className="size-10 text-muted-foreground" aria-hidden />
            <p className="text-sm text-muted-foreground">
              {error
                ? describeApiError(error)
                : (emptyText ?? 'Chưa có model 3D. Tải file .glb để bắt đầu gán bộ phận.')}
            </p>
            {emptyText && !error ? null : (
              <Button onClick={error ? onRetry : onUpload}>{error ? 'Thử lại' : 'Tải model'}</Button>
            )}
          </div>
        </div>
      )}
    </section>
  );
}

function Centered() {
  return (
    <div className="grid size-full place-items-center" role="status">
      <LoaderCircle className="size-5 animate-spin text-muted-foreground" aria-label="Đang tải" />
    </div>
  );
}

export function Notice({ children }: { children: ReactNode }) {
  return (
    <div
      role="status"
      className="absolute inset-x-3 bottom-3 mx-auto flex w-fit max-w-[calc(100%-1.5rem)] flex-wrap items-center justify-center gap-2 rounded-3xl border border-border bg-card py-2 pr-2 pl-4 text-sm"
    >
      {children}
    </div>
  );
}
