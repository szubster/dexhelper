import { TacticalInput } from '@dexhelper/ui';
import { Fingerprint } from 'lucide-react';
import type React from 'react';
import { useRef, useState, useTransition } from 'react';
import { useStore } from '../../store';

export function MultiBoxSearchInput() {
  const inputRef = useRef<HTMLInputElement>(null);
  const searchTerm = useStore((s) => s.searchTerm);
  const setSearchTerm = useStore((s) => s.setSearchTerm);

  const [isPending, startTransition] = useTransition();
  const [localSearchTerm, setLocalSearchTerm] = useState(searchTerm);

  if (searchTerm !== localSearchTerm && !isPending) {
    setLocalSearchTerm(searchTerm);
  }

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setLocalSearchTerm(val);
    startTransition(() => {
      setSearchTerm(val);
    });
  };

  const handleClearSearch = () => {
    setLocalSearchTerm('');
    startTransition(() => {
      setSearchTerm('');
    });
    inputRef.current?.focus();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape' && localSearchTerm) {
      handleClearSearch();
    }
  };

  return (
    <div className="flex w-full flex-col gap-1">
      <div className="mb-0.5 flex items-center gap-2">
        <Fingerprint size={10} className="text-cyan-500" />
        <span className="font-mono text-[8px] tracking-widest text-cyan-500 uppercase">Box Search Active</span>
        {(localSearchTerm || isPending) && (
          <span className="animate-pulse font-mono text-[8px] tracking-widest text-cyan-300 uppercase">
            {'// '}
            {isPending ? 'PROCESSING_QUERY...' : 'QUERY_LOCKED'}
          </span>
        )}
        <div className="ml-auto h-1 w-1 animate-pulse bg-cyan-400 shadow-[0_0_5px_rgba(34,211,238,1)]" />
      </div>
      <TacticalInput
        ref={inputRef}
        type="text"
        data-testid="multi-box-search-input"
        placeholder="[ ENTER NICKNAME, OT, SPECIES OR #ID ]"
        aria-label="Search boxes by nickname, OT, or species"
        value={localSearchTerm}
        onChange={handleSearchChange}
        onKeyDown={handleKeyDown}
        onClear={handleClearSearch}
        containerClassName="w-full"
        className="!border-cyan-500/50 !bg-cyan-950/20 font-mono text-cyan-50 transition-all placeholder:text-cyan-700/60 hover:bg-cyan-950/30 focus:!border-cyan-300 focus:!bg-cyan-950/40"
      />
    </div>
  );
}
