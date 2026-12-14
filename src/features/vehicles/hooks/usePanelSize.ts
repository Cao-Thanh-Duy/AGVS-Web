import { useState } from 'react';

import { readPref, writePref } from '@/shared/hooks/portalTheme';

export interface PanelSize {
  size: number;
  min: number;
  max: number;
  open: boolean;
  resize: (size: number) => void;
  toggle: () => void;
}

/** Bề rộng (px) và trạng thái gập của một cột màn soạn, nhớ trên máy. */
export function usePanelSize(name: string, initial: number, min: number, max: number): PanelSize {
  const key = `agvs.vehicleEditor.${name}`;
  const clamp = (n: number) => Math.round(Math.min(Math.max(n, min), max));
  const [size, setSize] = useState(() => clamp(Number(readPref(key)) || initial));
  const [open, setOpen] = useState(() => readPref(`${key}.closed`) !== '1');
  return {
    size,
    min,
    max,
    open,
    resize(next) {
      const value = clamp(next);
      setSize(value);
      writePref(key, String(value));
    },
    toggle() {
      writePref(`${key}.closed`, open ? '1' : '0');
      setOpen(!open);
    },
  };
}
