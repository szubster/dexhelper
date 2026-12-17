import { describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { TimeOverrideProvider } from '../../../contexts/TimeOverrideContext';
import type { Gen3SaveData } from '../../../engine/saveParser/parsers/common';
import { TimeOverrideControls } from '../../time/TimeOverrideControls';
import { Gen3ShoalCaveSection } from '../Gen3ShoalCaveSection';

const makeSave = (overrides: Partial<Gen3SaveData> = {}) =>
  ({ generation: 3, gameVersion: 'emerald', ...overrides }) as Gen3SaveData;

describe('Gen3ShoalCaveSection', () => {
  it('updates Shoal Cave tide live when TimeOverrideControls changes the time (ADR 025)', async () => {
    await render(
      <TimeOverrideProvider>
        <TimeOverrideControls />
        <Gen3ShoalCaveSection saveData={makeSave({ gen3ShoalItems: { shells: 4, salt: 4 } })} />
      </TimeOverrideProvider>,
    );

    const section = page.getByTestId('shoal-cave-section');
    await expect.element(page.getByTestId('shoal-tide-source')).toHaveTextContent('[HOST CLOCK]');
    await expect.element(section.getByText('READY', { exact: true })).toBeVisible();

    const timeInput = page.getByTestId('rtc-time-input');
    const applyButton = page.getByRole('button', { name: 'Apply Time' });

    await userEvent.fill(timeInput, '10:00');
    await userEvent.click(applyButton);
    await expect.element(page.getByTestId('shoal-tide-source')).toHaveTextContent('[MANUAL OVERRIDE]');
    await expect.element(section.getByText('High', { exact: true })).toBeVisible();
    await expect.element(section.getByText('5h 0m')).toBeVisible();

    await userEvent.fill(timeInput, '16:00');
    await userEvent.click(applyButton);
    await expect.element(section.getByText('Low', { exact: true })).toBeVisible();
    await expect.element(section.getByText('5h 0m')).toBeVisible();
  });

  it('shows insufficient materials state and hides panel for FireRed / LeafGreen', async () => {
    const view = await render(
      <TimeOverrideProvider>
        <Gen3ShoalCaveSection saveData={makeSave({ gen3ShoalItems: { shells: 1, salt: 3 } })} />
      </TimeOverrideProvider>,
    );
    await expect.element(page.getByText('1 / 4')).toBeVisible();
    await expect.element(page.getByText('3 / 4')).toBeVisible();
    await expect.element(page.getByText('INSUFFICIENT MATERIALS')).toBeVisible();

    await view.rerender(
      <TimeOverrideProvider>
        <Gen3ShoalCaveSection saveData={makeSave({ gameVersion: 'firered' })} />
      </TimeOverrideProvider>,
    );
    await expect.element(page.getByTestId('shoal-cave-section')).not.toBeInTheDocument();
  });
});
