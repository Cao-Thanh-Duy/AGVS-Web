import { FileUp } from 'lucide-react';
import { useState } from 'react';

import { cn } from '@/shared/utils/cn';
import { formatBytes } from '@/shared/utils/format';

interface FileDropProps {
  id: string;
  file: File | null;
  disabled?: boolean;
  onPick: (file: File) => void;
}

/** Ô chọn file GLB: bấm hoặc kéo thả. */
export function FileDrop({ id, file, disabled, onPick }: FileDropProps) {
  const [over, setOver] = useState(false);
  return (
    <label
      htmlFor={id}
      onDragOver={(e) => {
        e.preventDefault();
        if (!disabled) setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setOver(false);
        const dropped = e.dataTransfer.files[0];
        if (dropped && !disabled) onPick(dropped);
      }}
      className={cn(
        'grid cursor-pointer place-items-center gap-2 rounded-2xl border border-dashed px-4 py-8 text-center text-sm transition-colors focus-within:ring-2 focus-within:ring-ring',
        over ? 'border-brand bg-brand/5' : 'border-border hover:bg-muted',
        disabled && 'pointer-events-none opacity-60',
      )}
    >
      <FileUp className="size-6 text-muted-foreground" aria-hidden />
      {file ? (
        <span className="font-medium break-all">
          {file.name} · {formatBytes(file.size)}
        </span>
      ) : (
        <span className="font-medium">Chọn hoặc kéo file .glb vào đây</span>
      )}
      <span className="text-xs text-muted-foreground">
        Tối đa 50 MB, 400.000 tam giác, ảnh PNG / JPEG. Mỗi mảnh trong Blender cần một tên riêng.
      </span>
      <input
        id={id}
        type="file"
        accept=".glb"
        disabled={disabled}
        className="sr-only"
        onChange={(e) => {
          const picked = e.target.files?.[0];
          if (picked) onPick(picked);
          e.target.value = ''; // chọn lại đúng file vừa sửa thì vẫn nhận
        }}
      />
    </label>
  );
}

/** Thanh tiến độ tải lên; hết 100 % thì máy chủ còn đọc và kiểm file. */
export function UploadProgress({ ratio }: { ratio: number }) {
  const percent = Math.round(ratio * 100);
  return (
    <div className="grid gap-1" aria-live="polite">
      <div
        className="h-2 overflow-hidden rounded-full bg-secondary"
        role="progressbar"
        aria-label="Tiến độ tải model"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
      >
        <div className="h-full bg-primary transition-[width]" style={{ width: `${percent}%` }} />
      </div>
      <p className="text-xs text-muted-foreground">
        {ratio < 1 ? `Đang tải lên ${percent} %` : 'Đã tải lên, máy chủ đang kiểm tra model…'}
      </p>
    </div>
  );
}

export function ErrorList({ messages }: { messages: string[] }) {
  if (messages.length === 0) return null;
  return (
    <div role="alert" className="rounded-2xl bg-destructive/10 px-4 py-3 text-sm text-destructive">
      {messages.length === 1 ? (
        messages[0]
      ) : (
        <ul className="m-0 grid list-disc gap-1 pl-4">
          {messages.map((m) => (
            <li key={m}>{m}</li>
          ))}
        </ul>
      )}
    </div>
  );
}
