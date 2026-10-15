import { ArrowRight } from './Icons';
import { Reveal } from './Reveal';
import styles from './StepsBand.module.css';

// Ba bước bắt đầu dạng dải viên thuốc; ô mờ cuối = đích đến (đang chờ bạn)
const TILES = [
  { word: 'Tải', variant: 'light', text: 'Cài Launcher trên Windows 10/11.' },
  { word: 'Đăng nhập', variant: 'accent', text: 'Tài khoản do Instructor cấp.' },
  { word: null, variant: 'dark', text: '' },
  { word: 'Vào tập', variant: 'ghost', text: 'Chọn chế độ, chọn xe, bắt đầu lái.' },
] as const;

export function StepsBand() {
  return (
    <section id="bat-dau" className={styles.section} aria-labelledby="bat-dau-title">
      <h2 id="bat-dau-title" className="visually-hidden">
        Ba bước để vào buổi tập đầu tiên
      </h2>
      <ol className={`shell ${styles.list}`}>
        {TILES.map((t, i) => (
          <Reveal key={i} as="li" delay={i * 120} y={28} className={styles.item}>
            <span className={styles.tile} data-variant={t.variant} aria-hidden={t.word ? undefined : true}>
              {t.word ?? <ArrowRight className={styles.arrow} />}
            </span>
            {t.text && <p className={styles.text}>{t.text}</p>}
          </Reveal>
        ))}
      </ol>
    </section>
  );
}
