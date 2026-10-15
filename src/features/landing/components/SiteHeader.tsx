import { useHealth } from '../api/landingApi';
import { LocationSign } from './Signs';
import styles from './SiteHeader.module.css';

const NAV = [
  { href: '#phuong-tien', label: 'Phương tiện' },
  { href: '#dieu-kien', label: 'Điều kiện' },
  { href: '#che-do', label: 'Chế độ' },
] as const;

export function SiteHeader() {
  const { isSuccess, isError } = useHealth();
  const status = isSuccess ? 'online' : isError ? 'offline' : 'checking';

  return (
    <header className={styles.header}>
      <a href="#top" className={styles.brand} aria-label="AGVS — về đầu trang">
        <LocationSign size="sm">AGVS</LocationSign>
      </a>

      <nav className={styles.nav} aria-label="Mục chính">
        {NAV.map((item) => (
          <a key={item.href} href={item.href}>
            {item.label}
          </a>
        ))}
      </nav>

      <div className={styles.actions}>
        <span className={styles.status} data-status={status} role="status">
          <span className={styles.dot} aria-hidden="true" />
          {status === 'online' && 'Máy chủ hoạt động'}
          {status === 'offline' && 'Mất kết nối máy chủ'}
          {status === 'checking' && 'Đang kiểm tra máy chủ'}
        </span>
        <a href="#tai-launcher" className={styles.cta}>
          Tải Launcher
        </a>
      </div>
    </header>
  );
}
