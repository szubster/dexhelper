import React from 'react';
import { useTimeOverride } from '../../contexts/TimeOverrideContext';
import { calculateShoalCaveTide, getShoalCaveLootNote, getShoalCaveTideWindowLabel } from '../../engine/gen3/shoalCave';
import { type Gen3SaveData, isHoennVersion } from '../../engine/saveParser/parsers/common';
import { TacticalPanel } from '../TacticalPanel';
import { TelemetryDecoration } from '../TelemetryDecoration';
import { ShoalCaveDashboard } from './ShoalCaveDashboard';

export interface Gen3ShoalCaveSectionProps {
  saveData: Gen3SaveData;
}

export const Gen3ShoalCaveSection = React.memo(({ saveData }: Gen3ShoalCaveSectionProps) => {
  const { state } = useTimeOverride();

  if (!isHoennVersion(saveData.gameVersion)) {
    return null;
  }

  const tideState = calculateShoalCaveTide(state.effectiveTime);
  const shells = saveData.gen3ShoalItems?.shells ?? 0;
  const salts = saveData.gen3ShoalItems?.salt ?? 0;

  return (
    <TacticalPanel
      className="mt-4 flex flex-col gap-4 border-t-2 border-[var(--theme-primary)]/50 p-4 pt-6 font-mono text-zinc-100"
      aria-label="Shoal Cave Tracker"
      data-testid="shoal-cave-section"
    >
      <TelemetryDecoration label="SYS.SHOAL_CAVE" className="-top-[17px] left-[-1px]" />

      <div className="z-10 flex flex-wrap items-center justify-between gap-2 border-b border-dashed border-zinc-800 pb-3">
        <div className="flex flex-col">
          <h2 className="tactical-text text-lg text-white">SHOAL CAVE</h2>
          <span className="text-[10px] tracking-wider text-zinc-500">
            6H TIDE CYCLE: {getShoalCaveTideWindowLabel(tideState.tide)}
          </span>
        </div>
        <span
          className={
            state.isOverridden
              ? 'tactical-text text-xs font-bold text-amber-400'
              : 'tactical-text text-xs font-bold text-emerald-400'
          }
          data-testid="shoal-tide-source"
        >
          {state.isOverridden ? '[MANUAL OVERRIDE]' : '[HOST CLOCK]'}
        </span>
      </div>

      <div className="z-10">
        <ShoalCaveDashboard
          tide={tideState.tide}
          hoursUntilNextTide={tideState.hoursUntilNextTide}
          minutesUntilNextTide={tideState.minutesUntilNextTide}
          shells={shells}
          salts={salts}
        />
      </div>

      <div className="z-10 border-t border-dashed border-zinc-800 pt-2 text-[11px] text-zinc-400">
        {getShoalCaveLootNote(tideState.tide)}
      </div>
    </TacticalPanel>
  );
});
