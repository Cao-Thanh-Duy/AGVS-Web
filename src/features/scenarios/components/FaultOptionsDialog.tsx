import { LoaderCircle } from 'lucide-react';
import { useState } from 'react';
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
import { MessageDialog } from '@/shared/components/MessageDialog';
import { StateBox } from '@/shared/components/StateBox';
import { describeApiError } from '@/shared/utils/apiErrors';

import { toUpdateRequest, useFaultCatalogue, useScenario, useUpdateScenario } from '../api/scenariosApi';
import {
  TRIGGER_LABELS,
  type FaultCode,
  type FaultDefinition,
  type Scenario,
  type ScenarioFaultOption,
  type TriggerKind,
} from '../types';

const TRIGGER_KINDS = Object.keys(TRIGGER_LABELS) as TriggerKind[];
/** Bỏ trống thời gian phản ứng thì Backend lưu 5 giây (hợp đồng). */
const DEFAULT_REACTION_SEC = 5;

interface Row {
  enabled: boolean;
  kind: TriggerKind;
  seconds: string;
  routePositionCode: string;
  stepOrder: string;
  maxReactionSec: string;
}
type RowErrors = Partial<Record<'trigger' | 'maxReactionSec', string>>;

interface FaultOptionsDialogProps {
  scenarioId: string | null;
  onOpenChange: (open: boolean) => void;
}

/** “Sự cố” của W-05: sự cố nào trong danh mục cố định được gài vào kịch bản, cùng trigger mặc định (BR-10). */
export function FaultOptionsDialog({ scenarioId, onOpenChange }: FaultOptionsDialogProps) {
  return (
    <Dialog open={scenarioId !== null} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] max-w-3xl overflow-y-auto">
        {scenarioId ? <Body scenarioId={scenarioId} onClose={() => onOpenChange(false)} /> : null}
      </DialogContent>
    </Dialog>
  );
}

function Body({ scenarioId, onClose }: { scenarioId: string; onClose: () => void }) {
  const scenario = useScenario(scenarioId);
  const catalogue = useFaultCatalogue();
  if (scenario.isPending || catalogue.isPending) {
    return (
      <>
        <DialogTitle className="sr-only">Sự cố của kịch bản</DialogTitle>
        <StateBox>
          <LoaderCircle className="size-5 animate-spin" aria-hidden /> Đang tải…
        </StateBox>
      </>
    );
  }
  if (scenario.isError || catalogue.isError) {
    return (
      <>
        <DialogTitle className="sr-only">Sự cố của kịch bản</DialogTitle>
        <StateBox tone="error">{describeApiError(scenario.error ?? catalogue.error)}</StateBox>
      </>
    );
  }
  return (
    <FaultForm
      key={scenario.data.rowVersion}
      scenario={scenario.data}
      catalogue={catalogue.data}
      onClose={onClose}
    />
  );
}

function toRow(option: ScenarioFaultOption | undefined): Row {
  const t = option?.defaultTrigger;
  return {
    enabled: Boolean(option),
    kind: t?.kind ?? 'TIME_SINCE_STAGE_START',
    seconds: t?.seconds?.toString() ?? '',
    routePositionCode: t?.routePositionCode ?? '',
    stepOrder: t?.stepOrder?.toString() ?? '',
    maxReactionSec: option?.maxReactionSec?.toString() ?? '',
  };
}

function validate(row: Row): RowErrors {
  const errors: RowErrors = {};
  if (row.kind === 'TIME_SINCE_STAGE_START') {
    const s = Number(row.seconds);
    if (row.seconds.trim() === '' || !Number.isFinite(s) || s <= 0)
      errors.trigger = 'Nhập số giây lớn hơn 0.';
  } else if (row.kind === 'ROUTE_POSITION') {
    if (row.routePositionCode.trim() === '') errors.trigger = 'Nhập mã điểm trên tuyến.';
  } else if (row.stepOrder === '') {
    errors.trigger = 'Chọn bước.';
  }
  if (row.maxReactionSec.trim() !== '') {
    const r = Number(row.maxReactionSec);
    if (!Number.isInteger(r) || r < 1 || r > 120)
      errors.maxReactionSec = 'Thời gian phản ứng phải từ 1 đến 120 giây.'; // MSG-07
  }
  return errors;
}

