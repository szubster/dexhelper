import { TacticalButton, TacticalInput, TacticalLed, TacticalSelect } from '@dexhelper/ui';
import type React from 'react';
import { useState } from 'react';
import { type DayOfWeek, DISPLAY_DAYS_OF_WEEK, useTimeOverride } from '../../contexts/TimeOverrideContext';
import { TacticalPanel } from '../TacticalPanel';
import { TelemetryDecoration } from '../TelemetryDecoration';

const formatClockTime = (date: Date) =>
  [date.getHours(), date.getMinutes(), date.getSeconds()].map((n) => String(n).padStart(2, '0')).join(':');

export const TimeOverrideControls: React.FC = () => {
  const { state, setOverrideTime, setOverrideDay, resetOverride } = useTimeOverride();
  const [inputTime, setInputTime] = useState('');

  const handleOverride = () => {
    const [hours, minutes] = inputTime.split(':').map(Number);
    if (hours === undefined || minutes === undefined || Number.isNaN(hours) || Number.isNaN(minutes)) return;
    const date = new Date(state.effectiveTime);
    date.setHours(hours, minutes, 0, 0);
    setOverrideTime(date);
  };

  const handleReset = () => {
    setInputTime('');
    resetOverride();
  };

  return (
    <TacticalPanel
      className="mt-4 flex flex-col gap-4 border-t-2 border-[var(--theme-primary)]/50 p-4 pt-6 font-mono text-zinc-100"
      aria-label="RTC Time Override Controls"
    >
      <TelemetryDecoration label="SYS.TIME_OVERRIDE" className="-top-[17px] left-[-1px]" />

      <div className="z-10 flex flex-wrap items-center justify-between gap-2 border-b border-dashed border-zinc-800 pb-3">
        <div className="flex items-center gap-3">
          <div className="relative h-4 w-4">
            <TacticalLed variant={state.isOverridden ? 'amber' : 'emerald'} pipe={false} position="top-1/2" />
          </div>
          <div className="flex flex-col">
            <h3 className="tactical-text text-sm font-black tracking-widest text-white uppercase">
              RTC / Time Override
            </h3>
            <span className="text-[10px] tracking-wider text-zinc-500">
              ADR-025: Host system clock with manual override (.sav RTC footers ignored)
            </span>
          </div>
        </div>
        <div className="flex items-center gap-2 text-sm">
          <span className="text-xs tracking-widest text-zinc-400 uppercase">Active Clock:</span>
          <span className="font-bold text-[var(--theme-primary)]" data-testid="rtc-active-clock">
            {state.effectiveDay} {formatClockTime(state.effectiveTime)}
          </span>
          {state.isOverridden ? (
            <span className="text-xs font-bold text-amber-400">(OVERRIDDEN)</span>
          ) : (
            <span className="text-xs text-emerald-400">[HOST]</span>
          )}
        </div>
      </div>

      <div className="z-10 grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="flex flex-col gap-2">
          <label htmlFor="rtc-time-input" className="text-xs tracking-widest text-zinc-400 uppercase">
            Manual Time Override (HH:MM)
          </label>
          <div className="flex gap-2">
            <TacticalInput
              id="rtc-time-input"
              type="time"
              value={inputTime}
              onChange={(e) => setInputTime(e.target.value)}
              className="border-white/20 bg-zinc-900/50 text-white focus:border-[var(--theme-primary)]"
              containerClassName="flex-1"
              data-testid="rtc-time-input"
            />
            <TacticalButton
              type="button"
              onClick={handleOverride}
              disabled={!inputTime}
              variant="primary"
              className="tracking-widest uppercase"
            >
              Apply Time
            </TacticalButton>
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <label htmlFor="rtc-day-input" className="text-xs tracking-widest text-zinc-400 uppercase">
            Manual Day Override
          </label>
          <div className="flex gap-2">
            <TacticalSelect
              id="rtc-day-input"
              value={state.overrideDay ?? ''}
              onChange={(e) => setOverrideDay(e.target.value ? (e.target.value as DayOfWeek) : null)}
              containerClassName="flex-1"
              data-testid="rtc-day-input"
            >
              <option value="">Host Day (Auto)</option>
              {DISPLAY_DAYS_OF_WEEK.map((day) => (
                <option key={day} value={day}>
                  {day}
                </option>
              ))}
            </TacticalSelect>
            <TacticalButton
              type="button"
              onClick={handleReset}
              disabled={!state.isOverridden}
              variant="secondary"
              className="tracking-widest uppercase"
            >
              Reset All
            </TacticalButton>
          </div>
        </div>
      </div>
    </TacticalPanel>
  );
};
