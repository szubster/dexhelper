import { createFileRoute } from '@tanstack/react-router';
import { ShieldAlert } from 'lucide-react';
import React from 'react';
import { EmptyState } from '../components/EmptyState';
import { LazyLoadWrapper } from '../components/LazyLoadWrapper';

import { useStore } from '../store';

// ⚡ Bolt: Lazy load generation-specific dashboards to reduce initial bundle size
const BattleFrontierDashboard = React.lazy(() =>
  import('../components/dashboard/battle-frontier/BattleFrontierDashboard').then((m) => ({
    default: m.BattleFrontierDashboard,
  })),
);
const ShinyBreedingManualSelector = React.lazy(() =>
  import('../features/shiny-breeding/components/ShinyBreedingManualSelector').then((m) => ({
    default: m.ShinyBreedingManualSelector,
  })),
);
const ShinyCarrierBreedingDashboard = React.lazy(() =>
  import('../components/dashboard/breeding/ShinyCarrierBreedingDashboard').then((m) => ({
    default: m.ShinyCarrierBreedingDashboard,
  })),
);
const Gen3SecretBaseDashboard = React.lazy(() =>
  import('../components/dashboard/secret-base/Gen3SecretBaseDashboard').then((m) => ({
    default: m.Gen3SecretBaseDashboard,
  })),
);

const MysteryEventTracker = React.lazy(() =>
  import('../components/dashboard/e-reader/MysteryEventTracker').then((m) => ({
    default: m.MysteryEventTracker,
  })),
);

const Gen3AshTrackerDashboard = React.lazy(() =>
  import('../components/dashboard/ash-tracker/Gen3AshTrackerDashboard').then((m) => ({
    default: m.Gen3AshTrackerDashboard,
  })),
);

const Gen3MirageIslandTracker = React.lazy(() =>
  import('../components/dashboard/mirage-island/Gen3MirageIslandTracker').then((m) => ({
    default: m.Gen3MirageIslandTracker,
  })),
);

const Gen3TrickHouseDashboard = React.lazy(() =>
  import('../components/dashboard/trick-house/Gen3TrickHouseDashboard').then((m) => ({
    default: m.Gen3TrickHouseDashboard,
  })),
);

const Gen3NpcTrades = React.lazy(() =>
  import('../components/dashboard/trades/Gen3NpcTrades').then((m) => ({ default: m.Gen3NpcTrades })),
);

const RoamerDossier = React.lazy(() =>
  import('../features/roamer/components/RoamerDossier').then((m) => ({
    default: m.RoamerDossier,
  })),
);

const Gen3StaticEncountersDashboard = React.lazy(() =>
  import('../components/dashboard/encounters/Gen3StaticEncountersDashboard').then((m) => ({
    default: m.Gen3StaticEncountersDashboard,
  })),
);

const Gen3EventItemsDashboard = React.lazy(() =>
  import('../components/dashboard/inventory/Gen3EventItemsDashboard').then((m) => ({
    default: m.Gen3EventItemsDashboard,
  })),
);
const WildItemSelector = React.lazy(() =>
  import('../components/dashboard/inventory/WildItemSelector').then((m) => ({
    default: m.WildItemSelector,
  })),
);

const Gen3TrainerCardDashboard = React.lazy(() =>
  import('../components/dashboard/trainer-card/Gen3TrainerCardDashboard').then((m) => ({
    default: m.Gen3TrainerCardDashboard,
  })),
);

const GlobalRibbonChecklistDashboard = React.lazy(() =>
  import('../components/dashboard/ribbons/GlobalRibbonChecklistDashboard').then((m) => ({
    default: m.GlobalRibbonChecklistDashboard,
  })),
);

const ThiefCovetOptimizerPanel = React.lazy(() =>
  import('../components/dashboard/optimizer/ThiefCovetOptimizerPanel').then((m) => ({
    default: m.ThiefCovetOptimizerPanel,
  })),
);

const RngCalculatorDashboard = React.lazy(() =>
  import('../components/dashboard/rng/RngCalculatorDashboard').then((m) => ({ default: m.RngCalculatorDashboard })),
);

const Gen2DecorationsDashboard = React.lazy(() =>
  import('../components/dashboard/decorations/Gen2DecorationsDashboard').then((m) => ({
    default: m.Gen2DecorationsDashboard,
  })),
);

const Gen2NpcTrades = React.lazy(() =>
  import('../components/dashboard/trades/Gen2NpcTrades').then((m) => ({ default: m.Gen2NpcTrades })),
);

const Gen2SavingsDashboard = React.lazy(() =>
  import('../components/dashboard/savings/Gen2SavingsDashboard').then((m) => ({ default: m.Gen2SavingsDashboard })),
);

