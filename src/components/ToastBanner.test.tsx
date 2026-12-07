import { render } from '@testing-library/react';
import axe from 'axe-core';
import { describe, expect, it, vi } from 'vitest';
import { ToastBanner } from './ToastBanner.tsx';

describe('ToastBanner', () => {
  it('renders success and info notifications accessibly and dismisses on click', async () => {
    const onDismiss = vi.fn();
    const { container, getByRole, getByText, rerender } = render(
      <ToastBanner
        toast={{ id: 't1', text: 'Profile saved', tone: 'success' }}
        onDismiss={onDismiss}
      />,
    );

    expect(getByText('Profile saved')).toBeInTheDocument();
    const results = await axe.run(container);
    expect(results.violations).toEqual([]);

    getByRole('button', { name: 'Dismiss notification' }).click();
    expect(onDismiss).toHaveBeenCalledTimes(1);

    rerender(
      <ToastBanner
        toast={{ id: 't2', text: 'Please sign in', tone: 'info' }}
        onDismiss={onDismiss}
      />,
    );
    expect(getByText('Please sign in')).toBeInTheDocument();

    rerender(<ToastBanner toast={null} onDismiss={onDismiss} />);
  });
});
