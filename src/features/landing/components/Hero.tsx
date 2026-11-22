import { Component, lazy, Suspense, useCallback, useEffect, useRef, useState, type ReactNode } from 'react';

import { MEDIA } from '@/shared/constants/media';
import { usePrefersReducedMotion } from '@/shared/hooks/usePrefersReducedMotion';

import { VEHICLE_BY_ID, VEHICLE_POSTER, VEHICLES, type VehicleId } from '../vehicles';
import styles from './Hero.module.css';
import { PillButton } from './PillButton';
import { LineReveal, Reveal } from './Reveal';

// three.js nặng (~800 KB): tách chunk riêng, chỉ nạp khi cần vẽ 3D
const VehicleStage = lazy(() => import('./VehicleStage').then((m) => ({ default: m.VehicleStage })));

const QUICK_STATS = [
  { value: '19', label: 'kịch bản' },
  { value: '10', label: 'bài luyện tập' },
  { value: '6', label: 'điều kiện thời tiết' },
] as const;

const TICKER = [
  'Đẩy lùi A320',
  'Nối cần kéo',
  'Kéo dolly',
  'Xe nâng ULD',
  'Moóc GPU',
  'Ban ngày',
  'Ban đêm',
  'Mưa',
  'Sương mù',
];

/** WebGL lỗi (máy cũ, driver) → quay về ảnh thật thay vì trắng khung. Error boundary bắt buộc là class. */
class StageBoundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  override state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  override render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

/** true khi phần tử đang trên màn hình (bật / tắt liên tục, khác useInView chỉ một lần). */
function useVisible<T extends Element>() {
  const ref = useRef<T>(null);
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setVisible(e?.isIntersecting ?? false));
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return [ref, visible] as const;
}

/**
 * Clip nền ghép từ các cảnh quay trong Unity, phát mờ phía sau tiêu đề. Chỉ màn ≥ 768 px (điện thoại giữ ảnh tĩnh, đỡ tải 2,4 MB),
 * dừng khi đầu trang khuất màn hình; giảm chuyển động thì chỉ có ảnh tĩnh.
 */
function HeroBackdrop({ reducedMotion }: { reducedMotion: boolean }) {
  const [ref, visible] = useVisible<HTMLDivElement>();
  const videoRef = useRef<HTMLVideoElement>(null);
  const [wide] = useState(() => window.matchMedia('(min-width: 768px)').matches);
  const play = wide && !reducedMotion;

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    if (visible) void video.play().catch(() => undefined);
    else video.pause();
  }, [visible]);

  return (
    <div ref={ref} className={styles.backdrop} aria-hidden="true">
      {play ? (
        <video
          ref={videoRef}
          className={styles.backdropMedia}
          src={MEDIA.hero.video}
          poster={MEDIA.hero.poster}
          muted
          loop
          playsInline
          autoPlay
          preload="auto"
        />
      ) : (
        <img className={styles.backdropMedia} src={MEDIA.hero.poster} alt="" />
      )}
      <div className={styles.backdropShade} />
    </div>
  );
}

interface HeroProps {
  vehicle: VehicleId;
  onVehicleChange: (id: VehicleId) => void;
}

