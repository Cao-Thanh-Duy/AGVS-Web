import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { http } from '@/api/client';

import type { ScoringSettings, SpeedLimitSettings, WeatherPreset, WeatherPresetInput } from '../types';

export const settingsKeys = {
  weather: ['simulation-settings', 'weather'] as const,
  scoring: ['simulation-settings', 'scoring'] as const,
  speed: ['simulation-settings', 'speed'] as const,
};

export function useWeatherPresets() {
  return useQuery({
    queryKey: settingsKeys.weather,
    queryFn: async () => (await http.get<WeatherPreset[]>('/weather-presets')).data,
  });
}

export function useCreateWeatherPreset() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: WeatherPresetInput) =>
      (await http.post<WeatherPreset>('/weather-presets', body)).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: settingsKeys.weather }),
  });
}

export function useUpdateWeatherPreset() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, body }: { id: string; body: WeatherPresetInput }) =>
      (await http.put<WeatherPreset>(`/weather-presets/${id}`, body)).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: settingsKeys.weather }),
  });
}

export function useScoreRules() {
  return useQuery({
    queryKey: settingsKeys.scoring,
    queryFn: async () => (await http.get<ScoringSettings>('/score-rules')).data,
  });
}

export function useUpdateScoreRules() {
  const qc = useQueryClient();
  return useMutation({
    // đổi hệ số nhóm lỗi thì Backend đưa mọi bài định sẵn lên phiên bản mới ngay (~15 – 20 giây với 41 bài) — vượt timeout mặc định 15 giây
    mutationFn: async (body: ScoringSettings) =>
      (await http.put<ScoringSettings>('/score-rules', body, { timeout: 120_000 })).data,
    onSuccess: (data) => {
      qc.setQueryData(settingsKeys.scoring, data);
      void qc.invalidateQueries({ queryKey: ['exercises'] });
    },
  });
}

export function useSpeedLimits() {
  return useQuery({
    queryKey: settingsKeys.speed,
    queryFn: async () => (await http.get<SpeedLimitSettings>('/speed-limits')).data,
  });
}

export function useUpdateSpeedLimits() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: SpeedLimitSettings) =>
      (await http.put<SpeedLimitSettings>('/speed-limits', body)).data,
    onSuccess: (data) => {
      qc.setQueryData(settingsKeys.speed, data);
      // hạ giới hạn hệ thống có thể hạ vùng tốc độ của kịch bản (W-05)
      void qc.invalidateQueries({ queryKey: ['scenarios'] });
    },
  });
}
