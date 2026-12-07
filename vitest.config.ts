import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test/setup.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json-summary'],
      include: [
        'src/services/matchingEngine.ts',
        'src/services/uniquenessEngine.ts',
        'src/services/researchPaperMatcher.ts',
        'src/utils/appRouting.ts',
        'src/server/apiRouter.ts',
        'src/components/ConfirmDialog.tsx',
        'src/components/ToastBanner.tsx',
      ],
      thresholds: {
        lines: 70,
        functions: 70,
        branches: 60,
        statements: 70,
      },
    },
  },
});
