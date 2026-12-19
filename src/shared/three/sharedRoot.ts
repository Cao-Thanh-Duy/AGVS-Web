import { createRoot, extend, type ReconcilerRoot } from '@react-three/fiber';
import { createElement } from 'react';
import * as THREE from 'three';

import { SharedScene } from './SharedScene';
import { threeHost } from './threeHostStore';

/*
 * Một bộ vẽ WebGL dùng chung cho cả trang (Portal và landing). Mỗi khung 3D trên trang là một <canvas> 2D thường
 * (GLView); mỗi khung hình bộ vẽ chung vẽ cảnh của từng khung rồi chép ảnh sang canvas đó. Chuyển tab / trang chỉ tạo
 * lại canvas 2D: không tạo WebGL mới, không dịch lại shader, model đã đẩy lên GPU thì dùng lại.
 * Canvas 2D nằm đúng chỗ trong trang nên lớp chồng, bo góc, độ mờ, cuộn khuất dưới thanh trên cùng vẫn như cũ.
 */

let root: ReconcilerRoot<HTMLCanvasElement> | null = null;

/** Dựng bộ vẽ ở lần đầu có khung 3D, giữ suốt phiên. */
export function ensureRoot() {
  if (root || threeHost.failed()) return;
  try {
    // <Canvas> tự đăng ký các lớp three.js cho JSX; dựng root bằng tay thì phải tự làm
    extend(THREE as unknown as Parameters<typeof extend>[0]);
    root = createRoot(document.createElement('canvas'));
    root
      .configure({
        gl: { antialias: true, alpha: true, powerPreference: 'high-performance' },
        // Tự lo kích thước theo điểm ảnh thật của từng khung
        dpr: 1,
        size: { width: 1, height: 1, top: 0, left: 0 },
        frameloop: 'always',
      })
      .then((r) => {
        // Mỗi khung tự xoá vùng của mình
        r.render(createElement(SharedScene)).getState().gl.autoClear = false;
      })
      .catch(() => threeHost.fail());
  } catch {
    threeHost.fail();
  }
}
