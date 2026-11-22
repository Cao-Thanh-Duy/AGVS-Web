import { useCallback, useEffect, useState } from 'react';

import { Activities } from '../components/Activities';
import { Conditions } from '../components/Conditions';
import { DownloadSection } from '../components/DownloadSection';
import { Faq } from '../components/Faq';
import { Hero } from '../components/Hero';
import { Instructors } from '../components/Instructors';
import { NavMenu } from '../components/NavMenu';
import { Showcase } from '../components/Showcase';
import { SiteFooter } from '../components/SiteFooter';
import { SiteHeader } from '../components/SiteHeader';
import { Stats } from '../components/Stats';
import { Steps } from '../components/Steps';
import { Vehicles } from '../components/Vehicles';
import { initSmoothScroll, scrollToId } from '../hooks/smoothScroll';
import { useAdaptiveGrid } from '../hooks/useAdaptiveGrid';
import type { VehicleId } from '../vehicles';
import styles from './LandingPage.module.css';

/** Bật bảng màu tối của landing (tokens.css: html[data-landing]); rời trang thì trả về để Portal giữ nền sáng. */
function useLandingTheme() {
  useEffect(() => {
    const html = document.documentElement;
    html.setAttribute('data-landing', '');
    return () => html.removeAttribute('data-landing');
  }, []);
}

/** Trang công khai: giới thiệu AGVS + nơi Trainee tải Launcher. Không cần đăng nhập. */
export function LandingPage() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [vehicle, setVehicle] = useState<VehicleId>('f16d');
  const closeMenu = useCallback(() => setMenuOpen(false), []);

  useLandingTheme();
  useAdaptiveGrid();
  useEffect(() => initSmoothScroll(), []);

  // "Xem mô hình 3D" ở mục Phương tiện → về hero, đổi xe trong khung 3D
  const view3d = useCallback((id: VehicleId) => {
    setVehicle(id);
    scrollToId('top', 0);
  }, []);

  return (
    <div className={styles.page}>
      <a href="#noi-dung" className={styles.skip}>
        Bỏ qua, tới nội dung chính
      </a>
      <SiteHeader onOpenMenu={() => setMenuOpen(true)} />
      <main id="noi-dung">
        <Hero vehicle={vehicle} onVehicleChange={setVehicle} />
        <Vehicles onView3d={view3d} />
        <Activities />
        <Showcase />
        <Stats />
        <Conditions />
        <Instructors />
        <Steps />
        <DownloadSection />
        <Faq />
      </main>
      <SiteFooter />
      {menuOpen && <NavMenu onClose={closeMenu} />}
    </div>
  );
}
