import { useEffect, useRef } from 'react';

import { MEDIA } from '@/shared/constants/media';
import { usePrefersReducedMotion } from '@/shared/hooks/usePrefersReducedMotion';

import styles from './Activities.module.css';
import { LineReveal, Reveal } from './Reveal';

// Hoạt động trong bản mô phỏng (SRS v7.0 §3.9 – 3.13); ảnh chụp trong Unity, không có HUD (Duy 08/12)
const ACTIVITIES = [
  {
    name: 'Tìm hiểu xe',
    image: MEDIA.activities.explore,
    alt: 'Xe đầu kéo F4D trong nhà xưởng của màn Tìm hiểu xe',
    text: 'Xoay xe 360°, ngồi vào cabin, chọn từng bộ phận để đọc tên, chức năng và xem bộ phận đó hoạt động.',
  },
  {
    name: 'Học quy trình',
    image: MEDIA.activities.learn,
    alt: 'Xe F16D đã nối cần kéo vào càng mũi A320 ở cửa ống lồng',
    text: '19 bài theo giáo trình, mỗi bước có chỉ dẫn trên màn hình. Làm sai bước thì được giải thích ngay.',
  },
  {
    name: 'Luyện tập',
    image: MEDIA.activities.practice,
    alt: 'Xe F4D kéo dolly chở container trên sân đỗ',
    text: '10 bài định sẵn nhiều giai đoạn: đổi thời tiết giữa chừng, gặp sự cố phải dừng xe xử lý.',
  },
  {
    name: 'Bài được giao',
    image: MEDIA.activities.assigned,
    alt: 'Xe F4D kéo moóc hàng tới xe băng chuyền ở hầm hàng A320',
    text: 'Instructor soạn bài, giao cho lớp kèm hạn nộp. Kết quả từng lượt và từng lỗi hiện trên Portal.',
  },
] as const;

/** Đoạn phim ngắn dưới 4 thẻ: chỉ tải / phát khi hiện trên màn hình, giảm chuyển động thì ảnh tĩnh. */
function ActivitiesReel() {
  const reducedMotion = usePrefersReducedMotion();
  const ref = useRef<HTMLVideoElement>(null);
  const { video, poster } = MEDIA.activities.reel;

  useEffect(() => {
    const el = ref.current;
    if (!el || reducedMotion) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) void el.play().catch(() => undefined);
        else el.pause();
      },
      { threshold: 0.25 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [reducedMotion]);

  return (
    <Reveal y={36} className={styles.reel}>
      {reducedMotion ? (
        <img className={styles.reelMedia} src={poster} alt="" loading="lazy" />
      ) : (
        <video
          ref={ref}
          className={styles.reelMedia}
          src={video}
          poster={poster}
          muted
          loop
          playsInline
          preload="none"
          aria-hidden
        />
      )}
    </Reveal>
  );
}

export function Activities() {
  return (
    <section id="hoat-dong" className={styles.section} aria-labelledby="hoat-dong-title">
      <div className="shell">
        <div className={styles.head}>
          <div>
            <Reveal>
              <p className={styles.eyebrow}>Hoạt động</p>
            </Reveal>
            <LineReveal
              id="hoat-dong-title"
              className={styles.title}
              delay={100}
              stagger={100}
              lines={['Từ làm quen xe', 'đến bài kiểm tra.']}
            />
          </div>
          <Reveal as="p" delay={200} className={styles.lead}>
            Mọi lượt học, luyện tập và bài được giao đều được máy chủ chấm theo cùng một bảng lỗi: quá tốc độ,
            ra khỏi tuyến, sai thứ tự bước, va chạm, dừng sai vị trí.
          </Reveal>
        </div>

        <ol className={styles.cards}>
          {ACTIVITIES.map((a, i) => (
            <Reveal key={a.name} as="li" delay={i * 90} y={36} className={styles.item}>
              <div className={styles.card}>
                <div className={styles.shot}>
                  <img src={a.image} alt={a.alt} loading="lazy" className={styles.shotImg} />
                </div>
                <span className={styles.num}>0{i + 1}</span>
                <h3 className={styles.name}>{a.name}</h3>
                <p className={styles.text}>{a.text}</p>
              </div>
            </Reveal>
          ))}
        </ol>

        <ActivitiesReel />
      </div>
    </section>
  );
}
