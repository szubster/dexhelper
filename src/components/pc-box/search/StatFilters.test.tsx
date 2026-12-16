import { beforeEach, describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { useStore } from '../../../store';
import { StatFilters } from './StatFilters';

describe('StatFilters', () => {
  beforeEach(() => {
    useStore.setState({ statFilters: {} });
  });

  it('renders Gen 3 IV/EV builders and toggles', async () => {
    await render(<StatFilters generation={3} />);

    await expect.element(page.getByText('STAT_FILTERS // IV_EV')).toBeVisible();
    await expect.element(page.getByTestId('stat-filter-perfect-ivs')).toHaveTextContent('PERFECT IV');
    await expect.element(page.getByTestId('stat-filter-shiny')).toBeVisible();
    await expect.element(page.getByTestId('stat-filter-pokerus')).toBeVisible();
    await expect.element(page.getByTestId('stat-filter-carrier')).not.toBeInTheDocument();
    await expect.element(page.getByTestId('ev-filter-stat')).toBeVisible();
  });

  it('renders Gen 1 DV builder without EV or Pokerus controls', async () => {
    await render(<StatFilters generation={1} />);

    await expect.element(page.getByText('STAT_FILTERS // DV')).toBeVisible();
    await expect.element(page.getByTestId('stat-filter-perfect-ivs')).toHaveTextContent('PERFECT DV');
    await expect.element(page.getByTestId('stat-filter-carrier')).toBeVisible();
    await expect.element(page.getByTestId('stat-filter-pokerus')).not.toBeInTheDocument();
    await expect.element(page.getByTestId('ev-filter-stat')).not.toBeInTheDocument();
  });

  it('toggles boolean flags and updates minimum level', async () => {
    await render(<StatFilters generation={3} />);

    await page.getByTestId('stat-filter-perfect-ivs').click();
    await page.getByTestId('stat-filter-shiny').click();
    await page.getByTestId('stat-filter-min-level').fill('50');

    expect(useStore.getState().statFilters).toMatchObject({
      perfectIvsOnly: true,
      shinyOnly: true,
      minLevel: 50,
    });
  });

  it('adds and removes IV and EV threshold conditions', async () => {
    await render(<StatFilters generation={3} />);

    await userEvent.selectOptions(page.getByTestId('iv-filter-stat'), 'spe');
    await userEvent.selectOptions(page.getByTestId('iv-filter-operator'), 'gte');
    await page.getByTestId('iv-filter-value').fill('31');
    await page.getByTestId('iv-filter-add').click();

    await expect.element(page.getByTestId('iv-condition-chip-0')).toHaveTextContent('IV.SPE >= 31');
    expect(useStore.getState().statFilters.ivConditions).toEqual([{ stat: 'spe', operator: 'gte', value: 31 }]);

    await userEvent.selectOptions(page.getByTestId('ev-filter-stat'), 'speed');
    await page.getByTestId('ev-filter-value').fill('252');
    await page.getByTestId('ev-filter-add').click();

    await expect.element(page.getByTestId('ev-condition-chip-0')).toHaveTextContent('EV.SPE >= 252');
    expect(useStore.getState().statFilters.evConditions).toEqual([{ stat: 'speed', operator: 'gte', value: 252 }]);

    await page.getByRole('button', { name: 'Remove IV spe filter' }).click();
    expect(useStore.getState().statFilters.ivConditions).toEqual([]);
  });
});
