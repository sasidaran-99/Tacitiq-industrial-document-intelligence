import { useEffect, useRef, useState } from 'react';
import {
  FileText,
  Network,
  ArrowRight,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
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
        <strong>P-101</strong>
        <small>One shared equipment tag</small>
      </div>
    </div>
  );
}
function useSequence(count: number, paused: boolean) {
  const ref = useRef<HTMLDivElement>(null),
    [step, set] = useState(0),
    [manual, hold] = useState(false);
  useEffect(() => {
    if (
      paused ||
      manual ||
      matchMedia('(prefers-reduced-motion:reduce)').matches
    )
      return;
    let frame = 0;
    const read = () => {
      frame = 0;
      const r = ref.current?.getBoundingClientRect();
      if (r)
        set(
          Math.max(
            0,
            Math.min(
              count - 1,
              Math.floor(
                ((innerHeight * 0.79 - r.top) / (innerHeight * 0.56)) * count,
              ),
            ),
          ),
        );
    };
    const move = () => {
      if (!frame) frame = requestAnimationFrame(read);
    };
    read();
    window.addEventListener('scroll', move, { passive: true });
    return () => {
      window.removeEventListener('scroll', move);
      cancelAnimationFrame(frame);
    };
  }, [count, manual, paused]);
  return {
    ref,
    step,
    choose: (i: number) => {
      hold(true);
      set(i);
    },
  };
}
const fields = [
  ['Equipment', 'P-101 · Centrifugal pump'],
  ['Observation', 'Unusual vibration near the drive-end bearing'],
  ['Reference', 'Alignment inspection procedure'],
];
export function Extraction({ paused }: { paused: boolean }) {
  const { ref, step, choose } = useSequence(4, paused);
  return (
    <div ref={ref} className="extractM">
      <div className="stepLine">
        {['Source', 'Identify', 'Extract', 'Connect'].map((s, i) => (
          <button key={s} aria-pressed={step === i} onClick={() => choose(i)}>
            {s}
          </button>
        ))}
      </div>
      <div className="paperM">
        <header>
          <FileText /> Inspection note <small>Example</small>
        </header>
        <h3>Rotating equipment</h3>
        {fields.map(([k, v]) => (
          <p key={k}>
            <small>{k}</small>
            <mark className={step ? 'marked' : ''}>{v}</mark>
          </p>
        ))}
        <div className="scanM" key={step} />
      </div>
      <div className="outputM" key={'output' + step}>
        <span className="micro">Processing preview</span>
        <h3>
          {
            [
              'Read the original note',
              'Locate equipment and findings',
              'Review extracted fields',
              'Follow the equipment reference',
            ][step]
          }
        </h3>
        {step < 2 ? (
          <p>
            {step
              ? 'Highlighted phrases are candidates. A reviewer can compare each one with the original.'
              : 'The same note contains an equipment identifier, an observation and a procedure reference.'}
          </p>
        ) : (
          fields.map(([k, v]) => (
            <p key={k}>
              <small>{k}</small>
              {v}
            </p>
          ))
        )}
        {step === 3 ? (
          <a href="#relationships" className="textM">
            <Network />
            Trace P-101 <ArrowRight />
          </a>
        ) : (
          <button onClick={() => choose(step + 1)}>
            Next stage <ArrowRight />
          </button>
        )}
      </div>
    </div>
  );
}
const nodes = [
  [
    'Asset',
    'P-101',
    'Start with the pump tag shared by the record and the equipment register.',
  ],
  [
    'Document',
    'Inspection note',
    'The note describes vibration near the drive end. It does not establish a cause.',
  ],
  [
    'Incident',
    'Vibration',
    'Use the observation to find related incidents and review their context.',
  ],
  [
    'Possible cause',
    'Misalignment',
    'A candidate explanation to investigate. The graph cannot confirm it.',
  ],
  [
    'Procedure',
    'Alignment review',
    'Check which approved procedure applies to this asset.',
  ],
  [
    'Safety',
    'Safety file',
    'Confirm the current site requirements with the responsible team.',
  ],
];
const edges = [
  [0, 1, 'has record'],
  [1, 2, 'reports'],
  [2, 3, 'suggests'],
  [3, 4, 'review'],
  [4, 5, 'references'],
] as const;
const pos = [
  [16, 50],
  [42, 18],
  [42, 82],
  [68, 50],
  [86, 18],
  [86, 82],
];
export function Trace({ paused }: { paused: boolean }) {
  const { ref, step, choose } = useSequence(6, paused);
  return (
    <div ref={ref} className="traceM">
      <div className="mapM">
        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <defs>
            <marker
              id="headM"
              markerWidth="5"
              markerHeight="5"
              refX="4"
              refY="2.5"
              orient="auto"
            >
              <path d="M0 0L5 2.5L0 5Z" fill="var(--interactive)" />
            </marker>
          </defs>
          {edges.map(([a, b, label], i) => {
            const [x, y] = pos[a],
              [u, v] = pos[b],
              mid = (x + u) / 2;
            return (
              <path
                key={label}
                className={step > i ? 'traced' : ''}
                markerMid="url(#headM)"
                pathLength="1"
                d={`M${x} ${y} L${mid} ${(y + v) / 2} L${u} ${v}`}
              />
            );
          })}
        </svg>
        {nodes.map(([type, name], i) => (
          <button
            key={type}
            style={{ left: pos[i][0] + '%', top: pos[i][1] + '%' }}
            className={i <= step ? 'reached' : ''}
            aria-pressed={step === i}
            onClick={() => choose(i)}
          >
            <small>{type}</small>
            {name}
          </button>
        ))}
      </div>
      <div className="traceInfo">
        <span className="micro">Example path / {step + 1} of 6</span>
        <div key={step}>
          <small>
            {step
              ? nodes[step - 1][1] + ' → ' + edges[step - 1][2]
              : 'Starting equipment'}
          </small>
          <h3>{nodes[step][1]}</h3>
          <p>{nodes[step][2]}</p>
        </div>
        <div className="stepLine">
          <button
            aria-label="Previous relationship"
            disabled={!step}
            onClick={() => choose(step - 1)}
          >
            <ChevronLeft />
          </button>
          <button disabled={step === 5} onClick={() => choose(step + 1)}>
            Next link <ChevronRight />
          </button>
          <button
            aria-label="Replay path"
            title="Replay path"
            onClick={() => choose(0)}
          >
            <RotateCcw />
          </button>
        </div>
      </div>
    </div>
  );
}
