import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { beforeEach, describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { EmulatorProvider } from '../../../contexts/EmulatorContext';
import { TimeOverrideProvider } from '../../../contexts/TimeOverrideContext';
import type { SaveData } from '../../../engine/saveParser/index';
import { Route } from '../../../routes/dashboard';
import { useStore } from '../../../store';

const queryClient = new QueryClient();

describe('DashboardPage', () => {
  beforeEach(() => {
    queryClient.clear();
    useStore.setState({ saveData: null });
  });

  const Component = Route.options.component;

  const renderDashboard = () =>
    render(
      <EmulatorProvider>
        <TimeOverrideProvider>
          <QueryClientProvider client={queryClient}>{Component ? <Component /> : null}</QueryClientProvider>
        </TimeOverrideProvider>
      </EmulatorProvider>,
    );

  it('renders checklist and unified time override controls for gen 1', async () => {
    useStore.setState({
      saveData: { generation: 1 } as SaveData,
    });

    await renderDashboard();

    await expect.element(page.getByText('RTC / Time Override')).toBeVisible();
    await expect.element(page.getByText('STATIC ENCOUNTERS')).toBeVisible();
  });

  it('renders Gen 3 Hoenn dashboard including Shoal Cave, TV/Swarms, and Time Override', async () => {
    useStore.setState({
      saveData: {
        generation: 3,
        gameVersion: 'emerald',
        partyDetails: [],
        pcDetails: [],
        gen3ShoalItems: { shells: 2, salt: 3 },
      } as unknown as SaveData,
    });

    await renderDashboard();

    await expect.element(page.getByText('RTC / Time Override')).toBeVisible();
    await expect.element(page.getByTestId('shoal-cave-section')).toBeVisible();
    await expect.element(page.getByTestId('gen3-tv-swarms-dashboard')).toBeVisible();
    await expect.element(page.getByText(/BATTLE FRONTIER/i).first()).toBeVisible();
  });

  it('hides Hoenn-only Shoal Cave and TV/Swarms panels for FireRed while keeping Time Override', async () => {
    useStore.setState({
      saveData: {
        generation: 3,
        gameVersion: 'firered',
        partyDetails: [],
        pcDetails: [],
      } as unknown as SaveData,
    });

    await renderDashboard();

    await expect.element(page.getByText('RTC / Time Override')).toBeVisible();
    await expect.element(page.getByTestId('shoal-cave-section')).not.toBeInTheDocument();
    await expect.element(page.getByTestId('gen3-tv-swarms-dashboard')).not.toBeInTheDocument();
  });

  it('renders Gen 2 dashboard with unified Time Override controls', async () => {
    useStore.setState({
      saveData: {
        generation: 2,
        partyDetails: [],
        pcDetails: [],
        gen2PokegearPhone: {
          highValueContacts: [],
        },
      } as unknown as SaveData,
    });

    await renderDashboard();

    await expect.element(page.getByText('RTC / Time Override')).toBeVisible();
    await expect.element(page.getByText(/SHINY CARRIER/i).first()).toBeVisible();
  });
});
