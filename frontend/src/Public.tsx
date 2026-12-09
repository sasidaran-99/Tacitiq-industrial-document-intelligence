import { lazy, Suspense, useEffect, useState, type ReactNode } from 'react';
import {
  ArrowRight,
  Box,
  FileText,
  Network,
  Activity,
  MessagesSquare,
  Users,
  Layers,
} from 'lucide-react';
import type { Part } from './components/pumpModel';
import { ModuleBoundary, Loading } from './ui/controls';
import './public.css';
const Scene = lazy(() => import('./components/Scene'));
const chapters = [
  [
    Layers,
    'Find the missing context',
    'An equipment tag can appear in a shift note, an inspection record and a maintenance procedure. Start with the machine they describe.',
    'Motor',
  ],
  [
    FileText,
    'Read the inspection record',
    'Upload an operating procedure or inspection file. Follow processing and review extracted tags, findings and references.',
    'Bearings',
  ],
  [
    Network,
    'Follow a relationship',
    'Trace a tagged asset through incidents, failure modes and linked procedures. Inspect each connection before drawing a conclusion.',
    'Shaft',
  ],
  [
    Activity,
    'Inspect asset condition',
    'Compare health records across the fleet and examine generated telemetry alongside model estimates.',
    'Coupling',
  ],
  [
    Box,
    'Look inside the assembly',
    'Separate the pump into components and inspect the impeller behind the casing in an illustrative engineering model.',
    'Impeller',
  ],
  [
    MessagesSquare,
    'Question the evidence',
    'Ask about the asset, inspect returned references and compare the answer with the source record.',
    'Volute',
  ],
  [
    Users,
    'Keep expertise on site',
    'Identify knowledge at risk and plan a capture session with the people who know the equipment.',
    'Pipework',
  ],
] as const;
export default function Public({ form }: { form: ReactNode }) {
  const [login, set] = useState(location.hash === '#login'),
    [part, select] = useState<Part>('Volute'),
    [step, show] = useState(0),
    [inside, cut] = useState(false);
  useEffect(() => {
    const change = () => {
      set(location.hash === '#login');
      if (location.hash !== '#explore') window.scrollTo(0, 0);
    };
    window.addEventListener('hashchange', change);
    return () => window.removeEventListener('hashchange', change);
  }, []);
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (e.isIntersecting)
            show(Number((e.target as HTMLElement).dataset.step));
        }),
      { rootMargin: '-30% 0px -35%' },
    );
    document
      .querySelectorAll('[data-step]')
      .forEach((n) => observer.observe(n));
    return () => observer.disconnect();
  }, [login]);
  const [interactive, activate] = useState(
    () => !matchMedia('(max-width: 760px)').matches,
  );
  const notes: Record<Part, string> = {
    Motor: 'Drive end / compare speed with the equipment record',
    Bearings: 'Bearing inspection / trace vibration findings to a procedure',
    Volute: 'Pump casing / connect an inspection note to the asset',
    Impeller: 'Internal rotor / inspect the flow path in the twin',
    Coupling: 'Drive train / review alignment records',
    Shaft: 'Power transfer / inspect connected components',
    Pipework: 'Inlet and discharge / review equipment drawings',
    Base: 'Support frame / review installation records',
  };
  const visual = (
    <div className="exhibit gridfield">
      <div className="line">
        <span className="eyebrow">FIG. 01 / Centrifugal pump</span>
        <small>Illustrative model</small>
      </div>
      {login || !interactive ? (
        <>
          <img
            className="poster"
            src="/pump-preview.jpg"
            alt="Illustrative centrifugal pump and electric drive assembly"
          />
          {!login && (
            <button className="primary" onClick={() => activate(true)}>
              Explore interactive 3D
            </button>
          )}
        </>
      ) : (
        <>
          <ModuleBoundary>
            <Suspense fallback={<Loading />}>
              <Scene
                hero
                selected={part}
                select={select}
                transparent={inside}
                explode={inside}
              />
            </Suspense>
          </ModuleBoundary>
          <div className="tools">
            {(['Motor', 'Bearings', 'Volute'] as Part[]).map((n) => (
              <button
                key={n}
                aria-pressed={part === n}
                onClick={() => select(n)}
              >
                {n}
              </button>
            ))}
            <button
              aria-pressed={inside}
              onClick={() => {
                cut(!inside);
                select(inside ? 'Volute' : 'Impeller');
              }}
            >
              {inside ? 'Assemble' : 'Explode view'}
            </button>
          </div>
          <div className="annotation" aria-live="polite">
            {notes[part]}
          </div>
        </>
      )}
    </div>
  );
  return (
    <main className="public">
      <header className="line">
        <a href="#home" className="word">
          <img src="/mark.svg" alt="" />
          TacitIQ
        </a>
        <a className="action" href={login ? '#home' : '#login'}>
          {login ? 'Back to product' : 'Sign in'} <ArrowRight size={17} />
        </a>
      </header>
      {login ? (
        <div className="login">
          {visual}
          <section className="auth">
            <span className="eyebrow">Secure workspace</span>
            <h1>Sign in to TacitIQ</h1>
            {form}
          </section>
        </div>
      ) : (
        <>
          <section className="hero">
            <div>
              <div className="eyebrow">Industrial intelligence platform</div>
              <h1>
                Know the machine.
                <br />
                <em>Keep the knowledge.</em>
              </h1>
              <p>
                Connect engineering documents, asset history and workforce
                expertise. Trace a problem from the equipment to the evidence
                behind it.
              </p>
              <div className="tools">
                <a className="action primary" href="#login">
                  Open workspace <ArrowRight size={18} />
                </a>
                <a className="action" href="#explore">
                  Explore the platform ↓
                </a>
              </div>
            </div>
            {visual}
          </section>
          <section id="explore">
            <div className="story gridfield">
              <span className="eyebrow">
                Illustrative investigation / 0{step + 1}
              </span>
              <svg
                viewBox="0 0 400 270"
                aria-label="Illustrative connections from a pump to operational records"
              >
                {chapters.map(([, name], i) => {
                  const t = (i * Math.PI * 2) / 7,
                    x = 200 + 145 * Math.sin(t),
                    y = 137 - 102 * Math.cos(t);
                  return (
                    <g key={name}>
                      <path
                        d={'M200 137 L' + x + ' ' + y}
                        stroke={i <= step ? '#53c9fa' : '#415471'}
                        strokeDasharray="6 5"
                        className={step === i ? 'flow' : ''}
                      />
                      <rect
                        x={x - 47}
                        y={y - 16}
                        width="94"
                        height="32"
                        rx="5"
                        fill={i === step ? '#235fcc' : '#112038'}
                        stroke="#5481ab"
                      />
                      <text
                        x={x}
                        y={y + 4}
                        fill="white"
                        fontSize="12"
                        textAnchor="middle"
                      >
                        {
                          [
                            'Shift notes',
                            'Inspection',
                            'Graph',
                            'Health',
                            'Twin',
                            'Assistant',
                            'Expertise',
                          ][i]
                        }
                      </text>
                    </g>
                  );
                })}
                <circle
                  cx="200"
                  cy="137"
                  r="32"
                  fill="#10203a"
                  stroke="#49d6ed"
                />
                <text x="200" y="142" textAnchor="middle" fill="white">
                  P-101
                </text>
              </svg>
              <h2>{chapters[step][1]}</h2>
              <nav className="chapterNav" aria-label="Platform chapters">
                {chapters.map(([, title], i) => (
                  <button
                    key={title}
                    title={title}
                    aria-label={title}
                    aria-current={step === i}
                    onClick={() =>
                      document
                        .querySelector('[data-step="' + i + '"]')
                        ?.scrollIntoView({ block: 'center' })
                    }
                  >
                    {i + 1}
                  </button>
                ))}
              </nav>
            </div>
            <div>
              {chapters.map(([Icon, title, body], i) => (
                <article
                  key={title}
                  data-step={i}
                  className={step === i ? 'lit' : ''}
                >
                  <Icon />
                  <small>0{i + 1} / 07</small>
                  <h2>{title}</h2>
                  <p>{body}</p>
                  <a
                    href="#home"
                    onClick={() => {
                      activate(true);
                      select(chapters[i][3]);
                      cut(i === 4);
                      window.scrollTo(0, 0);
                    }}
                  >
                    Inspect {chapters[i][3].toLowerCase()} in the model ↑
                  </a>
                </article>
              ))}
            </div>
          </section>
          <footer>
            <a className="action primary" href="#login">
              Enter TacitIQ →
            </a>
          </footer>
        </>
      )}
    </main>
  );
}
