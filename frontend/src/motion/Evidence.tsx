import { link } from '../api/data';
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
function Schematic({
  page,
  step,
}: {
  page: keyof typeof guides;
  step: number;
}) {
  const points = [
    [74, 124],
    [155, 55],
    [178, 188],
    [252, 117],
    [340, 54],
    [355, 195],
    [423, 118],
  ];
  const active = [
    [0, 1, 2],
    [2, 3, 5],
    [3, 4, 6],
  ][step];
  return (
    <svg
      aria-hidden="true"
      className="schematic"
      viewBox="0 0 490 250"
      stroke="currentColor"
      strokeWidth="2"
      fill="none"
    >
      {page === 'document' ? (
        [2, 1, 0].map((i) => (
          <g
            key={i}
            transform={`translate(${140 + i * 44} ${52 - i * 13}) skewY(-6)`}
            stroke={i === 2 - step ? 'var(--ai)' : 'currentColor'}
          >
            <rect width="132" height="184" rx="9" fill="var(--surface)" />
            <path d="M18 26h45m-45 26h96m-96 15h77m-77 15h83m-83 15h59M18 148h84m-84 15h50" />
            <rect
              x="16"
              y="110"
              width="98"
              height="23"
              rx="4"
              fill="currentColor"
              fillOpacity=".12"
            />
          </g>
        ))
      ) : page === 'graph' ? (
        <>
          {[
            [0, 1],
            [0, 2],
            [1, 3],
            [2, 3],
            [3, 4],
            [3, 5],
            [4, 6],
            [5, 6],
            [1, 4],
          ].map(([a, b]) => (
            <line
              key={a * 10 + b}
              x1={points[a][0]}
              y1={points[a][1]}
              x2={points[b][0]}
              y2={points[b][1]}
              opacity={active.includes(a) && active.includes(b) ? 1 : 0.32}
              strokeDasharray="6 5"
            />
          ))}
          {points.map(([x, y], i) => (
            <g
              key={i}
              transform={`translate(${x} ${y})`}
              opacity={active.includes(i) ? 1 : 0.4}
            >
              <circle r={i === 3 ? 32 : 22} fill="var(--surface)" />
              <circle
                r="10"
                fill={active.includes(i) ? 'var(--ai)' : 'currentColor'}
              />
            </g>
          ))}
        </>
      ) : (
        <g transform="translate(245 136)">
          {Array.from({ length: 61 }, (_, i) => (
            <path
              key={i}
              transform={`rotate(${4 * i - 120})`}
              d={i % 5 ? 'M0 -111v12' : 'M0 -111v24'}
              opacity={i % 5 ? 0.5 : 1}
            />
          ))}
          <circle r="65" strokeDasharray="1 5" />
          <path
            d="M-50 0H-25L-14 -18L0 24L15 -30L24 0H50"
            stroke="var(--ai)"
            strokeWidth="4"
          />
          <circle
            r="81"
            strokeWidth="8"
            strokeDasharray="115 400"
            stroke="var(--ai)"
            transform={`rotate(${step * 78 - 208})`}
          />
        </g>
      )}
    </svg>
  );
}
export function Guide({ page }: { page: keyof typeof guides }) {
  const items = Object.keys(guides[page]);
  const [choice, set] = useState(items[0]);
  const content: Record<string, string> = guides[page];
  return (
    <div
      className={
        'processGuide ' + (page === 'assistant' ? '' : 'illustratedGuide')
      }
    >
      {page !== 'assistant' && (
        <Schematic
          key={choice + '-art'}
          page={page}
          step={items.indexOf(choice)}
        />
      )}
      <Switcher
        label={page + ' workflow'}
        items={items}
        value={choice}
        change={set}
      />
      <p key={choice} aria-live="polite">
        {content[choice]}
      </p>
      <a
        href={
          {
            assistant: link('chat', content[choice]),
            document: link('documents', choice === 'Upload' ? 'upload' : ''),
            graph: link('graph'),
            condition: link('dashboard'),
          }[page]
        }
      >
        {page === 'assistant' ? 'Use this question' : 'Open workspace'} ↗
      </a>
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