function toOption(code: FaultCode, row: Row): ScenarioFaultOption {
  return {
    faultCode: code,
    defaultTrigger: {
      kind: row.kind,
      seconds: row.kind === 'TIME_SINCE_STAGE_START' ? Number(row.seconds) : null,
      routePositionCode: row.kind === 'ROUTE_POSITION' ? row.routePositionCode.trim() : null,
      stepOrder: row.kind === 'STEP_REACHED' ? Number(row.stepOrder) : null,
    },
    maxReactionSec: row.maxReactionSec.trim() === '' ? null : Number(row.maxReactionSec),
  };
}

function FaultForm({
  scenario,
  catalogue,
  onClose,
}: {
  scenario: Scenario;
  catalogue: FaultDefinition[];
  onClose: () => void;
}) {
  const update = useUpdateScenario(scenario.id);
  // Chỉ sự cố áp dụng cho xe của kịch bản; sự cố đã gài sẵn thì luôn hiện để còn bỏ được
  const faults = catalogue.filter(
    (f) =>
      !f.vehicleCodes?.length ||
      f.vehicleCodes.includes(scenario.vehicleCode) ||
      scenario.faultOptions.some((o) => o.faultCode === f.code),
  );
  const [rows, setRows] = useState<Record<string, Row>>(() =>
    Object.fromEntries(
      faults.map((f) => [f.code, toRow(scenario.faultOptions.find((o) => o.faultCode === f.code))]),
    ),
  );
  const [errors, setErrors] = useState<Record<string, RowErrors>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [blocked, setBlocked] = useState<{ title: string; description: string } | null>(null);
  const nameOf = (code: string) => catalogue.find((f) => f.code === code)?.name ?? code;

  function patch(code: string, change: Partial<Row>) {
    setRows((prev) => {
      const current = prev[code];
      return current ? { ...prev, [code]: { ...current, ...change } } : prev;
    });
  }

  async function save() {
    setFormError(null);
    const nextErrors: Record<string, RowErrors> = {};
    const options: ScenarioFaultOption[] = [];
    for (const f of faults) {
      const row = rows[f.code];
      if (!row?.enabled) continue;
      const e = validate(row);
      if (Object.keys(e).length > 0) nextErrors[f.code] = e;
      options.push(toOption(f.code, row));
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;
    try {
      await update.mutateAsync({ ...toUpdateRequest(scenario), faultOptions: options });
      toast.success('Đã lưu thành công.'); // MSG-09
      onClose();
    } catch (error) {
      const api = toApiError(error);
      if (api?.code === 'IN_USE') {
        // details[].message = mã sự cố đang dùng trong bài READY / PUBLISHED (SRS 3.4.3)
        const names = api.details.map((d) => nameOf(d.message)).join(', ');
        setBlocked({
          title: 'Không bỏ được sự cố',
          description: `${names || 'Sự cố này'} đang dùng trong bài tập đã duyệt nên không bỏ khỏi kịch bản được.`,
        });
        return;
      }
      setFormError(describeApiError(error));
    }
  }

  return (
    <div className="grid gap-5">
      <DialogHeader>
        <DialogTitle>Sự cố của kịch bản {scenario.code}</DialogTitle>
        <DialogDescription>
          Chọn sự cố trong danh mục cố định của client được phép gài vào kịch bản này, kèm thời điểm kích hoạt
          mặc định. Giảng viên chọn sự cố cụ thể khi soạn bài.
        </DialogDescription>
      </DialogHeader>

      {faults.length === 0 ? (
        <StateBox>Danh mục không có sự cố nào cho xe {scenario.vehicleCode}.</StateBox>
      ) : (
        <ul className="grid gap-3">
          {faults.map((f) => {
            const row = rows[f.code];
            if (!row) return null;
            const e = errors[f.code] ?? {};
            const id = `fault-${f.code}`;
            return (
              <li key={f.code} className="grid gap-3 rounded-md border border-border p-3">
                <label htmlFor={id} className="flex cursor-pointer items-start gap-3">
                  <input
                    id={id}
                    type="checkbox"
                    className="mt-1 size-4 cursor-pointer accent-primary"
                    checked={row.enabled}
                    onChange={(ev) => patch(f.code, { enabled: ev.target.checked })}
                  />
                  <span className="grid gap-0.5">
                    <span className="font-medium">{f.name}</span>
                    <span className="text-xs text-muted-foreground">
                      <span className="font-mono">{f.code}</span> · Phản ứng đúng: {f.expectedReaction}
                    </span>
                  </span>
                </label>
                {row.enabled ? (
                  <div className="grid gap-3 sm:grid-cols-[14rem_1fr_10rem] sm:pl-7">
                    <FormField id={`${id}-kind`} label="Kích hoạt">
                      <NativeSelect
                        value={row.kind}
                        onChange={(ev) => patch(f.code, { kind: ev.target.value as TriggerKind })}
                      >
                        {TRIGGER_KINDS.map((k) => (
                          <option key={k} value={k}>
                            {TRIGGER_LABELS[k]}
                          </option>
                        ))}
                      </NativeSelect>
                    </FormField>
                    <TriggerValue
                      id={`${id}-value`}
                      row={row}
                      scenario={scenario}
                      error={e.trigger}
                      onChange={(c) => patch(f.code, c)}
                    />
                    <FormField
                      id={`${id}-reaction`}
                      label="Phản ứng tối đa (giây)"
                      hint={`Để trống = ${DEFAULT_REACTION_SEC}`}
                      error={e.maxReactionSec}
                    >
                      <Input
                        type="number"
                        min={1}
                        max={120}
                        step={1}
                        value={row.maxReactionSec}
                        onChange={(ev) => patch(f.code, { maxReactionSec: ev.target.value })}
                      />
                    </FormField>
                  </div>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}

      {formError ? (
        <p role="alert" className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {formError}
        </p>
      ) : null}

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onClose} disabled={update.isPending}>
          Huỷ
        </Button>
        <Button type="button" onClick={() => void save()} disabled={update.isPending || faults.length === 0}>
          {update.isPending ? <LoaderCircle className="animate-spin" aria-hidden /> : null}
          Lưu sự cố
        </Button>
      </DialogFooter>
      <MessageDialog message={blocked} onClose={() => setBlocked(null)} />
    </div>
  );
}

function TriggerValue({
  id,
  row,
  scenario,
  error,
  onChange,
}: {
  id: string;
  row: Row;
  scenario: Scenario;
  error?: string;
  onChange: (change: Partial<Row>) => void;
}) {
  if (row.kind === 'TIME_SINCE_STAGE_START') {
    return (
      <FormField id={id} label="Số giây từ đầu stage" error={error}>
        <Input
          type="number"
          min={1}
          step="any"
          value={row.seconds}
          onChange={(e) => onChange({ seconds: e.target.value })}
        />
      </FormField>
    );
  }
  if (row.kind === 'ROUTE_POSITION') {
    return (
      <FormField id={id} label="Mã điểm trên tuyến" error={error}>
        <Input
          value={row.routePositionCode}
          onChange={(e) => onChange({ routePositionCode: e.target.value })}
          placeholder="PB-01-BEND-2"
          className="font-mono"
        />
      </FormField>
    );
  }
  return (
    <FormField id={id} label="Bước" error={error}>
      <NativeSelect value={row.stepOrder} onChange={(e) => onChange({ stepOrder: e.target.value })}>
        <option value="">Chọn bước…</option>
        {scenario.steps.map((s) => (
          <option key={s.order} value={s.order}>
            {s.order}. {s.instruction}
          </option>
        ))}
      </NativeSelect>
    </FormField>
  );
}
