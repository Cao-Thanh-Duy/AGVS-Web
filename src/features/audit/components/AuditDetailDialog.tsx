import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { ROLE_LABELS } from '@/features/auth';
import { formatDateTime } from '@/shared/utils/format';

import { actionLabel, TARGET_LABELS, type AuditLogEntry } from '../types';
import { detailRows, targetName, type DetailRow, type UserNameLookup } from '../utils/auditDetail';

interface Props {
  entry: AuditLogEntry | null;
  userName: UserNameLookup;
  onClose: () => void;
}

/** Chi tiết một bản ghi nhật ký (W-14): ai, lúc nào, đối tượng nào và dữ liệu đã ghi, đọc được như câu chữ. */
export function AuditDetailDialog({ entry, userName, onClose }: Props) {
  return (
    <Dialog open={entry !== null} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-lg">
        {entry ? <Body entry={entry} userName={userName} /> : null}
      </DialogContent>
    </Dialog>
  );
}

function Body({ entry, userName }: { entry: AuditLogEntry; userName: UserNameLookup }) {
  const target = TARGET_LABELS[entry.targetType] ?? entry.targetType;
  const name = targetName(entry, userName);
  const rows: DetailRow[] = [
    { label: 'Thời điểm', values: [formatDateTime(entry.at)] },
    {
      label: 'Người thực hiện',
      values: [`${entry.username || 'Hệ thống'}${entry.role ? ` (${ROLE_LABELS[entry.role]})` : ''}`],
    },
    { label: 'Đối tượng', values: [name ? `${target} ${name}` : target] },
    ...detailRows(entry, userName),
  ];

  return (
    <>
      <DialogHeader>
        <DialogTitle className="pr-6">{actionLabel(entry.action)}</DialogTitle>
        <DialogDescription>Thông tin hệ thống đã ghi lại cho thao tác này.</DialogDescription>
      </DialogHeader>
      <dl className="grid max-h-[60vh] gap-3 overflow-y-auto rounded-2xl bg-muted/40 px-4 py-3 text-sm">
        {rows.map((row) => (
          <div key={row.label} className="grid gap-x-4 gap-y-0.5 sm:grid-cols-[11rem_minmax(0,1fr)]">
            <dt className="text-muted-foreground">{row.label}</dt>
            <dd className="m-0 min-w-0 font-medium break-words">
              {row.values.length > 1 ? (
                <ul className="m-0 grid list-none gap-0.5 p-0">
                  {row.values.map((v) => (
                    <li key={v}>{v}</li>
                  ))}
                </ul>
              ) : (
                row.values[0]
              )}
            </dd>
          </div>
        ))}
      </dl>
    </>
  );
}
