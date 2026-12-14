import { useState } from 'react';

interface Command {
  /** Chỉ lùi được khi danh sách bộ phận và model vẫn như lúc làm. */
  scope: string;
  undo: () => void;
  redo: () => void;
}

const MAX = 100;

/** Hoàn tác việc lưu ngay (gán mảnh, xếp cây). Thêm / xoá bộ phận, đổi model thì lịch sử cũ không còn đúng nên bỏ. */
export function useUndoStack(scope: string) {
  const [past, setPast] = useState<Command[]>([]);
  const [future, setFuture] = useState<Command[]>([]);
  const last = past.at(-1);
  const next = future[0];
  const canUndo = last?.scope === scope;
  const canRedo = next?.scope === scope;
  return {
    canUndo,
    canRedo,
    push(undo: () => void, redo: () => void) {
      setPast([...past, { scope, undo, redo }].slice(-MAX));
      setFuture([]);
    },
    undo() {
      if (!last || !canUndo) return;
      last.undo();
      setPast(past.slice(0, -1));
      setFuture([last, ...future]);
    },
    redo() {
      if (!next || !canRedo) return;
      next.redo();
      setPast([...past, next]);
      setFuture(future.slice(1));
    },
  };
}
