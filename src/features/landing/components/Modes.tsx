import styles from './Modes.module.css';

const MODES = [
  { name: 'Hướng dẫn', text: 'Từng bước có chỉ dẫn trên màn hình, sai bước thì được nhắc ngay.' },
  {
    name: 'Bài được giao',
    text: 'Bài tập Instructor soạn sẵn, chấm điểm theo vi phạm, thời gian và độ chính xác khi dừng.',
  },
  { name: 'Thử thách', text: 'Bài khó riêng cho từng loại xe, làm không có gợi ý trên màn hình.' },
  {
    name: 'Lái tự do',
    text: 'Chạy quanh sân đỗ không chấm điểm để quen tay lái và thử các chức năng của xe.',
  },
  {
    name: 'Giới thiệu 360°',
    text: 'Xem xe từ mọi góc, chọn bộ phận để đọc tên, chức năng và lưu ý vận hành.',
  },
  { name: 'Demo của Instructor', text: 'Instructor chạy mẫu một kịch bản để cả lớp xem trước khi tự làm.' },
] as const;

export function Modes() {
  return (
    <section id="che-do" className={styles.section} aria-labelledby="che-do-title">
      <div className={styles.side}>
        <h2 id="che-do-title" className={styles.heading}>
          Sáu cách luyện tập
        </h2>
        <p className={styles.lead}>
          12 kịch bản cho hai loại xe và 2 bài thử thách, dùng chung cho mọi chế độ.
        </p>
      </div>
      <dl className={styles.list}>
        {MODES.map((m) => (
          <div key={m.name} className={styles.item}>
            <dt className={styles.name}>{m.name}</dt>
            <dd className={styles.text}>{m.text}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
