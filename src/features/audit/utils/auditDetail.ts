import { ROLE_LABELS } from '@/features/auth';
import { CLASS_STATUS_LABELS, SCORING_METHODS } from '@/features/classes';
import { EXERCISE_STATUS_LABELS } from '@/features/exercises';
import { RELEASE_APP_LABELS } from '@/features/releases';
import { ENROLLMENT_LABELS } from '@/features/results';
import { MISTAKE_LABELS, SPEED_ZONE_LABELS } from '@/features/simulation-settings';
import { ACCOUNT_STATUS_LABELS } from '@/features/users';
import { formatBytes, formatDate, formatDateTime } from '@/shared/utils/format';
import { scenarioDisplayCode } from '@/shared/utils/scenarioCode';

import type { AuditLogEntry } from '../types';

/** Một dòng trong hộp Chi tiết; `values` nhiều phần tử thì hiện dạng danh sách. */
export interface DetailRow {
  label: string;
  values: string[];
}

/** Đổi id tài khoản → tên đăng nhập; không tra được thì undefined. */
export type UserNameLookup = (id: string) => string | undefined;

// Nhãn lấy từ feature khác chỉ được đọc TRONG hàm: các feature import vòng nhau qua index, đọc lúc nạp file có thể chưa có.
const labelOf = (labels: Record<string, string>, value: unknown) =>
  // Backend ghi tên enum C# (TrainingManager) còn nhãn Portal theo mã hợp đồng (TRAINING_MANAGER)
  labels[enumCode(value)] ?? text(value);

function enumCode(value: unknown): string {
  return typeof value === 'string' ? value.replace(/([a-z0-9])([A-Z])/g, '$1_$2').toUpperCase() : '';
}

function text(value: unknown): string {
  if (typeof value === 'boolean') return yesNo(value);
  if (typeof value === 'number') return value.toLocaleString('vi-VN');
  if (typeof value === 'string') return value;
  if (Array.isArray(value)) return value.map(text).filter(Boolean).join(', ');
  if (value && typeof value === 'object')
    return Object.entries(value)
      .filter(([, v]) => !isEmpty(v))
      .map(([k, v]) => `${FIELD_LABELS[k] ?? readableKey(k)}: ${text(v)}`)
      .join('; ');
  return '';
}

const yesNo = (value: unknown) => (value ? 'Có' : 'Không');
const isEmpty = (value: unknown) =>
  value == null || value === '' || (Array.isArray(value) && value.length === 0);
const readableKey = (key: string) => {
  const words = key.replace(/([a-z0-9])([A-Z])/g, '$1 $2').toLowerCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
};

const CLIENT_LABELS: Record<string, string> = {
  portal: 'AGVS Portal (trang web)',
  launcher: 'AGVS Launcher',
  simulator: 'Bản mô phỏng',
};
const ACTIVE_LABELS: Record<string, string> = { ACTIVE: 'Đang dùng', RETIRED: 'Ngừng dùng' };
const DECISION_LABELS: Record<string, string> = { APPROVE: 'Duyệt', RETURN: 'Trả lại' };
/** Ba khoá của score_rules không phải loại lỗi (ngưỡng chung ở W-06). */
const SETTING_LABELS: Record<string, string> = {
  PASS_THRESHOLD: 'Ngưỡng đạt',
  TIME_LIMIT_MIN: 'Giới hạn thời gian',
  OVERSPEED_TOLERANCE_SEC: 'Dung sai quá tốc độ',
};

