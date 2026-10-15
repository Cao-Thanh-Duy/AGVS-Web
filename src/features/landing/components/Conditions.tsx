import styles from './Conditions.module.css';

const TIMES = [
  { id: 'day', label: 'Ngày' },
  { id: 'night', label: 'Đêm' },
] as const;

const WEATHER = [
  { id: 'clear', label: 'Trời quang' },
  { id: 'rain', label: 'Mưa' },
  { id: 'fog', label: 'Sương mù' },
] as const;

/** Ma trận 2 × 3 điều kiện môi trường — đúng 6 preset trong kịch bản, nên vẽ dạng bảng có tiêu đề hàng/cột */
export function Conditions() {
  return (
    <section id="dieu-kien" className={styles.section} aria-labelledby="dieu-kien-title">
      <h2 id="dieu-kien-title" className={styles.heading}>
        Cùng một tuyến, sáu điều kiện khác nhau
      </h2>
      <p className={styles.lead}>
        Đêm làm tầm nhìn chỉ còn đèn sân đỗ, mưa làm đường trơn và quãng phanh dài hơn, sương mù che mất vạch
        kẻ. Học viên tập lại cùng bài trong từng điều kiện.
      </p>

      <div className={styles.matrix} role="table" aria-label="Điều kiện môi trường trong mô phỏng">
        <div role="row" className={styles.row}>
          <span role="columnheader" className={styles.corner} />
          {WEATHER.map((w) => (
            <span key={w.id} role="columnheader" className={styles.colHead}>
              {w.label}
            </span>
          ))}
        </div>
        {TIMES.map((t) => (
          <div key={t.id} role="row" className={styles.row}>
            <span role="rowheader" className={styles.rowHead}>
              {t.label}
            </span>
            {WEATHER.map((w) => (
              <span
                key={w.id}
                role="cell"
                className={styles.tile}
                data-time={t.id}
                data-weather={w.id}
                aria-label={`${t.label}, ${w.label.toLowerCase()}`}
              >
                <span className={styles.lights} aria-hidden="true" />
              </span>
            ))}
          </div>
        ))}
      </div>
    </section>
  );
}
