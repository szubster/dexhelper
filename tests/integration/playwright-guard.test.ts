import { spawnSync } from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const REPO_ROOT = path.resolve(import.meta.dirname, '../..');
const VITEST_BIN = path.join(REPO_ROOT, 'node_modules/.bin/vitest');

function runVitest(args: string[], envOverrides: Record<string, string | undefined>) {
  const env: NodeJS.ProcessEnv = { ...process.env };
  delete env['CI'];
  delete env['GITHUB_ACTIONS'];
  delete env['NODE_V8_COVERAGE'];
  for (const [key, value] of Object.entries(envOverrides)) {
    if (value === undefined) {
      delete env[key];
    } else {
      env[key] = value;
    }
  }

  return spawnSync(VITEST_BIN, args, {
    cwd: REPO_ROOT,
    env,
    encoding: 'utf8',
    timeout: 20000,
  });
}

describe('Vitest Playwright browser guard integration', () => {
  const missingBrowsersDir = path.join(os.tmpdir(), `dexhelper-missing-pw-${process.pid}`);

  it('warns and skips the browser project locally when Playwright Chromium is missing', () => {
    const result = runVitest(['run', '--reporter=default', 'scripts/check-playwright-browsers.test.ts'], {
      PLAYWRIGHT_BROWSERS_PATH: missingBrowsersDir,
    });

    const combinedOutput = `${result.stdout}\n${result.stderr}`;
    expect(result.status).toBe(0);
    expect(combinedOutput).toContain('Playwright Chromium is not installed — skipping "browser" project');
    expect(combinedOutput).not.toContain("Executable doesn't exist");
  });

  it('keeps the browser project registered in CI or when --project browser is explicitly requested', () => {
    const ciResult = runVitest(['list', '--filesOnly', 'src/components/pokemon/__tests__/PokemonSprite.test.tsx'], {
      CI: 'true',
      PLAYWRIGHT_BROWSERS_PATH: missingBrowsersDir,
    });
    expect(ciResult.status).toBe(0);
    expect(ciResult.stdout).toContain('[browser (chromium)] src/components/pokemon/__tests__/PokemonSprite.test.tsx');

    const explicitResult = runVitest(
      ['list', '--filesOnly', '--project', 'browser', 'src/components/pokemon/__tests__/PokemonSprite.test.tsx'],
      { PLAYWRIGHT_BROWSERS_PATH: missingBrowsersDir },
    );
    expect(explicitResult.status).toBe(0);
    expect(explicitResult.stdout).toContain(
      '[browser (chromium)] src/components/pokemon/__tests__/PokemonSprite.test.tsx',
    );
  });
});
