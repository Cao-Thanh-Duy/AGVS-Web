import { AirfieldLights } from './AirfieldLights';
import styles from './Hero.module.css';
import { RoutePanel } from './RoutePanel';

export function Hero() {
  return (
    <section id="top" className={styles.hero}>
      <AirfieldLights />
      <div className={styles.inner}>
        <div className={styles.copy}>
          <h1 className={styles.title}>Tập kéo đẩy tàu bay an toàn, trước khi ra sân đỗ thật.</h1>
          <p className={styles.lead}>
            AGVS là phần mềm mô phỏng giúp học viên làm quen xe kéo đẩy tàu bay và xe đầu kéo: kiểm tra xe,
            thao tác điều khiển và xử lý tình huống trên sân đỗ, cả ngày lẫn đêm, trời mưa hay sương mù.
          </p>
          <div className={styles.ctas}>
            <a href="#tai-launcher" className={styles.primary}>
              Tải Launcher cho Windows
            </a>
            <a href="#bat-dau" className={styles.secondary}>
              Xem cách bắt đầu
            </a>
          </div>
          <p className={styles.note}>Đăng nhập bằng tài khoản do Instructor cấp.</p>
        </div>
        <RoutePanel />
      </div>
    </section>
  );
}
