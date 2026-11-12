import { useSearchParams } from 'react-router';

import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { PageHeader } from '@/features/portal';

import { ScoringTab } from '../components/ScoringTab';
import { SpeedLimitsTab } from '../components/SpeedLimitsTab';
import { WeatherTab } from '../components/WeatherTab';

const TABS = ['weather', 'scoring', 'speed'] as const;
type Tab = (typeof TABS)[number];

/** W-06 Simulation Settings (SRS 3.5.2 – 3.5.4): thời tiết dựng sẵn, quy tắc chấm điểm, giới hạn tốc độ. */
export function SimulationSettingsPage() {
  const [params, setParams] = useSearchParams();
  const raw = params.get('tab');
  const tab: Tab = TABS.find((t) => t === raw) ?? 'weather';

  return (
    <>
      <PageHeader
        screen="W-06"
        title="Cấu hình mô phỏng"
        description="Thời tiết dựng sẵn, quy tắc chấm điểm và giới hạn tốc độ dùng chung cho mọi bài tập."
      />
      <Tabs className="min-w-0" value={tab} onValueChange={(t) => setParams({ tab: t }, { replace: true })}>
        <TabsList className="h-auto flex-wrap justify-start">
          <TabsTrigger value="weather">Thời tiết</TabsTrigger>
          <TabsTrigger value="scoring">Quy tắc chấm điểm</TabsTrigger>
          <TabsTrigger value="speed">Giới hạn tốc độ</TabsTrigger>
        </TabsList>
        <TabsContent value="weather" className="mt-4 min-w-0">
          <WeatherTab />
        </TabsContent>
        <TabsContent value="scoring" className="mt-4 min-w-0">
          <ScoringTab />
        </TabsContent>
        <TabsContent value="speed" className="mt-4 min-w-0">
          <SpeedLimitsTab />
        </TabsContent>
      </Tabs>
    </>
  );
}
