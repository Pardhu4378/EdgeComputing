import type { PredictedFaultClass } from './types';

export function downloadTextFile(
  filename: string,
  content: string,
  mimeType: string
): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function downloadBlobFile(filename: string, blob: Blob): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function rowsToCsv<T extends Record<string, unknown>>(rows: T[]): string {
  if (rows.length === 0) return '';
  const headers = Object.keys(rows[0]);
  const escape = (val: unknown) => {
    const s = String(val ?? '');
    if (s.includes(',') || s.includes('"') || s.includes('\n')) {
      return `"${s.replace(/"/g, '""')}"`;
    }
    return s;
  };
  return [
    headers.join(','),
    ...rows.map((r) => headers.map((h) => escape(r[h])).join(',')),
  ].join('\n');
}

export function conditionShortCode(condition: PredictedFaultClass): string {
  if (condition === 'Inner Race Fault') return 'IRF';
  if (condition === 'Outer Race Fault') return 'ORF';
  if (condition === 'Rolling Element Fault') return 'REF';
  return 'Normal';
}

export function conditionColor(condition: PredictedFaultClass): {
  text: string;
  hex: string;
  bgSoft: string;
  border: string;
  label: string;
} {
  if (condition === 'Inner Race Fault') {
    return {
      text: 'text-[#fb7185]',
      hex: '#f43f5e',
      bgSoft: 'bg-[#f43f5e]/12',
      border: 'border-[#f43f5e]/35',
      label: 'Critical fault',
    };
  }
  if (condition === 'Outer Race Fault') {
    return {
      text: 'text-[#fbbf24]',
      hex: '#f59e0b',
      bgSoft: 'bg-[#f59e0b]/12',
      border: 'border-[#f59e0b]/35',
      label: 'Warning fault',
    };
  }
  if (condition === 'Rolling Element Fault') {
    return {
      text: 'text-[#fb923c]',
      hex: '#f97316',
      bgSoft: 'bg-[#f97316]/12',
      border: 'border-[#f97316]/35',
      label: 'Ball/roller spall warning',
    };
  }
  return {
    text: 'text-[#34d399]',
    hex: '#10b981',
    bgSoft: 'bg-[#10b981]/12',
    border: 'border-[#10b981]/35',
    label: 'Nominal operation',
  };
}
