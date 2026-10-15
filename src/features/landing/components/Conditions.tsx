import styles from './Conditions.module.css';
import { Eyebrow } from './Eyebrow';
import { LineReveal, Reveal } from './Reveal';

const TIMES = [
  { id: 'day', label: 'Ngày' },
  { id: 'night', label: 'Đêm' },
] as const;

const WEATHER = [
  { id: 'clear', label: 'Trời quang' },
  { id: 'rain', label: 'Mưa' },
  { id: 'fog', label: 'Sương mù' },
] as const;

// Đúng 6 preset trong kịch bản = tích 2 thời điểm × 3 thời tiết
const CONDITIONS = TIMES.flatMap((t) => WEATHER.map((w) => ({ time: t, weather: w })));

export function Conditions() {
  return (
    <section id="dieu-kien" className={styles.section} aria-labelledby="dieu-kien-title">
      <div className="shell">
        <div className={styles.head}>
          <div className={styles.headText}>
            <Reveal>
              <Eyebrow>Điều kiện</Eyebrow>
            </Reveal>
            <LineReveal
              id="dieu-kien-title"
              className={styles.heading}
              delay={120}
              lines={['Cùng một tuyến,', 'sáu điều kiện khác nhau']}
              stagger={100}
            />
          </div>
          <Reveal as="p" delay={200} className={styles.lead}>
            Đêm làm tầm nhìn chỉ còn đèn sân đỗ, mưa làm đường trơn và quãng phanh dài hơn, sương mù che mất
            vạch kẻ. Học viên tập lại cùng bài trong từng điều kiện.
          </Reveal>
        </div>

        <ul className={styles.grid}>
          {CONDITIONS.map(({ time, weather }, i) => (
            <Reveal key={`${time.id}-${weather.id}`} as="li" delay={i * 70} y={24} className={styles.item}>
              <span className={styles.tile} data-time={time.id} data-weather={weather.id} aria-hidden="true">
                <span className={styles.lights} />
              </span>
              <span className={styles.caption}>
                <span className={styles.index}>0{i + 1}</span>
                {time.label} · {weather.label.toLowerCase()}
              </span>
            </Reveal>
          ))}
        </ul>
      </div>
    </section>
  );
}
