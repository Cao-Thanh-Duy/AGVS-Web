import { useEffect, useRef } from 'react';

import { MEDIA } from '@/shared/constants/media';
import { usePrefersReducedMotion } from '@/shared/hooks/usePrefersReducedMotion';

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

type ConditionKey = keyof typeof MEDIA.conditions;

/**
 * Clip quay trong Unity của một điều kiện. Chỉ tải + phát khi thẻ vào màn hình (6 clip ~1,8 MB), ra khỏi màn hình thì dừng;
 * người dùng bật giảm chuyển động chỉ thấy ảnh tĩnh.
 */
function ConditionClip({ id }: { id: ConditionKey }) {
  const media = MEDIA.conditions[id];
  const reducedMotion = usePrefersReducedMotion();
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = ref.current;
    if (!video || reducedMotion) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) void video.play().catch(() => undefined);
        else video.pause();
      },
      { threshold: 0.25 },
    );
    io.observe(video);
    return () => io.disconnect();
  }, [reducedMotion]);

  if (reducedMotion) return <img className={styles.clip} src={media.poster} alt="" loading="lazy" />;
  return (
    <video
      ref={ref}
      className={styles.clip}
      src={media.video}
      poster={media.poster}
      muted
      loop
      playsInline
      preload="none"
    />
  );
}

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
                <div className={styles.scene} aria-hidden="true">
                  <ConditionClip id={`${c.time}-${c.weather}`} />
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
