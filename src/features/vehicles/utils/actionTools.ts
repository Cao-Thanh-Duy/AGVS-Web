import {
  Clapperboard,
  Lightbulb,
  MoveRight,
  Orbit,
  RefreshCw,
  Shapes,
  Sun,
  Tag,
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
}

/** Cách hiện từng kiểu chuyển động trên thanh công cụ; kiểu máy chủ thêm sau vẫn có nút với tên của nó. */
const TOOLS: Record<string, ActionTool> = {
  TRANSLATE: { short: 'Trượt', icon: MoveRight, keys: 'T', prompt: 'Bấm mảnh cần trượt' },
  ROTATE: { short: 'Xoay', icon: RefreshCw, keys: 'R', prompt: 'Bấm mảnh cần xoay' },
  SPIN: { short: 'Quay', icon: Orbit, prompt: 'Bấm mảnh quay liên tục (bánh xe, cánh quạt)' },
  LIGHT: { short: 'Đèn', icon: Lightbulb, prompt: 'Bấm đèn' },
  SHAKE: { short: 'Rung', icon: Vibrate, prompt: '' },
  HIGHLIGHT: { short: 'Tô sáng', icon: Sun, prompt: 'Bấm mảnh cần tô sáng' },
  LABEL: { short: 'Nhãn', icon: Tag, prompt: 'Bấm mảnh cần gắn nhãn' },
  CLIP: { short: 'Animation', icon: Clapperboard, prompt: '' },
};

export const actionTool = (code: string, name: string): ActionTool =>
  TOOLS[code] ?? { short: name, icon: Shapes, prompt: 'Bấm mảnh trên model' };
