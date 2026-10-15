import { usePrefersReducedMotion } from '@/shared/hooks/usePrefersReducedMotion';
import { useScrollProgress } from '@/shared/hooks/useScrollProgress';

import styles from './GetStartedSign.module.css';
import { LocationSign, SignArrow } from './Signs';

// 3 bước thật sự là một trình tự → đánh số có nghĩa
const STEPS = [
  {
    angle: -45,
    title: 'Tải Launcher',
    text: 'Cài trên máy Windows của bạn. Launcher giữ bản mô phỏng luôn mới nhất.',
  },
  {
    angle: 0,
    title: 'Đăng nhập',
    text: 'Dùng tài khoản Instructor cấp. Không cần đăng nhập lại khi vào mô phỏng.',
  },
  { angle: 45, title: 'Vào mô phỏng', text: 'Chọn chế độ, chọn xe, rồi làm bài được giao hoặc lái tự do.' },
] as const;

/**
 * Khối cuộn: biển vàng nhỏ phóng to thành biển chỉ hướng sân bay chiếm cả màn hình.
 * Tiến độ cuộn ghi vào --p (0→1) bởi useScrollProgress; toàn bộ hiệu ứng nằm trong CSS.
 */
export function GetStartedSign() {
  const reducedMotion = usePrefersReducedMotion();
  const ref = useScrollProgress<HTMLElement>(reducedMotion);

  return (
    <section id="bat-dau" ref={ref} className={styles.track} aria-labelledby="bat-dau-title">
      <div className={styles.sticky}>
        <div className={styles.board}>
          <div className={styles.here}>
            <LocationSign>Bắt đầu</LocationSign>
            <h2 id="bat-dau-title" className={styles.heading}>
              Ba bước để vào buổi tập đầu tiên
            </h2>
          </div>
          <ol className={styles.steps}>
            {STEPS.map((s, i) => (
              <li key={s.title} className={styles.step}>
                <span className={styles.stepHead}>
                  <SignArrow angle={s.angle} />
                  <span className={styles.num}>{i + 1}</span>
                  {s.title}
                </span>
                <p className={styles.stepText}>{s.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
