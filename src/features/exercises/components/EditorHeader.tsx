import { ArrowRight, CircleCheck, Link2Off, Pencil, TriangleAlert } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

import { NativeSelect } from '@/components/ui/native-select';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/shared/utils/cn';

import { TIME_OF_DAY_LABELS, type TimeOfDay } from '../types';
import type { StageContinuity } from '../utils/continuity';
import type { FieldTarget } from '../utils/draft';

import { NumberField } from './NumberField';

interface NumberStatProps {
  label: string;
  value: number;
  unit: string;
  hint: string;
  /** Dòng phụ luôn hiện dưới ô (vd. tổng thời gian ước tính các giai đoạn). */
  note?: string;
  error?: string;
  readOnly: boolean;
  /** Mở sẵn ô sửa (bấm một vấn đề ở danh sách vấn đề); n tăng mỗi lần mở. */
  openSignal?: number;
  onChange: (value: number) => void;
}

/**
 * Ô số liệu trên đầu trang soạn bài, sửa được tại chỗ (bố cục A thay tab Môi trường): bấm để hiện ô nhập, Enter / rời ô để
 * đóng. Lỗi hiện ngay dưới ô.
 */
export function NumberStat({
  label,
  value,
  unit,
  hint,
  note,
  error,
  readOnly,
  openSignal,
  onChange,
}: NumberStatProps) {
  const [editing, setEditing] = useState(false);
  const [seenSignal, setSeenSignal] = useState(openSignal);
  const boxRef = useRef<HTMLDivElement>(null);
  // yêu cầu mở mới từ danh sách vấn đề: mở ô sửa ngay trong lúc render (không đồng bộ state bằng effect)
  if (openSignal !== seenSignal) {
    setSeenSignal(openSignal);
    if (openSignal) setEditing(true);
  }
  useEffect(() => {
    if (editing) boxRef.current?.querySelector('input')?.focus();
  }, [editing]);
  const id = `stat-${label}`;
  return (
    <div className="grid gap-0.5">
      <span
        id={id}
        className="text-[length:var(--stat-label,0.75rem)] whitespace-nowrap text-muted-foreground"
      >
        {label}
      </span>
      {editing && !readOnly ? (
        <div
          ref={boxRef}
          className="flex items-center gap-1.5"
          onBlur={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setEditing(false);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === 'Escape') setEditing(false);
          }}
        >
          <NumberField
            value={value}
            aria-label={label}
            className={cn('h-9 w-20 text-lg', error && 'border-destructive')}
            onChange={(v) => onChange(v ?? Number.NaN)}
          />
          <span className="text-sm text-muted-foreground">{unit}</span>
        </div>
      ) : (
        <button
          type="button"
          aria-labelledby={id}
          aria-describedby={error ? `${id}-err` : undefined}
          disabled={readOnly}
          onClick={() => setEditing(true)}
          title={readOnly ? undefined : `Sửa ${label.toLowerCase()} · ${hint}`}
          className={cn(
            'group inline-flex h-9 items-center gap-1.5 rounded-full text-left whitespace-nowrap text-[length:var(--stat-size,1.25rem)] outline-none focus-visible:ring-2 focus-visible:ring-ring',
            !readOnly && 'cursor-pointer hover:text-foreground/80',
            error && 'text-destructive',
          )}
        >
          {Number.isFinite(value) ? value : '—'} {unit}
          {readOnly ? null : <Pencil className="size-3.5 opacity-40 group-hover:opacity-80" aria-hidden />}
        </button>
      )}
      {error ? (
        <span id={`${id}-err`} className="max-w-56 text-xs text-destructive">
          {error}
        </span>
      ) : editing ? (
        <span className="text-xs text-muted-foreground">{hint}</span>
      ) : note ? (
        <span className="text-xs whitespace-nowrap text-muted-foreground">{note}</span>
      ) : null}
    </div>
  );
}

interface TimeStatProps {
  value: TimeOfDay;
  readOnly: boolean;
  onChange: (value: TimeOfDay) => void;
}

/** Thời điểm trong ngày: ô chọn gọn ngay trên hàng số liệu. */
export function TimeOfDayStat({ value, readOnly, onChange }: TimeStatProps) {
  return (
    <div className="grid gap-0.5">
      <label
        htmlFor="stat-tod"
        className="text-[length:var(--stat-label,0.75rem)] whitespace-nowrap text-muted-foreground"
      >
        Thời gian trong ngày
      </label>
      <div className="w-[calc(var(--stat-size,1.25rem)*7.8)]">
        <NativeSelect
          id="stat-tod"
          value={value}
          disabled={readOnly}
          className="h-9 rounded-full border-transparent bg-transparent py-0 pl-0 text-[length:var(--stat-size,1.25rem)] leading-9 shadow-none hover:bg-secondary"
          onChange={(e) => onChange(e.target.value as TimeOfDay)}
        >
          {(Object.keys(TIME_OF_DAY_LABELS) as TimeOfDay[]).map((t) => (
            <option key={t} value={t}>
              {TIME_OF_DAY_LABELS[t]}
            </option>
          ))}
        </NativeSelect>
      </div>
    </div>
  );
}

