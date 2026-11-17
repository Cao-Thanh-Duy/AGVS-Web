import { useCallback, useRef, useState, type CSSProperties } from 'react';

import { LauncherLogo } from '@/shared/components/BrandLogos';

import { useIntroReady } from '../hooks/introContext';
import { DayNightToggle, type SceneMode } from './DayNightToggle';
import { Eyebrow } from './Eyebrow';
import styles from './Hero.module.css';
import { HeroCard } from './HeroCard';
import { HeroScene } from './HeroScene';
import { CircleDot, PlayIcon } from './Icons';
import { PillButton } from './PillButton';
import { LineReveal, Reveal } from './Reveal';
import { TrailerModal } from './TrailerModal';

const FLEET = ['BLISS-FOX F16D', 'BLISS-FOX F4D', 'Airbus A320', 'Airbus A321'] as const;

interface HeroProps {
  mode: SceneMode;
  onModeChange: (mode: SceneMode) => void;
}

export function Hero({ mode, onModeChange }: HeroProps) {
  const ready = useIntroReady();
  const heroRef = useRef<HTMLElement>(null);
  // Tâm vòng tròn lan ra = vị trí nút vừa bấm, để cảnh đêm "tràn" ra từ chính nút đó
  const [origin, setOrigin] = useState({ x: '50%', y: '100%' });
  const [trailerOpen, setTrailerOpen] = useState(false);
  const closeTrailer = useCallback(() => setTrailerOpen(false), []);

  const changeMode = (next: SceneMode, from: DOMRect) => {
    const hero = heroRef.current?.getBoundingClientRect();
    if (hero) {
      setOrigin({
        x: `${from.left + from.width / 2 - hero.left}px`,
        y: `${from.top + from.height / 2 - hero.top}px`,
      });
    }
    onModeChange(next);
  };

  return (
    <section
      ref={heroRef}
      id="top"
      className={styles.hero}
      data-mode={mode}
      style={{ '--ox': origin.x, '--oy': origin.y } as CSSProperties}
    >
      <HeroScene mode={mode} />
      <div className={styles.vignette} aria-hidden="true" />
      <Reveal gate={ready} delay={300} y={20} className={styles.watermark} aria-hidden>
        AGVS
      </Reveal>

      <div className={`shell ${styles.grid}`}>
        <div className={styles.left}>
          <Reveal gate={ready} delay={200} y={10}>
            <Eyebrow tone="light">Mô phỏng đào tạo sân đỗ</Eyebrow>
          </Reveal>
          <LineReveal
            as="h1"
            className={styles.title}
            gate={ready}
            delay={250}
            stagger={120}
            lines={['Tập kéo đẩy tàu bay', 'an toàn, trước khi', 'ra sân đỗ thật.']}
          />
          <Reveal gate={ready} delay={650} className={styles.note}>
            <LauncherLogo className={styles.noteMark} />
            Đăng nhập bằng tài khoản do Instructor cấp
          </Reveal>
          <Reveal gate={ready} delay={750} className={styles.ctas}>
            <PillButton variant="light" arrow="down" href="#tai-launcher">
              Tải Launcher cho Windows
            </PillButton>
            <PillButton variant="outline" href="#bat-dau" className={styles.outline}>
              Xem cách bắt đầu
            </PillButton>
            <button type="button" className={styles.play} onClick={() => setTrailerOpen(true)}>
              <span className={styles.playIcon}>
                <PlayIcon />
              </span>
              <span>
                Xem trailer
                <small>22 giây · 5 chương</small>
              </span>
            </button>
          </Reveal>
        </div>

        <div className={styles.right}>
          <Reveal gate={ready} delay={400} y={16} scale={0.96} className={styles.cardWrap}>
            <HeroCard />
          </Reveal>
          <Reveal gate={ready} delay={550} y={14} className={styles.fleet}>
            <p className={styles.fleetLabel}>Luyện tập trên</p>
            <ul className={styles.fleetList}>
              {FLEET.map((name) => (
                <li key={name}>
                  <CircleDot className={styles.fleetIcon} />
                  {name}
                </li>
              ))}
            </ul>
          </Reveal>
        </div>
      </div>

      <Reveal gate={ready} delay={900} y={0} className={`shell ${styles.status}`}>
        <DayNightToggle mode={mode} onChange={changeMode} />
        <span className={styles.scroll}>
          Cuộn để xem <span aria-hidden="true">↓</span>
        </span>
      </Reveal>
      {trailerOpen && <TrailerModal initialMode={mode} onClose={closeTrailer} />}
    </section>
  );
}
