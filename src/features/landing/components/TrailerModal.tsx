import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

import { MEDIA } from '@/shared/constants/media';

import { lockScroll, unlockScroll } from '../hooks/smoothScroll';
import type { SceneMode } from './DayNightToggle';
import { CloseIcon, MoonIcon, SunIcon } from './Icons';
import styles from './TrailerModal.module.css';

const CLOSE_MS = 320; // khớp transition trong TrailerModal.module.css

/** Trình phát trailer toàn màn hình. Esc / bấm nền / nút Đóng để thoát. Có nút đổi bản ngày ↔ đêm. */
export function TrailerModal({ initialMode, onClose }: { initialMode: SceneMode; onClose: () => void }) {
  const [mode, setMode] = useState(initialMode);
  const [entered, setEntered] = useState(false);
  const [closing, setClosing] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);

  const requestClose = () => {
    unlockScroll('trailer');
    setClosing(true);
  };

  useEffect(() => {
    lockScroll('trailer');
    closeRef.current?.focus();
    const frame = requestAnimationFrame(() => setEntered(true));
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        unlockScroll('trailer');
        setClosing(true);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('keydown', onKey);
      unlockScroll('trailer');
    };
  }, []);

  useEffect(() => {
    if (!closing) return;
    const id = window.setTimeout(onClose, CLOSE_MS);
    return () => window.clearTimeout(id);
  }, [closing, onClose]);

  const other: SceneMode = mode === 'day' ? 'night' : 'day';
  const OtherIcon = other === 'night' ? MoonIcon : SunIcon;

  return createPortal(
    <div
      className={styles.backdrop}
      data-open={(entered && !closing) || undefined}
      role="dialog"
      aria-modal="true"
      aria-label="Trailer giới thiệu AGVS"
      onClick={requestClose}
    >
      <div className={styles.frame} onClick={(e) => e.stopPropagation()}>
        <video
          key={mode}
          className={styles.video}
          src={MEDIA.trailer[mode].video}
          poster={MEDIA.trailer[mode].poster}
          autoPlay
          controls
          playsInline
        />
        <div className={styles.bar}>
          <span className={styles.caption}>
            5 chương: Giảng dạy · Tìm hiểu · Giới thiệu · Thực hành · Xem kết quả
          </span>
          <button type="button" className={styles.switch} onClick={() => setMode(other)}>
            <OtherIcon />
            Xem bản {other === 'night' ? 'ban đêm' : 'ban ngày'}
          </button>
        </div>
      </div>
      <button
        ref={closeRef}
        type="button"
        className={styles.close}
        onClick={requestClose}
        aria-label="Đóng trailer"
      >
        <CloseIcon />
      </button>
    </div>,
    document.body,
  );
}
