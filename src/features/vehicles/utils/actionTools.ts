import {
  Clapperboard,
  Lightbulb,
  MoveRight,
  Orbit,
  RefreshCw,
  Shapes,
  Sun,
  Tag,
  ToggleRight,
  Vibrate,
  type LucideIcon,
} from 'lucide-react';

interface ActionTool {
  /** Chữ dưới nút. */
  short: string;
  icon: LucideIcon;
  keys?: string;
  /** Lời nhắc khi đang cầm công cụ. */
  prompt: string;
  /** Nằm trong menu Nâng cao: số tự nhập; model theo quy ước đã có Trạng thái. */
  advanced?: boolean;
}

/** Cách hiện từng kiểu chuyển động trên thanh công cụ; kiểu máy chủ thêm sau vẫn có nút với tên của nó. */
const TOOLS: Record<string, ActionTool> = {
  STATE: {
    short: 'Trạng thái',
    icon: ToggleRight,
    keys: 'S',
    prompt: 'Bấm bộ phận cần đổi trạng thái (cửa, chốt, cần gạt)',
  },
  SPIN: { short: 'Quay bánh', icon: Orbit, prompt: 'Bấm mảnh quay liên tục (bánh xe, cánh quạt)' },
  LIGHT: { short: 'Đèn', icon: Lightbulb, prompt: 'Bấm đèn' },
  ROTATE: { short: 'Xoay', icon: RefreshCw, prompt: 'Bấm mảnh cần xoay', advanced: true },
  TRANSLATE: { short: 'Trượt', icon: MoveRight, prompt: 'Bấm mảnh cần trượt', advanced: true },
  SHAKE: { short: 'Rung', icon: Vibrate, prompt: '', advanced: true },
  CLIP: { short: 'Animation', icon: Clapperboard, prompt: '', advanced: true },
  HIGHLIGHT: { short: 'Tô sáng', icon: Sun, prompt: 'Bấm mảnh cần tô sáng' },
  LABEL: { short: 'Nhãn', icon: Tag, prompt: 'Bấm mảnh cần gắn nhãn' },
};

export const actionTool = (code: string, name: string): ActionTool =>
  TOOLS[code] ?? { short: name, icon: Shapes, prompt: 'Bấm mảnh trên model' };

const ORDER = Object.keys(TOOLS);
/** Xếp nút theo bảng trên (Trạng thái trước); kiểu lạ đứng cuối. */
export const byToolOrder = (a: { code: string }, b: { code: string }) => {
  const at = (code: string) => (ORDER.includes(code) ? ORDER.indexOf(code) : ORDER.length);
  return at(a.code) - at(b.code);
};
