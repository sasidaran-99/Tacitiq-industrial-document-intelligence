import { Switcher, EquipmentIcon, Filename } from '../ui/precision';
import { useState } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Brush,
} from 'recharts';
import {
  useData,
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
function Detail({ a }: { a: Asset }) {
  const t = useData<Sample[]>('assets/' + a.id + '/telemetry?points=72'),
    f = useData<Forecast>('agents/predict/' + a.id),
    docs = useData<Doc[]>('documents'),
    inc = useData<Incident[]>('incidents'),
    maintenance = useData<Record<string, unknown>[]>(
      'maintenance/asset/' + a.id,
    ),
    graph = useData<{ elements: { data: { id: string } }[] }>('graph/nodes');
  const [tab, change] = useState('Telemetry');
  const [key, show] = useState<Key>('vibration'),
    [range, period] = useState('3 hours');
  const points = Array.isArray(t.data)
      ? t.data
          .slice()
          .sort((a, b) => a.timestamp.localeCompare(b.timestamp))
          .slice(-12 * parseInt(range))
      : [],
    last = points.at(-1),
    risk = f.data;
  return (
    <div className="stack reveal analysis pane">
      <section className="assetHead">
        <span className="eyebrow">
          {a.plantArea} / Class {a.criticality}
        </span>
        <h2 className="big">
          {a.tagNumber} · {a.assetType}
        </h2>
        <p>
          {a.oemModel} · Installed {a.installationDate}
        </p>
        <div className="tools">
          {/centrifugal pump/i.test(a.assetType) && (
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
      <div className="metrics">
        <Metric label="Registry health" value={pct(a.healthScore)} />
        <Metric
          label="Estimated life"
          value={
            risk?.remainingUsefulLifeDays != null
              ? risk.remainingUsefulLifeDays + ' d'
              : '—'
          }
        />
        <Metric
          label="7-day failure estimate"
          value={pct(risk?.failureProbability7Days)}
        />
      </div>
      <Switcher
        label="Asset analysis"
        items={['Telemetry', 'Forecast', 'Records']}
        value={tab}
        change={change}
      />
      {tab === 'Telemetry' && (
        <Panel
          title="Generated telemetry"
          action={<button onClick={t.refresh}>Refresh sample</button>}
        >
          <small className="warn">
            Server simulation · No live sensors or verified thresholds
          </small>
          <State {...t} />
          <div className="series">
            {(Object.keys(series) as Key[]).map((k) => (
              <button
                key={k}
                aria-label={series[k]}
                aria-pressed={key === k}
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
          {!!points.length && (
            <div className="chartBox">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  key={key + range}
                  data={points}
                  margin={{ right: 12, top: 16 }}
                >
                  <CartesianGrid stroke="#263649" vertical={false} />
                  <XAxis
                    dataKey="timestamp"
                    tickFormatter={(s) =>
                      new Date(s).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })
                    }
                    minTickGap={34}
                    stroke="#a3b2c5"
                    fontSize={11}
                  />
                  <YAxis
                    width={54}
                    domain={['auto', 'auto']}
                    tickFormatter={(n) => Number(n).toFixed(1)}
                    stroke="#a3b2c5"
                    fontSize={11}
                  />
                  <Tooltip
                    labelFormatter={(s) => date(String(s))}
                    contentStyle={{
                      background: '#101824',
                      borderColor: '#42566e',
                    }}
                    cursor={{ stroke: '#fff' }}
                  />
                  <Area
                    dataKey={key}
                    name={series[key]}
                    stroke="#4ed6ec"
                    strokeWidth={2}
                    fill="#287bc1"
                    fillOpacity={0.22}
                    animationDuration={280}
                    isAnimationActive={
                      !matchMedia('(prefers-reduced-motion: reduce)').matches
                    }
                  />
                  <Brush
                    height={23}
                    travellerWidth={10}
                    fill="#152639"
                    stroke="#89b6ef"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
          <small>
            Drag the lower handles to zoom. Select a measurement to change
            units.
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
            Rule-based estimates using generated inputs. Driver weights are
            backend heuristics.
          </p>
          {risk && (
            <>
              <p>
                14 days {pct(risk.failureProbability14Days)} · 30 days{' '}
                {pct(risk.failureProbability30Days)}
              </p>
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
          {inc.data
            ?.filter((i) => i.assetId === a.id)
            .map((i) => (
              <details key={i.id}>
                <summary>
                  {i.incidentType} · {i.severity}
                </summary>
                {i.rootCause}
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
    [level, filter] = useState('All classes');
  const list =
      assets.data?.filter(
        (a) =>
          (level === 'All classes' || a.criticality === level) &&
          (a.tagNumber + ' ' + a.assetType + ' ' + a.plantArea)
            .toLowerCase()
            .includes(q.toLowerCase()),
      ) ?? [],
    a = id
      ? assets.data?.find((a) => a.id === id || a.tagNumber === id)
      : list[0];
  return (
    <div className="work dock assets">
      <div className="inventory panes">
        <Panel title="Asset register">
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
              onClick={() => {
                pick(x.id);
                history.replaceState(null, '', link('dashboard', x.id));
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
          {id && assets.data && !a && (
            <p>Asset unavailable. Choose another record.</p>
          )}
          {!list.length && !!assets.data?.length && (
            <p>No matching equipment.</p>
          )}
        </Panel>
        {a && <Detail key={a.id} a={a} />}
      </div>
    </div>
  );
}
