import fs from 'node:fs';
import { chromium } from 'playwright';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { arePlaywrightBrowsersInstalled, shouldIncludeBrowserProject } from './check-playwright-browsers';

vi.mock('node:fs', () => ({
  default: {
    existsSync: vi.fn<(path: fs.PathLike) => boolean>(),
  },
}));

vi.mock('playwright', () => ({
  chromium: {
    executablePath: vi.fn<() => string>(),
  },
}));

describe('arePlaywrightBrowsersInstalled', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should return true if the executable path exists', () => {
    // eslint-disable-next-line @typescript-eslint/unbound-method
    const mockExecutablePath = vi.mocked(chromium.executablePath);
    mockExecutablePath.mockReturnValue('/path/to/chromium');

    // eslint-disable-next-line @typescript-eslint/unbound-method
    const mockExistsSync = vi.mocked(fs.existsSync);
    mockExistsSync.mockReturnValue(true);

    const result = arePlaywrightBrowsersInstalled();

    expect(result).toBe(true);
    expect(mockExecutablePath).toHaveBeenCalledOnce();
    expect(mockExistsSync).toHaveBeenCalledWith('/path/to/chromium');
  });

  it('should return false if the executable path does not exist', () => {
    // eslint-disable-next-line @typescript-eslint/unbound-method
    const mockExecutablePath = vi.mocked(chromium.executablePath);
    mockExecutablePath.mockReturnValue('/path/to/chromium');

    // eslint-disable-next-line @typescript-eslint/unbound-method
    const mockExistsSync = vi.mocked(fs.existsSync);
    mockExistsSync.mockReturnValue(false);

    const result = arePlaywrightBrowsersInstalled();

    expect(result).toBe(false);
    expect(mockExecutablePath).toHaveBeenCalledOnce();
    expect(mockExistsSync).toHaveBeenCalledWith('/path/to/chromium');
  });

  it('should return false if executablePath throws an error', () => {
    // eslint-disable-next-line @typescript-eslint/unbound-method
    const mockExecutablePath = vi.mocked(chromium.executablePath);
    mockExecutablePath.mockImplementation(() => {
      throw new Error('Executable not found');
    });

    // eslint-disable-next-line @typescript-eslint/unbound-method
    const mockExistsSync = vi.mocked(fs.existsSync);

    const result = arePlaywrightBrowsersInstalled();

    expect(result).toBe(false);
    expect(mockExecutablePath).toHaveBeenCalledOnce();
    expect(mockExistsSync).not.toHaveBeenCalled();
  });
});

describe('shouldIncludeBrowserProject', () => {
  it('returns true without warning when Chromium is installed locally', () => {
    const warn = vi.fn<(message: string) => void>();

    expect(
      shouldIncludeBrowserProject({
        argv: ['node', 'vitest', 'run'],
        env: {},
        isInstalled: () => true,
        warn,
      }),
    ).toBe(true);
    expect(warn).not.toHaveBeenCalled();
  });

  it('skips browser project and warns locally when Chromium is missing during pnpm test', () => {
    const warn = vi.fn<(message: string) => void>();

    expect(
      shouldIncludeBrowserProject({
        argv: ['node', 'vitest', 'run'],
        env: {},
        isInstalled: () => false,
        warn,
      }),
    ).toBe(false);
    expect(warn).toHaveBeenCalledOnce();
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('pnpm exec playwright install chromium'));
  });

  it('keeps browser project enabled in CI so missing browsers fail fast', () => {
    const warn = vi.fn<(message: string) => void>();
    const isInstalled = vi.fn<() => boolean>(() => false);

    expect(
      shouldIncludeBrowserProject({
        argv: ['node', 'vitest', 'run'],
        env: { CI: 'true' },
        isInstalled,
        warn,
      }),
    ).toBe(true);
    expect(isInstalled).not.toHaveBeenCalled();
    expect(warn).not.toHaveBeenCalled();
  });

  it('treats CI=false and CI=0 as local runs', () => {
    const warn = vi.fn<(message: string) => void>();

    expect(
      shouldIncludeBrowserProject({
        argv: ['node', 'vitest', 'run'],
        env: { CI: 'false' },
        isInstalled: () => false,
        warn,
      }),
    ).toBe(false);
    expect(
      shouldIncludeBrowserProject({
        argv: ['node', 'vitest', 'run'],
        env: { CI: '0' },
        isInstalled: () => false,
        warn,
      }),
    ).toBe(false);
    expect(warn).toHaveBeenCalledTimes(2);
  });

  it('keeps browser project enabled when --project browser is explicitly requested', () => {
    const warn = vi.fn<(message: string) => void>();

    expect(
      shouldIncludeBrowserProject({
        argv: ['node', 'vitest', '--project', 'browser'],
        env: {},
        isInstalled: () => false,
        warn,
      }),
    ).toBe(true);
    expect(
      shouldIncludeBrowserProject({
        argv: ['node', 'vitest', '--project=browser'],
        env: {},
        isInstalled: () => false,
        warn,
      }),
    ).toBe(true);
    expect(warn).not.toHaveBeenCalled();
  });

  it('silently skips browser project when --project node is explicitly requested and Chromium is missing', () => {
    const warn = vi.fn<(message: string) => void>();

    expect(
      shouldIncludeBrowserProject({
        argv: ['node', 'vitest', 'run', '--project', 'node'],
        env: {},
        isInstalled: () => false,
        warn,
      }),
    ).toBe(false);
    expect(warn).not.toHaveBeenCalled();
  });
});