export interface Issue {
  message: string;
  where: string;
  target: FieldTarget;
}

interface IssuesChipProps {
  issues: readonly Issue[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onPick: (issue: Issue) => void;
}

/** Chip "N vấn đề" (bố cục A thay tab Xem lại): bấm để xem danh sách, bấm một vấn đề để tới đúng chỗ sửa. */
export function IssuesChip({ issues, open, onOpenChange, onPick }: IssuesChipProps) {
  if (issues.length === 0)
    return (
      <span className="inline-flex h-9 items-center gap-1.5 rounded-full bg-success/12 px-3 text-sm font-medium text-success">
        <CircleCheck className="size-4" aria-hidden /> Đủ điều kiện nộp
      </span>
    );
  return (
    <DropdownMenu open={open} onOpenChange={onOpenChange}>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full bg-destructive/12 px-3 text-sm font-medium text-destructive outline-none hover:bg-destructive/18 focus-visible:ring-2 focus-visible:ring-ring"
        >
          <TriangleAlert className="size-4" aria-hidden /> {issues.length} vấn đề
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        className="max-h-[60vh] w-[min(26rem,calc(100vw-2rem))] overflow-y-auto"
      >
        <DropdownMenuLabel>Cần sửa trước khi nộp duyệt</DropdownMenuLabel>
        {issues.map((issue, i) => (
          <DropdownMenuItem key={i} onSelect={() => onPick(issue)} className="items-start gap-3 py-2">
            <span className="grid min-w-0 flex-1 gap-0.5">
              <span className="text-[11px] font-medium text-muted-foreground">{issue.where}</span>
              <span className="text-sm leading-snug">{issue.message}</span>
            </span>
            <ArrowRight className="mt-4 size-4 flex-none text-muted-foreground" aria-label="Tới chỗ sửa" />
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

interface ContinuityChipProps {
  /** Chỉ các cặp giai đoạn chưa liền mạch. */
  gaps: readonly StageContinuity[];
  onPick: (toStage: number) => void;
}

/**
 * Chip "N chỗ chưa liền mạch" (GĐ3, contract.35): cuối giai đoạn trước khác đầu giai đoạn sau (chỗ đỗ, máy, móc kéo…).
 * Chỉ cảnh báo, không chặn nộp — mô phỏng tự chuyển cảnh và đặt lại xe khi không khớp.
 */
export function ContinuityChip({ gaps, onPick }: ContinuityChipProps) {
  if (gaps.length === 0) return null;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border border-border bg-card px-3 text-sm font-medium text-foreground outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"
        >
          {/* Duy 06/12: chỉ là lời nhắc, để trung tính (trắng) thay vì vàng cảnh báo */}
          <Link2Off className="size-4 text-foreground" aria-hidden /> {gaps.length} chỗ chưa liền mạch
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        className="max-h-[60vh] w-[min(28rem,calc(100vw-2rem))] overflow-y-auto"
      >
        <DropdownMenuLabel className="grid gap-0.5">
          Giai đoạn sau không bắt đầu đúng chỗ giai đoạn trước kết thúc
          <span className="text-xs font-normal text-muted-foreground">
            Vẫn nộp được: mô phỏng sẽ chuyển cảnh và đặt lại xe. Đổi thứ tự, cách làm hoặc thêm giai đoạn nối
            để bài liền mạch.
          </span>
        </DropdownMenuLabel>
        {gaps.map((g) => (
          <DropdownMenuItem
            key={`${g.fromStage}-${g.toStage}`}
            onSelect={() => onPick(g.toStage)}
            className="items-start gap-3 py-2"
          >
            <span className="grid min-w-0 flex-1 gap-1">
              <span className="text-[11px] font-medium text-muted-foreground">
                Giai đoạn {g.fromStage} → {g.toStage}
                {g.fromBranch || g.toBranch
                  ? ` · so theo ${[g.fromBranch, g.toBranch].filter(Boolean).join(' / ')}`
                  : ''}
              </span>
              <ul className="grid gap-0.5 text-sm leading-snug">
                {g.differences.map((d) => (
                  <li key={d}>{d}</li>
                ))}
              </ul>
            </span>
            <ArrowRight className="mt-4 size-4 flex-none text-muted-foreground" aria-label="Tới giai đoạn" />
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
