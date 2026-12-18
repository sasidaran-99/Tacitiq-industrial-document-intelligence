import { useState } from 'react';
import { Switcher } from '../ui/precision';

const guides = {
  document: {
    Upload:
      'Choose a file and its category. Transfer progress tracks bytes sent.',
    Extract:
      'Review returned fields against the original. Extraction can include heuristic rules and mock OCR.',
    Connect:
      'Open matching asset records and inspect any document references returned by the graph.',
  },
  graph: {
    Network:
      'Explore entity families, collapse a group or fit the graph to the viewport.',
    Focus:
      'Start from an equipment tag. Follow one hop, then expand to a second.',
    'Root cause':
      'Inspect explicit incident-to-failure links. Confirm each one against the original record.',
  },
  condition: {
    Telemetry:
      'Switch measurements and inspect individual timestamps. The server generates these samples.',
    Forecast: 'Review rule-based failure estimates and their reported drivers.',
    Records: 'Compare related incidents, documents and maintenance records.',
  },
  assistant: {
    Maintenance:
      'Which maintenance records are available for the selected equipment?',
    Safety: 'Which indexed documents mention safety procedures?',
    Incidents: 'What incidents are associated with this asset?',
  },
};
export function Guide({ page }: { page: keyof typeof guides }) {
  const items = Object.keys(guides[page]);
  const [choice, set] = useState(items[0]);
  const content: Record<string, string> = guides[page];
  return (
    <div className="processGuide">
      <Switcher
        label={page + ' workflow'}
        items={items}
        value={choice}
        change={set}
      />
      <p key={choice} aria-live="polite">
        {content[choice]}
      </p>
      <a href="#login">Open workspace ↗</a>
    </div>
  );
}
const sources = [
  'Shift notes',
  'Inspection record',
  'Maintenance procedure',
  'Safety file',
  'Asset register',
  'Operator experience',
];
export function Threads() {
  return (
    <div className="threads">
      {sources.map((s, i) => (
        <span key={s} style={{ gridRow: i + 1 }}>
          {s}
        </span>
      ))}
      <svg viewBox="0 0 500 300" preserveAspectRatio="none" aria-hidden="true">
        {sources.map((s, i) => (
          <path
            key={s}
            pathLength="1"
            d={
              'M0 ' +
              (25 + i * 50) +
              ' C230 ' +
              (25 + i * 50) +
              ' 240 150 450 150 H500'
            }
          />
        ))}
      </svg>
      <div>
        <strong>Asset</strong>
        <small>One shared equipment tag</small>
      </div>
    </div>
  );
}
