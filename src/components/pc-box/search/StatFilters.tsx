import { EdgeLabel, TacticalButton, TacticalInput, TacticalSelect } from '@dexhelper/ui';
import { Plus, X } from 'lucide-react';
import type React from 'react';
import { useState } from 'react';
import type { EVFilterCondition, EVOperator, EVStat } from '../../../engine/filtering/EVFilters';
import type { IVDVFilterCondition, IVDVOperator, IVDVStat } from '../../../engine/filtering/IVFilters';
import { useStore } from '../../../store';
import { cn } from '../../../utils/cn';

interface StatFiltersProps {
  generation: number;
}

const OPERATORS: readonly { value: IVDVOperator; label: string }[] = [
  { value: 'gte', label: '>=' },
  { value: 'eq', label: '=' },
  { value: 'gt', label: '>' },
  { value: 'lte', label: '<=' },
  { value: 'lt', label: '<' },
];

const OPERATOR_SYMBOLS: Record<IVDVOperator, string> = {
  eq: '=',
  gt: '>',
  lt: '<',
  gte: '>=',
  lte: '<=',
};

const GEN3_IV_STATS: readonly { value: IVDVStat; label: string }[] = [
  { value: 'hp', label: 'HP' },
  { value: 'atk', label: 'ATK' },
  { value: 'def', label: 'DEF' },
  { value: 'spa', label: 'SPA' },
  { value: 'spd', label: 'SPD' },
  { value: 'spe', label: 'SPE' },
  { value: 'total', label: 'TOTAL' },
];

const GEN12_DV_STATS: readonly { value: IVDVStat; label: string }[] = [
  { value: 'hp', label: 'HP' },
  { value: 'atk', label: 'ATK' },
  { value: 'def', label: 'DEF' },
  { value: 'spa', label: 'SPC' },
  { value: 'spe', label: 'SPE' },
  { value: 'total', label: 'TOTAL' },
];

const EV_STATS: readonly { value: EVStat; label: string }[] = [
  { value: 'hp', label: 'HP' },
  { value: 'attack', label: 'ATK' },
  { value: 'defense', label: 'DEF' },
  { value: 'specialAttack', label: 'SPA' },
  { value: 'specialDefense', label: 'SPD' },
  { value: 'speed', label: 'SPE' },
  { value: 'total', label: 'TOTAL' },
];

function formatIvStatLabel(stat: IVDVStat, isGen3: boolean): string {
  if (!isGen3 && (stat === 'spa' || stat === 'spd')) return 'SPC';
  return stat.toUpperCase();
}

function formatEvStatLabel(stat: EVStat): string {
  switch (stat) {
    case 'hp':
      return 'HP';
    case 'attack':
      return 'ATK';
    case 'defense':
      return 'DEF';
    case 'specialAttack':
      return 'SPA';
    case 'specialDefense':
      return 'SPD';
    case 'speed':
      return 'SPE';
    case 'total':
      return 'TOTAL';
  }
}

interface StatConditionBuilderProps<TStat extends string> {
  heading: string;
  labelPrefix: string;
  testIdPrefix: 'iv' | 'ev';
  accent: 'cyan' | 'emerald';
  statOptions: readonly { value: TStat; label: string }[];
  stat: TStat;
  operator: IVDVOperator;
  value: string;
  maxValue: number;
  conditions: readonly { stat: TStat; operator: IVDVOperator; value: number }[];
  formatStat: (stat: TStat) => string;
  onStatChange: (stat: TStat) => void;
  onOperatorChange: (operator: IVDVOperator) => void;
  onValueChange: (value: string) => void;
  onAdd: () => void;
  onRemove: (index: number) => void;
}

