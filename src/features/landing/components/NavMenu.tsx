import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';

import { SimulationLogo } from '@/shared/components/BrandLogos';
import { ROUTES } from '@/shared/constants/routes';
import { formatClock } from '@/shared/utils/format';

import { lockScroll, scrollToId, unlockScroll } from '../hooks/smoothScroll';
import { useClock } from '../hooks/useClock';
import { CloseIcon } from './Icons';
import { NAV_ITEMS } from './nav';
import styles from './NavMenu.module.css';

/** Menu toàn màn hình nền đen. Esc hoặc nút Đóng để thoát; chọn mục → đóng rồi cuộn tới section. */
export function NavMenu({ onClose }: { onClose: () => void }) {
  const [entered, setEntered] = useState(false);
  const [closing, setClosing] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);
  const now = useClock();

  // Mở khoá cuộn ngay khi bắt đầu đóng (không đợi mờ xong) để cuộn tới section được luôn
  const requestClose = () => {
    unlockScroll('menu');
    setClosing(true);
  };

  useEffect(() => {
    lockScroll('menu');
    closeRef.current?.focus();
    const frame = requestAnimationFrame(() => setEntered(true));
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        unlockScroll('menu');
        setClosing(true);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('keydown', onKey);
      unlockScroll('menu');
    };
  }, []);

  // Gỡ menu sau khi mờ xong (hẹn giờ thay cho transitionend — sự kiện này không chắc bắn)
  useEffect(() => {
    if (!closing) return;
    const id = window.setTimeout(onClose, 420);
    return () => window.clearTimeout(id);
  }, [closing, onClose]);

  const go = (id: string) => {
    requestClose();
    scrollToId(id);
  };

  return (
    <div
      className={styles.overlay}
      data-entered={(entered && !closing) || undefined}
      role="dialog"
      aria-modal="true"
      aria-label="Menu"
    >
      <div className={`shell ${styles.top}`}>
        <span className={styles.brand}>
          <SimulationLogo className={styles.mark} />
          AGVS
        </span>
        <button ref={closeRef} type="button" className={styles.close} onClick={requestClose}>
          <CloseIcon className={styles.closeIcon} />
          Đóng
        </button>
      </div>

      <nav className={`shell ${styles.nav}`} aria-label="Menu chính">
        <ul>
          {NAV_ITEMS.map((item, i) => (
            <li key={item.id}>
              <button
                type="button"
                className={styles.item}
                style={{ transitionDelay: `${i * 45 + 80}ms` }}
                onClick={() => go(item.id)}
              >
                <span className={styles.index}>0{i + 1}</span>
                <span className={styles.label}>{item.label}</span>
              </button>
            </li>
          ))}
        </ul>
      </nav>

      <div className={`shell ${styles.bottom}`}>
        <span>Giờ địa phương — {formatClock(now)}</span>
        <Link to={ROUTES.portal} className={styles.portal}>
          Cổng quản trị →
        </Link>
      </div>
    </div>
  );
}
