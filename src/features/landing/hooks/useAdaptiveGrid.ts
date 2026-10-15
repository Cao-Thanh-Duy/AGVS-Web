import { useEffect } from 'react';

const FONT_BASE = 16;
const BASE_WIDTH = 1920;
const COEF = 0.6666; // giảm tốc độ phóng to trên màn hình rất rộng

/**
 * Bật lưới rem co giãn cho landing: gắn data-adaptive lên <html> (media query trong global.css lo ≤ 1920px),
 * còn trên 1920px thì phóng to thêm bằng style inline.
 */
export function useAdaptiveGrid() {
  useEffect(() => {
    const html = document.documentElement;
    html.setAttribute('data-adaptive', '');

    const apply = () => {
      const reduction = ((BASE_WIDTH - window.innerWidth) / BASE_WIDTH) * 100;
      const size = FONT_BASE - (FONT_BASE * reduction * COEF) / 100;
      if (size > FONT_BASE) html.style.fontSize = `${size}px`;
      else html.style.removeProperty('font-size');
    };
    apply();
    window.addEventListener('resize', apply);
    return () => {
      window.removeEventListener('resize', apply);
      html.removeAttribute('data-adaptive');
      html.style.removeProperty('font-size');
    };
  }, []);
}
