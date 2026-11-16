import { FileUp, LoaderCircle } from 'lucide-react';
import { useRef, useState } from 'react';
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
import { Input } from '@/components/ui/input';
import { NativeSelect } from '@/components/ui/native-select';
import { Textarea } from '@/components/ui/textarea';
import { FormField } from '@/shared/components/FormField';
import { describeApiError, fieldErrors } from '@/shared/utils/apiErrors';
import { formatBytes } from '@/shared/utils/format';

import { useUploadRelease } from '../api/releasesApi';
import { APP_LABELS, VERSION_PATTERN, type ReleaseApp } from '../types';

interface UploadReleaseDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Ứng dụng chọn sẵn (theo bộ lọc đang xem). */
  defaultApp: ReleaseApp;
}

type Errors = Partial<Record<'version' | 'package' | 'signature', string>>;

/** UC-04 Upload Release (SRS 3.5.6): chọn gói, nhập phiên bản, chữ ký (Launcher), bắt buộc cập nhật, ghi chú → phát hành ngay. */
export function UploadReleaseDialog({ open, onOpenChange, defaultApp }: UploadReleaseDialogProps) {
  const [busy, setBusy] = useState(false);
  return (
    // đang tải lên thì không đóng được (đóng là mất tiến độ)
    <Dialog open={open} onOpenChange={(next) => !busy && onOpenChange(next)}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] max-w-lg overflow-y-auto">
        {open ? (
          <UploadForm defaultApp={defaultApp} onBusyChange={setBusy} onClose={() => onOpenChange(false)} />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

function UploadForm({
  defaultApp,
  onBusyChange,
  onClose,
}: {
  defaultApp: ReleaseApp;
  onBusyChange: (busy: boolean) => void;
  onClose: () => void;
}) {
  const packageRef = useRef<HTMLInputElement>(null);
  const signatureRef = useRef<HTMLInputElement>(null);
  const upload = useUploadRelease();
  const [app, setApp] = useState<ReleaseApp>(defaultApp);
  const [version, setVersion] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [signature, setSignature] = useState<{ name: string; text: string } | null>(null);
  const [mandatory, setMandatory] = useState(false);
  const [notes, setNotes] = useState('');
  const [progress, setProgress] = useState<number | null>(null);
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState<string>();

  async function pickSignature(next: File | undefined) {
    setSignature(next ? { name: next.name, text: (await next.text()).trim() } : null);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const v = version.trim();
    const next: Errors = {};
    if (!v)
      next.version = 'Ô Phiên bản là bắt buộc.'; // MSG-06
    else if (!VERSION_PATTERN.test(v)) next.version = 'Phiên bản có dạng X.Y.Z, ví dụ 1.2.0.';
    if (!file) next.package = 'Chọn file gói cài.';
    else if (file.size === 0) next.package = 'File gói cài đang rỗng.';
    if (app === 'LAUNCHER' && !signature?.text) next.signature = 'Bản Launcher phải có file chữ ký .sig.'; // BR-45
    setErrors(next);
    setFormError(undefined);
    if (Object.keys(next).length > 0 || !file) return;

    onBusyChange(true);
    setProgress(0);
    try {
      const created = await upload.mutateAsync({
        input: {
          app,
          version: v,
          package: file,
          signature: app === 'LAUNCHER' ? signature?.text : undefined,
          mandatory,
          releaseNotes: notes.trim() || undefined,
        },
        onProgress: setProgress,
      });
      toast.success(`Đã phát hành ${APP_LABELS[created.app]} ${created.version}.`);
      onBusyChange(false);
      onClose();
    } catch (err) {
      onBusyChange(false);
      setProgress(null);
      const api = toApiError(err);
      if (api?.code === 'VERSION_NOT_GREATER')
        setErrors({ version: 'Phiên bản phải lớn hơn bản đang phát hành.' }); // MSG-29
      else if (api?.code === 'VALIDATION_FAILED') {
        const fields = fieldErrors(err);
        setErrors({ version: fields.version, package: fields.package, signature: fields.signature });
        if (!fields.version && !fields.package && !fields.signature) setFormError(describeApiError(err));
      } else setFormError(describeApiError(err));
    }
  }

  const uploading = upload.isPending;

  return (
    <form onSubmit={(e) => void submit(e)} noValidate className="grid gap-5">
      <DialogHeader>
        <DialogTitle>Phát hành bản mới</DialogTitle>
        <DialogDescription>
          Bản mới thay bản đang phát hành ngay khi tải lên xong. Hệ thống tự tính SHA-256 của gói.
        </DialogDescription>
      </DialogHeader>

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField id="rel-app" label="Ứng dụng">
          <NativeSelect
            value={app}
            disabled={uploading}
            onChange={(e) => setApp(e.target.value as ReleaseApp)}
          >
            {(Object.keys(APP_LABELS) as ReleaseApp[]).map((a) => (
              <option key={a} value={a}>
                {APP_LABELS[a]}
              </option>
            ))}
          </NativeSelect>
        </FormField>
        <FormField id="rel-version" label="Phiên bản" error={errors.version}>
          <Input
            value={version}
            disabled={uploading}
            placeholder="1.0.0"
            className="font-mono"
            autoComplete="off"
            onChange={(e) => setVersion(e.target.value)}
          />
        </FormField>
      </div>

      <FilePicker
        id="rel-package"
        label="Gói cài"
        inputRef={packageRef}
        accept={app === 'LAUNCHER' ? '.exe,.msi,.zip' : '.zip,.7z,.exe'}
        placeholder="Chọn file gói cài"
        value={file ? `${file.name} · ${formatBytes(file.size)}` : null}
        error={errors.package}
        disabled={uploading}
        onPick={setFile}
      />

      {app === 'LAUNCHER' ? (
        <FilePicker
          id="rel-signature"
          label="Chữ ký (.sig do tauri signer tạo)"
          inputRef={signatureRef}
          accept=".sig"
          placeholder="Chọn file .sig"
          value={signature?.name ?? null}
          error={errors.signature}
          disabled={uploading}
          onPick={(f) => void pickSignature(f ?? undefined)}
        />
      ) : null}

      <FormField id="rel-notes" label="Ghi chú phát hành (mỗi ý một dòng)">
        <Textarea rows={4} value={notes} disabled={uploading} onChange={(e) => setNotes(e.target.value)} />
      </FormField>

      <label className="flex cursor-pointer items-center gap-2 text-sm">
        <input
          type="checkbox"
          className="size-4 cursor-pointer accent-primary"
          checked={mandatory}
          disabled={uploading}
          onChange={(e) => setMandatory(e.target.checked)}
        />
        Bắt buộc cập nhật (Launcher không cho mở bản cũ)
      </label>

      {progress !== null ? (
        <div className="grid gap-1" aria-live="polite">
          <div
            className="h-2 overflow-hidden rounded-full bg-secondary"
            role="progressbar"
            aria-label="Tiến độ tải lên"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(progress * 100)}
          >
            <div className="h-full bg-primary transition-[width]" style={{ width: `${progress * 100}%` }} />
          </div>
          <p className="text-xs text-muted-foreground">
            {progress < 1
              ? `Đang tải lên ${Math.round(progress * 100)}%`
              : 'Đã tải lên, máy chủ đang kiểm tra gói…'}
          </p>
        </div>
      ) : null}

      {formError ? (
        <p role="alert" className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {formError}
        </p>
      ) : null}

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onClose} disabled={uploading}>
          Huỷ
        </Button>
        <Button type="submit" disabled={uploading}>
          {uploading ? <LoaderCircle className="animate-spin" aria-hidden /> : null} Phát hành
        </Button>
      </DialogFooter>
    </form>
  );
}

function FilePicker({
  id,
  label,
  inputRef,
  accept,
  placeholder,
  value,
  error,
  disabled,
  onPick,
}: {
  id: string;
  label: string;
  inputRef: React.RefObject<HTMLInputElement | null>;
  accept: string;
  placeholder: string;
  value: string | null;
  error?: string;
  disabled: boolean;
  onPick: (file: File | null) => void;
}) {
  return (
    <>
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        className="sr-only"
        tabIndex={-1}
        aria-hidden
        onChange={(e) => {
          onPick(e.target.files?.[0] ?? null);
          // chọn lại đúng file đó vẫn phát sự kiện change
          e.target.value = '';
        }}
      />
      <FormField id={id} label={label} error={error}>
        <Button
          type="button"
          variant="outline"
          className="h-auto justify-start border-dashed py-3"
          disabled={disabled}
          onClick={() => inputRef.current?.click()}
        >
          <FileUp aria-hidden />
          <span className="truncate">{value ?? placeholder}</span>
        </Button>
      </FormField>
    </>
  );
}