export function Hero({ vehicle, onVehicleChange }: HeroProps) {
  const reducedMotion = usePrefersReducedMotion();
  const [stageRef, visible] = useVisible<HTMLDivElement>();
  // Màn hình nhỏ không tự tải 3D (model vài MB) — người dùng bấm "Xem mô hình 3D"
  const [want3d, setWant3d] = useState(() => window.matchMedia('(min-width: 768px)').matches);
  const [loaded, setLoaded] = useState<Partial<Record<VehicleId, boolean>>>({});
  const markReady = useCallback(() => setLoaded((s) => ({ ...s, [vehicle]: true })), [vehicle]);
  const info = VEHICLE_BY_ID[vehicle];
  const ready = want3d && loaded[vehicle];

  const poster = <img className={styles.poster} src={VEHICLE_POSTER[vehicle]} alt={`Ảnh xe ${info.model}`} />;

  return (
    <section id="top" className={styles.hero} aria-labelledby="hero-title">
      <HeroBackdrop reducedMotion={reducedMotion} />
      <div className={styles.grid} aria-hidden="true" />
      <div className={styles.glow} aria-hidden="true" />

      <div className={`shell ${styles.inner}`}>
        <div className={styles.copy}>
          <Reveal y={10}>
            <p className={styles.eyebrow}>
              <span className={styles.pulse} aria-hidden="true" />
              Mô phỏng đào tạo sân đỗ
            </p>
          </Reveal>
          <LineReveal
            as="h1"
            id="hero-title"
            className={styles.title}
            delay={80}
            stagger={110}
            lines={['Lái xe sân đỗ', 'thành thạo', 'trước khi ra sân thật.']}
          />
          <Reveal as="p" delay={420} className={styles.lead}>
            Học viên tập kéo đẩy tàu bay A320 và kéo đoàn dolly trên sân đỗ Tân Sơn Nhất mô phỏng, theo đúng
            quy trình trong giáo trình, được chấm điểm sau mỗi lượt.
          </Reveal>
          <Reveal delay={520} className={styles.ctas}>
            <PillButton variant="accent" arrow="down" href="#tai-launcher">
              Tải Launcher
            </PillButton>
            <PillButton variant="ghost" href="#phuong-tien">
              Xem hai phương tiện
            </PillButton>
          </Reveal>
          <Reveal as="div" delay={620} className={styles.stats}>
            <dl>
              {QUICK_STATS.map((s) => (
                <div key={s.label}>
                  <dt>{s.label}</dt>
                  <dd>{s.value}</dd>
                </div>
              ))}
            </dl>
          </Reveal>
        </div>

        <Reveal delay={200} y={24} scale={0.97} className={styles.stageWrap}>
          <div ref={stageRef} className={styles.stage} data-ready={ready || undefined}>
            <p className={styles.stageTag}>
              <span>Mô hình 3D</span>
              <span className={styles.stageHint}>
                {ready ? 'Kéo để xoay' : want3d ? 'Đang tải…' : 'Ảnh mô phỏng'}
              </span>
            </p>

            {/* Ảnh chụp từ bản mô phỏng hiện trong lúc chờ 3D, mờ dần khi model sẵn sàng */}
            <div className={styles.posterLayer} aria-hidden={ready || undefined}>
              {poster}
            </div>

            {want3d ? (
              <div className={styles.canvas}>
                <StageBoundary fallback={null}>
                  <Suspense fallback={null}>
                    <VehicleStage
                      vehicle={vehicle}
                      active={visible}
                      reducedMotion={reducedMotion}
                      onReady={markReady}
                    />
                  </Suspense>
                </StageBoundary>
              </div>
            ) : (
              <button type="button" className={styles.load3d} onClick={() => setWant3d(true)}>
                Xem mô hình 3D
              </button>
            )}

            <div className={styles.stageFoot}>
              <div className={styles.switch} role="group" aria-label="Chọn xe">
                {VEHICLES.map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    aria-pressed={v.id === vehicle}
                    className={styles.switchBtn}
                    onClick={() => onVehicleChange(v.id)}
                  >
                    {v.short}
                  </button>
                ))}
              </div>
              <div className={styles.stageInfo} aria-live="polite">
                <p className={styles.stageModel}>{info.model}</p>
                <p className={styles.stageKind}>{info.kind}</p>
              </div>
            </div>
          </div>
        </Reveal>
      </div>

      {/* Dải sọc cảnh báo + chữ chạy: chuyển động nền, không mang thông tin riêng */}
      <div className={styles.ticker} aria-hidden="true">
        <div className={styles.stripe} />
        <div className={styles.marquee}>
          {[0, 1].map((k) => (
            <span key={k} className={styles.marqueeTrack}>
              {TICKER.map((t) => (
                <span key={t} className={styles.marqueeItem}>
                  {t}
                </span>
              ))}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
