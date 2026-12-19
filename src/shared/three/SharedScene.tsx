import { createPortal, useFrame, useThree, type RootState } from '@react-three/fiber';
import { Component, useEffect, useState, useSyncExternalStore, type ReactNode } from 'react';
import { type PerspectiveCamera, Scene, Vector2 } from 'three';

import { type Slot, slots, slotsVersion, subscribeSlots } from './slotStore';

const buffer = new Vector2();

/** Vẽ cảnh của một khung vào góc dưới trái bộ đệm WebGL rồi chép sang canvas 2D của khung. */
function drawSlot(state: RootState, slot: Slot) {
  const { canvas, visible } = slot;
  if (!visible || !canvas.isConnected) return;
  const rect = canvas.getBoundingClientRect();
  const offscreen =
    rect.bottom < 0 || rect.right < 0 || rect.top > window.innerHeight || rect.left > window.innerWidth;
  if (rect.width < 1 || rect.height < 1 || offscreen) return;

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const width = Math.round(rect.width * dpr);
  const height = Math.round(rect.height * dpr);
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }
  const { gl, scene } = state;
  gl.getDrawingBufferSize(buffer);
  // Bộ đệm chỉ nới ra, không co lại: các khung cỡ khác nhau vẽ chung một bộ đệm
  if (buffer.x < width || buffer.y < height) {
    gl.setSize(Math.max(buffer.x, width), Math.max(buffer.y, height), false);
    gl.getDrawingBufferSize(buffer);
  }
  const camera = state.camera as PerspectiveCamera;
  if (camera.isPerspectiveCamera && camera.aspect !== width / height) {
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  }
  gl.setViewport(0, 0, width, height);
  gl.setScissor(0, 0, width, height);
  gl.setScissorTest(true);
  gl.setClearColor(0x000000, 0);
  gl.clear(true, true, true);
  gl.render(scene, camera);
  gl.setScissorTest(false);

  // Vùng vẽ ở góc dưới trái bộ đệm WebGL = các hàng cuối của ảnh
  const context = canvas.getContext('2d');
  if (!context) return;
  context.clearRect(0, 0, width, height);
  context.drawImage(gl.domElement, 0, buffer.y - height, width, height, 0, 0, width, height);
}

function SlotRenderer({ slot, children }: { slot: Slot; children: ReactNode }) {
  // Ưu tiên 1: chạy sau các useFrame thường của cảnh (đổ bóng, xoay xe), và r3f không tự vẽ cảnh gốc
  useFrame((state) => drawSlot(state, slot), 1);
  return <>{children}</>;
}

function SlotScene({ slot }: { slot: Slot }) {
  const [scene] = useState(() => new Scene());
  return createPortal(<SlotRenderer slot={slot}>{slot.children}</SlotRenderer>, scene);
}

/** Lỗi trong cảnh một khung chỉ làm hỏng khung đó. Error boundary bắt buộc là class. */
class SlotBoundary extends Component<{ onError?: () => void; children: ReactNode }, { failed: boolean }> {
  override state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  override componentDidCatch() {
    this.props.onError?.();
  }
  override render() {
    return this.state.failed ? null : this.props.children;
  }
}

/** Gốc cây React của bộ vẽ dùng chung: một cảnh riêng cho mỗi khung 3D đang có trên trang. */
export function SharedScene() {
  useSyncExternalStore(subscribeSlots, slotsVersion);
  const setFrameloop = useThree((s) => s.setFrameloop);
  const busy = slots.size > 0;
  // Không còn khung 3D nào trên trang thì ngừng hẳn vòng vẽ
  useEffect(() => setFrameloop(busy ? 'always' : 'never'), [busy, setFrameloop]);
  return (
    <>
      {[...slots].map(([id, slot]) => (
        <SlotBoundary key={id} onError={slot.onError}>
          <SlotScene slot={slot} />
        </SlotBoundary>
      ))}
    </>
  );
}
