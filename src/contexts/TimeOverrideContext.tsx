import type React from 'react';
import { createContext, type ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react';

export const JS_DAYS_OF_WEEK = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] as const;

export const DISPLAY_DAYS_OF_WEEK = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
] as const;

export type DayOfWeek = (typeof JS_DAYS_OF_WEEK)[number];

export interface TimeOverrideState {
  isOverridden: boolean;
  /** Live host system clock (ticks every second when overrideTime is null). */
  currentTime: Date;
  /** Active time used by time-dependent mechanics (overrideTime ?? currentTime). */
  effectiveTime: Date;
  /** Active day of week used by day-dependent mechanics. */
  effectiveDay: DayOfWeek;
  overrideTime: Date | null;
  overrideDay: DayOfWeek | null;
}

export interface TimeOverrideContextType {
  state: TimeOverrideState;
  setOverrideTime: (time: Date | null) => void;
  setOverrideDay: (day: DayOfWeek | null) => void;
  resetOverride: () => void;
}

const TimeOverrideContext = createContext<TimeOverrideContextType | undefined>(undefined);

const CLOCK_TICK_INTERVAL_MS = 1000;

export const TimeOverrideProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [currentTime, setCurrentTime] = useState<Date>(() => new Date());
  const [overrideTime, setOverrideTimeState] = useState<Date | null>(null);
  const [overrideDay, setOverrideDayState] = useState<DayOfWeek | null>(null);

  useEffect(() => {
    if (overrideTime !== null) return;

    const interval = setInterval(() => {
      setCurrentTime(new Date());
    }, CLOCK_TICK_INTERVAL_MS);

    return () => clearInterval(interval);
  }, [overrideTime]);

  const setOverrideTime = useCallback((time: Date | null) => {
    setOverrideTimeState(time);
    if (time === null) {
      setCurrentTime(new Date());
    }
  }, []);

  const setOverrideDay = useCallback((day: DayOfWeek | null) => {
    setOverrideDayState(day);
  }, []);

  const resetOverride = useCallback(() => {
    setOverrideTimeState(null);
    setOverrideDayState(null);
    setCurrentTime(new Date());
  }, []);

  const state = useMemo<TimeOverrideState>(() => {
    const effectiveTime = overrideTime ?? currentTime;
    const effectiveDay = overrideDay ?? JS_DAYS_OF_WEEK[effectiveTime.getDay()] ?? 'Sunday';
    return {
      isOverridden: overrideTime !== null || overrideDay !== null,
      currentTime,
      effectiveTime,
      effectiveDay,
      overrideTime,
      overrideDay,
    };
  }, [currentTime, overrideTime, overrideDay]);

  const contextValue = useMemo<TimeOverrideContextType>(
    () => ({ state, setOverrideTime, setOverrideDay, resetOverride }),
    [state, setOverrideTime, setOverrideDay, resetOverride],
  );

  return <TimeOverrideContext value={contextValue}>{children}</TimeOverrideContext>;
};

export const useTimeOverride = () => {
  const context = useContext(TimeOverrideContext);
  if (context === undefined) {
    throw new Error('useTimeOverride must be used within a TimeOverrideProvider');
  }
  return context;
};
