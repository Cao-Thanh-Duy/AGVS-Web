import { ArrowLeft, Check, CircleAlert, LoaderCircle } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router';

import { ROUTES } from '@/shared/constants/routes';
import { cn } from '@/shared/utils/cn';

import { nounOf, type VehicleDetail, type VehicleReadiness } from '../types';

import { PublishControl } from './PublishControl';
import { VehicleStatusBadge } from './VehicleStatusBadge';

export type EditorStage = 'model' | 'parts' | 'actions';

interface EditorHeaderProps {
  vehicle: VehicleDetail;
  readiness: VehicleReadiness | undefined;
  actionCount: number;
  stage: EditorStage;
  saving: boolean;
  dirty: boolean;
  /** Tới một bước; `issue` là mục còn thiếu đầu tiên của bước đó. */
  onStage: (stage: EditorStage, issue: string | null) => void;
  onOpenIssue: (field: string) => void;
  /** Chuyển giữa các phần của màn Quản lý. */
  tabs?: ReactNode;
}

/** Đầu màn soạn: tên, bốn bước từ model tới đưa vào sử dụng, đã lưu hay chưa. */
export function EditorHeader({
  vehicle,
  readiness,
  actionCount,
  stage,
  saving,
  dirty,
  onStage,
  onOpenIssue,
  tabs,
}: EditorHeaderProps) {
  const issues = readiness?.issues ?? [];
  const firstOf = (prefix: string) => issues.find((i) => i.field.split('.')[0] === prefix)?.field ?? null;
  const steps: { id: EditorStage; label: string; count?: number; done: boolean; issue: string | null }[] = [
    { id: 'model', label: 'Model', done: Boolean(vehicle.currentModelId), issue: firstOf('model') },
    {
      id: 'parts',
      label: 'Bộ phận',
      count: vehicle.components.length,
      done: vehicle.components.length > 0,
      issue: firstOf('components'),
    },
    {
      id: 'actions',
      label: 'Hoạt động',
      count: actionCount,
      done: actionCount > 0,
      issue: firstOf('actions'),
    },
  ];
  return (
    <header className="flex flex-wrap items-center gap-x-4 gap-y-2">
      <div className="flex min-w-0 items-center gap-2">
        <Link
          to={`${ROUTES.vehicles}?vehicle=${vehicle.id}`}
          aria-label={`Về thông tin ${nounOf(vehicle)}`}
          title={`Về thông tin ${nounOf(vehicle)}`}
          className="grid size-9 shrink-0 place-items-center rounded-full outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"
        >
          <ArrowLeft className="size-4" aria-hidden />
        </Link>
        <h1 className="min-w-0 truncate text-lg font-semibold tracking-tight">{vehicle.name}</h1>
        <VehicleStatusBadge status={vehicle.status} />
      </div>
      {tabs}
      <ol className="m-0 flex list-none items-center gap-1 overflow-x-auto p-0" aria-label="Các bước">
        {steps.map((s, i) => (
          <li key={s.id} className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={() => onStage(s.id, s.issue)}
              aria-current={s.id === stage ? 'step' : undefined}
              title={s.issue ? 'Còn thiếu, bấm để tới chỗ cần sửa' : undefined}
              className={cn(
                'flex h-8 cursor-pointer items-center gap-1.5 rounded-full px-3 text-xs font-medium outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring',
                s.id === stage && 'bg-muted',
              )}
            >
              <StepMark index={i + 1} done={s.done} issue={s.issue !== null} />
              {s.label}
              {s.count === undefined ? null : (
                <span className="font-mono text-muted-foreground">{s.count}</span>
              )}
            </button>
            <span className="h-px w-3 bg-border" aria-hidden />
          </li>
        ))}
        <li className="flex h-8 shrink-0 items-center gap-1.5 px-2 text-xs font-medium">
          <StepMark index={4} done={vehicle.status === 'ACTIVE'} issue={false} /> Sử dụng
        </li>
      </ol>
      <div className="ml-auto flex flex-wrap items-center gap-2">
        <span role="status" className="flex items-center gap-1 text-xs text-muted-foreground">
          {saving ? (
            <>
              <LoaderCircle className="size-3.5 animate-spin" aria-hidden /> Đang lưu…
            </>
          ) : dirty ? (
            'Có thay đổi chưa lưu'
          ) : (
            <>
              <Check className="size-3.5" aria-hidden /> Đã lưu
            </>
          )}
        </span>
        <PublishControl vehicle={vehicle} readiness={readiness} onOpenIssue={onOpenIssue} />
      </div>
    </header>
  );
}

function StepMark({ index, done, issue }: { index: number; done: boolean; issue: boolean }) {
  if (issue) return <CircleAlert className="size-4 text-destructive" aria-label="Còn thiếu" />;
  return (
    <span
      className={cn(
        'grid size-4 place-items-center rounded-full font-mono text-[0.625rem]',
        done ? 'bg-success text-background' : 'bg-muted text-muted-foreground',
      )}
    >
      {done ? <Check className="size-3" aria-label="Xong" /> : index}
    </span>
  );
}
