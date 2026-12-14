import { LoaderCircle } from 'lucide-react';
import { useState, type FormEvent } from 'react';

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

import { authoringErrors, useCreateComponent } from '../api/authoringApi';
import { MAX_DEPTH, ZONE_LABELS, type ComponentZone, type VehicleDetail } from '../types';
import { treeRows } from '../utils/componentTree';

import { ErrorList } from './FileDrop';

interface NewComponentDialogProps {
  vehicle: VehicleDetail;
  open: boolean;
  /** Bộ phận đang chọn: chọn sẵn làm cha. */
  parentId: string | null;
  /** Mảnh gán luôn khi tạo từ một mảnh vừa bấm trên model. */
  piece: string | null;
  onOpenChange: (open: boolean) => void;
  onCreated: (componentId: string) => void;
}

/** Thêm bộ phận: chỉ hỏi phần bắt buộc, phần còn lại sửa ở bảng bên phải sau khi tạo. */
export function NewComponentDialog({ open, onOpenChange, ...props }: NewComponentDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] max-w-lg overflow-y-auto">
        {open ? <NewComponentForm {...props} onClose={() => onOpenChange(false)} /> : null}
      </DialogContent>
    </Dialog>
  );
}

function NewComponentForm({
  vehicle,
  parentId,
  piece,
  onCreated,
  onClose,
}: Omit<NewComponentDialogProps, 'open' | 'onOpenChange'> & { onClose: () => void }) {
  const create = useCreateComponent(vehicle.id);
  const parents = treeRows(vehicle.components).filter((r) => r.depth < MAX_DEPTH);
  const [name, setName] = useState('');
  const [parent, setParent] = useState(
    parents.some((r) => r.component.id === parentId) ? (parentId ?? '') : '',
  );
  const [zone, setZone] = useState<ComponentZone>('EXTERIOR');
  const [location, setLocation] = useState('');
  const [purpose, setPurpose] = useState('');
  const [errors, setErrors] = useState<Partial<Record<'name' | 'location' | 'purpose', string>>>({});
  const [messages, setMessages] = useState<string[]>([]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    const next = {
      name: name.trim() ? undefined : 'Ô Tên bộ phận là bắt buộc.',
      location: location.trim() ? undefined : 'Ô Vị trí là bắt buộc.',
      purpose: purpose.trim() ? undefined : 'Ô Chức năng là bắt buộc.',
    };
    setErrors(next);
    setMessages([]);
    if (Object.values(next).some(Boolean)) return;
    try {
      const created = await create.mutateAsync({
        name: name.trim(),
        zone,
        location: location.trim(),
        function: purpose.trim(),
        highlightKey: '', // máy chủ tự sinh khoá
        displayOrder: Math.max(0, ...vehicle.components.map((c) => c.displayOrder)) + 1,
        parentId: parent || null,
        nodes: piece ? [piece] : [],
      });
      onClose();
      onCreated(created.id);
    } catch (error) {
      setMessages(authoringErrors(error));
    }
  }

  return (
    <form onSubmit={(e) => void submit(e)} noValidate className="grid gap-4">
      <DialogHeader>
        <DialogTitle>Thêm bộ phận</DialogTitle>
        <DialogDescription>
          {piece ? (
            <>
              Gán luôn mảnh <span className="font-mono">{piece}</span>.
            </>
          ) : (
            'Tạo xong thì chọn mảnh của bộ phận trên model.'
          )}
        </DialogDescription>
      </DialogHeader>
      <FormField id="add-part-name" label="Tên bộ phận" error={errors.name}>
        <Input
          value={name}
          maxLength={100}
          autoComplete="off"
          placeholder="Cửa trượt trái"
          onChange={(e) => setName(e.target.value)}
        />
      </FormField>
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField id="add-part-parent" label="Nằm trong">
          <NativeSelect value={parent} onChange={(e) => setParent(e.target.value)}>
            <option value="">Cấp ngoài cùng</option>
            {parents.map(({ component: c, depth }) => (
              <option key={c.id} value={c.id}>
                {`${'– '.repeat(depth - 1)}${c.name}`}
              </option>
            ))}
          </NativeSelect>
        </FormField>
        <FormField id="add-part-zone" label="Khu vực">
          <NativeSelect value={zone} onChange={(e) => setZone(e.target.value as ComponentZone)}>
            {(Object.keys(ZONE_LABELS) as ComponentZone[]).map((z) => (
              <option key={z} value={z}>
                {ZONE_LABELS[z]}
              </option>
            ))}
          </NativeSelect>
        </FormField>
      </div>
      <FormField id="add-part-location" label="Vị trí" error={errors.location}>
        <Input
          value={location}
          maxLength={500}
          autoComplete="off"
          placeholder="Hông trái thùng hàng"
          onChange={(e) => setLocation(e.target.value)}
        />
      </FormField>
      <FormField id="add-part-function" label="Chức năng" error={errors.purpose}>
        <Textarea
          value={purpose}
          maxLength={1000}
          rows={2}
          placeholder="Che hàng khi kéo, mở ra để bốc xếp"
          onChange={(e) => setPurpose(e.target.value)}
        />
      </FormField>
      <ErrorList messages={messages} />
      <DialogFooter>
        <Button type="button" variant="outline" onClick={onClose} disabled={create.isPending}>
          Huỷ
        </Button>
        <Button type="submit" disabled={create.isPending}>
          {create.isPending ? <LoaderCircle className="animate-spin" aria-hidden /> : null}
          Thêm bộ phận
        </Button>
      </DialogFooter>
    </form>
  );
}
