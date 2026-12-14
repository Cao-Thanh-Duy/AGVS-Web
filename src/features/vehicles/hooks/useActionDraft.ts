import { useRef, useState } from 'react';

import type { ActionStep, StepMotion } from '../types';
import type { ActionDraft } from '../utils/actionDraft';

/** Bấm trên model để làm gì cho chuyển động đang mở. */
export type PickMode = 'pieces' | 'pivot';

interface Open {
  step: number;
  motion: number | null;
}

interface History {
  past: ActionDraft[];
  future: ActionDraft[];
}

const NO_HISTORY: History = { past: [], future: [] };
const MAX_UNDO = 100;
/** Gõ chữ, kéo trên model sửa một ô rất nhiều lần: cách nhau ngắn hơn mức này thì tính là một lần hoàn tác. */
const SAME_EDIT_MS = 1000;

/** Hoạt động đang soạn. Nằm ở màn soạn vì khung 3D, bảng bên phải và dòng thời gian cùng đọc, cùng sửa. */
export function useActionDraft(onEdit: () => void) {
  const [draft, setDraft] = useState<ActionDraft | null>(null);
  const [saved, setSaved] = useState<ActionDraft | null>(null);
  const [history, setHistory] = useState(NO_HISTORY);
  const [open, setOpen] = useState<Open>({ step: 0, motion: null });
  const [pick, setPick] = useState<PickMode | null>(null);
  /** Lỗi máy chủ trả theo đường dẫn ô, dạng "steps[0].motions[1].params.axis". */
  const [errors, setErrors] = useState<Record<string, string>>({});
  /** Đổi mỗi lần mở hoạt động khác; lưu lần đầu thì không, để ô đang gõ không mất tiêu điểm. */
  const [session, setSession] = useState(0);
  const lastEdit = useRef({ field: '', at: 0 });

  const step = draft?.steps[open.step];
  const motion = open.motion === null ? undefined : step?.motions?.[open.motion];

  function edit(patch: Partial<ActionDraft>, field?: string) {
    if (!draft) return;
    onEdit();
    const now = Date.now();
    const same = field !== undefined && field === lastEdit.current.field;
    if (!same || now - lastEdit.current.at > SAME_EDIT_MS)
      setHistory((h) => ({ past: [...h.past, draft].slice(-MAX_UNDO), future: [] }));
    lastEdit.current = { field: field ?? '', at: now };
    setDraft((d) => d && { ...d, ...patch });
    // Đổi một ô thì chỉ bỏ lỗi của ô đó; thêm, bớt, đổi chỗ thì số thứ tự lệch nên bỏ hết
    setErrors((old) =>
      field ? Object.fromEntries(Object.entries(old).filter(([k]) => !k.startsWith(field))) : {},
    );
  }

  function editStep(index: number, patch: Partial<ActionStep>, field?: string) {
    if (!draft) return;
    edit(
      { steps: draft.steps.map((s, i) => (i === index ? { ...s, ...patch } : s)) },
      field && `steps[${index}].${field}`,
    );
  }

  /** Sửa một chuyển động bất kỳ (dòng thời gian sửa cả cái không mở). */
  function editMotionAt(at: { step: number; motion: number }, patch: Partial<StepMotion>, field: string) {
    const motions = draft?.steps[at.step]?.motions ?? [];
    editStep(
      at.step,
      { motions: motions.map((m, i) => (i === at.motion ? { ...m, ...patch } : m)) },
      `motions[${at.motion}].${field}`,
    );
  }

  /** Sửa chuyển động đang mở. */
  function editMotion(patch: Partial<StepMotion>, field: string) {
    if (open.motion !== null) editMotionAt({ step: open.step, motion: open.motion }, patch, field);
  }

  function focus(next: Open) {
    setOpen(next);
    setPick(null);
  }

  /** Về bản khác trong lịch sử; chỗ đang mở không còn thì mở chỗ gần nhất. */
  function travel(to: ActionDraft, next: History) {
    onEdit();
    setHistory(next);
    setDraft(to);
    setErrors({});
    lastEdit.current = { field: '', at: 0 };
    const at = Math.min(open.step, to.steps.length - 1);
    const motions = to.steps[at]?.motions?.length ?? 0;
    focus({ step: at, motion: open.motion !== null && open.motion < motions ? open.motion : null });
  }

  function replace(next: ActionDraft | null, savedAs: ActionDraft | null, keepPlace = false) {
    setDraft(next);
    setSaved(savedAs);
    setErrors({});
    if (!keepPlace) {
      setHistory(NO_HISTORY);
      setSession((n) => n + 1);
      focus({ step: 0, motion: null });
    }
  }

  return {
    draft,
    session,
    open,
    pick,
    errors,
    motion,
    dirty: draft !== null && JSON.stringify(draft) !== JSON.stringify(saved),
    canUndo: history.past.length > 0,
    canRedo: history.future.length > 0,
    undo() {
      const to = history.past.at(-1);
      if (draft && to) travel(to, { past: history.past.slice(0, -1), future: [draft, ...history.future] });
    },
    redo() {
      const [to, ...future] = history.future;
      if (draft && to) travel(to, { past: [...history.past, draft], future });
    },
    /** Mở hoạt động để soạn, hoặc nạp lại bản vừa lưu (giữ chỗ đang mở và lịch sử). */
    load: (next: ActionDraft, keepPlace = false) => replace(next, next, keepPlace),
    /** Hoạt động mới đã có sẵn nội dung (từ công cụ, mẫu): chưa lưu nên rời đi là hỏi. */
    start: (next: ActionDraft) => replace(next, null),
    close: () => replace(null, null),
    edit,
    editStep,
    editMotion,
    editMotionAt,
    focus,
    setPick,
    setErrors,
  };
}

export type ActionDraftState = ReturnType<typeof useActionDraft>;