/** Tên trường của `detail` (khoá camelCase Backend ghi ở các lời gọi `audit.Record`). */
const FIELD_LABELS: Record<string, string> = {
  username: 'Tên đăng nhập',
  role: 'Vai trò',
  oldRole: 'Vai trò cũ',
  newRole: 'Vai trò mới',
  reason: 'Lý do',
  note: 'Ghi chú',
  status: 'Trạng thái',
  created: 'Tài khoản đã tạo',
  skipped: 'Dòng bị bỏ qua',
  app: 'Ứng dụng',
  version: 'Phiên bản',
  sizeBytes: 'Dung lượng',
  sha256: 'Mã kiểm tra SHA-256',
  mandatory: 'Bắt buộc cập nhật',
  superseded: 'Thay cho phiên bản',
  withdrawn: 'Phiên bản thu hồi',
  republished: 'Phiên bản phát hành lại',
  code: 'Mã',
  name: 'Tên',
  issue: 'Lần ban hành',
  revision: 'Lần sửa đổi',
  issueDate: 'Ngày ban hành',
  pages: 'Số trang',
  sections: 'Số mục',
  quotes: 'Số câu trích',
  newEdition: 'Bản giáo trình mới',
  replaced: 'Thay file đã có',
  vehicles: 'Số xe / thiết bị dùng',
  componentAdded: 'Thêm bộ phận',
  componentUpdated: 'Sửa bộ phận',
  componentDeleted: 'Xoá bộ phận',
  componentStatus: 'Bộ phận',
  highlightKey: 'Mã trên mô hình 3D',
  rulePenalties: 'Đổi điểm trừ',
  rules: 'Mục đã đổi',
  limits: 'Giới hạn tốc độ',
  overspeedToleranceSec: 'Dung sai quá tốc độ',
  loweredScenarios: 'Kịch bản bị hạ giới hạn theo',
  versionNumber: 'Phiên bản bài',
  duplicatedFrom: 'Nhân bản từ',
  decision: 'Quyết định',
  closedAssignments: 'Bài giao bị đóng theo',
  withdrawnVersions: 'Phiên bản cũ được rút',
  joiningOpen: 'Nhận thành viên mới',
  membersAdded: 'Học viên đã thêm',
  memberRemoved: 'Học viên bị xoá khỏi lớp',
  codeRegenerated: 'Thao tác',
  class: 'Lớp',
  exercise: 'Bài tập',
  dueAt: 'Hạn nộp',
  dueAtChanged: 'Hạn nộp',
  trainees: 'Số học viên nhận bài',
  maxAttempts: 'Số lần làm tối đa',
  scoringMethod: 'Cách tính điểm',
  allowLate: 'Cho làm sau hạn nộp',
  format: 'Định dạng file',
  rowCount: 'Số dòng đã xuất',
  classId: 'Lớp',
  traineeId: 'Học viên',
  exerciseId: 'Bài tập',
  outcome: 'Kết quả',
  from: 'Từ lúc',
  to: 'Đến lúc',
};

/** Cột detail là jsonb nên thứ tự khoá bị xáo: cái gì trước, rồi theo thứ tự FIELD_LABELS, khoá lạ cuối cùng. */
const FIRST_FIELDS = [
  'client',
  'username',
  'app',
  'code',
  'name',
  'class',
  'exercise',
  'versionNumber',
  'version',
];
function fieldOrder(key: string): number {
  const first = FIRST_FIELDS.indexOf(key);
  if (first >= 0) return first;
  const known = Object.keys(FIELD_LABELS).indexOf(key);
  return FIRST_FIELDS.length + (known >= 0 ? known : Number.MAX_SAFE_INTEGER / 2);
}

/** Giá trị trống vẫn có nghĩa, không được bỏ dòng. */
const EMPTY_MEANING: Record<string, string> = {
  dueAt: 'Không có hạn',
  dueAtChanged: 'Không có hạn',
  maxAttempts: 'Không giới hạn',
};

const CLIENT_FIELD: Partial<Record<AuditLogEntry['action'], string>> = {
  LOGIN: 'Đăng nhập từ',
  LOGOUT: 'Đăng xuất từ',
  PASSWORD_CHANGED: 'Đổi mật khẩu từ',
};

function statusLabel(entry: AuditLogEntry, value: unknown): string {
  if (entry.targetType === 'USER') return labelOf(ACCOUNT_STATUS_LABELS, value);
  if (entry.targetType === 'CLASS') return labelOf(CLASS_STATUS_LABELS, value);
  if (entry.targetType === 'EXERCISE_VERSION') return labelOf(EXERCISE_STATUS_LABELS, value);
  return labelOf(ACTIVE_LABELS, value);
}

/** "F4D SERVICE_ROAD 25" → "F4D · Đường công vụ: 25 km/h". */
function speedLimit(value: unknown): string {
  const m = /^(\S+) (\S+) ([\d.]+)$/.exec(String(value));
  if (!m) return text(value);
  const zones: Record<string, string> = SPEED_ZONE_LABELS;
  return `${m[1]} · ${zones[m[2]!] ?? m[2]}: ${text(Number(m[3]))} km/h`;
}

function ruleName(value: unknown): string {
  const mistakes: Record<string, string> = MISTAKE_LABELS;
  const key = String(value);
  return mistakes[key] ?? SETTING_LABELS[key] ?? key;
}

