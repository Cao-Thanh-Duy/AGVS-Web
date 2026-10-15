// Cửa ngõ cho type sinh từ OpenAPI. KHÔNG sửa tay src/types/generated/* — chạy `npm run gen:api`.
import type { components } from './generated/api';

export type Schema<K extends keyof components['schemas']> = components['schemas'][K];
