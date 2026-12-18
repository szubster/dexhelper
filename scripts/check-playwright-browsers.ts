import fs from 'node:fs';
import { chromium } from 'playwright';

const MISSING_BROWSER_INSTALL_CMD = 'pnpm exec playwright install chromium';

/**
 * Checks if the Playwright Chromium binary is installed locally.
 * Returns true if it is available, false otherwise.
 * We only check chromium to avoid failing if only chromium is used.
 */
export function arePlaywrightBrowsersInstalled(): boolean {
  try {
    const executablePath = chromium.executablePath();
    return fs.existsSync(executablePath);
  } catch {
    return false;
  }
}

function getRequestedVitestProjects(argv: readonly string[]): string[] {
  const projects: string[] = [];
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (!arg) continue;
    if (arg === '--project') {
      const next = argv[i + 1];
      if (next && !next.startsWith('-')) {
        projects.push(next);
        i++;
      }
    } else if (arg.startsWith('--project=')) {
      const value = arg.slice('--project='.length);
      if (value) projects.push(value);
    }
  }
  return projects;
}

interface BrowserProjectGuardOptions {
  argv?: readonly string[];
  env?: NodeJS.ProcessEnv;
  isInstalled?: () => boolean;
  warn?: (message: string) => void;
}

/**
 * Determines whether Vitest should register the Playwright-backed `browser` project.
 * - In CI or when `--project browser` is explicitly requested, always returns `true`
 *   so missing binaries fail fast instead of silently skipping component tests.
 * - Locally when Chromium is missing, skips `browser` and logs an actionable warning
 *   (unless a non-browser project such as `--project node` was explicitly selected).
 */
export function shouldIncludeBrowserProject({
  argv = process.argv,
  env = process.env,
  isInstalled = arePlaywrightBrowsersInstalled,
  warn = console.warn,
}: BrowserProjectGuardOptions = {}): boolean {
  const ci = env['CI'];
  const isCI = Boolean(ci && ci !== 'false' && ci !== '0');
  const requestedProjects = getRequestedVitestProjects(argv);
  const explicitlyTargetsBrowser = requestedProjects.some(
    (project) => project === 'browser' || (project.startsWith('!') && project !== '!browser'),
  );

  if (isCI || explicitlyTargetsBrowser) {
    return true;
  }

  if (isInstalled()) {
    return true;
  }

  if (requestedProjects.length === 0) {
    warn(
      `[vitest] Playwright Chromium is not installed — skipping "browser" project. Run \`${MISSING_BROWSER_INSTALL_CMD}\` to enable component tests.`,
    );
  }

  return false;
}

// Support running directly as a CLI script
const entryArg = process.argv[1];
if (entryArg && (import.meta.url.endsWith(entryArg) || entryArg.endsWith('check-playwright-browsers.ts'))) {
  const installed = arePlaywrightBrowsersInstalled();
  if (installed) {
    console.log('Playwright Chromium is installed.');
    process.exit(0);
  } else {
    console.error(`Playwright Chromium is missing. Please run \`${MISSING_BROWSER_INSTALL_CMD}\`.`);
    process.exit(1);
  }
}
