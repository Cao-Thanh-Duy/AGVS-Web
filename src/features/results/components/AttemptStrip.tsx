import { MessageSquareText, Trophy } from 'lucide-react';
import { Link } from 'react-router';

import { ROUTES } from '@/shared/constants/routes';
import { cn } from '@/shared/utils/cn';
import { formatDateTime } from '@/shared/utils/format';

import { OUTCOME_LABELS, type SessionAttempt } from '../types';

/**
 * W-13 "Các lượt làm" (Duy 27/11): học viên làm một bài nhiều lần, mỗi lượt một viên — lượt thứ mấy, điểm, kết quả; viên tính điểm
 * (điểm cao nhất, BR-27) có cúp, lượt có nhận xét có biểu tượng bóng thoại. Bấm viên để xem lượt đó; nhận xét gắn từng lượt.
 */
export function AttemptStrip({ attempts, currentId }: { attempts: SessionAttempt[]; currentId: string }) {
  if (attempts.length < 2) return null;
  return (
    <section aria-labelledby="attempts-h" className="mb-6 grid gap-2">
      <div className="flex items-baseline justify-between gap-2">
        <h2 id="attempts-h" className="text-lg font-semibold">
          Các lượt làm
        </h2>
        <span className="text-xs text-muted-foreground">
          {attempts.length} lượt · kết quả tính theo lượt điểm cao nhất
        </span>
      </div>
      <ol className="flex gap-2 overflow-x-auto pb-1">
        {attempts.map((a) => {
          const current = a.sessionId === currentId;
          return (
            <li key={a.sessionId} className="flex-none">
              <Link
                to={`${ROUTES.results}/sessions/${a.sessionId}`}
                aria-current={current ? 'page' : undefined}
                className={cn(
                  'grid min-w-40 gap-0.5 rounded-2xl border px-4 py-2.5 text-sm transition-colors',
                  current
                    ? 'border-primary bg-primary text-primary-foreground'
                    : 'border-border bg-card hover:bg-muted',
                )}
              >
                <span className="flex items-center gap-1.5 font-medium">
                  Lượt {a.number}
                  {/* UI issue #02: lượt bị ngắt không gắn cúp dù là lượt tính điểm */}
                  {a.isBest && a.outcome !== 'ABORTED' ? (
                    <Trophy className="size-3.5 text-brand" aria-label="Lượt tính điểm" />
                  ) : null}
                  {a.hasComment ? <MessageSquareText className="size-3.5" aria-label="Có nhận xét" /> : null}
                  {a.isLatest ? (
                    <span className={cn('text-xs', current ? 'opacity-80' : 'text-muted-foreground')}>
                      · mới nhất
                    </span>
                  ) : null}
                </span>
                <span className="font-mono text-base font-semibold">{a.score ?? '—'}</span>
                <span className={cn('text-xs', current ? 'opacity-80' : 'text-muted-foreground')}>
                  {OUTCOME_LABELS[a.outcome]}
                  {a.late ? ' · trễ' : ''} · {formatDateTime(a.startedAt)}
                </span>
              </Link>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
