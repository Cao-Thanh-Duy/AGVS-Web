import { Link } from 'react-router';

import { ROUTES } from '@/shared/constants/routes';

import styles from './SiteFooter.module.css';

export function SiteFooter() {
  return (
    <footer className={styles.footer}>
      <div className={styles.inner}>
        <p className={styles.name}>AGVS, hệ thống mô phỏng phương tiện mặt đất sân bay</p>
        <p className={styles.note}>
          Kết quả trong mô phỏng dùng để luyện tập, không thay thế chứng nhận năng lực vận hành của đơn vị đào
          tạo.
        </p>
        <nav className={styles.links} aria-label="Liên kết cuối trang">
          <Link to={ROUTES.portal}>Cổng quản trị</Link>
          <a href="#tai-launcher">Tải Launcher</a>
        </nav>
        <p className={styles.credit}>Đồ án tốt nghiệp, Đại học FPT, 2026</p>
      </div>
    </footer>
  );
}
