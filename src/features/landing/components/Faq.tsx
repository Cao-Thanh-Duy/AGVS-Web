import styles from './Faq.module.css';
import { LineReveal, Reveal } from './Reveal';

interface SpecRow {
  label: string;
  min: readonly string[];
  rec: readonly string[];
}

// Cấu hình máy chép đúng trang Hướng dẫn của Launcher (AGVS_Laucher SystemRequirements.tsx, LCH-04): Tối thiểu / Khuyến nghị,
// dòng nào khác nhau giữa laptop và máy bàn thì ghi cả hai. Sửa ở Launcher thì sửa cả ở đây.
const SPECS: readonly SpecRow[] = [
  { label: 'Hệ điều hành', min: ['Windows 10 64-bit (22H2)'], rec: ['Windows 11 64-bit'] },
  {
    label: 'CPU',
    min: ['Laptop: Core i5-10300H / Ryzen 5 4600H', 'Máy bàn: Core i5-8400 / Ryzen 5 2600'],
    rec: ['Laptop: Core i7-12700H / Ryzen 7 6800H', 'Máy bàn: Core i5-12400F / Ryzen 5 5600'],
  },
  { label: 'RAM', min: ['8 GB'], rec: ['16 GB'] },
  {
    label: 'Card đồ hoạ',
    min: ['Laptop: GTX 1650 4 GB / RX 5500M', 'Máy bàn: GTX 1050 Ti 4 GB / RX 570 4 GB'],
    rec: ['Laptop: RTX 3050 Ti 4 GB trở lên', 'Máy bàn: RTX 3060 / RX 6600 (8 GB)'],
  },
  { label: 'Ổ đĩa', min: ['5 GB trống, nên là SSD'], rec: ['10 GB trống trên SSD NVMe'] },
  { label: 'Màn hình', min: ['1366 × 768'], rec: ['1920 × 1080'] },
  { label: 'Mức đồ hoạ', min: ['Thấp · ~30 khung hình/giây'], rec: ['Cao · từ 60 khung hình/giây'] },
];

interface Question {
  q: string;
  a: readonly string[];
  specs?: readonly SpecRow[];
  note?: string;
}

const QUESTIONS: readonly Question[] = [
  {
    q: 'Máy tính cần cấu hình thế nào?',
    a: ['Chạy trên Windows, cần card đồ hoạ rời.'],
    specs: SPECS,
    note: 'Card đồ hoạ tích hợp (Intel UHD, Iris Xe, Radeon Graphics) chưa được hỗ trợ chính thức.',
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
    a: [
      'Liên hệ Admin để được cấp mật khẩu tạm, hoặc khôi phục qua Gmail đã đăng ký cho tài khoản.',
      'Đăng nhập bằng mật khẩu mới rồi đổi lại mật khẩu của mình.',
    ],
  },
  {
    q: 'Dùng tay cầm hay vô lăng được không?',
    a: [
      'Hiện tại dùng bàn phím và chuột; bảng phím của từng xe hiện trong menu tạm dừng (Esc).',
      'Hỗ trợ tay cầm và vô lăng dự kiến có trong các bản sau.',
    ],
  },
  {
    q: 'Có chạy trên macOS hoặc điện thoại không?',
    a: [
      'Hiện tại bản mô phỏng và Launcher chạy trên Windows 64-bit; bản macOS dự kiến có trong tương lai.',
      'Portal cho giảng viên mở được trên trình duyệt của mọi máy.',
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

/** Bảng cấu hình: màn rộng 3 cột (mục · Tối thiểu · Khuyến nghị), màn hẹp mỗi mục một khối hai dòng. */
function SpecTable({ rows }: { rows: readonly SpecRow[] }) {
  return (
    <table className={styles.specs}>
      <thead>
        <tr>
          <th scope="col">
            <span className={styles.srOnly}>Mục</span>
          </th>
          <th scope="col">Tối thiểu</th>
          <th scope="col">Khuyến nghị</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r.label}>
            <th scope="row">{r.label}</th>
            <td data-label="Tối thiểu">
              {r.min.map((v) => (
                <span key={v}>{v}</span>
              ))}
            </td>
            <td data-label="Khuyến nghị">
              {r.rec.map((v) => (
                <span key={v}>{v}</span>
              ))}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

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
                  {item.specs && <SpecTable rows={item.specs} />}
                  {item.note && <p className={styles.note}>{item.note}</p>}
                </div>
              </details>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
