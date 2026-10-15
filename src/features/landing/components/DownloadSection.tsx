import { useState } from 'react';

import { toApiError } from '@/api/client';
import { formatBytes, formatDate } from '@/shared/utils/format';

import { useLatestLauncher } from '../api/landingApi';
import type { LauncherRelease } from '../types';
import styles from './DownloadSection.module.css';
import { Eyebrow } from './Eyebrow';
import { PillButton } from './PillButton';
import { LineReveal, Reveal } from './Reveal';

// Lấy từ SRS: bàn phím + tay cầm XInput bắt buộc hỗ trợ, vô lăng là tuỳ chọn
const REQUIREMENTS = [
  'Windows 10 hoặc 11, 64-bit',
  'Bàn phím, hoặc tay cầm chuẩn Xbox (XInput)',
  'Vô lăng và bàn đạp: không bắt buộc, cắm vào là dùng được',
  'Kết nối mạng khi đăng nhập và cập nhật',
];

function Checksum({ value }: { value: string }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // clipboard bị chặn (http không bảo mật / quyền trình duyệt) → người dùng tự bôi đen chép
    }
  };
  return (
    <div className={styles.checksum}>
      <span className={styles.metaLabel}>SHA-256 để đối chiếu file tải về</span>
      <div className={styles.hashRow}>
        <code className={styles.hash}>{value}</code>
        <button type="button" className={styles.copy} onClick={copy}>
          {copied ? 'Đã chép' : 'Chép'}
        </button>
      </div>
    </div>
  );
}

function ReleaseDetails({ release }: { release: LauncherRelease }) {
  return (
    <>
      <div className={styles.versionRow}>
        <div>
          <p className={styles.metaLabel}>Bản mới nhất</p>
          <p className={styles.version}>v{release.version}</p>
        </div>
        <PillButton variant="light" arrow="down" href={release.downloadUrl} download={release.fileName}>
          Tải Launcher {release.version}
        </PillButton>
      </div>
      <dl className={styles.meta}>
        <div>
          <dt className={styles.metaLabel}>Phát hành</dt>
          <dd>{formatDate(release.releasedAt)}</dd>
        </div>
        <div>
          <dt className={styles.metaLabel}>Dung lượng</dt>
          <dd>{formatBytes(release.sizeBytes)}</dd>
        </div>
        <div>
          <dt className={styles.metaLabel}>Tên file</dt>
          <dd className={styles.mono}>{release.fileName}</dd>
        </div>
      </dl>
      <Checksum value={release.sha256} />
      {release.notes.length > 0 && (
        <ul className={styles.notes}>
          {release.notes.map((n) => (
            <li key={n}>{n}</li>
          ))}
        </ul>
      )}
    </>
  );
}

export function DownloadSection() {
  const { data, isPending, isError, error, refetch } = useLatestLauncher();
  const apiError = isError ? toApiError(error) : null;

  return (
    <section id="tai-launcher" className={styles.section} aria-labelledby="tai-launcher-title">
      <div className="shell">
        <Reveal>
          <Eyebrow>Tải về</Eyebrow>
        </Reveal>
        <LineReveal
          id="tai-launcher-title"
          className={styles.heading}
          delay={120}
          lines={['Tải AGVS Launcher']}
        />
        <Reveal as="p" delay={200} className={styles.lead}>
          Launcher là cửa vào duy nhất: đăng nhập, tự tải bản mô phỏng mới nhất và mở bài tập cho bạn.
        </Reveal>

        <div className={styles.grid}>
          <Reveal y={40} className={styles.card}>
            <div className={styles.release} aria-live="polite">
              {isPending && <p className={styles.muted}>Đang lấy thông tin bản cài mới nhất…</p>}
              {isError && (
                <div className={styles.error}>
                  <p>
                    {apiError?.code === 'NOT_FOUND'
                      ? 'Chưa có bản Launcher nào được phát hành. Hỏi Instructor thời điểm mở tải.'
                      : 'Không lấy được thông tin bản cài vì máy chủ không phản hồi.'}
                  </p>
                  <button type="button" className={styles.retry} onClick={() => void refetch()}>
                    Thử lại
                  </button>
                </div>
              )}
              {data && <ReleaseDetails release={data} />}
            </div>
          </Reveal>

          <Reveal y={40} delay={120} className={styles.side}>
            <h3 className={styles.sideHeading}>Máy của bạn cần có</h3>
            <ul className={styles.reqs}>
              {REQUIREMENTS.map((r, i) => (
                <li key={r}>
                  <span className={styles.reqIndex}>0{i + 1}</span>
                  {r}
                </li>
              ))}
            </ul>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
