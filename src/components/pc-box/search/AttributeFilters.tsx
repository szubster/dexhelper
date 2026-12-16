import { EdgeLabel, TacticalInput, TacticalSegmentedControl, TacticalSelect } from '@dexhelper/ui';
import type React from 'react';
import type { Nature } from '../../../engine/gen3/contests/types';
import { NATURES } from '../../../engine/gen3/nature';
import { useStore } from '../../../store';

interface AttributeFiltersProps {
  generation?: number | undefined;
}

export function AttributeFilters({ generation }: AttributeFiltersProps = {}) {
  const attributeFilters = useStore((s) => s.attributeFilters) || {};
  const setAttributeFilters = useStore((s) => s.setAttributeFilters);

  if (!setAttributeFilters) return null;

  const handleNatureChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setAttributeFilters({ ...attributeFilters, nature: e.target.value as Nature | '' });
  };

  const handleGenderChange = (value: string) => {
    setAttributeFilters({ ...attributeFilters, gender: value });
  };

  const handleHeldItemChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setAttributeFilters({ ...attributeFilters, heldItem: e.target.value });
  };

  const handleClearHeldItem = () => {
    setAttributeFilters({ ...attributeFilters, heldItem: '' });
  };

  return (
    <div className="relative grid w-full grid-cols-1 gap-4 rounded-none border border-dashed border-zinc-700 bg-zinc-950/80 p-4 lg:grid-cols-3">
      <EdgeLabel className="-top-2 left-5 bg-zinc-950 px-2 tracking-[0.2em] text-zinc-400">ATTRIBUTE_FILTERS</EdgeLabel>

      <div className="min-w-0">
        <div className="mb-1 flex items-center justify-between font-mono text-[10px] text-zinc-500">
          <span>NATURE</span>
          {generation !== undefined && generation < 3 && <span className="text-[9px] text-zinc-600">[GEN III]</span>}
        </div>
        <TacticalSelect
          data-testid="attribute-filter-nature"
          aria-label="Filter by nature"
          value={attributeFilters.nature || ''}
          onChange={handleNatureChange}
        >
          <option value="">Any</option>
          {NATURES.map((nature) => (
            <option key={nature} value={nature}>
              {nature.charAt(0).toUpperCase() + nature.slice(1)}
            </option>
          ))}
        </TacticalSelect>
      </div>

      <div className="min-w-0">
        <div className="mb-1 font-mono text-[10px] text-zinc-500">GENDER</div>
        <TacticalSegmentedControl
          ariaLabel="Filter by gender"
          items={[
            { id: '', label: 'Any', testId: 'attribute-filter-gender-any' },
            { id: 'Male', label: 'Male', variant: 'blue', testId: 'attribute-filter-gender-male' },
            { id: 'Female', label: 'Female', variant: 'red', testId: 'attribute-filter-gender-female' },
            { id: 'Genderless', label: 'None', variant: 'default', testId: 'attribute-filter-gender-none' },
          ]}
          selectedValue={attributeFilters.gender || ''}
          onValueChange={handleGenderChange}
        />
      </div>

      <div className="min-w-0">
        <div className="mb-1 flex items-center justify-between font-mono text-[10px] text-zinc-500">
          <span>HELD ITEM</span>
          {generation === 1 && <span className="text-[9px] text-zinc-600">[GEN II+]</span>}
        </div>
        <TacticalInput
          data-testid="attribute-filter-held-item"
          aria-label="Filter by held item"
          placeholder="Item name..."
          value={attributeFilters.heldItem || ''}
          onChange={handleHeldItemChange}
          onClear={handleClearHeldItem}
          className="h-9 py-0 pl-2 text-xs"
        />
      </div>
    </div>
  );
}
