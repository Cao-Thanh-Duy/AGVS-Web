import styles from './Conditions.module.css';
import { LineReveal, Reveal } from './Reveal';

// 2 thời điểm × 3 thời tiết = 6 điều kiện của bài (mưa / sương có thêm cường độ theo từng giai đoạn)
const CONDITIONS = [
  {
    time: 'day',
    weather: 'clear',
    label: 'Ngày · trời quang',
    note: 'Tầm nhìn đầy đủ, làm quen tuyến và vạch dừng.',
  },
  {
    time: 'day',
    weather: 'rain',
    label: 'Ngày · mưa',
    note: 'Đường ướt, quãng phanh dài hơn; phải bật đèn pha.',
  },
  {
    time: 'day',
    weather: 'fog',
    label: 'Ngày · sương mù',
    note: 'Vạch kẻ mờ dần theo khoảng cách; phải bật đèn pha.',
  },
  {
    time: 'night',
    weather: 'clear',
    label: 'Đêm · trời quang',
    note: 'Chỉ còn đèn sân đỗ, đèn xe và đèn tàu bay.',
  },
  {
    time: 'night',
    weather: 'rain',
    label: 'Đêm · mưa',
    note: 'Mặt đường loá đèn, khó ước lượng khoảng cách.',
  },
  { time: 'night', weather: 'fog', label: 'Đêm · sương mù', note: 'Khó nhất: tầm nhìn còn vài chục mét.' },
] as const;

export function Conditions() {
  return (
    <section id="dieu-kien" className={styles.section} aria-labelledby="dieu-kien-title">
      <div className="shell">
        <Reveal>
          <p className={styles.eyebrow}>Điều kiện</p>
        </Reveal>
        <LineReveal
          id="dieu-kien-title"
          className={styles.title}
          delay={100}
          stagger={100}
          lines={['Cùng một tuyến,', 'sáu điều kiện khác nhau.']}
        />
        <Reveal as="p" delay={220} className={styles.lead}>
          Bài luyện tập có thể đổi thời tiết ngay giữa chừng. Học viên lặp lại cùng thao tác cho tới khi làm
          đúng trong mọi điều kiện.
        </Reveal>

        <ul className={styles.tiles}>
          {CONDITIONS.map((c, i) => (
            <Reveal key={c.label} as="li" delay={(i % 3) * 80} y={30} className={styles.item}>
              <div className={styles.tile}>
                <div className={styles.scene} data-time={c.time} data-weather={c.weather} aria-hidden="true">
                  <span className={styles.orb} />
                  {c.time === 'night' && <span className={styles.stars} />}
                  {c.weather === 'rain' && <span className={styles.rain} />}
                  {c.weather === 'fog' && (
                    <>
                      <span className={styles.fog} />
                      <span className={styles.fog} data-layer="2" />
                    </>
                  )}
                  <span className={styles.ground} />
                </div>
                <div className={styles.body}>
                  <h3 className={styles.label}>{c.label}</h3>
                  <p className={styles.note}>{c.note}</p>
                </div>
              </div>
            </Reveal>
          ))}
        </ul>
      </div>
    </section>
  );
}
