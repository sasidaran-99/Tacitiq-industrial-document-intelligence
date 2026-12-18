import { useEffect, useState } from 'react';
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
import { Threads, Guide } from './Evidence';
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
        <small>Interview prompt</small>“{roles[i][1]}”<p>{roles[i][2]}</p>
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
            <small>Module guide</small>
            <h3>{title}</h3>
            <p>{copy}</p>
            {i === 1 && (
              <img loading="lazy" src="/pump-preview.jpg" alt="Pump assembly" />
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
        <span className="kicker">Investigation workflow</span>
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
            Explore the workflow before uploading a file. Workspace results can
            include heuristic fields or mock OCR.
          </p>
          <Guide page="document" />
        </div>
      </section>
      <section id="relationships" data-chapter className="wrapM bandM">
        <span className="kicker">Knowledge graph</span>
        <h2>Follow the evidence. Question the cause.</h2>
        <p>
          Choose an investigation mode. A connection suggests where to look
          next. Confirm it against the original record.
        </p>
        <Guide page="graph" />
      </section>
      <section id="digital-twin" data-chapter className="twinM">
        <Exhibit {...props} tour />
      </section>
      <section id="condition" data-chapter className="wrapM bandM">
        <span className="kicker">Asset intelligence</span>
        <h2>What changed around the same time?</h2>
        <p>
          Explore the asset dashboard workflow. The workspace uses generated
          telemetry and rule-based estimates.
        </p>
        <Guide page="condition" />
      </section>
      <section id="assistant" data-chapter className="lightBand bandM">
        <div className="wrapM pairM">
          <div>
            <span className="kicker">Operations assistant</span>
            <h2>Ask a better question.</h2>
            <p>
              Bring the inspection and its possible explanations into one
              conversation. Choose a starter question below. Workspace responses
              can use offline rules.
            </p>
          </div>
          <Guide page="assistant" />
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
