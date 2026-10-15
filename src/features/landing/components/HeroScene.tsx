import { useEffect, useRef, useState } from 'react';

import { MEDIA } from '@/shared/constants/media';
import { usePrefersReducedMotion } from '@/shared/hooks/usePrefersReducedMotion';

import type { SceneMode } from './DayNightToggle';
import styles from './Hero.module.css';

const SCENES = MEDIA.hero; // nguồn + giấy phép: public/media/README.md

const SWAP_MS = 1200; // khớp thời gian vòng tròn lan trong Hero.module.css

/**
 * Nền hero 2 lớp video (ngày dưới, đêm trên bị cắt tròn). Chỉ phát lớp đang xem; lớp cũ dừng sau khi
 * hiệu ứng lan xong. Dừng hẳn khi hero khuất màn hình. Giảm chuyển động → chỉ hiện ảnh poster.
 */
export function HeroScene({ mode }: { mode: SceneMode }) {
  const reducedMotion = usePrefersReducedMotion();
  const wrapRef = useRef<HTMLDivElement>(null);
  const videos = useRef<Record<SceneMode, HTMLVideoElement | null>>({ day: null, night: null });
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => setVisible(entry?.isIntersecting ?? false));
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (reducedMotion) return;
    const active = videos.current[mode];
    const other = videos.current[mode === 'day' ? 'night' : 'day'];
    if (!visible) {
      active?.pause();
      other?.pause();
      return;
    }
    // play() bị trình duyệt từ chối (tiết kiệm pin…) thì vẫn còn poster, không cần báo lỗi
    active?.play().catch(() => {});
    const id = window.setTimeout(() => other?.pause(), SWAP_MS);
    return () => window.clearTimeout(id);
  }, [mode, visible, reducedMotion]);

  return (
    <div ref={wrapRef} className={styles.scene} aria-hidden="true">
      {(['day', 'night'] as const).map((m) => {
        const className = `${styles.layer} ${m === 'night' ? styles.night : ''}`;
        return reducedMotion ? (
          <img key={m} src={SCENES[m].poster} alt="" className={className} />
        ) : (
          <video
            key={m}
            ref={(el) => {
              videos.current[m] = el;
            }}
            className={className}
            src={SCENES[m].video}
            poster={SCENES[m].poster}
            muted
            loop
            playsInline
            disablePictureInPicture
            preload={m === 'day' ? 'auto' : 'metadata'}
          />
        );
      })}
    </div>
  );
}
