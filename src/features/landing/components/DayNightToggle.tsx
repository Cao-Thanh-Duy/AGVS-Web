import styles from './DayNightToggle.module.css';
import { MoonIcon, SunIcon } from './Icons';

export type SceneMode = 'day' | 'night';

const OPTIONS = [
  { mode: 'day', label: 'Ban ngày', Icon: SunIcon },
  { mode: 'night', label: 'Ban đêm', Icon: MoonIcon },
] as const;

interface DayNightToggleProps {
  mode: SceneMode;
  /** rect = vị trí nút vừa bấm, để hero lan hiệu ứng ra từ đó */
  onChange: (mode: SceneMode, rect: DOMRect) => void;
}

/** Công tắc 2 nấc Ngày / Đêm dạng viên kính; nút trượt chạy sang nấc đang chọn. */
export function DayNightToggle({ mode, onChange }: DayNightToggleProps) {
  return (
    <div className={styles.toggle} role="group" aria-label="Xem sân đỗ" data-mode={mode}>
      <span className={styles.thumb} aria-hidden="true" />
      {OPTIONS.map(({ mode: m, label, Icon }) => (
        <button
          key={m}
          type="button"
          className={styles.option}
          aria-pressed={mode === m}
          onClick={(e) => mode !== m && onChange(m, e.currentTarget.getBoundingClientRect())}
        >
          <Icon className={styles.icon} />
          {label}
        </button>
      ))}
    </div>
  );
}
