import { MEDIA } from '@/shared/constants/media';

import styles from './Activities.module.css';
import { LineReveal, Reveal } from './Reveal';

// Hoạt động trong bản mô phỏng (SRS v7.0 §3.9 – 3.13); ảnh chụp trong Unity
const ACTIVITIES = [
  {
    name: 'Tìm hiểu xe',
    image: MEDIA.activities.explore,
    alt: 'Màn Tìm hiểu xe F16D: xem 360°, thẻ bộ phận móc kéo trước',
    text: 'Xoay xe 360°, ngồi vào cabin, chọn từng bộ phận để đọc tên, chức năng và xem bộ phận đó hoạt động.',
    tag: 'Không chấm điểm',
    scored: false,
  },
  {
    name: 'Học quy trình',
    image: MEDIA.activities.learn,
    alt: 'Bài học G-07 đẩy lùi A320: thẻ bước và đồng hồ EDM',
    text: '19 bài theo giáo trình, mỗi bước có chỉ dẫn trên màn hình. Làm sai bước thì được giải thích ngay.',
    tag: 'Có chấm điểm',
    scored: true,
  },
  {
    name: 'Luyện tập',
    image: MEDIA.activities.practice,
    alt: 'Luyện tập lái F16D: HUD trạng thái xe, bản đồ nhỏ, màn EDM',
    text: '10 bài định sẵn nhiều giai đoạn: đổi thời tiết giữa chừng, gặp sự cố phải dừng xe xử lý.',
    tag: 'Có chấm điểm',
    scored: true,
  },
  {
    name: 'Bài được giao',
    image: MEDIA.activities.assigned,
    alt: 'Thẻ kết quả bài tập: điểm theo giai đoạn và lỗi',
    text: 'Instructor soạn bài, giao cho lớp kèm hạn nộp. Kết quả từng lượt và từng lỗi hiện trên Portal.',
    tag: 'Có chấm điểm',
    scored: true,
  },
] as const;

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
                <span className={styles.tag} data-scored={a.scored || undefined}>
                  {a.tag}
                </span>
              </div>
            </Reveal>
          ))}
        </ol>
      </div>
    </section>
  );
}
