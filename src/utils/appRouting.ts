import type { AppRoute } from '../types/index.ts';

export const PROTECTED_ROUTES: ReadonlySet<AppRoute> = new Set([
  'dashboard',
  'recommendations',
  'project-details',
  'uniqueness',
  'enma',
  'profile',
  'team',
]);

export const ROUTE_TO_PATH: Record<AppRoute, string> = {
  landing: '/',
  auth: '/auth',
  dashboard: '/dashboard',
  recommendations: '/recommendations',
  'project-details': '/project-details',
  uniqueness: '/uniqueness',
  enma: '/enma',
  profile: '/profile',
  team: '/team',
};

export function parseRouteFromLocation(
  pathname: string = typeof window !== 'undefined' ? window.location.pathname : '/',
  search: string = typeof window !== 'undefined' ? window.location.search : '',
): {
  route: AppRoute;
  projectId: string | null;
} {
  const path = pathname.replace(/\/+$/, '') || '/';
  const params = new URLSearchParams(search);
  const projectId = params.get('id');

  const matched = (Object.entries(ROUTE_TO_PATH) as [AppRoute, string][]).find(
    ([, p]) => p === path,
  );
  return {
    route: matched ? matched[0] : 'landing',
    projectId,
  };
}

export function syncUrlToRoute(
  nextRoute: AppRoute,
  projectId?: string | null,
  replace = false,
): void {
  if (typeof window === 'undefined') return;
  const basePath = ROUTE_TO_PATH[nextRoute] ?? '/';
  const nextUrl =
    nextRoute === 'project-details' && projectId
      ? `${basePath}?id=${encodeURIComponent(projectId)}`
      : basePath;

  const current = `${window.location.pathname}${window.location.search}`;
  if (current === nextUrl) return;

  if (replace) {
    window.history.replaceState(null, '', nextUrl);
  } else {
    window.history.pushState(null, '', nextUrl);
  }
}
