import { Conditions } from '../components/Conditions';
import { DownloadSection } from '../components/DownloadSection';
import { GetStartedSign } from '../components/GetStartedSign';
import { Hero } from '../components/Hero';
import { Modes } from '../components/Modes';
import { SiteFooter } from '../components/SiteFooter';
import { SiteHeader } from '../components/SiteHeader';
import { Vehicles } from '../components/Vehicles';

/** Trang công khai: giới thiệu AGVS + nơi Trainee tải Launcher. Không cần đăng nhập. */
export function LandingPage() {
  return (
    <>
      <SiteHeader />
      <main>
        <Hero />
        <GetStartedSign />
        <Vehicles />
        <Conditions />
        <Modes />
        <DownloadSection />
      </main>
      <SiteFooter />
    </>
  );
}
