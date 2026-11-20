import { LauncherLogo } from '@/shared/components/BrandLogos';
import { useInView } from '@/shared/hooks/useInView';

import { LineReveal, Reveal } from './Reveal';
import styles from './Steps.module.css';

const STEPS = [
  {
    title: 'Tải Launcher',
    text: 'Cài AGVS Launcher trên Windows 10 hoặc 11. Launcher tự tải bản mô phỏng mới nhất.',
  },
  {
    title: 'Đăng nhập',
    text: 'Dùng tài khoản do Instructor hoặc quản trị viên cấp. Lần đầu sẽ đổi mật khẩu.',
  },
  {
    title: 'Chọn bài và lái',
    text: 'Chọn hoạt động, chọn bài, bắt đầu. Kết quả gửi về máy chủ ngay khi xong bài.',
  },
] as const;

export function Steps() {
  const [lineRef, lineShown] = useInView<HTMLDivElement>();
  return (
    <section id="bat-dau" className={styles.section} aria-labelledby="bat-dau-title">
      <div className="shell">
        <Reveal>
          <p className={styles.eyebrow}>Bắt đầu</p>
        </Reveal>
        <LineReveal
          id="bat-dau-title"
          className={styles.title}
          delay={100}
          lines={['Ba bước vào buổi tập đầu tiên.']}
        />

        <div className={styles.track}>
          {/* đường nối 3 bước tự kẻ khi cuộn tới */}
          <div ref={lineRef} className={styles.line} data-shown={lineShown || undefined} aria-hidden="true" />
          <ol className={styles.steps}>
            {STEPS.map((s, i) => (
              <Reveal key={s.title} as="li" delay={150 + i * 160} y={24} className={styles.step}>
                <span className={styles.dot}>
                  {i === 0 ? <LauncherLogo className={styles.logo} /> : i + 1}
                </span>
                <h3 className={styles.stepTitle}>{s.title}</h3>
                <p className={styles.stepText}>{s.text}</p>
              </Reveal>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
