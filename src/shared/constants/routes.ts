// Mọi đường dẫn của app. Không viết chuỗi route rải rác trong component.
export const ROUTES = {
  home: '/',
  login: '/login',
  portal: '/portal',
  profile: '/portal/profile',
  users: '/portal/users',
  releases: '/portal/releases',
  auditLogs: '/portal/audit-logs',
  vehicles: '/portal/vehicles',
  scenarios: '/portal/scenarios',
  simulationSettings: '/portal/simulation-settings',
  exercises: '/portal/exercises',
  reviews: '/portal/reviews',
  classes: '/portal/classes',
  results: '/portal/results',
} as const;