const ActiveCallersDashboard = React.lazy(() =>
  import('../components/dashboard/pokegear/ActiveCallersDashboard').then((m) => ({
    default: m.ActiveCallersDashboard,
  })),
);

const Gen1Checklist = React.lazy(() =>
  import('../components/dashboard/checklist/Gen1Checklist').then((m) => ({
    default: m.Gen1Checklist,
  })),
);

const Gen2Checklist = React.lazy(() =>
  import('../components/dashboard/checklist/Gen2Checklist').then((m) => ({
    default: m.Gen2Checklist,
  })),
);

const HallOfFameDashboard = React.lazy(() =>
  import('../components/dashboard/hof/HallOfFameDashboard').then((m) => ({
    default: m.HallOfFameDashboard,
  })),
);

const TimeOverrideControls = React.lazy(() =>
  import('../components/time/TimeOverrideControls').then((m) => ({
    default: m.TimeOverrideControls,
  })),
);

const Gen3ShoalCaveSection = React.lazy(() =>
  import('../components/shoal-cave/Gen3ShoalCaveSection').then((m) => ({
    default: m.Gen3ShoalCaveSection,
  })),
);

const Gen3TVSwarmsDashboard = React.lazy(() =>
  import('../components/dashboard/tv-swarms/Gen3TVSwarmsDashboard').then((m) => ({
    default: m.Gen3TVSwarmsDashboard,
  })),
);

export const Route = createFileRoute('/dashboard')({
  component: DashboardPage,
});

function DashboardPage() {
  const saveData = useStore((s) => s.saveData);

  if (saveData?.generation !== 3 && saveData?.generation !== 2 && saveData?.generation !== 1) {
    return <EmptyState icon={<ShieldAlert size={24} />} label="BATTLE FRONTIER UNAVAILABLE" />;
  }

  return (
    <div className="mb-20 flex h-full flex-col gap-6 pt-4 pb-[env(safe-area-inset-bottom,16px)] md:mb-0">
      <LazyLoadWrapper height="h-32">
        <TimeOverrideControls />
        {saveData.generation === 3 ? (
          <>
            {saveData.hallOfFameRecords && saveData.hallOfFameRecords.length > 0 && (
              <HallOfFameDashboard saveData={saveData} />
            )}
            <RoamerDossier saveData={saveData} />
            <Gen3ShoalCaveSection saveData={saveData} />
            <Gen3TVSwarmsDashboard saveData={saveData} />
            <RngCalculatorDashboard />
            <WildItemSelector />
            <ThiefCovetOptimizerPanel saveData={saveData} />
            <BattleFrontierDashboard saveData={saveData} />
            <GlobalRibbonChecklistDashboard />
            {saveData.gen3VolcanicAsh !== undefined && (
              <Gen3AshTrackerDashboard gen3VolcanicAsh={saveData.gen3VolcanicAsh} />
            )}
            <Gen3MirageIslandTracker saveData={saveData} />
            <MysteryEventTracker mysteryGiftData={saveData.gen3MysteryGift} />
            <Gen3SecretBaseDashboard saveData={saveData} />
            <Gen3EventItemsDashboard saveData={saveData} />
            <Gen3StaticEncountersDashboard saveData={saveData} />
            <Gen3TrickHouseDashboard saveData={saveData} />
            <Gen3NpcTrades />
            <Gen3TrainerCardDashboard saveData={saveData} />
          </>
        ) : saveData.generation === 2 ? (
          <>
            {saveData.hallOfFameRecords && saveData.hallOfFameRecords.length > 0 && (
              <HallOfFameDashboard saveData={saveData} />
            )}
            <RoamerDossier saveData={saveData} />
            <Gen2Checklist />
            <Gen2SavingsDashboard />
            <Gen2DecorationsDashboard saveData={saveData} />
            {saveData.gen2PokegearPhone?.highValueContacts && (
              <ActiveCallersDashboard
                contacts={saveData.gen2PokegearPhone.highValueContacts}
                timerState={{ delayMinsRemaining: 0, timeCyclesSinceLastCall: 0 }}
              />
            )}
            <Gen2NpcTrades />
            <ShinyCarrierBreedingDashboard />
            <ShinyBreedingManualSelector />
          </>
        ) : (
          <>
            {saveData.hallOfFameRecords && saveData.hallOfFameRecords.length > 0 && (
              <HallOfFameDashboard saveData={saveData} />
            )}
            <Gen1Checklist />
          </>
        )}
      </LazyLoadWrapper>
    </div>
  );
}
