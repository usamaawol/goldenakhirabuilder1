import { afterEach, describe, expect, it, vi } from 'vitest';
import { render, waitFor } from '@testing-library/react';
import { AzanProvider } from '@/contexts/AzanContext';
import { azanController } from '@/lib/azanController';

vi.mock('@/contexts/langContext', () => ({
  useLang: () => ({ lang: 'en' }),
}));

vi.mock('@/lib/androidBridge', () => ({
  isAndroidTwaEnvironment: () => true,
}));

describe('AzanProvider in Android TWA', () => {
  afterEach(() => {
    azanController.destroy();
    vi.restoreAllMocks();
  });

  it('leaves automatic prayer scheduling to the native alarm receiver', async () => {
    const configure = vi.spyOn(azanController, 'configure');
    render(
      <AzanProvider>
        <div />
      </AzanProvider>,
    );

    await waitFor(() => {
      expect(configure).toHaveBeenCalledWith(
        expect.objectContaining({ autoSchedule: false }),
      );
    });
  });
});
