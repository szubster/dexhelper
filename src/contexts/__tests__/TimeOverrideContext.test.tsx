import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { cleanup, render } from 'vitest-browser-react';
import { TimeOverrideProvider, useTimeOverride } from '../TimeOverrideContext';

const TestComponent = () => {
  const { state, setOverrideTime, setOverrideDay, resetOverride } = useTimeOverride();
  return (
    <div>
      <span data-testid="is-overridden">{state.isOverridden.toString()}</span>
      <span data-testid="override-time">{state.overrideTime?.toISOString() ?? 'null'}</span>
      <span data-testid="override-day">{state.overrideDay ?? 'null'}</span>
      <span data-testid="effective-time">{state.effectiveTime.toISOString()}</span>
      <span data-testid="effective-day">{state.effectiveDay}</span>
      <button type="button" onClick={() => setOverrideTime(new Date('2023-01-01T12:00:00.000Z'))}>
        Override Time
      </button>
      <button type="button" onClick={() => setOverrideTime(null)}>
        Clear Time
      </button>
      <button type="button" onClick={() => setOverrideDay('Monday')}>
        Override Day
      </button>
      <button type="button" onClick={resetOverride}>
        Reset
      </button>
    </div>
  );
};

describe('TimeOverrideContext', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(async () => {
    vi.useRealTimers();
    await cleanup();
  });

  test('provides default ticking host system clock', async () => {
    const fakeDate = new Date('2023-01-01T10:00:00.000Z');
    vi.setSystemTime(fakeDate);

    await render(
      <TimeOverrideProvider>
        <TestComponent />
      </TimeOverrideProvider>,
    );

    await expect.element(page.getByTestId('is-overridden')).toHaveTextContent('false');
    await expect.element(page.getByTestId('override-time')).toHaveTextContent('null');
    await expect.element(page.getByTestId('override-day')).toHaveTextContent('null');
    await expect.element(page.getByTestId('effective-time')).toMatchTextContent(/^2023-01-01T10:00:\d{2}\.\d{3}Z$/);

    const initialTime = page.getByTestId('effective-time').element().textContent ?? '';
    vi.advanceTimersByTime(2000);
    await expect.element(page.getByTestId('effective-time')).not.toHaveTextContent(initialTime);
  });

  test('allows overriding time and freezes live ticker until reset', async () => {
    vi.setSystemTime(new Date('2023-01-01T10:00:00.000Z'));

    await render(
      <TimeOverrideProvider>
        <TestComponent />
      </TimeOverrideProvider>,
    );

    await userEvent.click(page.getByText('Override Time'));

    await expect.element(page.getByTestId('is-overridden')).toHaveTextContent('true');
    await expect.element(page.getByTestId('override-time')).toHaveTextContent('2023-01-01T12:00:00.000Z');
    await expect.element(page.getByTestId('effective-time')).toHaveTextContent('2023-01-01T12:00:00.000Z');
    await expect.element(page.getByTestId('override-day')).toHaveTextContent('null');

    vi.advanceTimersByTime(3000);
    await expect.element(page.getByTestId('effective-time')).toHaveTextContent('2023-01-01T12:00:00.000Z');
  });

  test('allows overriding day independently of time', async () => {
    vi.setSystemTime(new Date('2023-01-01T10:00:00.000Z'));

    await render(
      <TimeOverrideProvider>
        <TestComponent />
      </TimeOverrideProvider>,
    );

    await userEvent.click(page.getByText('Override Day'));

    await expect.element(page.getByTestId('is-overridden')).toHaveTextContent('true');
    await expect.element(page.getByTestId('override-time')).toHaveTextContent('null');
    await expect.element(page.getByTestId('override-day')).toHaveTextContent('Monday');
    await expect.element(page.getByTestId('effective-day')).toHaveTextContent('Monday');
  });

  test('allows resetting overrides back to host system time', async () => {
    vi.setSystemTime(new Date('2023-01-01T10:00:00.000Z'));

    await render(
      <TimeOverrideProvider>
        <TestComponent />
      </TimeOverrideProvider>,
    );

    await userEvent.click(page.getByText('Override Time'));
    await userEvent.click(page.getByText('Override Day'));
    await userEvent.click(page.getByText('Reset'));

    await expect.element(page.getByTestId('is-overridden')).toHaveTextContent('false');
    await expect.element(page.getByTestId('override-time')).toHaveTextContent('null');
    await expect.element(page.getByTestId('override-day')).toHaveTextContent('null');
    await expect.element(page.getByTestId('effective-time')).toMatchTextContent(/^2023-01-01T10:00:\d{2}\.\d{3}Z$/);
  });
});
