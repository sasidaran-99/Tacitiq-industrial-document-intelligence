import { useRef } from 'react';
import {
  Box,
  Cog,
  Wind,
  ArrowLeftRight,
  Container,
  FileText,
  ChevronRight,
} from 'lucide-react';
import { link, type Doc } from '../api/data';
export function EquipmentIcon({ type }: { type: string }) {
  const Icon = /pump|motor/i.test(type)
    ? Cog
    : /compressor/i.test(type)
      ? Wind
      : /exchanger/i.test(type)
        ? ArrowLeftRight
        : /vessel|separator/i.test(type)
          ? Container
          : Box;
  return (
    <span className="glyph">
      <Icon size={19} />
    </span>
  );
}
export function Filename({ name }: { name: string }) {
  return (
    <span className="filename" title={name}>
      {name}
    </span>
  );
}
export function Badge({ value }: { value: string }) {
  return (
    <span className="badge" data-value={value}>
      {value || 'Unknown'}
    </span>
  );
}
export function DocumentRow({ doc }: { doc: Doc }) {
  return (
    <a className="row fileRow" href={link('documents', doc.id)}>
      <FileText size={18} />
      <span>
        <Filename name={doc.title} />
        <small>
          {doc.docType} · {doc.embeddingStatus}
        </small>
      </span>
      <ChevronRight size={15} />
    </a>
  );
}
export function Switcher({
  label,
  items,
  value,
  change,
}: {
  label: string;
  items: string[];
  value: string;
  change: (v: string) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  return (
    <div
      className="switcher"
      role="group"
      aria-label={label}
      ref={ref}
      onKeyDown={(e) => {
        if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return;
        e.preventDefault();
        const i =
          e.key === 'Home'
            ? 0
            : e.key === 'End'
              ? items.length - 1
              : (items.indexOf(value) +
                  (e.key === 'ArrowRight' ? 1 : -1) +
                  items.length) %
                items.length;
        change(items[i]);
        ref.current?.querySelectorAll('button')[i]?.focus();
      }}
    >
      {items.map((v) => (
        <button
          type="button"
          key={v}
          aria-pressed={value === v}
          onClick={() => change(v)}
        >
          {v}
        </button>
      ))}
    </div>
  );
}

const origins = {
  registered: 'Registered',
  sample: 'Simulated/Sample',
  heuristic: 'Heuristic extraction',
  mock: 'Mock OCR',
  ai: 'AI-generated',
  offline: 'Rule-based (offline)',
  verified: 'Verified source',
  estimate: 'Predictive estimate',
};
export function Origin({ kind }: { kind: keyof typeof origins }) {
  return (
    <span className="origin" data-kind={kind}>
      {origins[kind]}
    </span>
  );
}
