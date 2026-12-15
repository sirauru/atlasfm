import React from 'react';

interface FlexProps extends React.HTMLAttributes<HTMLDivElement> {
  direction?: 'row' | 'column';
  align?: 'start' | 'center' | 'end' | 'stretch';
  justify?: 'start' | 'center' | 'end' | 'between';
  gap?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  wrap?: boolean;
}

const GAP_MAP = {
  xs: 'gap-1.5',
  sm: 'gap-2.5',
  md: 'gap-4',
  lg: 'gap-6',
  xl: 'gap-8',
};

const ALIGN_MAP = {
  start: 'items-start',
  center: 'items-center',
  end: 'items-end',
  stretch: 'items-stretch',
};

const JUSTIFY_MAP = {
  start: 'justify-start',
  center: 'justify-center',
  end: 'justify-end',
  between: 'justify-between',
};

export function Flex({
  direction = 'row',
  align = 'stretch',
  justify = 'start',
  gap = 'md',
  wrap = false,
  className = '',
  children,
  ...rest
}: FlexProps) {
  return (
    <div
      className={`flex ${direction === 'column' ? 'flex-col' : 'flex-row'} ${ALIGN_MAP[align]} ${
        JUSTIFY_MAP[justify]
      } ${GAP_MAP[gap]} ${wrap ? 'flex-wrap' : ''} ${className}`}
      {...rest}
    >
      {children}
    </div>
  );
}

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  surface?: 'base' | 'elevated';
  padding?: 'none' | 'sm' | 'md' | 'lg';
}

const PAD_MAP = {
  none: 'p-0',
  sm: 'p-4',
  md: 'p-5 sm:p-6',
  lg: 'p-6 sm:p-8',
};

export function Card({
  surface = 'base',
  padding = 'md',
  className = '',
  children,
  ...rest
}: CardProps) {
  const bgClass =
    surface === 'elevated'
      ? 'bg-[var(--once-bg-elevated)]'
      : 'bg-[var(--once-bg-surface)]';

  return (
    <div
      className={`${bgClass} border border-[var(--once-border-hairline)] rounded-[var(--once-radius-lg)] ${PAD_MAP[padding]} ${className}`}
      {...rest}
    >
      {children}
    </div>
  );
}

export interface SegmentedOption<T extends string> {
  value: T;
  label: string;
}

interface SegmentedControlProps<T extends string> {
  options: SegmentedOption<T>[];
  value: T;
  onChange: (val: T) => void;
  ariaLabel: string;
  size?: 'sm' | 'md';
}

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
  size = 'md',
}: SegmentedControlProps<T>) {
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className="inline-flex items-center gap-1 p-1 rounded-[10px] bg-[#0E0E12] border border-[var(--once-border-hairline)]"
    >
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            role="tab"
            type="button"
            aria-selected={active}
            onClick={() => onChange(opt.value)}
            className={`whitespace-nowrap shrink-0 rounded-[7px] font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--once-accent)] ${
              size === 'sm' ? 'px-2.5 sm:px-3 py-1.5 text-xs' : 'px-3.5 py-2 text-xs sm:text-sm'
            } ${
              active
                ? 'bg-[#1D1D24] text-[var(--once-text-primary)] border border-[var(--once-border-strong)] shadow-sm'
                : 'text-[var(--once-text-secondary)] hover:text-[var(--once-text-primary)] border border-transparent'
            }`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

export function SkeletonBlock({ className = '' }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`animate-pulse rounded-md bg-white/[0.05] ${className}`}
    />
  );
}