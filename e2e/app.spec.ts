import { expect, test } from '@playwright/test';

test.describe('Project Idea Recommender critical journeys', () => {
  test('renders landing page without console errors', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    await page.goto('/');
    await expect(
      page.getByRole('heading', { name: /Find the project that moves you forward/i }),
    ).toBeVisible();
    await expect(page.getByRole('button', { name: 'Find My Project' }).first()).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('navigates to Auth page, validates login form, and supports password reset', async ({
    page,
  }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Sign In' }).first().click();

    await expect(
      page.getByRole('heading', { name: /Welcome back|Create your student workspace/i }),
    ).toBeVisible();

    await page.getByRole('tab', { name: 'Sign In' }).click();
    await page.getByRole('button', { name: 'Sign In to Workspace' }).click();

    await expect(
      page.getByText(/Please enter a valid student email address/i),
    ).toBeVisible();

    await page.getByRole('button', { name: 'Forgot password?' }).click();
    await expect(
      page.getByRole('heading', { name: /Reset your password/i }),
    ).toBeVisible();
  });

  test('redirects unauthenticated protected route /dashboard to auth view', async ({
    page,
  }) => {
    await page.goto('/dashboard');
    await expect(
      page.getByRole('heading', { name: /Welcome back|Create your student workspace/i }),
    ).toBeVisible();
  });

  test('renders cleanly on mobile viewport (390x844) with reduced motion', async ({
    browser,
  }) => {
    const context = await browser.newContext({
      viewport: { width: 390, height: 844 },
      reducedMotion: 'reduce',
    });
    const page = await context.newPage();
    await page.goto('/');
    await expect(
      page.getByRole('heading', { name: /Find the project that moves you forward/i }),
    ).toBeVisible();
    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1,
    );
    expect(hasOverflow).toBe(false);
    await context.close();
  });
});
