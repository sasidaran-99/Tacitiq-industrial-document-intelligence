import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { Boxes, RotateCcw, ChevronLeft, ChevronRight } from 'lucide-react';
import type { Part } from '../components/pumpModel';
import { ModuleBoundary } from '../ui/controls';
const Scene = lazy(() => import('../components/Scene'));
export type Display = {
  live: boolean;
  interactive: boolean;
  activate: () => void;
  failed: boolean;
  onFailure: () => void;
  paused: boolean;
};
const notes: Record<Part, string> = {
  Motor: 'The drive supplies torque. Compare speed with the inspection record.',
  Coupling: 'The coupling links the motor and shaft. Look for alignment notes.',
  Bearings:
    'The bearings support the shaft. Follow a vibration observation back to the inspection.',
  Shaft: 'The shaft transmits torque. Trace its connection to the drive.',
  Impeller:
    'Inside the casing, the impeller transfers energy to the fluid. Compare flow records.',
  Volute:
    'The casing collects flow from the impeller. Link external observations to the inspection record.',
  Pipework:
    'The inlet and outlet connect the pump to the process. Review the equipment drawing.',
  Base: 'The frame supports the assembly. Check the installation record.',
};
const stops: [string, Part, string, boolean][] = [
  ['Assembly', 'Volute', 'Iso', false],
  ['Drive', 'Motor', 'Drive', false],
  ['Support', 'Bearings', 'Bearing', false],
  ['Exploded', 'Impeller', 'Iso', true],
  ['Inside', 'Impeller', 'Inside', true],
  ['Reassembled', 'Volute', 'Iso', false],
];
export default function Exhibit({
  tour = false,
  live,
  interactive,
  activate,
  failed,
  onFailure,
  paused,
}: Display & { tour?: boolean }) {
  const area = useRef<HTMLDivElement>(null);
  const [index, set] = useState(0),
    [manual, take] = useState(false),
    [part, pick] = useState<Part>('Volute'),
    [apart, split] = useState(false),
    [reset, turn] = useState(0);
  const guided = tour && !manual;
  const selected = guided ? stops[index][1] : part,
    exploded = guided ? stops[index][3] : apart;
  useEffect(() => {
    if (!tour || manual || paused) return;
    let frame = 0;
    const track = () => {
      frame = 0;
      const el = area.current;
      if (
        !el ||
        matchMedia(
          '(max-width:900px),(max-height:670px),(prefers-reduced-motion:reduce)',
        ).matches
      )
        return;
      const r = el.getBoundingClientRect();
      set(
        Math.round(
          5 *
            Math.max(
              0,
              Math.min(
                1,
                (86 - r.top) / Math.max(1, r.height - innerHeight + 110),
              ),
            ),
        ),
      );
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(track);
    };
    track();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, [tour, manual, paused]);
  const inspect = (p: Part, open = exploded) => {
    take(true);
    pick(p);
    split(open);
  };
  const go = (i: number) => {
    set(i);
    inspect(stops[i][1], stops[i][3]);
    turn((v) => v + 1);
  };
  const poster = (
    <img
      className="poster"
      src="/pump-preview.jpg"
      alt="Blue centrifugal pump, motor, shaft and casing on a common base"
    />
  );
  const available = interactive && !failed;
  const controls = (
    <div className="modelTools">
      <button
        disabled={!available}
        aria-pressed={exploded}
        onClick={() => inspect(exploded ? 'Volute' : 'Impeller', !exploded)}
      >
        <Boxes />
        {exploded ? 'Assemble' : 'Explode view'}
      </button>
      <button
        disabled={!available}
        aria-label="Reset view"
        title="Reset view"
        onClick={() => go(0)}
      >
        <RotateCcw />
        Reset
      </button>
    </div>
  );
  return (
    <div ref={area} className={tour ? 'tourRun' : 'heroRun'}>
      <div className={'wrapM ' + (tour ? 'tourStage' : 'heroStage')}>
        {tour && (
          <div className="tourTitle">
            <div className="kicker">Digital twin / P-101</div>
            <h2>Look inside the assembly.</h2>
            <p>
              Follow the drive from motor to impeller. This model illustrates
              the assembly and has no connection to plant controls.
            </p>
          </div>
        )}
        <div className="modelM">
          {available && live ? (
            <ModuleBoundary>
              <Suspense fallback={poster}>
                <Scene
                  hero
                  selected={selected}
                  select={(p) => inspect(p)}
                  explode={exploded}
                  transparent={
                    exploded &&
                    selected === 'Impeller' &&
                    (!tour || index !== 3)
                  }
                  reset={reset}
                  view={tour ? stops[index][2] : 'Iso'}
                  still={paused}
                  onInspect={() => inspect(selected)}
                  onFailure={onFailure}
                />
              </Suspense>
            </ModuleBoundary>
          ) : (
            poster
          )}
          {!interactive && !failed && (
            <button className="loadM" onClick={activate}>
              Explore interactive 3D
            </button>
          )}
          {failed && (
            <small className="loadM" role="status">
              Static illustration · WebGL unavailable
            </small>
          )}
        </div>
        {!tour && (
          <div className="identityM">
            <span className="micro">Equipment study / 01</span>
            <strong>P-101</strong>
            <span>Centrifugal pump</span>
            <small>Illustrative assembly</small>
          </div>
        )}
        <div className="detailM">
          <span className="micro">
            {tour ? 'Component inspection' : 'Selected component'}
          </span>
          <h3>{selected}</h3>
          <p key={selected}>{notes[selected]}</p>
          <label className="partSelect">
            Inspect{' '}
            <select
              value={selected}
              onChange={(e) =>
                inspect(
                  e.target.value as Part,
                  available && (exploded || e.target.value === 'Impeller'),
                )
              }
            >
              {Object.keys(notes).map((p) => (
                <option key={p}>{p}</option>
              ))}
            </select>
          </label>
        </div>
        <div className="controlM">
          {controls}
          <small>
            {available
              ? 'Drag to orbit · Select a marker'
              : 'Explore the component notes'}
          </small>
        </div>
        {tour && (
          <div className="tourSteps">
            <div className="stepLine">
              <button
                aria-label="Previous view"
                disabled={!index || !available}
                onClick={() => go(index - 1)}
              >
                <ChevronLeft />
              </button>
              {stops.map(([name], i) => (
                <button
                  key={name}
                  disabled={!available}
                  aria-pressed={i === index}
                  onClick={() => go(i)}
                >
                  {name}
                </button>
              ))}
              <button
                aria-label="Next view"
                disabled={index === 5 || !available}
                onClick={() => go(index + 1)}
              >
                <ChevronRight />
              </button>
            </div>
            <small className="guideM">
              {manual ? (
                <button onClick={() => take(false)}>
                  Resume guided scroll
                </button>
              ) : (
                'Scroll through the assembly or select a view for manual inspection.'
              )}
            </small>
          </div>
        )}
      </div>
    </div>
  );
}
