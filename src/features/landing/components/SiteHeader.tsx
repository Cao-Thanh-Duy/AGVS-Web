import { useEffect, useState } from 'react';
import { Link } from 'react-router';

import { SimulationLogo } from '@/shared/components/BrandLogos';
import { ROUTES } from '@/shared/constants/routes';

import { useHealth } from '../api/landingApi';
import { MenuIcon } from './Icons';
import { NAV_ITEMS } from './nav';
import styles from './SiteHeader.module.css';

const STATUS_LABEL = {
  online: 'Máy chủ hoạt động',
  offline: 'Mất kết nối máy chủ',
  checking: 'Đang kiểm tra máy chủ',
} as const;

/** true sau khi cuộn khỏi đầu trang → header có nền mờ để chữ không chìm vào nội dung bên dưới. */
function useScrolled(offset = 24) {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const update = () => setScrolled(window.scrollY > offset);
    update();
    window.addEventListener('scroll', update, { passive: true });
    return () => window.removeEventListener('scroll', update);
  }, [offset]);
  return scrolled;
}

export function SiteHeader({ onOpenMenu }: { onOpenMenu: () => void }) {
  const scrolled = useScrolled();
  const { isSuccess, isError } = useHealth();
  const status = isSuccess ? 'online' : isError ? 'offline' : 'checking';

  return (
    <header className={styles.header} data-scrolled={scrolled || undefined}>
      <div className={`shell ${styles.bar}`}>
        <a href="#top" className={styles.brand} aria-label="AGVS — về đầu trang">
          <SimulationLogo className={styles.mark} />
          AGVS
        </a>

        <nav className={styles.nav} aria-label="Mục chính">
          <ul>
            {NAV_ITEMS.map((item) => (
              <li key={item.id}>
                <a href={`#${item.id}`} className={styles.navLink}>
                  {item.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className={styles.actions}>
          <span className={styles.status} data-status={status} role="status" title={STATUS_LABEL[status]}>
            <span className={styles.dot} aria-hidden="true" />
            <span className="visually-hidden">{STATUS_LABEL[status]}</span>
          </span>
          <Link to={ROUTES.portal} className={styles.portal}>
            Portal
          </Link>
          <a href="#tai-launcher" className={styles.cta}>
            Tải Launcher
          </a>
          <button type="button" className={styles.menu} onClick={onOpenMenu} aria-label="Mở menu">
            <MenuIcon />
          </button>
        </div>
      </div>
    </header>
  );
}
