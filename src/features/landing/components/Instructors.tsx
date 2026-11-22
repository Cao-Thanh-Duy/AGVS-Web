import { useState } from 'react';

import { MEDIA } from '@/shared/constants/media';

import styles from './Instructors.module.css';
import { LineReveal, Reveal } from './Reveal';

// Ảnh chụp Portal (bản mock, dữ liệu mẫu) — public/media/README.md
const VIEWS = [
  {
    id: 'stages',
    label: 'Soạn bài nhiều giai đoạn',
    note: 'Ghép các kịch bản thành một bài: điểm xuất phát, bước bắt buộc, sự cố gài sẵn, thời tiết đổi giữa chừng.',
    image: MEDIA.portal.stages,
    alt: 'Portal W-08: soạn bài Pushback hoàn chỉnh, giai đoạn 1 nối cần kéo',
  },
  {
    id: 'rules',
    label: 'Tự đặt quy tắc chấm điểm',
    note: 'Mỗi giai đoạn một bảng lỗi: quá tốc độ, góc càng mũi, va chạm… với mức độ, điểm trừ và lời nhắc cho học viên.',
    image: MEDIA.portal.rules,
    alt: 'Portal W-08: bảng quy tắc chấm điểm của giai đoạn 1',
  },
  {
    id: 'results',
    label: 'Theo dõi kết quả cả lớp',
    note: 'Ai đang tập, điểm cao nhất, tỉ lệ đạt theo bài và lỗi hay gặp; xuất CSV / PDF cho báo cáo.',
    image: MEDIA.portal.results,
    alt: 'Portal W-12: kết quả học viên, học viên đang tập và lỗi hay gặp',
  },
] as const;

const ROLES = [
  { name: 'Instructor', text: 'Soạn bài, giao cho lớp kèm hạn nộp, xem từng lượt tập và nhận xét.' },
  { name: 'Training Manager', text: 'Duyệt và đăng bài, chỉnh xe, kịch bản, thời tiết, quy tắc chấm điểm.' },
  { name: 'Admin', text: 'Tạo tài khoản, cấp mật khẩu tạm, phát hành bản cập nhật, xem nhật ký.' },
] as const;

/** Mục Giảng viên: phía Portal của hệ thống — soạn bài, chấm điểm, theo dõi kết quả. */
export function Instructors() {
  const [active, setActive] = useState<(typeof VIEWS)[number]['id']>('stages');
  const view = VIEWS.find((v) => v.id === active) ?? VIEWS[0];

  return (
    <section id="giang-vien" className={styles.section} aria-labelledby="giang-vien-title">
      <div className="shell">
        <Reveal>
          <p className={styles.eyebrow}>Giảng viên</p>
        </Reveal>
        <LineReveal
          id="giang-vien-title"
          className={styles.title}
          delay={100}
          stagger={100}
          lines={['Bài tập soạn trên web,', 'kết quả về ngay sau mỗi lượt.']}
        />

        <div className={styles.layout}>
          <div className={styles.side}>
            <Reveal as="p" delay={200} className={styles.lead}>
              Portal là phần dành cho giảng viên và quản lý đào tạo, mở trên trình duyệt. Học viên không cần
              vào Portal — chỉ dùng Launcher và bản mô phỏng.
            </Reveal>

            <ul className={styles.views}>
              {VIEWS.map((v, i) => (
                <Reveal key={v.id} as="li" delay={260 + i * 80}>
                  <button
                    type="button"
                    aria-pressed={v.id === active}
                    className={styles.view}
                    onClick={() => setActive(v.id)}
                  >
                    <span className={styles.viewNum}>{String(i + 1).padStart(2, '0')}</span>
                    <span>
                      <span className={styles.viewLabel}>{v.label}</span>
                      <span className={styles.viewNote}>{v.note}</span>
                    </span>
                  </button>
                </Reveal>
              ))}
            </ul>
          </div>

          <Reveal delay={200} y={30} className={styles.shotWrap}>
            <div className={styles.window}>
              <div className={styles.chrome} aria-hidden="true">
                <span />
                <span />
                <span />
                <p className={styles.url}>agvs-portal.hisoft.vn</p>
              </div>
              <div className={styles.screen}>
                {VIEWS.map((v) => (
                  <img
                    key={v.id}
                    src={v.image}
                    alt={v.id === view.id ? v.alt : ''}
                    aria-hidden={v.id !== view.id || undefined}
                    data-active={v.id === view.id || undefined}
                    className={styles.screenImg}
                    loading="lazy"
                  />
                ))}
              </div>
            </div>
          </Reveal>
        </div>

        <ul className={styles.roles}>
          {ROLES.map((r, i) => (
            <Reveal key={r.name} as="li" delay={i * 80} className={styles.role}>
              <p className={styles.roleName}>{r.name}</p>
              <p className={styles.roleText}>{r.text}</p>
            </Reveal>
          ))}
        </ul>
      </div>
    </section>
  );
}
