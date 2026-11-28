import { useEffect, useRef, useState } from 'react';

import { MEDIA } from '@/shared/constants/media';
import { usePrefersReducedMotion } from '@/shared/hooks/usePrefersReducedMotion';

import { VEHICLES, type VehicleId, type VehicleInfo } from '../vehicles';
import { ArrowUpRight } from './Icons';
import { LineReveal, Reveal } from './Reveal';
import styles from './Vehicles.module.css';

interface Angle {
  id: string;
  label: string;
  src: string;
}

// Ảnh chụp trong bản mô phỏng Unity, tách nền (public/media/README.md)
const ANGLES: Record<VehicleId, readonly Angle[]> = {
  f16d: [
    { id: 'front34', label: 'Chéo trước', src: MEDIA.vehicles.f16d.front34 },
    { id: 'front', label: 'Trước', src: MEDIA.vehicles.f16d.front },
    { id: 'side', label: 'Hông', src: MEDIA.vehicles.f16d.side },
    { id: 'rear', label: 'Sau', src: MEDIA.vehicles.f16d.rear },
  ],
  f4d: [
    { id: 'front34', label: 'Chéo trước', src: MEDIA.vehicles.f4d.front34 },
    { id: 'side', label: 'Hông', src: MEDIA.vehicles.f4d.side },
  ],
};

/**
 * Ghi tiến độ cuộn của phần tử vào biến CSS --p (−1 khi vừa vào đáy màn hình → 1 khi ra khỏi đỉnh).
 * Đặt thẳng lên style, không setState → không re-render khi cuộn.
 */
function useScrollVar<T extends HTMLElement>(disabled: boolean) {
  const ref = useRef<T>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || disabled) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const r = el.getBoundingClientRect();
      const vh = window.innerHeight;
      const p = (vh / 2 - (r.top + r.height / 2)) / (vh / 2 + r.height / 2);
      el.style.setProperty('--p', Math.max(-1, Math.min(1, p)).toFixed(3));
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [disabled]);
  return ref;
}

function VehicleMedia({ v }: { v: VehicleInfo }) {
  const angles = ANGLES[v.id];
  const [angle, setAngle] = useState(angles[0]?.id ?? '');
  return (
    <>
      <div className={styles.photos}>
        {angles.map((a) => (
          <img
            key={a.id}
            src={a.src}
            alt={a.id === angle ? `Xe ${v.model}, góc ${a.label.toLowerCase()}` : ''}
            aria-hidden={a.id !== angle || undefined}
            className={styles.cutout}
            data-active={a.id === angle || undefined}
            loading="lazy"
          />
        ))}
      </div>
      <div className={styles.angles} role="group" aria-label="Góc chụp">
        {angles.map((a) => (
          <button
            key={a.id}
            type="button"
            className={styles.angleBtn}
            aria-pressed={a.id === angle}
            onClick={() => setAngle(a.id)}
          >
            {a.label}
          </button>
        ))}
      </div>
    </>
  );
}

function VehicleRow({
  v,
  index,
  onView3d,
}: {
  v: VehicleInfo;
  index: number;
  onView3d: (id: VehicleId) => void;
}) {
  const reducedMotion = usePrefersReducedMotion();
  const mediaRef = useScrollVar<HTMLDivElement>(reducedMotion);
  return (
    <article className={styles.row} data-flip={index % 2 === 1 || undefined} aria-labelledby={`xe-${v.id}`}>
      <Reveal y={40} className={styles.mediaCol}>
        <div ref={mediaRef} className={styles.media} data-kind={v.id}>
          <span className={styles.index} aria-hidden="true">
            0{index + 1}
          </span>
          <div className={styles.halo} aria-hidden="true" />
          <VehicleMedia v={v} />
        </div>
      </Reveal>

      <div className={styles.info}>
        <Reveal y={12}>
          <p className={styles.kind}>{v.kind}</p>
        </Reveal>
        <LineReveal as="h3" id={`xe-${v.id}`} className={styles.model} delay={80} lines={[v.model]} />
        <Reveal as="p" delay={160} className={styles.summary}>
          {v.summary}
        </Reveal>
        <Reveal delay={220}>
          <dl className={styles.facts}>
            {v.facts.map((f) => (
              <div key={f.label}>
                <dt>{f.label}</dt>
                <dd>{f.value}</dd>
              </div>
            ))}
          </dl>
        </Reveal>
        <Reveal delay={280} className={styles.lessonsBox}>
          <p className={styles.lessonsHead}>
            <span>{v.lessons.length} bài học quy trình</span>
            <span className={styles.manual}>{v.manual}</span>
          </p>
          <ol className={styles.lessons}>
            {v.lessons.map((l, i) => (
              <li key={l}>
                <span className={styles.code}>
                  {/* mã hiển thị Pushback-01… / Tractor-01… như bản mô phỏng (Duy 29/11) */}
                  {v.short === 'F16D' ? 'Pushback' : 'Tractor'}-{String(i + 1).padStart(2, '0')}
                </span>
                {l}
              </li>
            ))}
          </ol>
        </Reveal>
        <Reveal delay={340}>
          <button type="button" className={styles.view3d} onClick={() => onView3d(v.id)}>
            Xem mô hình 3D của {v.short}
            <ArrowUpRight className={styles.view3dIcon} />
          </button>
        </Reveal>
      </div>
    </article>
  );
}

export function Vehicles({ onView3d }: { onView3d: (id: VehicleId) => void }) {
  return (
    <section id="phuong-tien" className={styles.section} aria-labelledby="phuong-tien-title">
      <div className="shell">
        <header className={styles.head}>
          <Reveal>
            <p className={styles.eyebrow}>Phương tiện</p>
          </Reveal>
          <LineReveal
            id="phuong-tien-title"
            className={styles.title}
            delay={100}
            stagger={100}
            lines={['Hai xe thật của đội mặt đất,', 'dựng lại trong mô phỏng.']}
          />
          <Reveal as="p" delay={260} className={styles.lead}>
            Model 3D dựng theo xe BLISS-FOX đang chạy ở Tân Sơn Nhất: cabin, bảng điều khiển, đèn báo và móc
            kéo hoạt động như xe thật. Trước khi lái, học viên xoay xe, mở từng bộ phận để xem tên và cách
            dùng.
          </Reveal>
        </header>

        <div className={styles.rows}>
          {VEHICLES.map((v, i) => (
            <VehicleRow key={v.id} v={v} index={i} onView3d={onView3d} />
          ))}
        </div>
      </div>
    </section>
  );
}
