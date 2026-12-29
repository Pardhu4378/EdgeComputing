import React from 'react';

interface KpiMetricProps {
  label: string;
  value: string;
  unit?: string;
  subtext?: string;
  tone?: 'default' | 'nominal' | 'warning' | 'critical' | 'accent';
}

const TONE_CLASS: Record<NonNullable<KpiMetricProps['tone']>, string> = {
  default: 'text-[#f1f5f9]',
  nominal: 'text-[#34d399]',
  warning: 'text-[#fbbf24]',
  critical: 'text-[#fb7185]',
  accent: 'text-[#38bdf8]',
};

export const KpiMetric: React.FC<KpiMetricProps> = ({
  label,
  value,
  unit,
  subtext,
  tone = 'default',
}) => {
  return (
    <div className="rounded-lg border border-[#313b61] bg-[#222946] p-4 flex flex-col justify-between min-w-0">
      <div className="text-[12px] font-medium text-[#9aa6c4] truncate">{label}</div>
      <div className="mt-2 flex items-baseline gap-1.5 min-w-0">
        <span
          className={`font-mono tabular-nums text-[22px] sm:text-[24px] font-semibold leading-tight tracking-tight truncate ${TONE_CLASS[tone]}`}
        >
          {value}
        </span>
        {unit && (
          <span className="font-mono text-[11.5px] text-[#8d9ab8] shrink-0">
            {unit}
          </span>
        )}
      </div>
      {subtext && (
        <div className="mt-1.5 text-[11.5px] text-[#8d9ab8] font-mono tabular-nums truncate">
          {subtext}
        </div>
      )}
    </div>
  );
};
