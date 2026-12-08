import { useState } from 'react';
import { Maximize, RotateCcw, Pause, Play } from 'lucide-react';
import Scene from './Scene';
import { parts, descriptions, type Part } from './pumpModel';
import { target, link } from '../api/data';
import { Panel, Select } from '../ui/parts';
export default function DigitalTwin3D() {
  const [part, select] = useState<Part | null>('Motor'),
    [view, orient] = useState('Iso'),
    [reset, turn] = useState(0),
    [explode, spread] = useState(false),
    [ghost, cut] = useState(false),
    [isolate, solo] = useState(false),
    [thermal, heat] = useState(false),
    [low, quality] = useState(false),
    [running, play] = useState(
      !matchMedia('(prefers-reduced-motion: reduce)').matches,
    ),
    [rpm, speed] = useState(1480),
    [vibration, shake] = useState(1.8),
    [temp, warm] = useState(45),
    [full, expand] = useState(false);
  function camera(v: string) {
    orient(v);
    turn((x) => x + 1);
  }
  return (
    <div
      className={'work ' + (full ? 'expanded' : '')}
      onKeyDown={(e) => {
        if (e.key === 'Escape') expand(false);
      }}
    >
      <div className="line">
        <span className="eyebrow">Assembly / centrifugal pump</span>
        {target() && (
          <a href={link('dashboard', target())}>Return to {target()} ↗</a>
        )}
        <button onClick={() => expand(!full)}>
          <Maximize size={16} />
          {full ? 'Exit fullscreen' : 'Fullscreen'}
        </button>
      </div>
      <div className="split">
        <div className="stack">
          <div className="plate gridfield">
            <div className="tools">
              {['Iso', 'Front', 'Side', 'Top'].map((v) => (
                <button
                  key={v}
                  aria-pressed={view === v}
                  onClick={() => camera(v)}
                >
                  {v}
                </button>
              ))}
              <button aria-label="Reset camera" onClick={() => camera('Iso')}>
                <RotateCcw size={17} />
              </button>
            </div>
            <Scene
              {...{
                selected: part,
                select,
                view,
                reset,
                explode,
                transparent: ghost,
                isolate,
                thermal,
                low,
                running,
                rpm,
                vibration,
                temp,
              }}
            />
            <div className="tools">
              <button
                aria-pressed={explode}
                onClick={() => {
                  spread(!explode);
                  solo(false);
                }}
              >
                {explode ? 'Assemble' : 'Explode assembly'}
              </button>
              <button
                aria-pressed={ghost}
                onClick={() => {
                  cut(!ghost);
                  if (!ghost) select('Impeller');
                  solo(false);
                }}
              >
                Transparent housing
              </button>
              <button
                aria-pressed={isolate}
                onClick={() => {
                  solo(!isolate);
                  cut(false);
                  spread(false);
                }}
              >
                Isolate part
              </button>
              <button aria-pressed={thermal} onClick={() => heat(!thermal)}>
                Bearing heat
              </button>
            </div>
          </div>
          <small>
            Drag to orbit · Right drag to pan · Scroll or pinch to zoom · Select
            a part in the model or index.
          </small>
          <p>
            Illustrative geometry, independent of manufacturer dimensions.
            Motion is slowed and vibration exaggerated. Heat tint represents the
            simulation input only.
          </p>
        </div>
        <aside className="stack">
          <Panel title="Component inspector">
            <Select
              label="Component"
              options={[...parts]}
              value={part ?? 'Motor'}
              onChange={(v) => select(v as Part)}
            />
            <p>{part && descriptions[part]}</p>
            <code>
              {part === 'Bearings'
                ? temp + ' °C / ' + vibration + ' mm/s'
                : part === 'Base'
                  ? 'Stationary frame'
                  : part === 'Volute' || part === 'Pipework'
                    ? 'Stationary casing'
                    : rpm + ' rpm setpoint'}
            </code>
          </Panel>
          <Panel
            title="Local simulation"
            action={
              <span className="eyebrow">{running ? 'Running' : 'Paused'}</span>
            }
          >
            {[
              {
                name: 'Speed',
                unit: 'rpm',
                value: rpm,
                set: speed,
                min: 0,
                max: 3600,
                step: 10,
              },
              {
                name: 'Vibration',
                unit: 'mm/s',
                value: vibration,
                set: shake,
                min: 0,
                max: 6,
                step: 0.1,
              },
              {
                name: 'Bearing temperature',
                unit: '°C',
                value: temp,
                set: warm,
                min: 20,
                max: 100,
                step: 1,
              },
            ].map((x) => (
              <label key={x.name}>
                <span className="line">
                  {x.name}
                  <code>
                    {x.value} {x.unit}
                  </code>
                </span>
                <input
                  type="range"
                  aria-label={x.name}
                  min={x.min}
                  max={x.max}
                  step={x.step}
                  value={x.value}
                  onChange={(e) => x.set(+e.target.value)}
                />
              </label>
            ))}
            <div className="tools">
              <button className="primary" onClick={() => play(!running)}>
                {running ? <Pause size={15} /> : <Play size={15} />}
                {running ? 'Pause' : 'Play'}
              </button>
              <button
                onClick={() => {
                  speed(1480);
                  shake(1.8);
                  warm(45);
                  play(false);
                }}
              >
                Reset inputs
              </button>
            </div>
            <button aria-pressed={low} onClick={() => quality(!low)}>
              Low power · {low ? 'On' : 'Off'}
            </button>
            {matchMedia('(prefers-reduced-motion: reduce)').matches && (
              <p>Reduced motion suppresses continuous rotation.</p>
            )}
          </Panel>
        </aside>
      </div>
    </div>
  );
}
