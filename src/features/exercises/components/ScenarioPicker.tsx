import { ArrowLeft, LoaderCircle, Plus, Search, Sparkles, Truck } from 'lucide-react';
import { useState, type ReactNode } from 'react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { NativeSelect } from '@/components/ui/native-select';
import {
  GROUP_LABELS,
  useScenario,
  useScenarioDetails,
  useScenarios,
  type ExerciseGroup,
  type Scenario,
  type ScenarioSummary,
} from '@/features/scenarios';
import { FormField } from '@/shared/components/FormField';
import { LessonPreview } from '@/shared/components/LessonPreview';
import { StateBox } from '@/shared/components/StateBox';
import { describeApiError } from '@/shared/utils/apiErrors';
import { cn } from '@/shared/utils/cn';

import { FAULT_LABELS, type ExerciseStageInput } from '../types';
import { suggestNextScenarios, type ScenarioSuggestion } from '../utils/suggestions';
import { compareScenarioCodes, scenarioDisplayCode } from '@/shared/utils/scenarioCode';

const GROUPS = Object.keys(GROUP_LABELS) as ExerciseGroup[];

/** So khớp không dấu, không phân biệt hoa thường (gõ "day lui" vẫn ra "Đẩy lùi"). */
const fold = (text: string) => text.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/gi, 'd').toLowerCase();

interface ScenarioPickerProps {
  vehicleId: string;
  /** Các giai đoạn đã có và chi tiết kịch bản của chúng: để đề xuất kịch bản nối tiếp giai đoạn cuối. */
  stages: readonly ExerciseStageInput[];
  stageScenarios: ReadonlyMap<string, Scenario>;
  onAdd: (scenario: Scenario) => void;
  /** Chưa chọn xe ở tab Thông tin: nút đưa người soạn về đó (đóng hộp thêm giai đoạn). */
  onPickVehicle?: () => void;
}

/** W-08 bước 2, “Select Predefined Scenarios”: lọc kịch bản ACTIVE của xe theo nhóm, xem tuyến / bước / sự cố rồi mới thêm. */
export function ScenarioPicker({
  vehicleId,
  stages,
  stageScenarios,
  onAdd,
  onPickVehicle,
}: ScenarioPickerProps) {
  const [group, setGroup] = useState<ExerciseGroup | ''>('');
  const [previewId, setPreviewId] = useState<string>();
  const [query, setQuery] = useState('');
  const scenarios = useScenarios({ vehicleId, status: 'ACTIVE' }, { enabled: Boolean(vehicleId) });
  const preview = useScenario(previewId);
  const needle = fold(query.trim());
  const shown = [...(scenarios.data ?? [])]
    .sort((a, b) => compareScenarioCodes(a.code, b.code))
    .filter(
      (s) =>
        (!group || s.exerciseGroup === group) &&
        (!needle ||
          fold(
            `${s.code} ${scenarioDisplayCode(s.code)} ${s.name} ${GROUP_LABELS[s.exerciseGroup]}`,
          ).includes(needle)),
    );

  // đề xuất tính trên mọi kịch bản của xe rồi mới lọc theo nhóm / ô tìm, để không báo nhầm "không có kịch bản nối liền"
  const details = useScenarioDetails(stages.length > 0 ? (scenarios.data ?? []).map((s) => s.id) : []);
  const finding = details.some((d) => d.isPending);
  const loaded = new Map(details.flatMap((d) => (d.data ? [[d.data.id, d.data] as const] : [])));
  const suggestions = finding
    ? undefined
    : suggestNextScenarios(
        stages,
        stageScenarios,
        [...(scenarios.data ?? [])]
          .sort((a, b) => compareScenarioCodes(a.code, b.code))
          .flatMap((s) => loaded.get(s.id) ?? []),
      );
  const isShown = (x: ScenarioSuggestion) => shown.some((s) => s.id === x.scenario.id);
  const suggested = [...(suggestions?.matching ?? []), ...(suggestions?.nearest ?? [])].filter(isShown);
  const others = shown.filter((s) => !suggested.some((x) => x.scenario.id === s.id));
  const lastStageNumber = stages.length;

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
        <h3 className="w-full text-base font-semibold">Thêm kịch bản làm giai đoạn {stages.length + 1}</h3>
        <label className="relative min-w-0 flex-1 basis-60">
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
            {suggested.length > 0 && suggestions?.matching.length ? (
              <SectionLabel icon>Đề xuất · nối tiếp giai đoạn {lastStageNumber}</SectionLabel>
            ) : suggested.length > 0 ? (
              <SectionLabel>
                Không có kịch bản nối liền giai đoạn {lastStageNumber}. Gần khớp nhất:
              </SectionLabel>
            ) : finding ? (
              <SectionLabel>Đang tìm kịch bản khớp giai đoạn {lastStageNumber}…</SectionLabel>
            ) : null}
            {suggested.map((x) => (
              <ScenarioItem
                key={x.scenario.id}
                scenario={x.scenario}
                selected={x.scenario.id === previewId}
                onSelect={() => setPreviewId(x.scenario.id)}
                differences={x.differences.length}
                stageNumber={lastStageNumber}
              />
            ))}
            {suggested.length > 0 && others.length > 0 ? <SectionLabel>Kịch bản khác</SectionLabel> : null}
            {others.map((s) => (
              <ScenarioItem
                key={s.id}
                scenario={s}
                selected={s.id === previewId}
                onSelect={() => setPreviewId(s.id)}
              />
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
              <ScenarioPreview
                scenario={preview.data}
                suggestion={suggested.find((x) => x.scenario.id === preview.data.id)}
                onAdd={() => onAdd(preview.data)}
              />
            )}
          </div>
        </div>
      )}
    </section>
  );
}

