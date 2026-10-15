import { useCallback, useEffect, useState } from 'react';

import { usePrefersReducedMotion } from '@/shared/hooks/usePrefersReducedMotion';

import { About } from '../components/About';
import { Conditions } from '../components/Conditions';
import type { SceneMode } from '../components/DayNightToggle';
import { DownloadSection } from '../components/DownloadSection';
import { Hero } from '../components/Hero';
import { Modes } from '../components/Modes';
import { NavMenu } from '../components/NavMenu';
import { PageLoader } from '../components/PageLoader';
import { SiteFooter } from '../components/SiteFooter';
import { SiteHeader } from '../components/SiteHeader';
import { Stats } from '../components/Stats';
import { StepsBand } from '../components/StepsBand';
import { Vehicles } from '../components/Vehicles';
import { IntroContext } from '../hooks/introContext';
import { initSmoothScroll } from '../hooks/smoothScroll';
import { useAdaptiveGrid } from '../hooks/useAdaptiveGrid';
import styles from './LandingPage.module.css';

/** Trang công khai: giới thiệu AGVS + nơi Trainee tải Launcher. Không cần đăng nhập. */
export function LandingPage() {
  const reducedMotion = usePrefersReducedMotion();
  // Giảm chuyển động → bỏ qua màn hình chờ
  const [ready, setReady] = useState(reducedMotion);
  const [menuOpen, setMenuOpen] = useState(false);
  // Ngày/đêm của hero
  const [sceneMode, setSceneMode] = useState<SceneMode>('day');

  const finishIntro = useCallback(() => setReady(true), []);
  const closeMenu = useCallback(() => setMenuOpen(false), []);

  useAdaptiveGrid();
  useEffect(() => initSmoothScroll(), []);

  return (
    <IntroContext value={ready}>
      <a href="#noi-dung" className={styles.skip}>
        Bỏ qua, tới nội dung chính
      </a>
      {!ready && <PageLoader onDone={finishIntro} />}
      <SiteHeader onOpenMenu={() => setMenuOpen(true)} />
      <main id="noi-dung">
        <Hero mode={sceneMode} onModeChange={setSceneMode} />
        <About />
        <StepsBand />
        <Vehicles />
        <Conditions />
        <Modes />
        <Stats />
        <DownloadSection />
      </main>
      <SiteFooter />
      {menuOpen && <NavMenu onClose={closeMenu} />}
    </IntroContext>
  );
}
