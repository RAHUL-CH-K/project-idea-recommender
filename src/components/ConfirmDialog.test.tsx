import { render, waitFor } from '@testing-library/react';
import axe from 'axe-core';
import { describe, expect, it, vi } from 'vitest';
import { ConfirmDialog } from './ConfirmDialog.tsx';

describe('ConfirmDialog', () => {
  it('has no axe accessibility violations, traps Tab focus, and handles Escape/Confirm', async () => {
    const onConfirm = vi.fn();
    const onCancel = vi.fn();

    const { container, getByRole, rerender } = render(
      <ConfirmDialog
        open={true}
        title="Leave Team"
        description="Are you sure you want to leave this project team?"
        onConfirm={onConfirm}
        onCancel={onCancel}
      />,
    );

    const cancelBtn = getByRole('button', { name: 'Cancel' });
    const confirmBtn = getByRole('button', { name: 'Confirm' });
    expect(getByRole('dialog')).toBeInTheDocument();
    expect(cancelBtn).toHaveFocus();

    const results = await axe.run(container);
    expect(results.violations).toEqual([]);

    // Shift+Tab from first button wraps to last button
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', shiftKey: true }));
    expect(confirmBtn).toHaveFocus();

    // Tab from last button wraps to first button
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', shiftKey: false }));
    expect(cancelBtn).toHaveFocus();

    confirmBtn.click();
    expect(onConfirm).toHaveBeenCalledTimes(1);

    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    expect(onCancel).toHaveBeenCalledTimes(1);

    rerender(
      <ConfirmDialog
        open={true}
        title="Leave Team"
        description="Busy state"
        isBusy={true}
        onConfirm={onConfirm}
        onCancel={onCancel}
      />,
    );
    expect(getByRole('button', { name: 'Processing...' })).toBeDisabled();

    rerender(
      <ConfirmDialog
        open={false}
        title="Leave Team"
        description="Closed"
        onConfirm={onConfirm}
        onCancel={onCancel}
      />,
    );
    await waitFor(() => {
      expect(container.firstChild).toBeNull();
    });
  });
});
