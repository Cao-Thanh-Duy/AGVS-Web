import Lenis from 'lenis';
import 'lenis/dist/lenis.css';

/*
 * Cuộn mượt toàn trang landing bằng Lenis (một instance duy nhất).
 * Khoá cuộn theo "khoá có tên" để màn hình chờ, menu… không mở khoá chồng lên nhau.
 */
let lenis: Lenis | null = null;
const locks = new Set<string>();

function applyLock() {
  const style = document.documentElement.style;
  if (locks.size > 0) {
    lenis?.stop();
    style.overflow = 'hidden';
  } else {
    lenis?.start();
    style.removeProperty('overflow');
  }
}

export function initSmoothScroll(): () => void {
  // Mỗi lần vào trang đều bắt đầu từ đầu (màn hình chờ che hero)
  window.history.scrollRestoration = 'manual';
  window.scrollTo(0, 0);
  if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    lenis = new Lenis({ autoRaf: true, smoothWheel: true });
  }
  applyLock();

  // Link "#id" tự xử lý (thay cho anchors của Lenis) để trừ được chiều cao navbar cố định
  const onClick = (e: MouseEvent) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey) return;
    const link = (e.target as Element | null)?.closest<HTMLAnchorElement>('a[href^="#"]');
    const id = link?.getAttribute('href')?.slice(1);
    if (!id || !document.getElementById(id)) return;
    e.preventDefault();
    scrollToId(id, 0);
  };
  document.addEventListener('click', onClick);

  return () => {
    document.removeEventListener('click', onClick);
    lenis?.destroy();
    lenis = null;
    window.history.scrollRestoration = 'auto';
  };
}

export function lockScroll(key: string) {
  locks.add(key);
  applyLock();
}

export function unlockScroll(key: string) {
  locks.delete(key);
  applyLock();
}

/** Khoảng chừa cho navbar cố định: 4rem (đổi theo cỡ chữ gốc của lưới co giãn) */
function headerOffset() {
  return parseFloat(getComputedStyle(document.documentElement).fontSize) * 4;
}

/** Cuộn tới section theo id. Mặc định đợi một nhịp để overlay vừa đóng kịp mở khoá cuộn. */
export function scrollToId(id: string, delay = 60) {
  window.setTimeout(() => {
    const el = document.getElementById(id);
    if (!el) return;
    // #top (hero) thì về sát đầu trang, section khác chừa chỗ cho navbar
    const offset = id === 'top' ? 0 : -headerOffset();
    if (lenis) lenis.scrollTo(el, { offset });
    else window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY + offset });
  }, delay);
}
