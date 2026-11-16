import type { Schema } from '@/types/api';

export type ClientRelease = Schema<'ClientRelease'>;
export type ClientReleasePage = Schema<'ClientReleasePage'>;
export type ReleaseApp = Schema<'ReleaseApp'>;
export type ReleaseStatus = ClientRelease['status'];

export const APP_LABELS: Record<ReleaseApp, string> = {
  SIMULATOR: 'Simulation Client',
  LAUNCHER: 'Launcher',
};

export const STATUS_LABELS: Record<ReleaseStatus, string> = {
  PUBLISHED: 'Đang phát hành',
  SUPERSEDED: 'Đã thay bằng bản mới',
  WITHDRAWN: 'Đã thu hồi',
};

/** X.Y.Z như Backend kiểm tra (SemVer rút gọn). */
export const VERSION_PATTERN = /^\d+\.\d+\.\d+$/;

export interface UploadReleaseInput {
  app: ReleaseApp;
  version: string;
  package: File;
  /** Nội dung file .sig (Launcher, BR-45). */
  signature?: string;
  mandatory: boolean;
  releaseNotes?: string;
}
