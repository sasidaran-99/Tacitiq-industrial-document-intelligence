import type { ReactNode } from 'react';
export function Panel({
  title,
  children,
  action,
}: {
  title: string;
  children: ReactNode;
  action?: ReactNode;
}) {
  return (
    <section className="plate">
      <header className="line">
        <h2>{title}</h2>
        {action}
      </header>
      {children}
    </section>
  );
}
export function State({
  data,
  error,
  refresh,
}: {
  data?: unknown;
  error?: string;
  refresh: () => void;
}) {
  return error ? (
    <p role="alert">
      {error} <button onClick={refresh}>Retry</button>
    </p>
  ) : !data ? (
    <p role="status" className="pulse">
      Loading records…
    </p>
  ) : Array.isArray(data) && !data.length ? (
    <p>No records available.</p>
  ) : null;
}
export function Metric({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="metric">
      <small>{label}</small>
      <strong>{value}</strong>
    </div>
  );
}
export function Bar({ value }: { value: number }) {
  return (
    <span className="meter">
      <i style={{ width: Math.max(0, Math.min(100, value * 100)) + '%' }} />
    </span>
  );
}
export function Select({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: string[];
  value: string;
  onChange: (s: string) => void;
}) {
  return (
    <select
      aria-label={label}
      value={value}
      onChange={(e) => onChange(e.target.value)}
    >
      {options.map((o) => (
        <option key={o}>{o}</option>
      ))}
    </select>
  );
}
