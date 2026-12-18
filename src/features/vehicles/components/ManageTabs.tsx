import { Info, Puzzle } from 'lucide-react';
import { Link } from 'react-router';

import { cn } from '@/shared/utils/cn';

import { nounOf, type VehicleDetail } from '../types';
import { managePath, type ManageTab } from '../utils/managePath';

/**
 * Hai phần của màn Quản lý (Duy 18/12): thông tin xe / thiết bị và bộ phận (cây · model · thuộc tính). Ngoài W-04 chỉ xem kết quả, mọi sửa
 * đổi ở đây.
 */
export function ManageTabs({ vehicle, tab }: { vehicle: VehicleDetail; tab: ManageTab }) {
  const items: { id: ManageTab; label: string; icon: typeof Info }[] = [
    { id: 'info', label: `Thông tin ${nounOf(vehicle).toLowerCase()}`, icon: Info },
    { id: 'parts', label: 'Bộ phận', icon: Puzzle },
  ];
  return (
    <nav aria-label="Phần quản lý" className="flex shrink-0 gap-0.5 rounded-full bg-muted/60 p-0.5">
      {items.map(({ id, label, icon: Icon }) => (
        <Link
          key={id}
          to={managePath(vehicle.id, id)}
          replace
          aria-current={id === tab ? 'page' : undefined}
          className={cn(
            'flex h-8 items-center gap-1.5 rounded-full px-3 text-xs font-semibold outline-none focus-visible:ring-2 focus-visible:ring-ring',
            id === tab ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-muted',
          )}
        >
          <Icon className="size-3.5" aria-hidden /> {label}
        </Link>
      ))}
    </nav>
  );
}
