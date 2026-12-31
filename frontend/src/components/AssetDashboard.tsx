import { useContext } from 'react';
import { Session } from '../ui/session';
import { Origin } from '../ui/precision';
import { Switcher, EquipmentIcon, Filename } from '../ui/precision';
import { useEffect, useState } from 'react';
import { CalendarDays, PanelLeft } from 'lucide-react';
import Signal from './Signal';
import {
  useData,
  useCondition,
  type Reading,
  api,
  link,
  target,
  pct,
  date,
  type Asset,
  type Doc,
  type Incident,
} from '../api/data';
import { Panel, State, Metric, Bar, Select } from '../ui/parts';
const series = {
  vibration: 'Vibration · mm/s',
  temperature: 'Temperature · °C',
  rpm: 'Speed · rpm',
  pressure: 'Pressure · bar',
  flow: 'Flow · m³/h',
};
type Key = keyof typeof series;
type Sample = Record<Key, number> & { timestamp: string };
type Forecast = {
  remainingUsefulLifeDays: number;
  failureProbability7Days: number;
  failureProbability14Days: number;
  failureProbability30Days: number;
  shapExplainer: Record<string, number>;
  recommendedActionWindow: string;
};
function Spark({ values }: { values: number[] }) {
  if (values.length < 2) return null;
  const lo = Math.min(...values),
    span = Math.max(...values) - lo;
  return (
    <svg aria-hidden="true" viewBox="0 0 120 22" preserveAspectRatio="none">
      <polyline
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        vectorEffect="non-scaling-stroke"
        points={values
          .map((v, i) =>
            [
              (i * 120) / (values.length - 1),
              span ? 20 - ((v - lo) * 18) / span : 11,
            ].join(','),
          )
          .join(' ')}
      />
    </svg>
  );
}
function Gauge({ value }: { value?: number }) {
  const fraction =
    value == null || !Number.isFinite(Number(value))
      ? null
      : Math.max(0, Math.min(1, Number(value)));
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 42 42"
      width="40"
      height="40"
      fill="none"
      strokeWidth="4"
    >
      <circle cx="21" cy="21" r="16" stroke="var(--line)" />
      {fraction !== null && (
        <circle
          cx="21"
          cy="21"
          r="16"
          pathLength="100"
          stroke="currentColor"
          strokeDasharray={fraction * 100 + ' 100'}
          transform="rotate(-90 21 21)"
        />
      )}
    </svg>
  );
}
function Detail({ a }: { a: Asset }) {
  const { select } = useContext(Session)!;
  useEffect(() => select(a.tagNumber), [a.tagNumber, select]);
  const cond = useCondition(a.id);
  const state = cond.data;
  const [ackError, setAckError] = useState('');
  const base = 'assets/' + a.id + '/';
  const history = useData<Reading[]>(
    state?.latest
      ? base + 'history?points=72&source=' + state.latest.source
      : '',
    4000,
  );
  const demo = useData<Sample[]>(
    state?.status === 'MISSING' ? base + 'telemetry?points=72&demo=true' : '',
  );
  const t = state?.latest
      ? {
          ...history,
          data: history.data?.map(
            (r) => ({ ...r.values, timestamp: r.timestamp }) as Sample,
          ),
        }
      : demo,
    f = useData<Forecast>('agents/predict/' + a.id),
    docs = useData<Doc[]>('documents'),
    inc = useData<Incident[]>('incidents'),
    maintenance = useData<Record<string, unknown>[]>(
      'maintenance/asset/' + a.id,
    ),
    graph = useData<{ elements: { data: { id: string } }[] }>('graph/nodes');
  const incident = new URLSearchParams(location.hash.split('?')[1]).get(
    'incident',
  );
  const [tab, change] = useState(incident ? 'Records' : 'Telemetry');
  const [preferred, show] = useState<Key>('vibration'),
    [range, period] = useState('3 hours');
  const points = Array.isArray(t.data)
      ? t.data
          .slice()
          .sort((a, b) => a.timestamp.localeCompare(b.timestamp))
          .filter(
            (p, _, all) =>
              Date.parse(p.timestamp) >=
              Date.parse(all[all.length - 1].timestamp) -
                3600000 * parseInt(range),
          )
      : [],
    last = points.at(-1),
    risk = f.data;
  const available = (metric: Key) =>
    points.some((point) => Number.isFinite(point[metric]));
  const key = available(preferred)
    ? preferred
    : ((Object.keys(series) as Key[]).find(available) ?? preferred);
  return (
    <div className="stack reveal analysis pane">
      <section className="assetHead">
        <span className="eyebrow">
          <Origin kind="registered" /> {a.plantArea} / Class {a.criticality}
        </span>
        <h2 className="big">
          {a.tagNumber} · {a.assetType}
        </h2>
        <p>
          {a.oemModel} · Installed {a.installationDate}
        </p>
        <div className="tools">
          {/pump/i.test(a.assetType) && (
            <a className="action" href={link('twin', a.tagNumber)}>
              Illustrative pump twin ↗
            </a>
          )}
          {graph.data?.elements.some((n) => n.data.id === a.tagNumber) && (
            <a className="action" href={link('graph', a.tagNumber)}>
              Trace graph ↗
            </a>
          )}
          <a href={link('chat', 'Investigate ' + a.tagNumber)}>
            Ask assistant ↗
          </a>
        </div>
      </section>
      <div role="status">
        {cond.error || state?.status || 'Checking measurements'}{' '}
        {state?.latest && (
          <>
            {' '}
            · {state.latest.source} / {state.latest.sourceId} ·{' '}
            {date(state.latest.timestamp)}
          </>
        )}
        <div>{state?.reasons.join(' · ')}</div>
        {state?.alerts.map((alert) => (
          <div className="line" key={alert.id}>
            {alert.severity} · {alert.description}
            <a
              href={link(
                'chat',
                'Investigate ' +
                  a.tagNumber +
                  ' ' +
                  alert.metric +
                  ' alert ' +
                  alert.id,
              )}
            >
              Investigate ↗
            </a>
            {alert.acknowledged_by ? (
              'Acknowledged'
            ) : (
              <button
                onClick={async () => {
                  try {
                    await api(base + 'alerts/' + alert.id + '/acknowledge', {
                      method: 'POST',
                    });
                    setAckError('');
                    cond.refresh();
                  } catch {
                    setAckError(
                      'Acknowledgement failed. Check your permissions.',
                    );
                  }
                }}
              >
                Acknowledge
              </button>
            )}
          </div>
        ))}
        {ackError}
      </div>
      <div className="assetReadings">
        <div>
          <Gauge
            value={state?.latest ? (state.score ?? undefined) : a.healthScore}
          />
          <Metric
            label={
              state?.latest
                ? state.latest.source + ' condition'
                : 'Registry health'
            }
            value={pct(
              state?.latest ? (state.score ?? undefined) : a.healthScore,
            )}
          />
        </div>
        <div>
          <CalendarDays size={28} aria-hidden="true" />
          <Metric
            label="Estimated life · simulated"
            value={
              risk?.remainingUsefulLifeDays != null
                ? risk.remainingUsefulLifeDays + ' d'
                : '—'
            }
          />
        </div>
        <div>
          <Gauge value={risk?.failureProbability7Days} />
          <Metric
            label="7-day failure estimate · simulated"
            value={pct(risk?.failureProbability7Days)}
          />
        </div>
      </div>
      <Switcher
        label="Asset analysis"
        items={['Telemetry', 'Forecast', 'Records']}
        value={tab}
        change={change}
      />
      {tab === 'Telemetry' && (
        <Panel
          title={
            state?.latest
              ? 'Recorded telemetry'
              : state?.status === 'MISSING'
                ? 'Generated telemetry'
                : 'Telemetry'
          }
          action={
            <button onClick={t.refresh}>
              {state?.latest ? 'Refresh history' : 'Refresh sample'}
            </button>
          }
        >
          <small className="warn">
            {state?.status === 'MISSING' ? (
              <>
                <Origin kind="sample" /> Server simulation · No live sensors or
                verified thresholds
              </>
            ) : (
              state?.latest?.source
            )}
          </small>
          <State {...t} />
          <div className="series">
            {(Object.keys(series) as Key[]).map((k) => (
              <button
                key={k}
                aria-label={series[k]}
                disabled={!available(k)}
                aria-pressed={key === k && available(k)}
                onClick={() => show(k)}
              >
                <span>{series[k].split(' · ')[0]}</span>
                <strong>
                  {last?.[k]?.toFixed(1) ?? '—'}{' '}
                  <small>{series[k].split(' · ')[1]}</small>
                </strong>
                <Spark
                  values={points.map((p) => p[k]).filter(Number.isFinite)}
                />
              </button>
            ))}
          </div>
          <div className="line">
            <small>Last sample {date(last?.timestamp ?? '')}</small>
            <Select
              label="Time range"
              options={['1 hour', '3 hours', '6 hours']}
              value={range}
              onChange={period}
            />
          </div>
          {available(key) && (
            <Signal
              key={key + range + points.length + last?.timestamp}
              label={series[key]}
              points={points
                .filter(
                  (p) =>
                    Number.isFinite(p[key]) &&
                    Number.isFinite(Date.parse(p.timestamp)),
                )
                .map((p) => ({ time: p.timestamp, value: p[key] }))}
            />
          )}
          <small>
            Use Start and End to zoom. Select a measurement to change units.
          </small>
          <details>
            <summary>Sample table</summary>
            {points.map((p) => (
              <div className="line" key={p.timestamp}>
                {date(p.timestamp)} <code>{p[key]?.toFixed(2)}</code>
              </div>
            ))}
          </details>
        </Panel>
      )}
      {tab === 'Forecast' && (
        <Panel title="Forecast drivers">
          <State {...f} />
          <p>
            <Origin kind="estimate" /> Rule-based estimates using generated
            inputs. No uncertainty interval supplied. Driver weights are backend
            heuristics.
          </p>
          {risk && (
            <>
              <section className="horizonRisk">
                <h3>Estimated failure probability</h3>
                <small>Each horizon uses the same 0–100% scale.</small>
                {([7, 14, 30] as const).map((days) => {
                  const value =
                    risk[
                      ('failureProbability' + days + 'Days') as
                        | 'failureProbability7Days'
                        | 'failureProbability14Days'
                        | 'failureProbability30Days'
                    ];
                  return (
                    <div key={days}>
                      <span>{days} days</span>
                      {value != null && Number.isFinite(Number(value)) ? (
                        <Bar value={value} />
                      ) : (
                        <span />
                      )}
                      <strong>{pct(value)}</strong>
                    </div>
                  );
                })}
              </section>
              <small>{risk.recommendedActionWindow}</small>
              {Object.entries(risk.shapExplainer ?? {}).map(([k, v]) => (
                <div key={k}>
                  <div className="line">
                    {k}
                    <code>{v.toFixed(2)}</code>
                  </div>
                  <Bar
                    value={
                      v / Math.max(...Object.values(risk.shapExplainer), 0.001)
                    }
                  />
                </div>
              ))}
            </>
          )}
        </Panel>
      )}
      {tab === 'Records' && (
        <Panel title="Associated records">
          {docs.data
            ?.filter((d) => d.relatedAssets?.includes(a.id))
            .map((d) => (
              <a className="row" key={d.id} href={link('documents', d.id)}>
                <Filename name={d.title} /> ↗
              </a>
            ))}
          <h3>Incidents</h3>
          {incident &&
            inc.data &&
            !inc.data.some((i) => i.id === incident && i.assetId === a.id) && (
              <p>Incident unavailable for this asset.</p>
            )}
          {inc.data
            ?.filter((i) => i.assetId === a.id)
            .map((i) => (
              <details key={i.id} open={incident === i.id}>
                <summary>
                  {i.incidentType} · {i.severity}
                </summary>
                <p>{i.rootCause || 'Cause unreported'}</p>
                {graph.data?.elements.some((n) => n.data.id === i.id) ? (
                  <a href={link('graph', i.id)}>Investigate incident ↗</a>
                ) : (
                  <>
                    <small>Incident ID not matched in graph. </small>
                    <a href={link('graph', a.tagNumber)}>
                      Explore equipment ↗
                    </a>
                  </>
                )}
              </details>
            ))}
          <h3>Maintenance</h3>
          <State {...maintenance} />
          {maintenance.data?.map((m, i) => (
            <details key={i}>
              <summary>Maintenance record {i + 1}</summary>
              <pre>{JSON.stringify(m, null, 2)}</pre>
            </details>
          ))}
        </Panel>
      )}
    </div>
  );
}
export default function AssetDashboard() {
  const assets = useData<Asset[]>('assets'),
    [id, pick] = useState(target()),
    [q, search] = useState(''),
    [level, filter] = useState('All classes'),
    [expanded, expand] = useState(!matchMedia('(max-width:960px)').matches);
  useEffect(() => {
    const m = matchMedia('(max-width:960px)');
    const resize = () => expand(!m.matches);
    m.addEventListener('change', resize);
    return () => m.removeEventListener('change', resize);
  }, []);
  const list =
      assets.data?.filter(
        (a) =>
          (level === 'All classes' || a.criticality === level) &&
          (a.tagNumber + ' ' + a.assetType + ' ' + a.plantArea)
            .toLowerCase()
            .includes(q.toLowerCase()),
      ) ?? [],
    matches = (item: Asset) => item.id === id || item.tagNumber === id,
    missing = !!id && !!assets.data && !assets.data.some(matches),
    a = missing ? undefined : (list.find(matches) ?? list[0]);
  useEffect(() => {
    if (missing || assets.error || assets.data?.length === 0) expand(true);
  }, [missing, assets.error, assets.data?.length]);
  useEffect(() => {
    if (
      !id ||
      !location.hash.startsWith('#dashboard') ||
      missing ||
      !assets.data
    )
      return;
    history.replaceState(
      null,
      '',
      link('dashboard', a && (a.id === id || a.tagNumber === id) ? id : a?.id),
    );
  }, [a, id, missing, assets.data]);
  return (
    <div className="work dock assets">
      <div className={'inventory panes ' + (expanded ? '' : 'registerClosed')}>
        <section className="plate register">
          <button
            className="registerToggle"
            aria-label={
              expanded ? 'Collapse asset register' : 'Expand asset register'
            }
            aria-expanded={expanded}
            aria-controls="assetList"
            title={
              expanded ? 'Collapse asset register' : 'Expand asset register'
            }
            onClick={() => expand(!expanded)}
          >
            <PanelLeft size={18} />
            <b>Asset register</b>
            <small>{expanded ? list.length : a?.tagNumber}</small>
          </button>
          <div id="assetList" hidden={!expanded}>
            <div className="stack">
              <input
                aria-label="Search equipment"
                placeholder="Tag, type or area"
                value={q}
                onChange={(e) => search(e.target.value)}
              />
              <Select
                label="Criticality"
                options={[
                  'All classes',
                  ...new Set(assets.data?.map((a) => a.criticality)),
                ]}
                value={level}
                onChange={filter}
              />
            </div>
            <State {...assets} />
            {list.map((x) => (
              <button
                className={'row ' + (x === a ? 'active' : '')}
                key={x.id}
                aria-current={x === a ? 'true' : undefined}
                onClick={() => {
                  pick(x.id);
                  if (matchMedia('(max-width:960px)').matches) expand(false);
                }}
              >
                <EquipmentIcon type={x.assetType} />
                <span style={{ flex: 1 }}>
                  <b>{x.tagNumber}</b>
                  <small>{x.assetType}</small>
                </span>
                {pct(x.healthScore)}
              </button>
            ))}
            {missing && <p>Asset unavailable. Choose another record.</p>}
            {!list.length && !!assets.data?.length && (
              <p>No matching equipment.</p>
            )}
          </div>
        </section>
        {a && <Detail key={a.id} a={a} />}
      </div>
    </div>
  );
}
