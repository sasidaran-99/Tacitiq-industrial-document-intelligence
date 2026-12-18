import { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  FileText,
  Network,
  Activity,
  MessagesSquare,
  Users,
  Boxes,
  Radio,
  Layers,
} from 'lucide-react';
import Exhibit, { type Display } from './Exhibit';
import { Threads, Extraction, Trace } from './Evidence';
const metrics: [string, string, number[]][] = [
  [
    'Vibration',
    'mm/s',
    [1.5, 1.7, 1.6, 1.9, 2, 1.8, 2.1, 2.4, 2.3, 2.9, 3.3, 3.1, 3.6],
  ],
  ['Temperature', '°C', [42, 42, 43, 43, 44, 45, 46, 46, 45, 47, 48, 48, 49]],
  [
    'Speed',
    'rpm',
    [
      1478, 1482, 1479, 1480, 1478, 1481, 1480, 1477, 1479, 1482, 1481, 1480,
      1479,
    ],
  ],
  ['Pressure', 'bar', [4, 4.1, 4, 4.2, 4.1, 4, 4, 3.9, 4, 4.1, 4, 4.1, 4]],
  ['Flow', 'm³/h', [82, 83, 82, 81, 83, 82, 81, 80, 82, 81, 80, 79, 81]],
];
function Telemetry() {
  const [key, set] = useState(0),
    [i, point] = useState(12);
  const [, unit, values] = metrics[key],
    lo = Math.min(...values),
    hi = Math.max(...values),
    y = (v: number) => 90 - (80 * (v - lo)) / (hi - lo),
    line = values.map((v, j) => j * 50 + ',' + y(v)).join(' ');
  return (
    <div className="teleM">
      <div className="assetM">
        <span className="micro">P-101 / Example record</span>
        <img loading="lazy" src="/pump-preview.jpg" alt="Centrifugal pump" />
        <h3>Drive-end inspection</h3>
        <p>
          Compare the vibration change with speed and flow over the same hour.
        </p>
        <small>Illustrative health score</small>
        <strong>85%</strong>
        <small>Failure estimates in the workspace use generated inputs.</small>
      </div>
      <div className="plotM">
        <div className="stepLine">
          {metrics.map(([name], j) => (
            <button key={name} aria-pressed={key === j} onClick={() => set(j)}>
              {name}
            </button>
          ))}
        </div>
        <output>
          {values[i]} {unit} <small>at +{i * 5} min</small>
        </output>
        <div
          className="chartM"
          onPointerMove={(e) => {
            const b = e.currentTarget.getBoundingClientRect();
            point(
              Math.max(
                0,
                Math.min(12, Math.round(((e.clientX - b.left) * 12) / b.width)),
              ),
            );
          }}
        >
          <svg
            viewBox="0 0 600 100"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="washM" x2="0" y2="1">
                <stop stopColor="var(--interactive)" stopOpacity=".32" />
                <stop offset="1" stopColor="var(--interactive)" stopOpacity="0" />
              </linearGradient>
            </defs>
            <polygon points={'0,100 ' + line + ' 600,100'} fill="url(#washM)" />
            <polyline
              key={key}
              points={line}
              pathLength="1"
              fill="none"
              stroke="var(--interactive)"
              strokeWidth="2.6"
              vectorEffect="non-scaling-stroke"
            />
            <line
              x1={i * 50}
              x2={i * 50}
              y2="100"
              stroke="var(--text)"
              strokeDasharray="2 2"
            />
          </svg>
          {[hi, (hi + lo) / 2, lo].map((v) => (
            <small key={v} style={{ top: y(v) + '%' }}>
              {+v.toFixed(2)}
            </small>
          ))}
          <span
            className="sampleM"
            style={{ left: (i / 12) * 100 + '%', top: y(values[i]) + '%' }}
            title={values[i] + ' ' + unit + ' at +' + i * 5 + ' min'}
          />
        </div>
        <div className="ticksM">
          <span>0 min</span>
          <span>15</span>
          <span>30</span>
          <span>45</span>
          <span>60 min</span>
        </div>
        <input
          type="range"
          min="0"
          max="12"
          aria-label="Inspect sample"
          aria-valuetext={values[i] + ' ' + unit + ' at ' + i * 5 + ' minutes'}
          value={i}
          onChange={(e) => point(+e.target.value)}
        />
        <small>
          Illustrative series · Move across the plot or use the slider.
        </small>
      </div>
    </div>
  );
}
function Conversation({ paused }: { paused: boolean }) {
  const [step, set] = useState(0),
    [play, run] = useState(false),
    ref = useRef<HTMLDivElement>(null),
    [visible, see] = useState(false);
  useEffect(() => {
    const o = new IntersectionObserver(([e]) => see(e.isIntersecting));
    o.observe(ref.current!);
    return () => o.disconnect();
  }, []);
  useEffect(() => {
    if (!visible || paused || !play || step === 3) return;
    const t = setTimeout(() => set(step + 1), 1700);
    return () => clearTimeout(t);
  }, [step, visible, paused, play]);
  return (
    <div className="dialogM" ref={ref}>
      <small>P-101 / Scripted conversation</small>
      <h3>Why did vibration increase near the drive?</h3>
      <div aria-live="polite">
        {step > 0 && (
          <p>
            <b>Observation</b> The example inspection note locates the change
            near the bearing. Speed stays close to its starting value in the
            sample series.
          </p>
        )}
        {step > 1 && (
          <p>
            <b>Possible explanation</b> The example graph points to
            misalignment. The observation alone cannot confirm it.
          </p>
        )}
        {step > 2 && (
          <p>
            <b>Review next</b> Compare the original wording with the linked
            procedure and ask the shift lead what changed.
          </p>
        )}
      </div>
      <div className="stepLine">
        <button
          disabled={paused}
          onClick={() => {
            if (step === 3) set(0);
            run(step === 3 || !play);
          }}
        >
          {step === 3 ? 'Replay' : play ? 'Pause' : 'Play example'}
        </button>
        <button
          onClick={() => {
            run(false);
            set(step === 3 ? 0 : step + 1);
          }}
        >
          {step === 3 ? 'Start over' : 'Next response'}
        </button>
      </div>
      <div className="sourceM">
        <a href="#document">Inspection note ↗</a>
        <a href="#relationships">Possible causes ↗</a>
        <a href="#people">Ask an expert ↗</a>
      </div>
    </div>
  );
}
const roles = [
  [
    'Shift operator',
    'What changed before the reading?',
    'Capture operating context in a shift note.',
  ],
  [
    'Maintenance specialist',
    'Which earlier inspection would you compare?',
    'Connect the explanation to the alignment procedure.',
  ],
  [
    'Incoming technician',
    'How would you check that interpretation?',
    'Plan a walkthrough and record the questions that remain.',
  ],
];
function People() {
  const [i, set] = useState(0);
  return (
    <div className="peopleM">
      <div>
        {roles.map(([name], j) => (
          <button key={name} aria-pressed={i === j} onClick={() => set(j)}>
            <span>{j + 1}</span>
            {name}
            <ArrowRight />
          </button>
        ))}
      </div>
      <blockquote key={i}>
        <small>Illustrative interview prompt / P-101</small>“{roles[i][1]}”
        <p>{roles[i][2]}</p>
      </blockquote>
    </div>
  );
}
const modules = [
  [
    Layers,
    'Command Center',
    'Start with fleet health, incidents and recent documents.',
    'explore',
  ],
  [
    Boxes,
    'Digital Twin 3D',
    'Separate the assembly and select a component.',
    'digital-twin',
  ],
  [
    Network,
    'Knowledge Graph',
    'Follow a relationship to its source.',
    'relationships',
  ],
  [
    Activity,
    'Asset Dashboard',
    'Compare measurements and estimated risk.',
    'condition',
  ],
  [
    FileText,
    'Document Intelligence',
    'Review extracted fields beside an equipment reference.',
    'document',
  ],
  [
    MessagesSquare,
    'Operations Assistant',
    'Ask a question in equipment context.',
    'assistant',
  ],
  [
    Users,
    'Workforce Planning',
    'Plan an interview with an experienced colleague.',
    'people',
  ],
  [
    Radio,
    'Live Event Console',
    'Inspect broker messages and related records.',
    'events',
  ],
] as const;
function Capabilities() {
  const [i, set] = useState(0),
    [, title, copy, id] = modules[i];
  return (
    <section id="capabilities" data-chapter className="bandM">
      <div className="wrapM">
        <span className="kicker">Platform capabilities</span>
        <h2>One workspace for the investigation.</h2>
        <div className="catalogM">
          <div>
            {modules.map(([Icon, name], j) => (
              <button key={name} aria-pressed={i === j} onClick={() => set(j)}>
                <Icon />
                {name}
                <ArrowRight />
              </button>
            ))}
          </div>
          <div className="previewM" key={id}>
            <small>Illustrative workspace preview</small>
            <h3>{title}</h3>
            <p>{copy}</p>
            {i === 0 ? (
              <div className="miniFleet">
                {['P-101', 'K-201', 'E-205'].map((n, j) => (
                  <span key={n}>
                    {n}
                    <meter
                      aria-label={n + ' example health'}
                      value={[85, 92, 78][j]}
                      max="100"
                    />
                    {[85, 92, 78][j]}%
                  </span>
                ))}
              </div>
            ) : i === 1 ? (
              <img loading="lazy" src="/pump-preview.jpg" alt="Pump assembly" />
            ) : i === 2 ? (
              <div className="miniPath">P-101 → Inspection → Vibration</div>
            ) : i === 3 ? (
              <svg viewBox="0 0 260 60" aria-label="Example vibration series">
                <polyline
                  points={metrics[0][2]
                    .map((v, j) => j * 21 + ',' + (79 - v * 20))
                    .join(' ')}
                  fill="none"
                  stroke="var(--interactive)"
                  strokeWidth="2"
                />
              </svg>
            ) : (
              <div className="miniPath">
                {
                  [
                    'Tag · P-101 / Finding · Vibration',
                    '“Which record mentions the drive?”',
                    'Shift operator → Interview → Walkthrough',
                    'DocumentUploaded → DocumentProcessed',
                  ][i - 4]
                }
              </div>
            )}
            <a className="textM" href={i === 7 ? '#login' : '#' + id}>
              {i === 7 ? 'Sign in to inspect events' : 'Explore this workflow'}{' '}
              <ArrowRight />
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
const services = [
  ['PostgreSQL / pgvector', 'Records and document vectors'],
  ['Neo4j', 'Equipment relationships'],
  ['Redis', 'Cache and transient state'],
  ['AI integration', 'Configured provider or offline responses'],
];
export default function Story(props: Display) {
  useEffect(() => {
    const id = location.hash.slice(1);
    if (id && id !== 'home')
      document.getElementById(id)?.scrollIntoView({ behavior: 'instant' });
  }, []);
  return (
    <>
      <section id="explore" data-chapter className="wrapM bandM centerM">
        <span className="kicker">
          The P-101 investigation / Illustrative walkthrough
        </span>
        <h2>One pump. Six places to look.</h2>
        <p>
          A shift note mentions vibration. The inspection lives in a file. The
          person who remembers the last repair is about to change shifts. Start
          by bringing their evidence together.
        </p>
        <Threads />
      </section>
      <section id="document" data-chapter className="lightBand bandM">
        <div className="wrapM">
          <span className="kicker">Document intelligence</span>
          <h2>From a line in a report to a searchable asset.</h2>
          <p>
            Step through an example extraction. No file is processed here.
            Workspace results can include heuristic fields or mock OCR.
          </p>
          <Extraction paused={props.paused} />
        </div>
      </section>
      <section id="relationships" data-chapter className="wrapM bandM">
        <span className="kicker">Knowledge graph</span>
        <h2>Follow the evidence. Question the cause.</h2>
        <p>
          Select a node or trace the example path. A connection suggests where
          to look next. Confirm it against the original record.
        </p>
        <Trace paused={props.paused} />
      </section>
      <section id="digital-twin" data-chapter className="twinM">
        <Exhibit {...props} tour />
      </section>
      <section id="condition" data-chapter className="wrapM bandM">
        <span className="kicker">Asset intelligence</span>
        <h2>What changed around the same time?</h2>
        <p>
          Compare five illustrative signals from the same hour. The workspace
          uses generated telemetry and rule-based estimates.
        </p>
        <Telemetry />
      </section>
      <section id="assistant" data-chapter className="lightBand bandM">
        <div className="wrapM pairM">
          <div>
            <span className="kicker">Operations assistant</span>
            <h2>Ask a better question.</h2>
            <p>
              Bring the inspection and its possible explanations into one
              conversation. This scripted example makes no AI requests.
              Workspace responses can use offline rules.
            </p>
          </div>
          <Conversation paused={props.paused} />
        </div>
      </section>
      <section id="people" data-chapter className="wrapM bandM">
        <span className="kicker">Workforce planning</span>
        <h2>Keep the reasoning behind the repair.</h2>
        <p>
          Choose a perspective to plan a knowledge transfer interview. In the
          workspace, capture sessions are saved locally in your browser.
        </p>
        <People />
      </section>
      <Capabilities />
      <section id="architecture" data-chapter className="wrapM bandM">
        <span className="kicker">How it works</span>
        <h2>Behind the investigation.</h2>
        <div className="architectureM">
          <div>
            React workspace<small>HTTP requests · WebSocket events</small>
          </div>
          <i />
          <div>
            Spring Boot<small>Application services · STOMP</small>
          </div>
          <i />
          <ul>
            {services.map(([n, d]) => (
              <li key={n}>
                {n}
                <small>{d}</small>
              </li>
            ))}
          </ul>
        </div>
      </section>
      <section data-chapter id="begin" className="closingM">
        <div className="wrapM">
          <span className="kicker">TacitIQ / Intelligence in motion</span>
          <h2>
            Connect the machine.
            <br />
            <em>Keep the knowledge.</em>
          </h2>
          <p>
            Start with an asset. Follow its records. Bring the next person into
            the investigation.
          </p>
          <div className="actionsM">
            <a className="ctaM" href="#login">
              Open workspace <ArrowRight />
            </a>
            <a href="#login">Sign in</a>
          </div>
        </div>
      </section>
    </>
  );
}
