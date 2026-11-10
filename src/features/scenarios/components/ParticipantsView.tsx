import { DENSITY_LABELS, PERSONNEL_LABELS, type ApronTraffic } from '../types';

/**
 * Thực thể tham gia của kịch bản (tàu bay ở stand, xe khác, nhân viên + tín hiệu) — nhóm phát triển đặt sẵn cùng
 * bản client, Portal chỉ hiển thị (BR-35). Không có API sửa.
 */
export function ParticipantsView({ traffic }: { traffic: ApronTraffic | null }) {
  if (!traffic) {
    return <p className="text-sm text-muted-foreground">Kịch bản không có thực thể tham gia.</p>;
  }
  return (
    <dl className="grid gap-3 text-sm sm:grid-cols-2">
      <div className="grid gap-0.5">
        <dt className="text-xs text-muted-foreground">Tuyến</dt>
        <dd className="font-mono">{traffic.routeCode}</dd>
      </div>
      <div className="grid gap-0.5">
        <dt className="text-xs text-muted-foreground">Mật độ xe khác</dt>
        <dd>{DENSITY_LABELS[traffic.vehicleDensity]}</dd>
      </div>
      <div className="grid gap-0.5">
        <dt className="text-xs text-muted-foreground">Stand</dt>
        <dd>
          {traffic.stands.length === 0 ? (
            '—'
          ) : (
            <ul className="grid gap-0.5">
              {traffic.stands.map((s) => (
                <li key={s.standCode}>
                  <span className="font-mono">{s.standCode}</span>:{' '}
                  {s.aircraft === 'EMPTY' ? 'trống' : s.aircraft}
                </li>
              ))}
            </ul>
          )}
        </dd>
      </div>
      <div className="grid gap-0.5">
        <dt className="text-xs text-muted-foreground">Nhân viên</dt>
        <dd>
          {traffic.personnel.length === 0 ? (
            '—'
          ) : (
            <ul className="grid gap-0.5">
              {traffic.personnel.map((p) => (
                <li key={`${p.role}-${p.positionCode}`}>
                  {PERSONNEL_LABELS[p.role]} tại <span className="font-mono">{p.positionCode}</span>
                  {p.actsAtStep ? ` · ra tín hiệu ở bước ${p.actsAtStep}` : ''}
                </li>
              ))}
            </ul>
          )}
        </dd>
      </div>
    </dl>
  );
}
