import { LoaderCircle } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { describeApiError, fieldErrors } from '@/shared/utils/apiErrors';

import { useSetManualVehicles } from '../api/manualsApi';
import type { ManualSummary } from '../types';

import { VehiclePicker } from './VehiclePicker';

/** Sửa xe / thiết bị dùng một bản giáo trình đã có (contract.67). */
export function ManualVehiclesDialog({
  manual,
  onClose,
}: {
  manual: ManualSummary | null;
  onClose: () => void;
}) {
  const save = useSetManualVehicles();
  return (
    <Dialog open={manual !== null} onOpenChange={(open) => !open && !save.isPending && onClose()}>
      <DialogContent className="max-w-lg">
        {manual ? <Form key={manual.syllabusId} manual={manual} save={save} onDone={onClose} /> : null}
      </DialogContent>
    </Dialog>
  );
}

function Form({
  manual,
  save,
  onDone,
}: {
  manual: ManualSummary;
  save: ReturnType<typeof useSetManualVehicles>;
  onDone: () => void;
}) {
  const [ids, setIds] = useState<string[]>(manual.vehicles.map((v) => v.id));
  const [error, setError] = useState<string | undefined>();

  async function submit() {
    if (ids.length === 0) return setError('Chọn ít nhất một xe / thiết bị dùng giáo trình này.');
    try {
      await save.mutateAsync({ syllabusId: manual.syllabusId, vehicleIds: ids });
      toast.success(`Đã lưu xe dùng ${manual.syllabusCode} lần ${manual.issue}/${manual.revision}.`);
      onDone();
    } catch (err) {
      setError(fieldErrors(err)['vehicleIds'] ?? describeApiError(err));
    }
  }

  return (
    <div className="grid gap-5">
      <DialogHeader>
        <DialogTitle>Xe dùng giáo trình</DialogTitle>
        <DialogDescription>
          <span className="font-mono">{manual.syllabusCode}</span> · Ban hành {manual.issue} / Sửa đổi{' '}
          {manual.revision}. Xe được chọn hiện giáo trình này ở mục Thông tin.
        </DialogDescription>
      </DialogHeader>
      <VehiclePicker
        value={ids}
        onChange={(next) => {
          setIds(next);
          setError(undefined);
        }}
        error={error}
        disabled={save.isPending}
      />
      <DialogFooter>
        <Button variant="outline" onClick={onDone} disabled={save.isPending}>
          Huỷ
        </Button>
        <Button onClick={() => void submit()} disabled={save.isPending}>
          {save.isPending ? <LoaderCircle className="animate-spin" aria-hidden /> : null}
          Lưu
        </Button>
      </DialogFooter>
    </div>
  );
}
