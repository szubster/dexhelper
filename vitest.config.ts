import { playwright } from '@vitest/browser-playwright';
import { defineConfig, mergeConfig } from 'vitest/config';
import { shouldIncludeBrowserProject } from './scripts/check-playwright-browsers.ts';
import viteConfigFn from './vite.config.ts';

export default defineConfig(async (configEnv) => {
  const baseConfig =
    typeof viteConfigFn === 'function'
      ? viteConfigFn({ ...configEnv, command: 'serve', mode: 'test' })
      : viteConfigFn;
  const includeBrowserProject = shouldIncludeBrowserProject();

  return mergeConfig(baseConfig, {
    test: {
      testTimeout: 30000,
      coverage: {
        provider: 'v8',
        include: ['src/**/*.ts', 'src/**/*.tsx'],
        exclude: [
          'src/components/TacticalKitchenSink.tsx',
          'src/routes/index.tsx',
          '**/*.json',
          '**/*.test.ts',
          '**/*.test.tsx',
          'src/hooks/useFileSyncController.ts',
          'src/db/SaveDB.ts',
          'src/components/AppHeader.tsx',
          'src/components/header/OfflineControls.tsx',
          'src/components/header/SystemControls.tsx',
          'src/components/header/TelemetryMatrix.tsx',
          'src/components/dashboard/battle-frontier/BattleFrontierDashboard.tsx',
        ],
      },
      reporters: process.env['GITHUB_ACTIONS']
        ? ['github-actions', 'default', ['junit', { outputFile: './test-report.junit.xml' }]]
        : ['default', ['junit', { outputFile: './test-report.junit.xml' }]],
      // Vitest 4 uses 'projects' instead of 'workspace'
      projects: [
        {
          extends: true,
          test: {
            name: 'node',
            include: [
              'src/**/*.test.ts',
              'src/**/*.test.tsx',
              'scripts/**/*.test.ts',
              'functions/**/*.test.ts',
              'tests/integration/**/*.test.ts',
            ],
            exclude: [
              '**/node_modules/**',
              'src/components/**/*.test.tsx',
              'packages/ui/src/**/*.test.tsx',
              'src/hooks/**/*.test.tsx',
              'src/contexts/**/*.test.tsx',
              'tests/e2e/**/*',
              'src/features/**/*.test.tsx',
              'src/routes/__tests__/**/*.test.tsx',
            ],
            setupFiles: ['./src/node-setup.ts'],
            environment: 'node',
            globals: true,
          },
        },
        ...(includeBrowserProject
          ? [
              {
                extends: true,
                test: {
                  name: 'browser',
                  include: [
                    'src/components/**/*.test.tsx',
                    'packages/ui/src/**/*.test.tsx',
                    'src/hooks/**/*.test.tsx',
                    'src/contexts/**/*.test.tsx',
                    'src/routes/__tests__/**/*.test.tsx',
                    'src/features/**/*.test.tsx',
                  ],
                  exclude: ['tests/e2e/**/*'],
                  browser: {
                    locators: { exact: false },
                    enabled: true,
                    provider: playwright(),
                    instances: [
                      {
                        browser: 'chromium',
                        viewport: { width: 640, height: 800 },
                      },
                    ],
                    headless: true,
                  },
                  globals: true,
                },
              },
            ]
          : []),
      ],
    },
  });
});
