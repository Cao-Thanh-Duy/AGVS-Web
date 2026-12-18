import { LoaderCircle, Plus } from 'lucide-react';
import { useRef, useState, type FormEvent } from 'react';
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
import { FormField } from '@/shared/components/FormField';

import {
  authoringErrors,
  useCreateVehicle,
  useCreateVehicleType,
  useExtractStructureOf,
  useInspectModel,
  useUploadModel,
  useVehicleTypes,
} from '../api/authoringApi';
import {
  GROUP_LABELS,
  GROUP_NOUNS,
  type ModelInspection,
  type VehicleDetail,
  type VehicleGroup,
} from '../types';
import { checkModelFile, structureNote } from '../utils/modelFile';
import { suggestCode } from '../utils/pieces';

import { ErrorList, FileDrop, UploadProgress } from './FileDrop';
import { ModelInspectionView } from './ModelInspectionView';

const NEW_TYPE = 'new';
const CODE_PATTERN = /^[A-Za-z0-9][A-Za-z0-9_-]{1,31}$/;

interface CreateVehicleDialogProps {
  open: boolean;
  /** Nhóm đang xem ở W-04: chỉ tạo được loại của nhóm này (Duy 15/12: "Thêm xe" không được ra dolly). */
  group: VehicleGroup;
  onOpenChange: (open: boolean) => void;
  onCreated: (vehicle: VehicleDetail) => void;
}

/**
 * Tạo phương tiện mới (contract.54): tên, mã, loại và file GLB. Chọn file thì máy chủ đọc thử và hiện cấu trúc ngay (contract.62); tạo xong
 * tải model, model theo quy ước thì lấy cấu trúc luôn, rồi mở màn soạn.
 */
export function CreateVehicleDialog({ open, onOpenChange, ...props }: CreateVehicleDialogProps) {
  const [busy, setBusy] = useState(false);
  return (
    <Dialog open={open} onOpenChange={(next) => !busy && onOpenChange(next)}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto lg:max-w-5xl">
        {open ? <CreateForm {...props} onBusyChange={setBusy} onClose={() => onOpenChange(false)} /> : null}
      </DialogContent>
    </Dialog>
  );
}

type Errors = Partial<Record<'name' | 'code' | 'type' | 'file', string>>;

