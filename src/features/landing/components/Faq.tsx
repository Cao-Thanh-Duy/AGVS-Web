import styles from './Faq.module.css';
import { LineReveal, Reveal } from './Reveal';

// Câu hỏi hay gặp — cấu hình máy lấy theo trang Hướng dẫn của Launcher (AGVS_Laucher, LCH-04)
const QUESTIONS: readonly { q: string; a: readonly string[] }[] = [
  {
    q: 'Máy tính cần cấu hình thế nào?',
    a: [
      'Windows 10 hoặc 11 bản 64-bit, có card đồ hoạ rời.',
      'Tối thiểu: CPU Core i5-10300H / Ryzen 5 4600H (laptop) hoặc Core i5-8400 / Ryzen 5 2600 (máy bàn), RAM 8 GB, card GTX 1650 hoặc GTX 1050 Ti 4 GB, 5 GB ổ trống — chạy ở mức đồ hoạ Thấp.',
      'Khuyến nghị: RAM 16 GB, card RTX 3050 Ti / RTX 3060 trở lên, 10 GB trống trên SSD, màn hình 1920 × 1080 — mượt ở mức đồ hoạ Cao.',
      'Card đồ hoạ tích hợp (Intel UHD, Iris Xe, Radeon Graphics) chưa được hỗ trợ chính thức.',
    ],
  },
  {
    q: 'Laptop chạy bị giật thì làm gì?',
    a: [
      'Cắm sạc khi tập — chạy pin Windows hạ xung card đồ hoạ.',
      'Windows ▸ Cài đặt ▸ Hệ thống ▸ Màn hình ▸ Đồ hoạ: thêm AGVS.exe, chọn "Hiệu năng cao" để chạy bằng card rời.',
      'Trong bản mô phỏng: Esc ▸ Cài đặt ▸ Đồ hoạ, chọn mức thấp hơn hoặc bấm Tự nhận cấu hình.',
    ],
  },
  {
    q: 'Có cần mạng Internet không?',
    a: [
      'Cần khi đăng nhập và khi tải hoặc cập nhật bản mô phỏng.',
      'Mất mạng giữa bài vẫn tập tiếp được: kết quả lưu trên máy và tự gửi lên máy chủ khi có mạng lại.',
    ],
  },
  {
    q: 'Tài khoản lấy ở đâu?',
    a: [
      'Học viên không tự đăng ký. Admin của trung tâm tạo tài khoản; giảng viên đưa mã lớp để vào lớp.',
      'Lần đầu đăng nhập bằng mật khẩu khởi tạo, hệ thống sẽ yêu cầu đổi mật khẩu.',
    ],
  },
  {
    q: 'Quên mật khẩu thì sao?',
    a: ['Không có tự khôi phục mật khẩu. Liên hệ Admin để được cấp mật khẩu tạm, đăng nhập rồi đổi lại.'],
  },
  {
    q: 'Dùng tay cầm hay vô lăng được không?',
    a: ['Không — chỉ bàn phím và chuột. Bảng phím của từng xe hiện trong menu tạm dừng (Esc).'],
  },
  {
    q: 'Có chạy trên macOS hoặc điện thoại không?',
    a: [
      'Bản mô phỏng và Launcher chỉ chạy trên Windows 64-bit.',
      'Portal cho giảng viên mở được trên trình duyệt của mọi máy.',
    ],
  },
  {
    q: 'Điểm được chấm thế nào?',
    a: [
      'Máy chủ chấm theo bảng lỗi của bài: mỗi giai đoạn 100 điểm trừ đi lỗi mắc phải, điểm bài là trung bình các giai đoạn.',
      'Đạt khi đủ điều kiện hoàn thành của mọi giai đoạn, không có lỗi nghiêm trọng (va chạm tàu bay hoặc người) và điểm từ ngưỡng của bài trở lên.',
    ],
  },
  {
    q: 'Bản mô phỏng cập nhật thế nào?',
    a: [
      'Launcher tự kiểm tra bản mới khi đăng nhập, tải về, kiểm tra gói rồi cài. Bản bắt buộc phải cập nhật xong mới vào tập được.',
      'Ổ C sắp đầy thì đổi thư mục cài ở Launcher ▸ Cài đặt.',
    ],
  },
];

/** Hỏi đáp: dùng thẻ details / summary gốc — mở bằng bàn phím, không cần JS. */
export function Faq() {
  return (
    <section id="hoi-dap" className={styles.section} aria-labelledby="hoi-dap-title">
      <div className={`shell ${styles.layout}`}>
        <div className={styles.head}>
          <Reveal>
            <p className={styles.eyebrow}>Hỏi đáp</p>
          </Reveal>
          <LineReveal
            id="hoi-dap-title"
            className={styles.title}
            delay={100}
            stagger={100}
            lines={['Trước khi', 'cài đặt.']}
          />
          <Reveal as="p" delay={200} className={styles.lead}>
            Chưa thấy câu trả lời? Hỏi giảng viên phụ trách lớp hoặc Admin của trung tâm đào tạo.
          </Reveal>
        </div>

        <div className={styles.list}>
          {QUESTIONS.map((item, i) => (
            <Reveal key={item.q} delay={Math.min(i, 5) * 50}>
              <details className={styles.item} open={i === 0}>
                <summary className={styles.q}>
                  <span>{item.q}</span>
                  <span className={styles.icon} aria-hidden="true" />
                </summary>
                <div className={styles.a}>
                  {item.a.map((line) => (
                    <p key={line}>{line}</p>
                  ))}
                </div>
              </details>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
