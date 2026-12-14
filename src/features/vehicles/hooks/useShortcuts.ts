import { useEffect, useRef } from 'react';

export interface Shortcut {
  /** 'V', '1', 'Space', 'Ctrl+S'. Chữ cái đơn chỉ chạy khi không gõ trong ô nhập. */
  keys?: string;
  disabled?: boolean;
  run: () => void;
}

const TYPING = 'input, textarea, select, [contenteditable=true]';
/** Hộp thoại, danh sách đang mở: phím thuộc về chúng. */
const OVERLAY = '[role=dialog], [role=alertdialog], [role=listbox], [role=menu]';

/** Theo vị trí phím (`code`) chứ không theo chữ: bộ gõ tiếng Việt đổi chữ ra khi gõ. */
function nameOf(e: KeyboardEvent): string {
  const key = e.code.replace(/^(Key|Digit)/, '');
  return `${e.ctrlKey || e.metaKey ? 'Ctrl+' : ''}${key}`;
}

/** Phím tắt của màn soạn. Ctrl+S chạy cả khi đang gõ; Ctrl+Z trong ô chữ là của trình duyệt. */
export function useShortcuts(...shortcuts: readonly (readonly Shortcut[])[]) {
  const latest = useRef(shortcuts);
  useEffect(() => {
    latest.current = shortcuts;
  });
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.defaultPrevented || e.altKey || e.shiftKey) return;
      const name = nameOf(e);
      const target = e.target instanceof Element ? e.target : null;
      if (document.querySelector(OVERLAY)) return;
      if (name !== 'Ctrl+S' && target?.closest(TYPING)) return;
      // Nút đang giữ tiêu điểm thì Space là bấm nút đó; riêng dòng trong cây đã có Enter
      if (name === 'Space' && target?.closest('button, a, summary') && !target.closest('[role=treeitem]'))
        return;
      const found = latest.current.flat().find((s) => s.keys === name && !s.disabled);
      if (!found) return;
      e.preventDefault();
      if (!e.repeat) found.run();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);
}
