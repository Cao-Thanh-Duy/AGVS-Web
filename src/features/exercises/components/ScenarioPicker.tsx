import { ArrowLeft, LoaderCircle, Plus, Search, Truck } from 'lucide-react';
import { useState } from 'react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { NativeSelect } from '@/components/ui/native-select';
import {
  GROUP_LABELS,
  useScenario,
  useScenarios,
  type ExerciseGroup,
  type Scenario,
} from '@/features/scenarios';
import { FormField } from '@/shared/components/FormField';
import { LessonPreview } from '@/shared/components/LessonPreview';
import { StateBox } from '@/shared/components/StateBox';
import { describeApiError } from '@/shared/utils/apiErrors';
import { cn } from '@/shared/utils/cn';

import { FAULT_LABELS } from '../types';
import { compareScenarioCodes, scenarioDisplayCode } from '@/shared/utils/scenarioCode';

const GROUPS = Object.keys(GROUP_LABELS) as ExerciseGroup[];

/** So khớp không dấu, không phân biệt hoa thường (gõ "day lui" vẫn ra "Đẩy lùi"). */
const fold = (text: string) => text.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/gi, 'd').toLowerCase();

interface ScenarioPickerProps {
  vehicleId: string;
  nextStageNumber: number;
  onAdd: (scenario: Scenario) => void;
  /** Chưa chọn xe ở tab Thông tin: nút đưa người soạn về đó (đóng hộp thêm giai đoạn). */
  onPickVehicle?: () => void;
}

/** W-08 bước 2, “Select Predefined Scenarios”: lọc kịch bản ACTIVE của xe theo nhóm, xem tuyến / bước / sự cố rồi mới thêm. */
export function ScenarioPicker({ vehicleId, nextStageNumber, onAdd, onPickVehicle }: ScenarioPickerProps) {
  const [group, setGroup] = useState<ExerciseGroup | ''>('');
  const [previewId, setPreviewId] = useState<string>();
  const [query, setQuery] = useState('');
  const scenarios = useScenarios(
    { vehicleId, status: 'ACTIVE', exerciseGroup: group || undefined },
    { enabled: Boolean(vehicleId) },
  );
  const preview = useScenario(previewId);
  const needle = fold(query.trim());
  const shown = [...(scenarios.data ?? [])]
    .sort((a, b) => compareScenarioCodes(a.code, b.code))
    .filter(
      (s) =>
        !needle ||
        fold(`${s.code} ${scenarioDisplayCode(s.code)} ${s.name} ${GROUP_LABELS[s.exerciseGroup]}`).includes(
          needle,
        ),
    );

  // kịch bản lọc theo xe: chưa chọn xe thì không tải được danh sách (Duy 28/11 — trước đây báo "Chưa lưu được")
  if (!vehicleId)
    return (
      <section
        aria-label="Chọn kịch bản"
        className="grid justify-items-center gap-3 rounded-lg border border-dashed border-border p-8 text-center"
      >
        <span className="grid size-12 place-items-center rounded-full bg-muted text-muted-foreground">
          <Truck className="size-5" aria-hidden />
        </span>
        <h3 className="text-base font-semibold">Chọn xe trước khi thêm giai đoạn</h3>
        <p className="max-w-md text-sm text-muted-foreground">
          Kịch bản của giai đoạn lọc theo xe của bài. Sang tab Thông tin, chọn xe (F16D hoặc F4D) rồi quay lại
          sơ đồ giai đoạn để thêm.
        </p>
        {onPickVehicle ? (
          <Button type="button" onClick={onPickVehicle} className="rounded-full">
            <ArrowLeft aria-hidden /> Sang tab Thông tin chọn xe
          </Button>
        ) : null}
      </section>
    );

  return (
    <section aria-label="Chọn kịch bản" className="grid min-w-0 gap-4 rounded-lg border border-border p-4">
      <div className="flex flex-wrap items-end gap-3">
        <h3 className="w-full text-base font-semibold">Thêm kịch bản làm giai đoạn {nextStageNumber}</h3>
        <label className="relative min-w-0 flex-1">
          <span className="sr-only">Tìm kịch bản theo mã hoặc tên</span>
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
          <Input
            type="search"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm theo mã hoặc tên kịch bản"
            className="rounded-full bg-muted pl-10"
          />
        </label>
        <FormField id="picker-group" label="Nhóm bài" className="w-56">
          <NativeSelect value={group} onChange={(e) => setGroup(e.target.value as ExerciseGroup | '')}>
            <option value="">Tất cả nhóm</option>
            {GROUPS.map((g) => (
              <option key={g} value={g}>
                {GROUP_LABELS[g]}
              </option>
            ))}
          </NativeSelect>
        </FormField>
      </div>

      {scenarios.isPending ? (
        <StateBox>
          <LoaderCircle className="size-5 animate-spin" aria-hidden /> Đang tải kịch bản…
        </StateBox>
      ) : scenarios.isError ? (
        <StateBox tone="error">{describeApiError(scenarios.error)}</StateBox>
      ) : shown.length === 0 ? (
        <StateBox>
          {query.trim()
            ? `Không tìm thấy kịch bản khớp “${query.trim()}”.`
            : `Không có kịch bản đang dùng nào của xe này${group ? ' trong nhóm đã chọn' : ''}.`}
        </StateBox>
      ) : (
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
          <ul
            className="grid max-h-80 content-start gap-2 overflow-y-auto pr-1"
            aria-label="Danh sách kịch bản"
          >
            {shown.map((s) => (
              <li key={s.id}>
                <button
                  type="button"
                  onClick={() => setPreviewId(s.id)}
                  aria-pressed={s.id === previewId}
                  className={cn(
                    'w-full cursor-pointer rounded-md border p-3 text-left text-sm outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring',
                    s.id === previewId ? 'border-primary bg-muted' : 'border-border hover:bg-accent',
                  )}
                >
                  <span className="block font-mono text-xs text-muted-foreground">
                    {scenarioDisplayCode(s.code)}
                  </span>
                  <span className="block font-medium">{s.name}</span>
                  <span className="text-xs text-muted-foreground">{GROUP_LABELS[s.exerciseGroup]}</span>
                </button>
              </li>
            ))}
          </ul>

          <div className="min-w-0 rounded-md bg-muted/40 p-4 text-sm" aria-live="polite">
            {!previewId ? (
              <p className="text-muted-foreground">
                Chọn một kịch bản bên trái để xem tuyến, các bước và sự cố trước khi thêm.
              </p>
            ) : preview.isPending ? (
              <p className="text-muted-foreground">Đang tải…</p>
            ) : preview.isError ? (
              <p role="alert" className="text-destructive">
                {describeApiError(preview.error)}
              </p>
            ) : (
              <ScenarioPreview scenario={preview.data} onAdd={() => onAdd(preview.data)} />
            )}
          </div>
        </div>
      )}
    </section>
  );
}