function StatConditionBuilder<TStat extends string>({
  heading,
  labelPrefix,
  testIdPrefix,
  accent,
  statOptions,
  stat,
  operator,
  value,
  maxValue,
  conditions,
  formatStat,
  onStatChange,
  onOperatorChange,
  onValueChange,
  onAdd,
  onRemove,
}: StatConditionBuilderProps<TStat>) {
  const isEmerald = accent === 'emerald';
  return (
    <div className="flex flex-col gap-2 border border-dashed border-zinc-800 bg-black/40 p-3">
      <div
        className={cn(
          'font-mono text-[10px] tracking-wider uppercase',
          isEmerald ? 'text-emerald-400' : 'text-cyan-400',
        )}
      >
        {heading}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <TacticalSelect
          data-testid={`${testIdPrefix}-filter-stat`}
          aria-label={`${labelPrefix} stat`}
          value={stat}
          onChange={(e) => onStatChange(e.target.value as TStat)}
          containerClassName="w-28"
          className="h-8 py-0 text-xs"
        >
          {statOptions.map((s) => (
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
        </TacticalSelect>

        <TacticalSelect
          data-testid={`${testIdPrefix}-filter-operator`}
          aria-label={`${labelPrefix} operator`}
          value={operator}
          onChange={(e) => onOperatorChange(e.target.value as IVDVOperator)}
          containerClassName="w-20"
          className="h-8 py-0 text-xs"
        >
          {OPERATORS.map((op) => (
            <option key={op.value} value={op.value}>
              {op.label}
            </option>
          ))}
        </TacticalSelect>

        <TacticalInput
          data-testid={`${testIdPrefix}-filter-value`}
          aria-label={`${labelPrefix} value`}
          type="number"
          min={0}
          max={maxValue}
          value={value}
          onChange={(e) => onValueChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              onAdd();
            }
          }}
          containerClassName="w-24"
          className="h-8 py-0 pl-2 font-mono text-xs"
        />

        <TacticalButton
          type="button"
          data-testid={`${testIdPrefix}-filter-add`}
          size="sm"
          variant="primary"
          onClick={onAdd}
          className="h-8 px-3 py-0"
        >
          <Plus size={12} />
          ADD
        </TacticalButton>
      </div>

      {conditions.length > 0 && (
        <div className="flex flex-wrap gap-1.5 pt-1">
          {conditions.map((cond, idx) => (
            <span
              // biome-ignore lint/suspicious/noArrayIndexKey: Condition list order is controlled locally
              key={`${cond.stat}-${cond.operator}-${cond.value}-${idx}`}
              data-testid={`${testIdPrefix}-condition-chip-${idx}`}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-none border border-dashed px-2 py-0.5 font-mono text-[10px]',
                isEmerald
                  ? 'border-emerald-500/60 bg-emerald-950/50 text-emerald-300'
                  : 'border-cyan-500/60 bg-cyan-950/50 text-cyan-300',
              )}
            >
              {labelPrefix}.{formatStat(cond.stat)} {OPERATOR_SYMBOLS[cond.operator]} {cond.value}
              <button
                type="button"
                aria-label={`Remove ${labelPrefix} ${cond.stat} filter`}
                onClick={() => onRemove(idx)}
                className={cn('cursor-pointer hover:text-white', isEmerald ? 'text-emerald-400' : 'text-cyan-400')}
              >
                <X size={10} />
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

export function StatFilters({ generation }: StatFiltersProps) {
  const isGen3 = generation === 3;
  const statFilters = useStore((s) => s.statFilters);
  const setStatFilters = useStore((s) => s.setStatFilters);

  const [ivStat, setIvStat] = useState<IVDVStat>('atk');
  const [ivOperator, setIvOperator] = useState<IVDVOperator>('gte');
  const [ivValue, setIvValue] = useState<string>(isGen3 ? '31' : '15');

  const [evStat, setEvStat] = useState<EVStat>('attack');
  const [evOperator, setEvOperator] = useState<EVOperator>('gte');
  const [evValue, setEvValue] = useState<string>('252');

  const ivMax = ivStat === 'total' ? (isGen3 ? 186 : 75) : isGen3 ? 31 : 15;
  const evMax = evStat === 'total' ? 510 : 252;

  const toggleFlag = (key: 'perfectIvsOnly' | 'shinyOnly' | 'shinyCarrierOnly' | 'pokerusOnly') => {
    setStatFilters({ ...statFilters, [key]: !statFilters[key] });
  };

  const handleMinLevelChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value.trim();
    if (!raw) {
      setStatFilters({ ...statFilters, minLevel: undefined });
      return;
    }
    const parsed = Number.parseInt(raw, 10);
    if (Number.isNaN(parsed)) return;
    setStatFilters({ ...statFilters, minLevel: Math.max(0, Math.min(100, parsed)) });
  };

  const appendCondition = <TStat extends string>(
    existing: readonly { stat: TStat; operator: IVDVOperator; value: number }[] | undefined,
    stat: TStat,
    operator: IVDVOperator,
    rawValue: string,
    max: number,
  ) => {
    const parsed = Number.parseInt(rawValue, 10);
    if (Number.isNaN(parsed)) return null;
    const clamped = Math.max(0, Math.min(max, parsed));
    const list = existing ?? [];
    if (list.some((c) => c.stat === stat && c.operator === operator && c.value === clamped)) return null;
    return [...list, { stat, operator, value: clamped }];
  };

  const handleAddIvCondition = () => {
    const next = appendCondition(statFilters.ivConditions, ivStat, ivOperator, ivValue, ivMax);
    if (next) setStatFilters({ ...statFilters, ivConditions: next as IVDVFilterCondition[] });
  };

  const handleAddEvCondition = () => {
    const next = appendCondition(statFilters.evConditions, evStat, evOperator, evValue, evMax);
    if (next) setStatFilters({ ...statFilters, evConditions: next as EVFilterCondition[] });
  };

  const toggleButtonClass = (active: boolean | undefined, tone: 'cyan' | 'amber' | 'emerald' = 'cyan') =>
    cn(
      'cursor-pointer rounded-none border border-dashed px-2.5 py-1.5 font-mono text-[10px] font-bold tracking-wider uppercase transition-colors',
      active
        ? tone === 'amber'
          ? 'border-amber-400 bg-amber-950/60 text-amber-300 shadow-[0_0_8px_rgba(251,191,36,0.25)]'
          : tone === 'emerald'
            ? 'border-emerald-400 bg-emerald-950/60 text-emerald-300 shadow-[0_0_8px_rgba(52,211,153,0.25)]'
            : 'border-cyan-400 bg-cyan-950/60 text-cyan-300 shadow-[0_0_8px_rgba(34,211,238,0.25)]'
        : 'border-zinc-700 bg-zinc-900/70 text-zinc-400 hover:border-zinc-500 hover:text-zinc-200',
    );

  return (
    <div className="relative flex w-full flex-col gap-4 rounded-none border border-dashed border-zinc-700 bg-zinc-950/80 p-4">
      <EdgeLabel className="-top-2 left-5 bg-zinc-950 px-2 tracking-[0.2em] text-zinc-400">
        {isGen3 ? 'STAT_FILTERS // IV_EV' : 'STAT_FILTERS // DV'}
      </EdgeLabel>

      {/* Quick boolean toggles & minimum level */}
      <div className="flex flex-wrap items-center gap-2 pt-1">
        <button
          type="button"
          data-testid="stat-filter-perfect-ivs"
          aria-pressed={Boolean(statFilters.perfectIvsOnly)}
          onClick={() => toggleFlag('perfectIvsOnly')}
          className={toggleButtonClass(statFilters.perfectIvsOnly, 'emerald')}
        >
          {isGen3 ? 'PERFECT IV' : 'PERFECT DV'}
        </button>

        <button
          type="button"
          data-testid="stat-filter-shiny"
          aria-pressed={Boolean(statFilters.shinyOnly)}
          onClick={() => toggleFlag('shinyOnly')}
          className={toggleButtonClass(statFilters.shinyOnly, 'amber')}
        >
          SHINY
        </button>

        {generation <= 2 && (
          <button
            type="button"
            data-testid="stat-filter-carrier"
            aria-pressed={Boolean(statFilters.shinyCarrierOnly)}
            onClick={() => toggleFlag('shinyCarrierOnly')}
            className={toggleButtonClass(statFilters.shinyCarrierOnly, 'cyan')}
          >
            CARRIER
          </button>
        )}

        {generation >= 2 && (
          <button
            type="button"
            data-testid="stat-filter-pokerus"
            aria-pressed={Boolean(statFilters.pokerusOnly)}
            onClick={() => toggleFlag('pokerusOnly')}
            className={toggleButtonClass(statFilters.pokerusOnly, 'emerald')}
          >
            POKERUS
          </button>
        )}

        <div className="ml-auto flex items-center gap-2">
          <span className="font-mono text-[10px] tracking-wider text-zinc-500 uppercase">MIN LVL</span>
          <TacticalInput
            data-testid="stat-filter-min-level"
            aria-label="Minimum level"
            type="number"
            min={1}
            max={100}
            placeholder="1-100"
            value={statFilters.minLevel !== undefined ? String(statFilters.minLevel) : ''}
            onChange={handleMinLevelChange}
            containerClassName="w-24"
            className="h-8 py-0 pl-2 font-mono text-xs"
          />
        </div>
      </div>

      {/* Condition builders */}
      <div className={cn('grid grid-cols-1 gap-4', isGen3 && 'xl:grid-cols-2')}>
        <StatConditionBuilder
          heading={isGen3 ? 'IV THRESHOLD (0-31 / 186)' : 'DV THRESHOLD (0-15 / 75)'}
          labelPrefix={isGen3 ? 'IV' : 'DV'}
          testIdPrefix="iv"
          accent="cyan"
          statOptions={isGen3 ? GEN3_IV_STATS : GEN12_DV_STATS}
          stat={ivStat}
          operator={ivOperator}
          value={ivValue}
          maxValue={ivMax}
          conditions={statFilters.ivConditions ?? []}
          formatStat={(s) => formatIvStatLabel(s, isGen3)}
          onStatChange={setIvStat}
          onOperatorChange={setIvOperator}
          onValueChange={setIvValue}
          onAdd={handleAddIvCondition}
          onRemove={(idx) =>
            setStatFilters({
              ...statFilters,
              ivConditions: (statFilters.ivConditions ?? []).filter((_, i) => i !== idx),
            })
          }
        />

        {isGen3 && (
          <StatConditionBuilder
            heading="EV THRESHOLD (0-252 / 510)"
            labelPrefix="EV"
            testIdPrefix="ev"
            accent="emerald"
            statOptions={EV_STATS}
            stat={evStat}
            operator={evOperator}
            value={evValue}
            maxValue={evMax}
            conditions={statFilters.evConditions ?? []}
            formatStat={formatEvStatLabel}
            onStatChange={setEvStat}
            onOperatorChange={setEvOperator}
            onValueChange={setEvValue}
            onAdd={handleAddEvCondition}
            onRemove={(idx) =>
              setStatFilters({
                ...statFilters,
                evConditions: (statFilters.evConditions ?? []).filter((_, i) => i !== idx),
              })
            }
          />
        )}
      </div>
    </div>
  );
}