function format(entry: AuditLogEntry, key: string, value: unknown, userName: UserNameLookup): string[] {
  const list = Array.isArray(value) ? (value as unknown[]) : [value];
  switch (key) {
    case 'client':
      return [CLIENT_LABELS[String(value)] ?? text(value)];
    case 'role':
    case 'oldRole':
    case 'newRole':
      return [labelOf(ROLE_LABELS, value)];
    case 'status':
      return [statusLabel(entry, value)];
    case 'app':
      return [labelOf(RELEASE_APP_LABELS, value)];
    case 'sizeBytes':
      return [typeof value === 'number' ? formatBytes(value) : text(value)];
    case 'issueDate':
      return [formatDate(String(value))];
    case 'dueAt':
    case 'dueAtChanged':
      return [formatDateTime(String(value))];
    case 'decision':
      return [labelOf(DECISION_LABELS, value)];
    case 'scoringMethod': {
      const methods: Record<string, { label: string }> = SCORING_METHODS;
      return [methods[enumCode(value)]?.label ?? text(value)];
    }
    case 'overspeedToleranceSec':
      return [`${text(value)} giây`];
    case 'limits':
      return list.map(speedLimit);
    case 'rules':
    case 'rulePenalties':
      return list.map(ruleName);
    case 'loweredScenarios':
      return list.map((v) => scenarioDisplayCode(String(v)));
    case 'code':
    case 'exercise':
    case 'duplicatedFrom':
      return [typeof value === 'string' ? scenarioDisplayCode(value) : text(value)];
    case 'codeRegenerated':
      return ['Tạo mã lớp mới, mã cũ hết hiệu lực'];
    case 'created':
      // CLASS_SAVED ghi true, USERS_IMPORTED ghi số tài khoản
      return [value === true ? 'Tạo lớp mới' : text(value)];
    case 'memberRemoved':
      return [userName(String(value)) ?? 'Không tra được tên'];
    case 'versionNumber':
      return [`v${String(value)}`];
    case 'withdrawnVersions':
      return [list.map((v) => `v${String(v)}`).join(', ')];
    case 'superseded':
      return [list.map(String).join(', ')];
    default:
      return list.map(text).filter(Boolean);
  }
}

/** Bộ lọc lúc xuất kết quả: Backend chỉ ghi id, admin không gọi được API lớp / bài nên không có tên để hiện. */
function exportFilterRow(filter: Record<string, unknown>, userName: UserNameLookup): DetailRow {
  const parts: string[] = [];
  if (filter.classId) parts.push('Chỉ một lớp');
  if (filter.traineeId) parts.push(`Học viên: ${userName(String(filter.traineeId)) ?? 'một học viên'}`);
  if (filter.exerciseId) parts.push('Chỉ một bài tập');
  if (filter.outcome) parts.push(`Kết quả: ${labelOf(ENROLLMENT_LABELS, filter.outcome)}`);
  if (filter.from) parts.push(`Từ ${formatDateTime(String(filter.from))}`);
  if (filter.to) parts.push(`Đến ${formatDateTime(String(filter.to))}`);
  return { label: 'Bộ lọc', values: parts.length ? parts : ['Không lọc, xuất tất cả'] };
}

function fieldLabel(entry: AuditLogEntry, key: string, value: unknown): string {
  if (key === 'client') return CLIENT_FIELD[entry.action] ?? 'Ứng dụng';
  if (key === 'created' && value === true) return 'Thao tác';
  if (key === 'skipped' && entry.targetType === 'CLASS') return 'Tên bị bỏ qua';
  return FIELD_LABELS[key] ?? readableKey(key);
}

/** `detail` của một bản ghi nhật ký → các dòng tiếng Việt. Khoá lạ vẫn hiện (tên khoá tách từ), không bỏ dữ liệu. */
export function detailRows(entry: AuditLogEntry, userName: UserNameLookup): DetailRow[] {
  const fields = Object.entries(entry.detail ?? {}).sort(([a], [b]) => fieldOrder(a) - fieldOrder(b));
  return fields.flatMap(([key, value]): DetailRow[] => {
    if (key === 'username' && value === targetName(entry, userName)) return [];
    if (key === 'filter' && value && typeof value === 'object')
      return [exportFilterRow(value as Record<string, unknown>, userName)];
    const label = fieldLabel(entry, key, value);
    if (isEmpty(value)) return EMPTY_MEANING[key] ? [{ label, values: [EMPTY_MEANING[key]] }] : [];
    const values = format(entry, key, value, userName).filter(Boolean);
    return values.length ? [{ label, values }] : [];
  });
}

/** Tên đối tượng bị tác động khi tra được; id kỹ thuật không hiện trên màn hình. */
export function targetName(entry: AuditLogEntry, userName: UserNameLookup): string | undefined {
  if (entry.targetType !== 'USER' || !entry.targetId) return undefined;
  if (entry.targetId === entry.userId) return entry.username ?? undefined;
  const recorded = entry.detail?.username;
  return userName(entry.targetId) ?? (typeof recorded === 'string' ? recorded : undefined);
}