function SectionLabel({ icon = false, children }: { icon?: boolean; children: ReactNode }) {
  return (
    <li className="flex items-center gap-1.5 pt-1 text-xs font-semibold text-muted-foreground">
      {icon ? <Sparkles className="size-3.5 shrink-0 text-brand" aria-hidden /> : null}
      <span>{children}</span>
    </li>
  );
}

interface ScenarioItemProps {
  scenario: Pick<ScenarioSummary, 'code' | 'name' | 'exerciseGroup'>;
  selected: boolean;
  onSelect: () => void;
  /** Có giá trị: dòng đề xuất, số chỗ lệch so với giai đoạn trước (0 = khớp). */
  differences?: number;
  stageNumber?: number;
}

function ScenarioItem({ scenario, selected, onSelect, differences, stageNumber }: ScenarioItemProps) {
  return (
    <li>
      <button
        type="button"
        onClick={onSelect}
        aria-pressed={selected}
        className={cn(
          'w-full cursor-pointer rounded-md border p-3 text-left text-sm outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring',
          selected ? 'border-primary bg-muted' : 'border-border hover:bg-accent',
        )}
      >
        <span className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
          <span className="font-mono text-xs text-muted-foreground">
            {scenarioDisplayCode(scenario.code)}
          </span>
          {differences === undefined ? null : differences === 0 ? (
            <Badge variant="success">Khớp giai đoạn {stageNumber}</Badge>
          ) : (
            <Badge variant="outline">Lệch {differences} chỗ</Badge>
          )}
        </span>
        <span className="block font-medium">{scenario.name}</span>
        <span className="text-xs text-muted-foreground">{GROUP_LABELS[scenario.exerciseGroup]}</span>
      </button>
    </li>
  );
}

interface ScenarioPreviewProps {
  scenario: Scenario;
  suggestion?: ScenarioSuggestion;
  onAdd: () => void;
}

function ScenarioPreview({ scenario, suggestion, onAdd }: ScenarioPreviewProps) {
  return (
    <div className="grid gap-3">
      <LessonPreview codes={[scenario.code]} showSteps={false} />
      <div>
        <p className="font-mono text-xs text-muted-foreground">{scenarioDisplayCode(scenario.code)}</p>
        <p className="font-medium">{scenario.name}</p>
        <p className="text-muted-foreground">{scenario.description}</p>
      </div>
      {suggestion?.branch ? (
        <p>
          <span className="text-muted-foreground">Cách làm hợp nhất:</span> {suggestion.branch}
        </p>
      ) : null}
      {suggestion?.differences.length ? (
        <div>
          <p className="mb-1 text-muted-foreground">Chỗ chưa liền mạch nếu thêm kịch bản này</p>
          <ul className="grid gap-1 pl-5">
            {suggestion.differences.map((d) => (
              <li key={d} className="list-disc">
                {d}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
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
