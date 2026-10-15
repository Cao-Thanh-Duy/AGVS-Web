import { Eyebrow } from './Eyebrow';
import { LineReveal, Reveal } from './Reveal';
import styles from './Vehicles.module.css';

/* Sơ đồ nhìn từ trên xuống, nét đơn — đủ để phân biệt 2 loại xe, không cần ảnh render */
function TugDiagram() {
  return (
    <svg viewBox="0 0 280 120" className={styles.diagram} aria-hidden="true">
      <g fill="none" stroke="currentColor" strokeWidth="1.5">
        <rect x="16" y="40" width="86" height="40" rx="5" />
        <rect x="58" y="46" width="30" height="28" rx="3" opacity="0.6" />
        <path d="M102 60 H170" strokeWidth="2.5" className={styles.accent} />
        <circle cx="170" cy="60" r="3.5" className={styles.accent} />
        <path d="M174 60 Q190 52 260 50 M174 60 Q190 68 260 70" opacity="0.5" />
      </g>
      <text x="104" y="52" className={styles.tag}>
        towbar
      </text>
      <text x="196" y="44" className={styles.tag}>
        mũi tàu bay
      </text>
    </svg>
  );
}

function TractorDiagram() {
  return (
    <svg viewBox="0 0 280 120" className={styles.diagram} aria-hidden="true">
      <g fill="none" stroke="currentColor" strokeWidth="1.5">
        <rect x="16" y="44" width="50" height="32" rx="5" />
        {[0, 1, 2].map((i) => (
          <g key={i}>
            <path d={`M${66 + i * 70} 60 H${80 + i * 70}`} strokeWidth="2.5" className={styles.accent} />
            <rect x={80 + i * 70} y="40" width="56" height="40" rx="3" opacity="0.6" />
          </g>
        ))}
      </g>
      <text x="82" y="96" className={styles.tag}>
        dolly hành lý / hàng hoá
      </text>
    </svg>
  );
}

const VEHICLES = [
  {
    model: 'BLISS-FOX F16D',
    kind: 'Xe kéo đẩy tàu bay · towbar',
    diagram: <TugDiagram />,
    text: 'Đẩy lùi và kéo A320, A321 theo tuyến trên sân đỗ; nối, tháo towbar đúng vị trí, đúng thứ tự và phối hợp hiệu lệnh với tổ lái.',
    tags: ['Pushback', 'Nối / tháo towbar', 'Hiệu lệnh tổ lái'],
  },
  {
    model: 'BLISS-FOX F4D',
    kind: 'Xe đầu kéo',
    diagram: <TractorDiagram />,
    text: 'Kéo đoàn dolly hành lý, hàng hoá giữa các khu vực; giữ tốc độ theo từng khu vực, tránh chướng ngại và dừng đỗ đúng vị trí trong dung sai.',
    tags: ['Kéo dolly', 'Giới hạn tốc độ', 'Dừng đỗ chính xác'],
  },
] as const;

export function Vehicles() {
  return (
    <section id="phuong-tien" className={styles.section} aria-labelledby="phuong-tien-title">
      <div className="shell">
        <div className={styles.head}>
          <Reveal>
            <Eyebrow boxed>Phương tiện</Eyebrow>
          </Reveal>
          <LineReveal
            id="phuong-tien-title"
            className={styles.heading}
            delay={120}
            lines={['Hai loại xe, mô phỏng theo xe thật']}
          />
          <Reveal delay={200} as="p" className={styles.lead}>
            Trước khi lái, học viên xoay mô hình 3D, chọn từng bộ phận trong cabin và gầm xe để xem tên và
            chức năng.
          </Reveal>
        </div>

        <ul className={styles.list}>
          {VEHICLES.map((v, i) => (
            <Reveal key={v.model} as="li" delay={i * 90} y={48}>
              <article className={styles.card}>
                <div className={styles.meta}>
                  <span>{v.kind}</span>
                  <span className={styles.index}>0{i + 1}</span>
                </div>
                {v.diagram}
                <div>
                  <h3 className={styles.model}>{v.model}</h3>
                  <p className={styles.text}>{v.text}</p>
                  <ul className={styles.tags} aria-label="Kỹ năng luyện tập">
                    {v.tags.map((t) => (
                      <li key={t}>{t}</li>
                    ))}
                  </ul>
                </div>
              </article>
            </Reveal>
          ))}
        </ul>
      </div>
    </section>
  );
}
