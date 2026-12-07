import { describe, expect, it, vi } from 'vitest';
import {
  PROTECTED_ROUTES,
  parseRouteFromLocation,
  syncUrlToRoute,
} from './appRouting.ts';

describe('appRouting', () => {
  it('parses known routes and project-details query params', () => {
    expect(parseRouteFromLocation('/', '')).toEqual({ route: 'landing', projectId: null });
    expect(parseRouteFromLocation('/dashboard/', '')).toEqual({
      route: 'dashboard',
      projectId: null,
    });
    expect(parseRouteFromLocation('/project-details', '?id=42')).toEqual({
      route: 'project-details',
      projectId: '42',
    });
  });

  it('falls back to landing for unknown routes', () => {
    expect(parseRouteFromLocation('/nonexistent-page', '')).toEqual({
      route: 'landing',
      projectId: null,
    });
  });

  it('marks workspace routes as protected', () => {
    expect(PROTECTED_ROUTES.has('dashboard')).toBe(true);
    expect(PROTECTED_ROUTES.has('landing')).toBe(false);
    expect(PROTECTED_ROUTES.has('auth')).toBe(false);
  });

  it('syncs history URLs with pushState and replaceState', () => {
    const pushSpy = vi.spyOn(window.history, 'pushState');
    const replaceSpy = vi.spyOn(window.history, 'replaceState');

    syncUrlToRoute('project-details', 'proj-9', false);
    expect(pushSpy).toHaveBeenCalledWith(null, '', '/project-details?id=proj-9');

    syncUrlToRoute('dashboard', null, true);
    expect(replaceSpy).toHaveBeenCalledWith(null, '', '/dashboard');
  });
});
