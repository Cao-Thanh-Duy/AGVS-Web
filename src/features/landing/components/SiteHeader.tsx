import { useEffect, useRef, useState, type RefObject } from 'react';

import { SimulationLogo } from '@/shared/components/BrandLogos';
import { formatClock } from '@/shared/utils/format';

import { useHealth } from '../api/landingApi';
import { useClock } from '../hooks/useClock';
import { useIntroReady } from '../hooks/introContext';
import { MenuIcon } from './Icons';
import { NAV_ITEMS } from './nav';
import styles from './SiteHeader.module.css';

const STATUS_LABEL = {
  online: 'Máy chủ hoạt động',
  offline: 'Mất kết nối máy chủ',
  checking: 'Đang kiểm tra máy chủ',
} as const;

interface SiteHeaderProps {
  onOpenMenu: () => void;
}

/** true khi header còn nằm đè lên hero (chưa cuộn qua hết hero) */
function useOverHero(headerRef: RefObject<HTMLElement | null>) {
  const [overHero, setOverHero] = useState(true);
  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const hero = document.getElementById('top');
      const header = headerRef.current;
      if (!hero || !header) return;
      // so tâm dọc của viên kính với mép dưới hero
      const bar = header.getBoundingClientRect();
      setOverHero(hero.getBoundingClientRect().bottom > bar.top + bar.height / 2);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [headerRef]);
  return overHero;
}

export function SiteHeader({ onOpenMenu }: SiteHeaderProps) {
  const headerRef = useRef<HTMLElement>(null);
  const overHero = useOverHero(headerRef);
  const ready = useIntroReady();
  const now = useClock();
  const { isSuccess, isError } = useHealth();
  const status = isSuccess ? 'online' : isError ? 'offline' : 'checking';

  return (
    <header
      ref={headerRef}
      className={styles.header}
      data-shown={ready || undefined}
      data-tone={overHero ? 'dark' : 'light'}
    >
      {/* Viên kính nổi cố định ở đầu trang — xem hiệu ứng "liquid glass" trong SiteHeader.module.css */}
      <div className={`shell ${styles.inner}`}>
        <div className={styles.bar}>
          <a href="#top" className={styles.brand} aria-label="AGVS — về đầu trang">
            <SimulationLogo className={styles.mark} />
            AGVS
          </a>

          <nav className={styles.nav} aria-label="Mục chính">
            <ul>
              {NAV_ITEMS.map((item) => (
                <li key={item.id}>
                  <a href={`#${item.id}`} className={styles.navLink}>
                    <span>{item.label}</span>
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <div className={styles.actions}>
            <p className={styles.chip}>
              <span className={styles.status} data-status={status} role="status">
                <span className={styles.dot} aria-hidden="true" />
                {STATUS_LABEL[status]}
              </span>
              <span className={styles.sep} aria-hidden="true">
                •
              </span>
              <time className={styles.time} dateTime={now.toISOString()}>
                {formatClock(now)}
              </time>
            </p>
            <button type="button" className={styles.menu} onClick={onOpenMenu} aria-label="Mở menu">
              <span className={styles.menuInner}>
                <MenuIcon className={styles.menuIcon} />
                <span className={styles.menuLabel}>Menu</span>
              </span>
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
