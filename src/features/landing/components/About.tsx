import styles from './About.module.css';
import { Eyebrow } from './Eyebrow';
import { PillButton } from './PillButton';
import { Reveal, WordReveal } from './Reveal';
import { RoutePanel } from './RoutePanel';

const STATEMENT = [
  { text: 'AGVS giúp học viên làm quen xe kéo đẩy tàu bay và xe đầu kéo:' },
  {
    text: 'kiểm tra xe, thao tác điều khiển và xử lý tình huống trên sân đỗ, cả ngày lẫn đêm, trời mưa hay sương mù.',
    muted: true,
  },
];

export function About() {
  return (
    <section id="gioi-thieu" className={styles.section} aria-label="Giới thiệu AGVS">
      <div className={`shell ${styles.grid}`}>
        <Reveal y={24}>
          <RoutePanel />
        </Reveal>

        <div className={styles.right}>
          <Eyebrow>Giới thiệu</Eyebrow>
          <WordReveal parts={STATEMENT} className={styles.statement} mutedClassName={styles.muted} />
          <Reveal delay={200} y={12} className={styles.footer}>
            <div>
              <p className={styles.label}>Nội dung tham khảo từ</p>
              <p className={styles.source}>Tài liệu vận hành của học viện hàng không</p>
            </div>
            <PillButton variant="outline" arrow="right" href="#phuong-tien">
              Xem phương tiện
            </PillButton>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
