const nf = new Intl.NumberFormat('pt-BR');
export const num = (n: number) => nf.format(Math.floor(n));
export const pct = (f: number) => `${Math.floor(Math.min(1, Math.max(0, f)) * 100)}%`;
export const secs = (ms: number) => `${(ms / 1000).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} s`;

export function duration(ms: number): string {
  const m = Math.floor(ms / 60_000);
  const h = Math.floor(m / 60);
  if (h > 0) return `${h} h ${m % 60} min`;
  if (m > 0) return `${m} min`;
  return `${Math.floor(ms / 1000)} s`;
}

export const perHour = (ms: number) => 3_600_000 / ms;