function CreateForm({
  group,
  onCreated,
  onBusyChange,
  onClose,
}: Pick<CreateVehicleDialogProps, 'group' | 'onCreated'> & {
  onBusyChange: (busy: boolean) => void;
  onClose: () => void;
}) {
  const types = useVehicleTypes();
  const createType = useCreateVehicleType();
  const create = useCreateVehicle();
  const upload = useUploadModel();
  const inspect = useInspectModel();
  const extract = useExtractStructureOf();
  const [inspection, setInspection] = useState<ModelInspection | null>(null);
  const [inspectFailure, setInspectFailure] = useState<string | null>(null);
  /** File mới nhất: chọn lại nhanh thì kết quả đọc thử của file cũ về sau bị bỏ. */
  const latest = useRef<File | null>(null);
  const [name, setName] = useState('');
  const [code, setCode] = useState<string | null>(null); // null = theo tên
  const [picked, setPicked] = useState<string | null>(null);
  const [typeName, setTypeName] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [errors, setErrors] = useState<Errors>({});
  const [formErrors, setFormErrors] = useState<string[]>([]);
  const [progress, setProgress] = useState<number | null>(null);
  /** Đã tạo xong nhưng model bị từ chối: lần bấm sau chỉ tải lại file, không tạo thêm bản nháp nữa. */
  const [created, setCreated] = useState<VehicleDetail | null>(null);

  const noun = GROUP_NOUNS[group];
  const list = (types.data ?? []).filter((t) => t.group === group);
  // Nhóm chưa có loại nào thì mở sẵn ô thêm loại
  const typeId = picked ?? list[0]?.id ?? (types.data ? NEW_TYPE : '');
  const shownCode = code ?? suggestCode(name);
  const busy = create.isPending || createType.isPending || upload.isPending || extract.isPending;

  async function pickFile(f: File) {
    latest.current = f;
    setFile(f);
    setInspection(null);
    setInspectFailure(null);
    const problem = checkModelFile(f);
    setErrors((old) => ({ ...old, file: problem ?? undefined }));
    if (problem) return;
    try {
      const result = await inspect.mutateAsync(f);
      if (latest.current === f) setInspection(result);
    } catch (error) {
      if (latest.current === f) setInspectFailure(authoringErrors(error).join(' '));
    }
  }

  /** Hoàng 19/12: ô loại mới có nút tạo riêng; tạo xong chọn luôn loại đó. */
  async function addType() {
    const typeNameTrim = typeName.trim();
    if (!typeNameTrim) {
      setErrors((old) => ({ ...old, type: 'Nhập tên loại mới.' }));
      return;
    }
    try {
      const type = await createType.mutateAsync({
        code: suggestCode(typeNameTrim).replace(/-/g, '_'),
        name: typeNameTrim,
        group,
      });
      setPicked(type.id);
      setTypeName('');
      setErrors((old) => ({ ...old, type: undefined }));
      toast.success(`Đã tạo loại “${type.name}”.`);
    } catch (error) {
      setErrors((old) => ({ ...old, type: authoringErrors(error).join(' ') }));
    }
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    const next: Errors = {};
    if (!name.trim()) next.name = `Ô Tên ${noun} là bắt buộc.`;
    else if (name.trim().length > 100) next.name = 'Tên tối đa 100 ký tự.';
    if (name.trim() && !CODE_PATTERN.test(shownCode))
      next.code = 'Mã từ 2 đến 32 ký tự: chữ không dấu, số, gạch dưới, gạch nối.';
    if (!created && typeId === NEW_TYPE && !typeName.trim()) next.type = 'Nhập tên loại mới.';
    else if (!created && !typeId) next.type = `Chọn loại ${noun}.`;
    if (file)
      next.file =
        checkModelFile(file) ??
        (inspection?.errors.length
          ? 'Model có lỗi ở trên: sửa rồi xuất lại, hoặc chọn file khác.'
          : undefined);
    setErrors(next);
    setFormErrors([]);
    if (Object.values(next).some(Boolean)) return;

    onBusyChange(true);
    try {
      let vehicle = created;
      if (!vehicle) {
        let id = typeId;
        if (id === NEW_TYPE) {
          const type = await createType.mutateAsync({
            code: suggestCode(typeName).replace(/-/g, '_'),
            name: typeName.trim(),
            group,
          });
          id = type.id;
          setPicked(id);
        }
        vehicle = await create.mutateAsync({ code: shownCode, name: name.trim(), typeId: id });
        setCreated(vehicle);
      }
      if (file) {
        setProgress(0);
        const model = await upload.mutateAsync({ id: vehicle.id, file, onProgress: setProgress });
        // Model theo quy ước: lấy cấu trúc luôn. Hỏng ở bước này thì xe và model đã có, chỉ báo rồi vẫn mở màn soạn
        if (model.parts.length > 0)
          try {
            toast.success(structureNote(await extract.mutateAsync(vehicle.id)));
          } catch (error) {
            toast.error(
              `Đã tạo và tải model, chưa lấy được cấu trúc: ${authoringErrors(error).join(' ')} Mở hộp Model, bấm Lấy cấu trúc từ model.`,
            );
          }
      }
      onBusyChange(false);
      onClose();
      onCreated(vehicle);
    } catch (error) {
      onBusyChange(false);
      setProgress(null);
      const detail = toApiError(error)?.details?.[0];
      if (detail?.field === 'code' && typeId !== NEW_TYPE) setErrors({ code: detail.message });
      else setFormErrors(authoringErrors(error));
    }
  }

  return (
    <form onSubmit={(e) => void submit(e)} noValidate className="grid gap-5">
      <DialogHeader>
        <DialogTitle>Thêm {noun}</DialogTitle>
        <DialogDescription>
          Học viên xem ở màn Tìm hiểu của bản mô phỏng, chỉ thấy sau khi bạn bấm Đưa vào sử dụng.
        </DialogDescription>
      </DialogHeader>

      {/* Màn rộng: thông tin bên trái, file + cấu trúc model bên phải cho đủ chỗ xem cây bộ phận (Duy 18/12) */}
      <div className="grid gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:items-start">
        <div className="grid content-start gap-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              id="new-vehicle-name"
              label={`Tên ${noun}`}
              error={errors.name}
              className="sm:col-span-2"
            >
              <Input
                value={name}
                disabled={busy || Boolean(created)}
                autoComplete="off"
                placeholder={group === 'VEHICLE' ? 'Xe băng chuyền' : 'Moóc hàng có mái che'}
                onChange={(e) => setName(e.target.value)}
              />
            </FormField>
            {code !== null || errors.code ? (
              <FormField
                id="new-vehicle-code"
                label="Mã"
                error={errors.code}
                hint="Không đổi được sau khi tạo."
                className="sm:col-span-2"
              >
                <Input
                  value={shownCode}
                  disabled={busy || Boolean(created)}
                  autoComplete="off"
                  className="font-mono"
                  onChange={(e) => setCode(e.target.value.toUpperCase())}
                />
              </FormField>
            ) : shownCode ? (
              <p className="-mt-2 text-xs text-muted-foreground sm:col-span-2">
                Mã <span className="font-mono text-foreground">{shownCode}</span>, không đổi được sau khi tạo.{' '}
                <button
                  type="button"
                  disabled={busy || Boolean(created)}
                  onClick={() => setCode(shownCode)}
                  className="cursor-pointer underline underline-offset-4"
                >
                  Sửa
                </button>
              </p>
            ) : null}
            <FormField
              id="new-vehicle-type"
              label="Loại"
              error={typeId === NEW_TYPE ? undefined : errors.type}
              className="sm:col-span-2"
            >
              <NativeSelect
                value={typeId}
                disabled={busy || Boolean(created) || types.isPending}
                onChange={(e) => setPicked(e.target.value)}
              >
                {list.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
                <option value={NEW_TYPE}>Thêm loại mới…</option>
              </NativeSelect>
            </FormField>
          </div>

          {typeId === NEW_TYPE ? (
            <div className="grid gap-4 rounded-2xl bg-muted/50 p-4">
              {/* FormField gắn id vào đúng một control: nút Tạo loại đứng ngoài, thẳng hàng với ô nhập */}
              <div className="flex items-start gap-2">
                <FormField
                  id="new-type-name"
                  label="Tên loại mới"
                  error={errors.type}
                  className="min-w-0 flex-1"
                >
                  <Input
                    value={typeName}
                    disabled={busy}
                    autoComplete="off"
                    placeholder={group === 'VEHICLE' ? 'Xe nâng hàng' : 'Moóc chở nước'}
                    onChange={(e) => setTypeName(e.target.value)}
                    onKeyDown={(e) => {
                      // Enter tạo loại, không gửi cả hộp
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        void addType();
                      }
                    }}
                  />
                </FormField>
                <Button
                  type="button"
                  className="mt-7 shrink-0"
                  disabled={busy || !typeName.trim()}
                  onClick={() => void addType()}
                >
                  {createType.isPending ? (
                    <LoaderCircle className="animate-spin" aria-hidden />
                  ) : (
                    <Plus aria-hidden />
                  )}
                  Tạo loại
                </Button>
              </div>
              <p className="text-xs text-muted-foreground">
                Loại mới nằm ở tab {GROUP_LABELS[group]}. Bấm Tạo loại thì loại được lưu và chọn sẵn cho{' '}
                {noun} này.
              </p>
            </div>
          ) : null}
        </div>

        <div className="grid gap-2">
          <span className="text-sm font-medium">Model 3D (có thể tải sau)</span>
          <FileDrop id="new-vehicle-file" file={file} disabled={busy} onPick={(f) => void pickFile(f)} />
          {errors.file ? <p className="text-xs font-medium text-destructive">{errors.file}</p> : null}
          {file && !checkModelFile(file) ? (
            <ModelInspectionView pending={inspect.isPending} result={inspection} failure={inspectFailure} />
          ) : null}
        </div>
      </div>

      {progress !== null ? <UploadProgress ratio={progress} /> : null}
      {created && formErrors.length > 0 ? (
        <p className="text-sm text-muted-foreground">
          Bản nháp {created.name} đã được tạo, chỉ model chưa nhận. Chọn file khác rồi thử lại, hoặc mở bản
          nháp để tải sau.
        </p>
      ) : null}
      <ErrorList messages={formErrors} />

      <DialogFooter>
        <Button
          type="button"
          variant="outline"
          disabled={busy}
          onClick={() => {
            onClose();
            if (created) onCreated(created);
          }}
        >
          {created ? 'Mở bản nháp' : 'Huỷ'}
        </Button>
        <Button type="submit" disabled={busy || inspect.isPending}>
          {busy ? <LoaderCircle className="animate-spin" aria-hidden /> : null}
          {created ? 'Tải lại model' : 'Tạo bản nháp'}
        </Button>
      </DialogFooter>
    </form>
  );
}
