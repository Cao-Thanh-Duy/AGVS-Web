import { ROUTES } from '@/shared/constants/routes';

export type ManageTab = 'info' | 'parts';

/** Đường dẫn màn Quản lý của một xe / thiết bị (Duy 18/12). */
export const managePath = (vehicleId: string, tab: ManageTab = 'parts') =>
  `${ROUTES.vehicles}/${vehicleId}${tab === 'info' ? '?tab=info' : ''}`;
