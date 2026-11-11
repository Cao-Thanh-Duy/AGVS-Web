// Public API của feature auth — nơi khác chỉ import từ đây
export { AuthProvider } from './components/AuthProvider';
export { RequireAuth } from './components/RequireAuth';
export { FullPageSpinner } from './components/FullPageSpinner';
export { NoAccess } from './components/NoAccess';
export { ProfileDialog } from './components/ProfileDialog';
export { useAuth, useCurrentUser } from './hooks/useAuth';
export { LoginPage } from './pages/LoginPage';
export { PORTAL_ROLES, ROLE_LABELS } from './types';
export type { UserProfile, UserRole } from './types';
