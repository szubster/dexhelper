import { afterEach, describe, expect, test } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { cleanup, render } from 'vitest-browser-react';
import { TimeOverrideProvider } from '../../../contexts/TimeOverrideContext';
import { TimeOverrideControls } from '../TimeOverrideControls';

describe('TimeOverrideControls', () => {
  afterEach(async () => {
    await cleanup();
  });

  test('renders controls and allows overriding time, day, and resetting', async () => {
    await render(
      <TimeOverrideProvider>
        <TimeOverrideControls />
      </TimeOverrideProvider>,
    );

    await expect.element(page.getByText('RTC / Time Override')).toBeInTheDocument();
    await expect.element(page.getByText('[HOST]')).toBeInTheDocument();

    const input = page.getByTestId('rtc-time-input');
    const applyButton = page.getByRole('button', { name: 'Apply Time' });
    const resetButton = page.getByRole('button', { name: 'Reset All' });

    await expect.element(applyButton).toBeDisabled();
    await expect.element(resetButton).toBeDisabled();

    await userEvent.fill(input, '14:30');
    await expect.element(applyButton).not.toBeDisabled();

    await userEvent.click(applyButton);
    await expect.element(page.getByText('(OVERRIDDEN)')).toBeInTheDocument();
    await expect.element(resetButton).not.toBeDisabled();

    const select = page.getByTestId('rtc-day-input');
    await userEvent.selectOptions(select, 'Monday');
    await expect.element(page.getByTestId('rtc-active-clock')).toHaveTextContent('Monday 14:30:00');

    await userEvent.click(resetButton);
    await expect.element(page.getByText('(OVERRIDDEN)')).not.toBeInTheDocument();
    await expect.element(page.getByText('[HOST]')).toBeInTheDocument();
    await expect.element(resetButton).toBeDisabled();
  });

  test('clears day override when selecting auto host day', async () => {
    await render(
      <TimeOverrideProvider>
        <TimeOverrideControls />
      </TimeOverrideProvider>,
    );

    const select = page.getByTestId('rtc-day-input');
    await userEvent.selectOptions(select, 'Wednesday');
    await expect.element(page.getByText('(OVERRIDDEN)')).toBeInTheDocument();

    await userEvent.selectOptions(select, '');
    await expect.element(page.getByText('(OVERRIDDEN)')).not.toBeInTheDocument();
    await expect.element(page.getByRole('button', { name: 'Reset All' })).toBeDisabled();
  });
});