function ScenarioPreview({ scenario, onAdd }: { scenario: Scenario; onAdd: () => void }) {
  return (
    <div className="grid gap-3">
      <LessonPreview codes={[scenario.code]} showSteps={false} />
      <div>
        <p className="font-mono text-xs text-muted-foreground">{scenarioDisplayCode(scenario.code)}</p>
        <p className="font-medium">{scenario.name}</p>
        <p className="text-muted-foreground">{scenario.description}</p>
      </div>
      <p>
        <span className="text-muted-foreground">Tuyến:</span>{' '}
        <span className="font-mono">{scenario.routeCodes?.join(', ') || '—'}</span>
        <span className="text-muted-foreground"> · Điểm xuất phát:</span>{' '}
        <span className="font-mono">{scenario.startPointCodes?.join(', ') || '—'}</span>
      </p>
      <div>
        <p className="mb-1 text-muted-foreground">Các bước ({scenario.steps.length})</p>
        <ol className="grid max-h-40 gap-1 overflow-y-auto pl-5">
          {scenario.steps.map((s) => (
            <li key={s.order} className="list-decimal">
              {s.instruction} {s.mandatory ? null : <Badge variant="secondary">tuỳ chọn</Badge>}
            </li>
          ))}
        </ol>
      </div>
      <p>
        <span className="text-muted-foreground">Sự cố có thể gài:</span>{' '}
        {scenario.faultOptions.length === 0
          ? 'không có'
          : scenario.faultOptions.map((f) => FAULT_LABELS[f.faultCode]).join(', ')}
      </p>
      <div>
        <Button type="button" onClick={onAdd}>
          <Plus aria-hidden /> Thêm vào bài
        </Button>
      </div>
    </div>
  );
}
