import type { HTMLAttributes } from 'react';
import { cn } from '../../lib/utils';

export function Card({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        'rounded-[24px] border border-border/60 bg-white/70 p-5 shadow-sm backdrop-blur-sm transition dark:bg-slate-900/60',
        className,
      )}
      {...props}
    />
  );
}
