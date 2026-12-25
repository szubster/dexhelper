import { CornerCrosshairs } from '@dexhelper/ui';
import { Link, type LinkProps } from '@tanstack/react-router';
import type React from 'react';

interface NavigationTabProps extends Omit<LinkProps, 'activeProps' | 'inactiveProps' | 'className'> {
  icon: React.ReactNode;
  label: string;
}

export function NavigationTab({ icon, label, ...props }: NavigationTabProps) {
  return (
    <Link
      {...props}
      activeProps={{
        className:
          'bg-[var(--theme-primary)] text-black border-[var(--theme-primary)] shadow-[inset_0_4px_10px_rgba(0,0,0,0.4)]',
        style: {
          backgroundImage:
            'repeating-linear-gradient(45deg, rgba(0,0,0,0.1) 0px, rgba(0,0,0,0.1) 2px, transparent 2px, transparent 4px)',
        },
      }}
      inactiveProps={{
        className: 'border-zinc-800 text-zinc-500 bg-black/60 hover:text-zinc-300 hover:bg-zinc-900',
      }}
      className="group focus-visible:tactical-focus relative flex min-w-fit flex-1 items-center justify-center gap-1 border border-dashed px-2 py-2 font-mono text-[10px] font-black tracking-normal uppercase transition-all xl:gap-1.5 xl:px-4 xl:tracking-[0.15em]"
    >
      <CornerCrosshairs className="h-1 w-1 border-current opacity-50" />
      <div className="shrink-0">{icon}</div>
      <span className="whitespace-nowrap">
        <span aria-hidden="true">[ </span>
        {label}
        <span aria-hidden="true"> ]</span>
      </span>
    </Link>
  );
}
