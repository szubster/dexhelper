import { beforeEach, describe, expect, test } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { useStore } from '../../../store';
import { AttributeFilters } from './AttributeFilters';

describe('AttributeFilters', () => {
  beforeEach(() => {
    useStore.setState({ attributeFilters: {} });
  });

  test('renders backed attribute filter sections', async () => {
    await render(<AttributeFilters generation={3} />);

    await expect.element(page.getByText('ATTRIBUTE_FILTERS')).toBeVisible();
    await expect.element(page.getByText('NATURE')).toBeVisible();
    await expect.element(page.getByText('GENDER', { exact: true })).toBeVisible();
    await expect.element(page.getByText('HELD ITEM')).toBeVisible();
    await expect.element(page.getByPlaceholder('Ability name...')).not.toBeInTheDocument();
  });

  test('updates held item filter on input', async () => {
    await render(<AttributeFilters generation={3} />);

    const heldItemInput = page.getByTestId('attribute-filter-held-item');
    await heldItemInput.fill('Leftovers');

    expect(useStore.getState().attributeFilters.heldItem).toBe('Leftovers');
  });

  test('updates nature filter on select', async () => {
    await render(<AttributeFilters generation={3} />);

    const natureSelect = page.getByTestId('attribute-filter-nature');
    await userEvent.selectOptions(natureSelect, 'jolly');

    expect(useStore.getState().attributeFilters.nature).toBe('jolly');
  });

  test('updates gender filter on click', async () => {
    await render(<AttributeFilters generation={3} />);

    const maleButton = page.getByTestId('attribute-filter-gender-male');
    await maleButton.click();

    expect(useStore.getState().attributeFilters.gender).toBe('Male');
  });
});
