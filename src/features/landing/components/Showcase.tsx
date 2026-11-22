import { useEffect, useRef, useState } from 'react';

import { MEDIA } from '@/shared/constants/media';
import { usePrefersReducedMotion } from '@/shared/hooks/usePrefersReducedMotion';

import type { VehicleId } from '../vehicles';
import { LineReveal, Reveal } from './Reveal';
import styles from './Showcase.module.css';

type SceneKey = keyof typeof MEDIA.scenes;

interface Scene {
  id: SceneKey;
  title: string;
  note: string;
}

// Mỗi xe 3 cảnh quay trong bản mô phỏng Unity (public/media/README.md). F16D kéo đẩy A320, F4D kéo đoàn dolly chở container.
const SCENES: Record<VehicleId, { label: string; job: string; scenes: readonly Scene[] }> = {
  f16d: {
    label: 'F16D',
    job: 'Kéo đẩy tàu bay',
    scenes: [
      {
        id: 'f16d-push-wide',
        title: 'Đẩy lùi A320 rời vị trí đỗ',
        note: 'Cần kéo nối càng mũi, xe đẩy tàu bay theo vạch PB ra đường lăn.',
      },
      {
        id: 'f16d-push-close',
        title: 'Cận cảnh cần kéo và càng mũi',
        note: 'Giữ góc càng mũi dưới 71°, tốc độ đẩy lùi không quá 5 km/h.',
      },
      {
        id: 'f16d-push-night',
        title: 'Đẩy lùi ca đêm',
        note: 'Chỉ còn đèn sân đỗ và đèn xe — cùng thao tác, khó ước lượng khoảng cách hơn.',
      },
    ],
  },
  f4d: {
    label: 'F4D',
    job: 'Chở hàng bằng đoàn dolly',
    scenes: [
      {
        id: 'f4d-tow-side',
        title: 'Kéo đoàn 3 dolly chở container',
        note: 'Đoàn dolly bám theo xe đầu kéo qua chỗ cắt X1 ra đường công vụ.',
      },
      {
        id: 'f4d-tow-front',
        title: 'Đoàn hàng trên đường công vụ',
        note: 'Giữ tốc độ đều và đi đúng làn để cả đoàn dolly bám theo xe đầu kéo.',
      },
      {
        id: 'f4d-tow-rain',
        title: 'Chở hàng dưới mưa',
        note: 'Đường ướt, quãng phanh dài hơn; đèn pha bắt buộc bật.',
      },
    ],
  },
};

const ORDER: readonly VehicleId[] = ['f16d', 'f4d'];

/**
 * Cảnh quay trong bản mô phỏng: F16D ở trên, cuộn xuống tới F4D — mỗi xe một khung clip + 3 cảnh. Clip chỉ tải khi khung hiện trên
 * màn hình, hết clip tự sang cảnh kế tiếp; giảm chuyển động thì chỉ có ảnh tĩnh và không tự chuyển.
 */
export function Showcase() {
  return (
    <section id="canh-quay" className={styles.section} aria-labelledby="canh-quay-title">
      <div className="shell">
        <div>
          <Reveal>
            <p className={styles.eyebrow}>Trong mô phỏng</p>
          </Reveal>
          <LineReveal
            id="canh-quay-title"
            className={styles.title}
            delay={100}
            stagger={100}
            lines={['Kéo đẩy và chở hàng,', 'quay ngay trong bản mô phỏng.']}
          />
        </div>
        {ORDER.map((id) => (
          <VehicleScenes key={id} vehicle={id} />
        ))}
      </div>
    </section>
  );
}

function VehicleScenes({ vehicle }: { vehicle: VehicleId }) {
  const reducedMotion = usePrefersReducedMotion();
  const [index, setIndex] = useState(0);
  const [progress, setProgress] = useState(0);
  const [visible, setVisible] = useState(false);
  const stageRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  const group = SCENES[vehicle];
  const scene = group.scenes[index] ?? group.scenes[0];
  const media = scene ? MEDIA.scenes[scene.id] : undefined;
  const titleId = `canh-quay-${vehicle}`;

  // chỉ phát khi khung hiện trên màn hình
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => setVisible(Boolean(entry?.isIntersecting)), {
      threshold: 0.3,
    });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || reducedMotion) return;
    if (visible) void video.play().catch(() => undefined);
    else video.pause();
  }, [visible, reducedMotion, index]);

  const choose = (i: number) => {
    setIndex(i);
    setProgress(0);
  };

  return (
    <div className={styles.vehicle} aria-labelledby={titleId}>
      <Reveal>
        <h3 id={titleId} className={styles.vehicleHead}>
          <span className={styles.vehicleModel}>{group.label}</span>
          <span className={styles.vehicleJob}>{group.job}</span>
        </h3>
      </Reveal>

      <Reveal delay={100} y={30}>
        <div ref={stageRef} className={styles.stage}>
          <div className={styles.frame}>
            {media &&
              (reducedMotion ? (
                <img className={styles.clip} src={media.poster} alt="" />
              ) : (
                <video
                  key={scene?.id}
                  ref={videoRef}
                  className={styles.clip}
                  src={visible ? media.video : undefined}
                  poster={media.poster}
                  muted
                  playsInline
                  preload="none"
                  onTimeUpdate={(e) => {
                    const v = e.currentTarget;
                    if (v.duration) setProgress(v.currentTime / v.duration);
                  }}
                  onEnded={() => choose((index + 1) % group.scenes.length)}
                />
              ))}
            <div className={styles.shade} aria-hidden="true" />
          </div>
          <div className={styles.caption} aria-live="polite">
            <span className={styles.badge}>Quay trong Unity · {group.label}</span>
            <p className={styles.sceneTitle}>{scene?.title}</p>
            <p className={styles.sceneNote}>{scene?.note}</p>
          </div>
        </div>
      </Reveal>

      <ul className={styles.thumbs}>
        {group.scenes.map((s, i) => (
          <li key={s.id}>
            <button
              type="button"
              className={styles.thumb}
              aria-current={i === index || undefined}
              onClick={() => choose(i)}
            >
              <img src={MEDIA.scenes[s.id].thumb} alt="" loading="lazy" className={styles.thumbImg} />
              <span className={styles.thumbText}>
                <span className={styles.thumbNum}>{String(i + 1).padStart(2, '0')}</span>
                {s.title}
              </span>
              <span className={styles.bar} aria-hidden="true">
                <span
                  className={styles.barFill}
                  style={{ transform: `scaleX(${i === index ? (reducedMotion ? 1 : progress) : 0})` }}
                />
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
