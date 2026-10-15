import { usePrefersReducedMotion } from '@/shared/hooks/usePrefersReducedMotion';

import styles from './RoutePanel.module.css';

type StepState = 'done' | 'active' | 'pending';

// Minh hoạ một bài pushback trong mô phỏng — dữ liệu tĩnh, không gọi API
const STEPS: { label: string; state: StepState }[] = [
  { label: 'Kiểm tra xe trước khi vận hành', state: 'done' },
  { label: 'Nối towbar vào càng mũi tàu bay', state: 'done' },
  { label: 'Xác nhận với tổ lái qua headset', state: 'done' },
  { label: 'Đẩy lùi theo tuyến ra đường lăn A', state: 'active' },
  { label: 'Tháo towbar và rời khu vực', state: 'pending' },
];

// Tuyến đẩy lùi: từ vị trí đỗ đi xuống rồi quẹo phải vào đường lăn
const ROUTE = 'M110 100 C110 136 118 160 154 160 L292 160';

export function RoutePanel() {
  const reducedMotion = usePrefersReducedMotion();

  return (
    <figure className={styles.panel} aria-label="Minh hoạ màn hình bài tập đẩy lùi tàu bay trong AGVS">
      <header className={styles.head}>
        <span className={styles.title}>Đẩy lùi A320 khỏi vị trí đỗ</span>
        <span className={styles.live}>
          <span className={styles.liveDot} aria-hidden="true" />
          Đang chạy
        </span>
      </header>

      <svg
        className={styles.map}
        viewBox="0 0 320 200"
        role="img"
        aria-label="Sơ đồ tuyến đẩy lùi từ vị trí đỗ ra đường lăn A"
      >
        <defs>
          <pattern id="apron-grid" width="20" height="20" patternUnits="userSpaceOnUse">
            <path d="M20 0H0V20" fill="none" stroke="rgba(233,237,242,0.05)" />
          </pattern>
        </defs>
        <rect width="320" height="200" fill="url(#apron-grid)" />

        {/* nhà ga + vị trí đỗ */}
        <rect x="0" y="0" width="320" height="14" fill="rgba(233,237,242,0.08)" />
        <rect
          x="70"
          y="18"
          width="80"
          height="96"
          fill="none"
          stroke="rgba(255,199,44,0.45)"
          strokeDasharray="4 4"
        />
        <text x="24" y="110" className={styles.mapLabel}>
          Vị trí 12
        </text>

        {/* tàu bay nhìn từ trên xuống, mũi hướng về nhà ga */}
        <g fill="rgba(233,237,242,0.18)" stroke="rgba(233,237,242,0.5)" strokeWidth="1">
          <path d="M107 24 Q110 18 113 24 L114 92 L110 98 L106 92 Z" />
          <path d="M107 50 L76 66 L76 70 L107 62 Z M113 50 L144 66 L144 70 L113 62 Z" />
          <path d="M107 86 L96 93 L96 95 L107 92 Z M113 86 L124 93 L124 95 L113 92 Z" />
        </g>

        {/* đường lăn A: vạch tim vàng, đèn mép xanh dương */}
        <rect x="0" y="146" width="320" height="28" fill="rgba(233,237,242,0.04)" />
        <path d="M0 160 H320" stroke="rgba(255,199,44,0.55)" strokeDasharray="10 8" />
        {Array.from({ length: 11 }, (_, i) => (
          <g key={i} fill="var(--c-light-blue)">
            <circle cx={10 + i * 30} cy="146" r="1.6" />
            <circle cx={10 + i * 30} cy="174" r="1.6" />
          </g>
        ))}
        <g transform="translate(286 180)">
          <rect
            width="18"
            height="14"
            rx="1.5"
            fill="#0a0a0a"
            stroke="var(--c-sign-yellow)"
            strokeWidth="1.5"
          />
          <text x="9" y="11" textAnchor="middle" className={styles.signText}>
            A
          </text>
        </g>

        {/* tuyến + đầu xe đang chạy */}
        <path d={ROUTE} fill="none" stroke="rgba(46,229,157,0.25)" strokeWidth="2" />
        <path
          d={ROUTE}
          fill="none"
          stroke="var(--c-light-green)"
          strokeWidth="2"
          pathLength={1}
          className={styles.progress}
        />
        <circle r="4" fill="var(--c-light-green)" className={styles.tug}>
          {!reducedMotion && (
            <animateMotion
              dur="6s"
              repeatCount="indefinite"
              path={ROUTE}
              keyPoints="0;0.55;0.55"
              keyTimes="0;0.7;1"
              calcMode="linear"
            />
          )}
        </circle>
      </svg>

      <ol className={styles.steps}>
        {STEPS.map((s) => (
          <li key={s.label} data-state={s.state}>
            <span className={styles.mark} aria-hidden="true" />
            {s.label}
            <span className="visually-hidden">
              {s.state === 'done' ? ' (đã xong)' : s.state === 'active' ? ' (đang làm)' : ' (chưa làm)'}
            </span>
          </li>
        ))}
      </ol>

      <dl className={styles.readouts}>
        <div>
          <dt>Tốc độ</dt>
          <dd>3,2 km/h</dd>
        </div>
        <div>
          <dt>Thời gian</dt>
          <dd>02:41</dd>
        </div>
        <div>
          <dt>Vi phạm</dt>
          <dd>0</dd>
        </div>
      </dl>
    </figure>
  );
}
