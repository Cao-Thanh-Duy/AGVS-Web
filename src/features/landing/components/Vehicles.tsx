import styles from './Vehicles.module.css';

/* Sơ đồ nhìn từ trên xuống, nét đơn — đủ để phân biệt 2 loại xe, không cần ảnh render */
function TugDiagram() {
  return (
    <svg viewBox="0 0 280 120" className={styles.diagram} aria-hidden="true">
      <g fill="none" stroke="currentColor" strokeWidth="1.5">
        <rect x="16" y="40" width="86" height="40" rx="5" />
        <rect x="58" y="46" width="30" height="28" rx="3" opacity="0.6" />
        <path d="M102 60 H170" strokeDasharray="0" strokeWidth="2.5" className={styles.accent} />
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
    kind: 'Xe kéo đẩy tàu bay dùng towbar',
    diagram: <TugDiagram />,
    practice: [
      'Đẩy lùi và kéo A320, A321 theo tuyến trên sân đỗ',
      'Nối, tháo towbar đúng vị trí và đúng thứ tự',
      'Phối hợp hiệu lệnh với tổ lái',
    ],
  },
  {
    model: 'BLISS-FOX F4D',
    kind: 'Xe đầu kéo',
    diagram: <TractorDiagram />,
    practice: [
      'Kéo đoàn dolly hành lý, hàng hoá giữa các khu vực',
      'Giữ tốc độ theo từng khu vực, tránh chướng ngại',
      'Dừng đỗ đúng vị trí trong dung sai cho phép',
    ],
  },
] as const;

export function Vehicles() {
  return (
    <section id="phuong-tien" className={styles.section} aria-labelledby="phuong-tien-title">
      <div className={styles.intro}>
        <h2 id="phuong-tien-title" className={styles.heading}>
          Hai loại xe, mô phỏng theo xe thật
        </h2>
        <p className={styles.lead}>
          Trước khi lái, học viên xoay mô hình 3D, chọn từng bộ phận trong cabin và gầm xe để xem tên và chức
          năng. Nội dung tham khảo từ tài liệu vận hành của học viện hàng không.
        </p>
      </div>

      <div className={styles.list}>
        {VEHICLES.map((v) => (
          <article key={v.model} className={styles.vehicle}>
            {v.diagram}
            <h3 className={styles.model}>{v.model}</h3>
            <p className={styles.kind}>{v.kind}</p>
            <ul className={styles.practice}>
              {v.practice.map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ul>
          </article>
        ))}
      </div>
    </section>
  );
}
