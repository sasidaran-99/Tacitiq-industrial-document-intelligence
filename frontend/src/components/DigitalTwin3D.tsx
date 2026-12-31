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
import {
  target,
  link,
  useCondition,
  useData,
  pct,
  type Asset,
  type Condition,
} from '../api/data';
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
  const condition = useCondition(asset?.id);
  const [manual, setManual] = useState(false);
  const [sample, chooseSample] = useState('');
  const source = condition.data?.latest?.source;
  const history = useData<Condition[]>(
    asset && source ? 'assets/' + asset.id + '/playback?source=' + source : '',
    15000,
  );
  const frames = Array.isArray(history.data) ? history.data : [];
  const past = frames.find((frame) => frame.latest?.id === sample);
  const state = past ?? condition.data;
  const reading = state?.latest;
  const connected =
    !!reading &&
    !manual &&
    state.status !== 'STALE' &&
    /pump/i.test(asset?.assetType ?? '');
  const metrics = connected ? reading.values : null;
  const affected = state?.alerts
    .map((a) => state.thresholds[a.metric]?.component)
    .map((c) =>
      parts.find(
        (n) =>
          n.toLowerCase().replace(/s$/, '') ===
          c?.trim().toLowerCase().replace(/s$/, ''),
      ),
    )
    .filter(Boolean);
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
      {asset && (
        <div className="line">
          <small
            role="status"
            data-testid="twin-condition"
            className={state?.alerts.length ? 'warn' : ''}
          >
            {past ? 'Historical · ' : ''}
            {condition.error
              ? 'Offline'
              : (state?.status ?? 'Checking readings')}{' '}
            {reading && (
              <>
                {' '}
                · {reading.source} / {reading.sourceId} ·{' '}
                {new Date(reading.timestamp).toLocaleString()} · Health{' '}
                {state.score == null ? 'unavailable' : pct(state.score)}
                <br />
                {Object.entries(reading.values)
                  .map(([k, v]) => k + ' ' + v + ' ' + reading.units[k])
                  .join(' · ')}
                <br />
                {state.reasons.join(' · ')}
              </>
            )}{' '}
            · {connected ? 'Measurement view' : 'Local simulation'}{' '}
            {state?.alerts.length
              ? ' · ' + state.alerts.length + ' alerts'
              : ''}
          </small>
          {frames.length > 0 && (
            <label>
              Observation{' '}
              <select
                aria-label="Observation"
                value={past ? sample : ''}
                onChange={(e) => {
                  chooseSample(e.target.value);
                  setManual(false);
                }}
              >
                <option value="">Current</option>
                {frames.map(
                  (f) =>
                    f.latest && (
                      <option key={f.latest.id} value={f.latest.id}>
                        {new Date(f.latest.timestamp).toLocaleString()} ·{' '}
                        {f.status}
                      </option>
                    ),
                )}
              </select>
            </label>
          )}
          {reading &&
            !past &&
            /pump/i.test(asset.assetType) &&
            state.status !== 'STALE' && (
              <button onClick={() => setManual(!manual)}>
                {manual ? 'Follow readings' : 'Try simulation'}
              </button>
            )}
        </div>
      )}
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
                thermal: connected
                  ? metrics?.temperature != null &&
                    (thermal ||
                      !!state.alerts.some((a) => a.metric === 'temperature'))
                  : thermal,
                low,
                running:
                  running &&
                  (manual || (!condition.error && state?.status !== 'STALE')) &&
                  (!connected || !!metrics?.rpm),
                rpm: metrics ? Math.min(3600, metrics.rpm ?? 0) : rpm,
                vibration: metrics
                  ? Math.min(10, metrics.vibration ?? 0)
                  : vibration,
                temp: metrics ? Math.min(110, metrics.temperature ?? 0) : temp,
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
            Motion is slowed and vibration exaggerated. Heat tint uses{' '}
            {connected
              ? 'reported temperature when available'
              : 'the simulation input'}
            .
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
                        {connected && affected?.includes(n) ? ' · Alert' : ''}
                      </button>
                    ))}
                  </div>
                </section>
              ))}
            </details>
            <p>{part && descriptions[part]}</p>
            {asset && (
              <small className="healthNote">
                Registry · {asset.tagNumber} · {pct(asset.healthScore)}{' '}
                supplied. Component alerts follow mapped thresholds.
              </small>
            )}
            {connected ? (
              <code>
                {[...new Set(affected?.filter(Boolean))].join(' · ') ||
                  'No mapped alerts'}
              </code>
            ) : (
              <code>
                {part === 'Bearings'
                  ? temp + ' °C / ' + vibration + ' mm/s'
                  : part === 'Base'
                    ? 'Stationary frame'
                    : part === 'Volute' || part === 'Pipework'
                      ? 'Stationary casing'
                      : rpm + ' rpm setpoint'}
              </code>
            )}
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
                  disabled={connected}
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
