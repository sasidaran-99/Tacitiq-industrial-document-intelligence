import { trapInstrument } from '../ui/trap';
import { Origin } from '../ui/precision';
import { useState } from 'react';
import {
  Battery,
  Layers,
  Focus,
  Thermometer,
  Boxes,
  Maximize,
  RotateCcw,
  Pause,
  Play,
} from 'lucide-react';
import Scene from './Scene';
import { parts, descriptions, type Part } from './pumpModel';
import { target, link, useData, pct, type Asset } from '../api/data';
import { Panel, Select } from '../ui/parts';
export default function DigitalTwin3D() {
  const registry = useData<Asset[]>('assets');
  const asset = registry.data?.find((a) =>
    target() ? a.tagNumber === target() : /centrifugal pump/i.test(a.assetType),
  );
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
    [panel, setPanel] = useState('Component'),
    [full, expand] = useState(false);
  function camera(v: string) {
    orient(v);
    turn((x) => x + 1);
  }
  return (
    <div
      className={'work instrument twin ' + (full ? 'expanded' : '')}
      onKeyDown={(e) => {
        if (full) trapInstrument(e);
        if (e.key === 'Escape') {
          expand(false);
          e.currentTarget
            .querySelector<HTMLButtonElement>('[data-expand]')
            ?.focus();
        }
      }}
    >
      <div className="line">
        <span className="eyebrow">
          <Origin kind="sample" /> Assembly / centrifugal pump
        </span>
        {asset ? (
          <div className="tools">
            <a href={link('dashboard', asset.tagNumber)}>
              Asset · {asset.tagNumber} ↗
            </a>
            <a href={link('graph', asset.tagNumber)}>Graph ↗</a>
          </div>
        ) : target() && registry.data ? (
          <small>Equipment unavailable · model only</small>
        ) : null}
        <div className="tools">
          {' '}
          <button aria-pressed={low} onClick={() => quality(!low)}>
            <Battery size={16} />
            Low power · {low ? 'On' : 'Off'}
          </button>
          <button data-expand onClick={() => expand(!full)}>
            <Maximize size={16} />
            {full ? 'Exit fullscreen' : 'Fullscreen'}
          </button>
        </div>
      </div>
      <div className="split">
        <div className="stack">
          <div className="plate gridfield">
            <div className="tools">
              <small>Camera</small>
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
                <Boxes size={16} />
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
                <Layers size={16} />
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
                <Focus size={16} />
                Isolate part
              </button>
              <button aria-pressed={thermal} onClick={() => heat(!thermal)}>
                <Thermometer size={16} />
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
        <aside className={'stack twinPanels ' + panel}>
          <div className="mobilePanels tools">
            {['Component', 'Simulation'].map((name) => (
              <button
                key={name}
                aria-pressed={panel === name}
                onClick={() => setPanel(name)}
              >
                {name}
              </button>
            ))}
          </div>
          <Panel title="Component inspector">
            <Select
              label="Component"
              options={[...parts]}
              value={part ?? 'Motor'}
              onChange={(v) => select(v as Part)}
            />
            <details>
              <summary>Assembly index · {parts.length} parts</summary>
              {(
                [
                  ['Drive', ['Motor', 'Coupling', 'Shaft', 'Bearings']],
                  ['Hydraulics', ['Impeller', 'Volute', 'Pipework']],
                  ['Support', ['Base']],
                ] as const
              ).map(([group, names]) => (
                <section key={group}>
                  <small>{group}</small>
                  <div className="tools">
                    {names.map((n) => (
                      <button
                        key={n}
                        aria-pressed={part === n}
                        onClick={() => select(n)}
                      >
                        {n}
                      </button>
                    ))}
                  </div>
                </section>
              ))}
            </details>
            <p>{part && descriptions[part]}</p>
            {asset && (
              <small className="healthNote">
                Registry · {asset.tagNumber} · {pct(asset.healthScore)} overall
                health. Component health unavailable.
              </small>
            )}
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
              <label className="setpoint" key={x.name}>
                <span className="line">
                  {x.name}
                  <code>
                    {x.value} {x.unit}
                  </code>
                </span>
                <input
                  type="range"
                  aria-valuetext={x.value + ' ' + x.unit}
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
            {matchMedia('(prefers-reduced-motion: reduce)').matches && (
              <p>Reduced motion suppresses continuous rotation.</p>
            )}
          </Panel>
        </aside>
      </div>
    </div>
  );
}
