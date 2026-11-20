import { Link } from 'react-router';

import { SimulationLogo } from '@/shared/components/BrandLogos';
import { ROUTES } from '@/shared/constants/routes';

import { NAV_ITEMS } from './nav';
import { PillButton } from './PillButton';
import { LineReveal } from './Reveal';
import styles from './SiteFooter.module.css';

export function SiteFooter() {
  return (
    <footer className={styles.footer}>
      <div className={`shell ${styles.inner}`}>
        <div className={styles.cta}>
          <LineReveal
            className={styles.heading}
            stagger={100}
            lines={['Sẵn sàng ra sân đỗ?', 'Tải Launcher và bắt đầu.']}
          />
          <PillButton variant="accent" arrow="down" href="#tai-launcher">
            Tải Launcher
          </PillButton>
        </div>

        <div className={styles.columns}>
          <div>
            <p className={styles.brand}>
              <SimulationLogo className={styles.mark} />
              AGVS
            </p>
            <p className={styles.tagline}>Hệ thống mô phỏng phương tiện mặt đất sân bay.</p>
          </div>

          <nav aria-label="Trang">
            <p className={styles.colTitle}>Trang</p>
            <ul className={styles.links}>
              {NAV_ITEMS.map((item) => (
                <li key={item.id}>
                  <a href={`#${item.id}`} className={styles.link}>
                    <span>{item.label}</span>
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <nav aria-label="Hệ thống">
            <p className={styles.colTitle}>Hệ thống</p>
            <ul className={styles.links}>
              <li>
                <Link to={ROUTES.portal} className={styles.link}>
                  <span>Cổng quản trị</span>
                </Link>
              </li>
              <li>
                <a href="#tai-launcher" className={styles.link}>
                  <span>Tải Launcher</span>
                </a>
              </li>
            </ul>
          </nav>

          <div>
            <p className={styles.colTitle}>Lưu ý</p>
            <p className={styles.tagline}>
              Kết quả trong mô phỏng dùng để luyện tập, không thay thế chứng nhận năng lực vận hành của đơn vị
              đào tạo.
            </p>
          </div>
        </div>

        <div className={styles.legal}>
          <p>Đồ án tốt nghiệp, Đại học FPT, 2026</p>
          <a href="#top" className={styles.link}>
            <span>Về đầu trang ↑</span>
          </a>
        </div>
      </div>
      <p className={styles.watermark} aria-hidden="true">
        AGVS
      </p>
    </footer>
  );
}
