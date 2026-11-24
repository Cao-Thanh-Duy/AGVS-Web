import type { Schema } from '@/types/api';

export type ScenarioSummary = Schema<'ScenarioSummary'>;
export type Scenario = Schema<'Scenario'>;
export type UpdateScenarioRequest = Schema<'UpdateScenarioRequest'>;
export type UpdateRulePenaltiesRequest = Schema<'UpdateRulePenaltiesRequest'>;
export type ScenarioRuleOption = Schema<'ScenarioRuleOption'>;
export type ScenarioStatus = Schema<'ActiveStatus'>;
export type ExerciseGroup = Schema<'ExerciseGroup'>;
export type ScenarioFaultOption = Schema<'ScenarioFaultOption'>;
export type TriggerKind = Schema<'TriggerKind'>;
export type FaultCode = Schema<'FaultCode'>;
export type FaultDefinition = Schema<'FaultDefinition'>;
export type ApronMap = Schema<'ApronMap'>;
export type ApronTraffic = Schema<'ApronTraffic'>;

export interface ScenarioFilters {
  vehicleId?: string;
  exerciseGroup?: ExerciseGroup;
  status?: ScenarioStatus;
}

export const GROUP_LABELS: Record<ExerciseGroup, string> = {
  VEHICLE_CHECK: 'Kiểm tra xe',
  BASIC_DRIVING: 'Lái cơ bản',
  TRAILER_TRANSPORT: 'Kéo dolly / rơ-moóc',
  TOWBAR_CONNECTION: 'Nối cần kéo',
  PUSHBACK: 'Đẩy lùi tàu bay',
};

export const TRIGGER_LABELS: Record<TriggerKind, string> = {
  TIME_SINCE_STAGE_START: 'Sau số giây từ đầu stage',
  ROUTE_POSITION: 'Tại điểm trên tuyến',
  STEP_REACHED: 'Khi tới bước',
};

/** Tên vùng tốc độ (SRS 3.5.4); mã lạ thì hiện nguyên mã. */
export const ZONE_LABELS: Record<string, string> = {
  SERVICE_ROAD: 'Đường công vụ',
  NEAR_AIRCRAFT: 'Gần tàu bay',
  TOWBAR_APPROACH: 'Tiếp cận nối cần kéo',
  PUSHBACK: 'Đẩy lùi',
  UNLADEN: 'Không tải',
  LADEN: 'Có tải',
};

export const OBJECTIVE_LABELS: Record<Schema<'ObjectiveType'>, string> = {
  REACH_ZONE: 'Tới vùng',
  STOP_AT_LINE: 'Dừng tại vạch',
  PARK_IN_BOX: 'Đỗ vào ô',
  HITCH_TOWBAR: 'Nối cần kéo',
  HITCH_DOLLY: 'Nối dolly',
  FOLLOW_PATH: 'Đi theo tuyến',
  COMPLETE_STEPS: 'Hoàn thành các bước',
};

export const DENSITY_LABELS: Record<Schema<'TrafficDensity'>, string> = {
  NONE: 'Không có',
  LOW: 'Thấp',
  MEDIUM: 'Vừa',
  HIGH: 'Cao',
};

export const PERSONNEL_LABELS: Record<ApronTraffic['personnel'][number]['role'], string> = {
  MARSHALLER: 'Người điều phối (marshaller)',
  HEADSET_OPERATOR: 'Người liên lạc headset',
  GROUND_STAFF: 'Nhân viên mặt đất',
};
