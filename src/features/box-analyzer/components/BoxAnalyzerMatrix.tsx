import type React from 'react';
import { cn } from '../../../utils/cn';
import type { MatrixColumn, MatrixRow } from '../types/matrix';
import { findBestStats } from '../utils/highlighting';

interface BoxAnalyzerMatrixProps {
  data: MatrixRow[];
  columns: MatrixColumn[];
  speciesNameById?: ReadonlyMap<number, string> | undefined;
  onSelectPokemon?: ((speciesId: number) => void) | undefined;
}

export function BoxAnalyzerMatrix({ data, columns, speciesNameById, onSelectPokemon }: BoxAnalyzerMatrixProps) {
  const highlights = findBestStats(data);

  const getStatClass = (baseClass: string, isBest: boolean | undefined) =>
    cn(
      baseClass,
      'rounded-none border border-transparent px-1 transition-colors',
      isBest && 'border-dashed border-emerald-500 bg-emerald-900/30 font-bold text-emerald-400',
    );

  const renderCell = (col: MatrixColumn, row: MatrixRow, idx: number): React.ReactNode => {
    switch (col.key) {
      case 'species': {
        const speciesName = speciesNameById?.get(row.pokemon.speciesId) ?? `#${row.pokemon.speciesId}`;
        const hasDistinctNickname =
          Boolean(row.pokemon.nickname) && row.pokemon.nickname?.toLowerCase() !== speciesName.toLowerCase();
        return (
          <td key={col.key} className="p-2">
            {onSelectPokemon ? (
              <button
                type="button"
                onClick={() => onSelectPokemon(row.pokemon.speciesId)}
                className="cursor-pointer text-left font-bold text-white uppercase hover:text-cyan-300"
              >
                {speciesName}
                {hasDistinctNickname && (
                  <span className="ml-1.5 text-[10px] font-normal text-cyan-400/80">"{row.pokemon.nickname}"</span>
                )}
              </button>
            ) : (
              <span className="font-bold text-white uppercase">
                {speciesName}
                {hasDistinctNickname && (
                  <span className="ml-1.5 text-[10px] font-normal text-cyan-400/80">"{row.pokemon.nickname}"</span>
                )}
              </span>
            )}
          </td>
        );
      }
      case 'location':
        return (
          <td key={col.key} className="p-2 text-zinc-400 uppercase">
            {row.pokemon.storageLocation}
          </td>
        );
      case 'level':
        return (
          <td key={col.key} className="p-2">
            Lvl {row.level}
          </td>
        );
      case 'gender':
        return (
          <td key={col.key} className="p-2">
            {row.gender || '-'}
          </td>
        );
      case 'dvs':
        return (
          <td key={col.key} className="p-2">
            <span className={getStatClass('text-emerald-400', highlights[idx]?.hp)}>{row.dvsIvs.hp}</span>/
            <span className={getStatClass('text-amber-400', highlights[idx]?.atk)}>{row.dvsIvs.atk}</span>/
            <span className={getStatClass('text-blue-400', highlights[idx]?.def)}>{row.dvsIvs.def}</span>/
            <span className={getStatClass('text-purple-400', highlights[idx]?.spa)}>{row.dvsIvs.spa}</span>/
            <span className={getStatClass('text-pink-400', highlights[idx]?.spd)}>{row.dvsIvs.spd}</span>/
            <span className={getStatClass('text-cyan-400', highlights[idx]?.spe)}>{row.dvsIvs.spe}</span>
          </td>
        );
      case 'total':
        return (
          <td key={col.key} className="p-2">
            <span className={getStatClass('text-emerald-500', highlights[idx]?.calculatedIvTotal)}>
              {row.calculatedIvTotal}
            </span>{' '}
            / <span className="text-cyan-500">{row.calculatedIvAverage.toFixed(1)}</span>
          </td>
        );
      case 'nature':
        return (
          <td key={col.key} className="p-2">
            {row.nature || '-'}
          </td>
        );
      case 'hiddenPower':
        return (
          <td key={col.key} className="p-2">
            {row.hiddenPower ? `${row.hiddenPower.type} (${row.hiddenPower.power})` : '-'}
          </td>
        );
      case 'shiny':
        return (
          <td key={col.key} className="p-2 text-amber-500">
            {row.isShiny ? '★ SHINY' : '-'}
          </td>
        );
      default:
        return (
          <td key={col.key} className="p-2">
            -
          </td>
        );
    }
  };

  return (
    <div data-testid="box-analyzer-matrix" className="tactical-panel w-full overflow-x-auto border-cyan-500/30 p-2">
      {data.length === 0 ? (
        <div className="py-12 text-center font-mono text-xs tracking-widest text-amber-400 uppercase">
          NO TARGETS FOUND IN DB
        </div>
      ) : (
        <table className="w-full text-left font-mono text-xs text-zinc-300">
          <thead>
            <tr className="border-b border-dashed border-cyan-500/30">
              {columns.map((col) => (
                <th key={col.key} className="p-2 font-bold text-cyan-500 uppercase">
                  {col.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.map((row, idx) => (
              <tr
                // biome-ignore lint/suspicious/noArrayIndexKey: Array index is stable and required for duplicates
                key={`${row.pokemon.storageLocation ?? 'box'}-${row.pokemon.speciesId}-${idx}`}
                className={cn(
                  'border-b border-dashed border-zinc-800/80 transition-colors hover:bg-zinc-900/80',
                  idx === data.length - 1 && 'border-none',
                )}
              >
                {columns.map((col) => renderCell(col, row, idx))}
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
