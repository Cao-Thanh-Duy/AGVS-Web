import { LoaderCircle } from 'lucide-react';
import { useState, type FormEvent } from 'react';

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
import { FilterPills } from '@/shared/components/FilterPills';
import { FormField } from '@/shared/components/FormField';

import {
  authoringErrors,
  useCreateVehicle,
  useCreateVehicleType,
  useUploadModel,
  useVehicleTypes,
} from '../api/authoringApi';
import { GROUP_LABELS, type VehicleDetail, type VehicleGroup } from '../types';
import { checkModelFile } from '../utils/modelFile';
import { suggestCode } from '../utils/pieces';

import { ErrorList, FileDrop, UploadProgress } from './FileDrop';

const NEW_TYPE = 'new';
const CODE_PATTERN = /^[A-Za-z0-9][A-Za-z0-9_-]{1,31}$/;

interface CreateVehicleDialogProps {
  open: boolean;
  /** Nhóm đang xem ở W-04: chọn sẵn loại đầu tiên của nhóm. */
  group: VehicleGroup;
  onOpenChange: (open: boolean) => void;
  onCreated: (vehicle: VehicleDetail) => void;
}

/** Tạo phương tiện mới (contract.54): tên, mã, loại và file GLB. Tạo xong mở màn soạn. */
export function CreateVehicleDialog({ open, onOpenChange, ...props }: CreateVehicleDialogProps) {
  const [busy, setBusy] = useState(false);
  return (
    <Dialog open={open} onOpenChange={(next) => !busy && onOpenChange(next)}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] max-w-lg overflow-y-auto">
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
  const [name, setName] = useState('');
  const [code, setCode] = useState<string | null>(null); // null = theo tên
  const [picked, setPicked] = useState<string | null>(null);
  const [typeName, setTypeName] = useState('');
  const [typeGroup, setTypeGroup] = useState<VehicleGroup>(group);
  const [file, setFile] = useState<File | null>(null);
  const [errors, setErrors] = useState<Errors>({});
  const [formErrors, setFormErrors] = useState<string[]>([]);
  const [progress, setProgress] = useState<number | null>(null);
  /** Đã tạo xong nhưng model bị từ chối: lần bấm sau chỉ tải lại file, không tạo thêm bản nháp nữa. */
  const [created, setCreated] = useState<VehicleDetail | null>(null);

  const list = types.data ?? [];
  const typeId = picked ?? (list.find((t) => t.group === group) ?? list[0])?.id ?? '';
  const shownCode = code ?? suggestCode(name);
  const busy = create.isPending || createType.isPending || upload.isPending;

  async function submit(e: FormEvent) {
    e.preventDefault();
    const next: Errors = {};
    if (!name.trim()) next.name = 'Ô Tên phương tiện là bắt buộc.';
    else if (name.trim().length > 100) next.name = 'Tên tối đa 100 ký tự.';
    if (!CODE_PATTERN.test(shownCode))
      next.code = 'Mã từ 2 đến 32 ký tự: chữ không dấu, số, gạch dưới, gạch nối.';
    if (!created && typeId === NEW_TYPE && !typeName.trim()) next.type = 'Nhập tên loại mới.';
    else if (!created && !typeId) next.type = 'Chọn loại phương tiện.';
    if (file) next.file = checkModelFile(file) ?? undefined;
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
            group: typeGroup,
          });
          id = type.id;
          setPicked(id);
        }
        vehicle = await create.mutateAsync({ code: shownCode, name: name.trim(), typeId: id });
        setCreated(vehicle);
      }
      if (file) {
        setProgress(0);
        await upload.mutateAsync({ id: vehicle.id, file, onProgress: setProgress });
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
        <DialogTitle>Thêm phương tiện</DialogTitle>
        <DialogDescription>
          Phương tiện mới dùng cho màn Tìm hiểu xe. Học viên chỉ thấy sau khi bạn bấm Đưa vào sử dụng.
        </DialogDescription>
      </DialogHeader>

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          id="new-vehicle-name"
          label="Tên phương tiện"
          error={errors.name}
          className="sm:col-span-2"
        >
          <Input
            value={name}
            disabled={busy || Boolean(created)}
            autoComplete="off"
            placeholder="Moóc hàng có mái che"
            onChange={(e) => setName(e.target.value)}
          />
        </FormField>
        <FormField id="new-vehicle-code" label="Mã" error={errors.code} hint="Không đổi được sau khi tạo.">
          <Input
            value={shownCode}
            disabled={busy || Boolean(created)}
            autoComplete="off"
            className="font-mono"
            onChange={(e) => setCode(e.target.value.toUpperCase())}
          />
        </FormField>
        <FormField id="new-vehicle-type" label="Loại" error={typeId === NEW_TYPE ? undefined : errors.type}>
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
          <FormField id="new-type-name" label="Tên loại mới" error={errors.type}>
            <Input
              value={typeName}
              disabled={busy}
              autoComplete="off"
              placeholder="Xe băng chuyền"
              onChange={(e) => setTypeName(e.target.value)}
            />
          </FormField>
          <div className="grid gap-2">
            <span className="text-sm font-medium">Hiện ở tab</span>
            <FilterPills
              label="Hiện ở tab"
              value={typeGroup}
              onChange={setTypeGroup}
              options={[
                { value: 'VEHICLE', label: GROUP_LABELS.VEHICLE },
                { value: 'EQUIPMENT', label: GROUP_LABELS.EQUIPMENT },
              ]}
            />
          </div>
        </div>
      ) : null}

      <div className="grid gap-2">
        <span className="text-sm font-medium">Model 3D (có thể tải sau)</span>
        <FileDrop
          id="new-vehicle-file"
          file={file}
          disabled={busy}
          onPick={(f) => {
            setFile(f);
            setErrors((old) => ({ ...old, file: checkModelFile(f) ?? undefined }));
          }}
        />
        {errors.file ? <p className="text-xs font-medium text-destructive">{errors.file}</p> : null}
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
        <Button type="submit" disabled={busy}>
          {busy ? <LoaderCircle className="animate-spin" aria-hidden /> : null}
          {created ? 'Tải lại model' : 'Tạo bản nháp'}
        </Button>
      </DialogFooter>
    </form>
  );
}
