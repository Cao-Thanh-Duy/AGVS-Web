import { useState } from 'react';

import type { ActionStep, StepMotion } from '../types';
import type { ActionDraft } from '../utils/actionDraft';

/** Bấm trên model để làm gì cho chuyển động đang mở. */
export type PickMode = 'pieces' | 'pivot';

interface Open {
  step: number;
  motion: number | null;
}

/** Hoạt động đang soạn. Nằm ở trang vì khung 3D và bảng bên phải cùng đọc, cùng sửa. */
export function useActionDraft(onEdit: () => void) {
  const [draft, setDraft] = useState<ActionDraft | null>(null);
  const [saved, setSaved] = useState<ActionDraft | null>(null);
  const [open, setOpen] = useState<Open>({ step: 0, motion: null });
  const [pick, setPick] = useState<PickMode | null>(null);
  /** Lỗi máy chủ trả theo đường dẫn ô, dạng "steps[0].motions[1].params.axis". */
  const [errors, setErrors] = useState<Record<string, string>>({});

  const step = draft?.steps[open.step];
  const motion = open.motion === null ? undefined : step?.motions?.[open.motion];

  function edit(patch: Partial<ActionDraft>, field?: string) {
    onEdit();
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

  /** Sửa chuyển động đang mở. */
  function editMotion(patch: Partial<StepMotion>, field: string) {
    if (!step || open.motion === null) return;
    const index = open.motion;
    editStep(
      open.step,
      { motions: (step.motions ?? []).map((m, i) => (i === index ? { ...m, ...patch } : m)) },
      `motions[${index}].${field}`,
    );
  }

  function focus(next: Open) {
    setOpen(next);
    setPick(null);
  }

  return {
    draft,
    open,
    pick,
    errors,
    motion,
    dirty: draft !== null && JSON.stringify(draft) !== JSON.stringify(saved),
    /** Mở hoạt động để soạn, hoặc nạp lại bản vừa lưu (giữ chỗ đang mở). */
    load(next: ActionDraft, keepPlace = false) {
      setDraft(next);
      setSaved(next);
      setErrors({});
      if (!keepPlace) focus({ step: 0, motion: null });
    },
    close() {
      setDraft(null);
      setSaved(null);
      setErrors({});
      focus({ step: 0, motion: null });
    },
    edit,
    editStep,
    editMotion,
    focus,
    setPick,
    setErrors,
  };
}

export type ActionDraftState = ReturnType<typeof useActionDraft>;
