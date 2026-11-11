import { isNetworkError, toApiError } from '@/api/client';

/** Lấy số phút còn khoá từ details `lockedUntil` (ISO) của AUTH_ACCOUNT_LOCKED; tối thiểu 1. */
function lockedMinutes(lockedUntil: string | undefined, now = Date.now()): number {
  const until = lockedUntil ? Date.parse(lockedUntil) : Number.NaN;
  if (Number.isNaN(until)) return 15;
  return Math.max(1, Math.ceil((until - now) / 60_000));
}

export const MSG_30_PORTAL =
  'Bạn không có quyền truy cập Cổng quản trị. Học viên dùng AGVS Launcher để luyện tập.';
export const MSG_21 = 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.';
export const MSG_19 = 'Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại sau ít giây.';

/** Backend đã chặn TRAINEE ở /auth/login (403); lớp này để client tự chặn thêm (vd. phiên khôi phục, mock). */
export class RoleNotAllowedError extends Error {
  constructor() {
    super(MSG_30_PORTAL);
    this.name = 'RoleNotAllowedError';
  }
}

export interface LoginErrorView {
  message: string;
  /** true: lỗi mạng (MSG-19) — tạm khoá nút Đăng nhập 5 giây. */
  network: boolean;
  /** Lỗi theo từng field (VALIDATION_FAILED). */
  fields: Record<string, string>;
}

/** Ánh xạ lỗi đăng nhập theo `code` sang thông báo MSG-xx (SRS v7.0 §3.2.1), không hiện message kỹ thuật thô. */
export function describeLoginError(error: unknown): LoginErrorView {
  if (error instanceof RoleNotAllowedError) return { message: MSG_30_PORTAL, network: false, fields: {} };
  if (isNetworkError(error)) return { message: MSG_19, network: true, fields: {} };

  const api = toApiError(error);
  const fields: Record<string, string> = {};
  switch (api?.code) {
    case 'AUTH_INVALID':
      return { message: 'Sai tên đăng nhập hoặc mật khẩu. Vui lòng thử lại.', network: false, fields };
    case 'AUTH_ACCOUNT_DISABLED':
      return {
        message: 'Tài khoản này đã bị vô hiệu hoá. Hãy liên hệ quản trị viên.',
        network: false,
        fields,
      };
    case 'AUTH_ACCOUNT_LOCKED': {
      const minutes = lockedMinutes(api.details.find((d) => d.field === 'lockedUntil')?.message);
      return {
        message: `Sai mật khẩu quá nhiều lần. Tài khoản bị khoá trong ${minutes} phút.`,
        network: false,
        fields,
      };
    }
    case 'AUTH_ROLE_NOT_ALLOWED':
      return { message: MSG_30_PORTAL, network: false, fields };
    case 'RATE_LIMITED':
      return { message: 'Bạn thử đăng nhập quá nhanh. Đợi một phút rồi thử lại.', network: false, fields };
    case 'VALIDATION_FAILED':
      for (const d of api.details) fields[d.field] = d.message;
      return { message: 'Kiểm tra lại thông tin đăng nhập.', network: false, fields };
    default:
      return { message: 'Đăng nhập không thành công. Thử lại sau ít phút.', network: false, fields };
  }
}

export const MSG_20 = 'Bạn cần đặt mật khẩu mới trước khi tiếp tục.';
export const MSG_24 = 'Mật khẩu phải có ít nhất 8 ký tự, gồm chữ cái và chữ số.';

/** Lỗi đổi mật khẩu (P-13): sai mật khẩu hiện tại → MSG-01; không đạt BR-05 → MSG-24 theo field. */
export function describeChangePasswordError(error: unknown): {
  message: string;
  fields: Record<string, string>;
} {
  if (isNetworkError(error)) return { message: MSG_19, fields: {} };
  const api = toApiError(error);
  const fields: Record<string, string> = {};
  switch (api?.code) {
    case 'AUTH_INVALID':
      return {
        message: 'Mật khẩu hiện tại không đúng. Vui lòng thử lại.',
        fields: { currentPassword: 'Sai mật khẩu.' },
      };
    case 'VALIDATION_FAILED':
      for (const d of api.details) fields[d.field] = d.message; // message của Backend đã là câu tiếng Việt theo từng field
      return { message: 'Kiểm tra lại các ô mật khẩu.', fields };
    case 'AUTH_REQUIRED':
      return { message: MSG_21, fields };
    default:
      return { message: 'Chưa đổi được mật khẩu. Thử lại sau ít phút.', fields };
  }
}
