import { ClipboardList, CloudSun, Gauge, Scale, type LucideIcon } from 'lucide-react';
import { useSearchParams } from 'react-router';

import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { PageHeader } from '@/features/portal';

import { ScenarioPenaltiesTab } from '../components/ScenarioPenaltiesTab';
import { ScoringTab } from '../components/ScoringTab';
import { SpeedLimitsTab } from '../components/SpeedLimitsTab';
import { WeatherTab } from '../components/WeatherTab';

const TABS = ['weather', 'scoring', 'penalties', 'speed'] as const;
type Tab = (typeof TABS)[number];

const TAB_ITEMS: Record<Tab, { label: string; hint: string; icon: LucideIcon }> = {
  weather: { label: 'Thời tiết', hint: 'Trời quang, mưa, sương mù', icon: CloudSun },
  scoring: { label: 'Quy tắc chấm điểm', hint: 'Điểm trừ, ngưỡng đạt', icon: Scale },
  penalties: { label: 'Điểm trừ theo kịch bản', hint: 'Riêng từng kịch bản', icon: ClipboardList },
  speed: { label: 'Giới hạn tốc độ', hint: 'Theo xe và vùng', icon: Gauge },
};

/** W-06 Simulation Settings (SRS 3.5.2 – 3.5.4): thời tiết dựng sẵn, quy tắc chấm điểm, điểm trừ theo kịch bản, giới hạn tốc độ. */
export function SimulationSettingsPage() {
  const [params, setParams] = useSearchParams();
  const raw = params.get('tab');
  const tab: Tab = TABS.find((t) => t === raw) ?? 'weather';

  return (
    <>
      <PageHeader
        title="Cấu hình mô phỏng"
        description="Thời tiết dựng sẵn, quy tắc chấm điểm, điểm trừ riêng của từng kịch bản và giới hạn tốc độ cho mọi bài tập."
      />
      <Tabs className="min-w-0" value={tab} onValueChange={(t) => setParams({ tab: t }, { replace: true })}>
        <TabsList className="h-auto w-full flex-wrap justify-start gap-1.5 rounded-3xl p-1.5 sm:w-fit">
          {TABS.map((t) => {
            const { label, hint, icon: Icon } = TAB_ITEMS[t];
            return (
              <TabsTrigger
                key={t}
                value={t}
                className="group h-auto flex-1 justify-start gap-3 rounded-2xl py-2 pr-5 pl-2 text-left sm:flex-none"
              >
                <span className="grid size-10 flex-none place-items-center rounded-xl bg-card text-foreground shadow-sm transition-colors group-data-[state=active]:bg-primary-foreground/15 group-data-[state=active]:text-primary-foreground group-data-[state=active]:shadow-none">
                  <Icon className="!size-5" aria-hidden />
                </span>
                <span className="grid gap-0.5">
                  <span className="text-sm font-semibold">{label}</span>
                  <span className="text-[11px] font-medium opacity-70">{hint}</span>
                </span>
              </TabsTrigger>
            );
          })}
        </TabsList>
        <TabsContent value="weather" className="mt-4 min-w-0">
          <WeatherTab />
        </TabsContent>
        <TabsContent value="scoring" className="mt-4 min-w-0">
          <ScoringTab />
        </TabsContent>
        <TabsContent value="penalties" className="mt-4 min-w-0">
          <ScenarioPenaltiesTab />
        </TabsContent>
        <TabsContent value="speed" className="mt-4 min-w-0">
          <SpeedLimitsTab />
        </TabsContent>
      </Tabs>
    </>
  );
}
