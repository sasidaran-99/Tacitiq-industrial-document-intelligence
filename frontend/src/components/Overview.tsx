import { Origin } from '../ui/precision';
import { useState } from 'react';
import {
  Boxes,
  Activity,
  TriangleAlert,
  Files,
  ArrowUpRight,
  ArrowRight,
  Clock3,
  FileText,
  CircleAlert,
  Box,
  Network,
  MessagesSquare,
} from 'lucide-react';
import {
  useData,
  useCondition,
  link,
  pct,
  date,
  type Asset,
  type Doc,
  type Risk,
  type Incident,
} from '../api/data';
import { State } from '../ui/parts';
import { EquipmentIcon, Filename, Switcher } from '../ui/precision';
import { Dialog } from '../ui/controls';
export default function Overview() {
  const a = useData<Asset[]>('assets'),
    d = useData<Doc[]>('documents'),
    r = useData<Risk[]>('agents/retirement-risk'),
    i = useData<Incident[]>('incidents'),
    s = useData<{ averageHealthScore: string; activeIncidentsCount: number }>(
      'dashboard/summary',
    );
  const [chosen, choose] = useState('');
  const [view, set] = useState('All activity'),
    [incident, inspect] = useState<Incident>(),
    [query, search] = useState('');
  const fleet = (a.data ?? [])
      .slice()
      .sort((x, y) => x.healthScore - y.healthScore),
    selected = fleet.find((x) => x.id === chosen) ?? fleet[0],
    pump = fleet.find((x) => /centrifugal pump/i.test(x.assetType)),
    mean = Number(s.data?.averageHealthScore),
    indexed = d.data?.filter((x) => x.embeddingStatus === 'DONE').length;
  const condition = useCondition(selected?.id);
  const graph = useData<{
    elements: {
      data: {
        id: string;
        type: string;
        source?: string;
        target?: string;
        label?: string;
      };
    }[];
  }>('graph/nodes');
  const items = [
    ...(i.data ?? []).map((x) => ({
      id: x.id,
      time: x.occurredAt,
      incident: x,
      title: x.incidentType,
      detail: [
        x.severity,
        fleet.find((y) => y.id === x.assetId)?.tagNumber,
        x.closedAt ? 'Closed' : 'Open',
      ]
        .filter(Boolean)
        .join(' · '),
    })),
    ...(d.data ?? [])
      .filter((x) => x.processedAt)
      .map((x) => ({
        id: x.id,
        time: x.processedAt,
        incident: undefined,
        title: x.title,
        detail: x.docType + ' · ' + x.embeddingStatus,
      })),
  ]
    .filter(
      (x) =>
        view === 'All activity' ||
        (view === 'Incidents' ? !!x.incident : !x.incident),
    )
    .sort((x, y) => Date.parse(y.time) - Date.parse(x.time));
  const kpis = [
    {
      label: 'Registered assets',
      value: a.data?.length,
      icon: Boxes,
      note: 'Equipment register',
      href: '#dashboard',
    },
    {
      label: 'Mean health',
      value:
        fleet.length && s.data?.averageHealthScore != null ? pct(mean) : '—',
      icon: Activity,
      note: 'Across registered assets',
      href: '#dashboard',
    },
    {
      label: 'Active incidents',
      value: i.data?.filter((x) => !x.closedAt).length,
      icon: TriangleAlert,
      note: 'No closure recorded',
      href: '',
    },
    {
      label: 'Indexed documents',
      value: indexed,
      icon: Files,
      note: d.data
        ? 'Of ' + d.data.length + ' library records'
        : 'Document library',
      href: '#documents',
    },
    {
      label: 'Alerts',
      value: '—',
      icon: CircleAlert,
      note: 'No alert count · Events',
      href: '#events',
    },
  ];
  const open = i.data
    ?.filter((x) => !x.closedAt)
    .sort(
      (a, b) =>
        Number(b.severity === 'CRITICAL') - Number(a.severity === 'CRITICAL'),
    );
  const connected = graph.data?.elements.filter(
    ({ data: e }) =>
      selected &&
      (e.source === selected.tagNumber || e.target === selected.tagNumber),
  );
  return (
    <div className="work command">
      <section className="strip" aria-label="Operational summary">
        {kpis.map(({ label, value, icon: Icon, note, href }) => (
          <button
            key={label}
            onClick={() => {
              if (href) location.hash = href;
              else {
                set('Incidents');
                document.getElementById('activity')?.focus();
              }
            }}
          >
            <span>
              <Icon size={17} />
              {label}
              <ArrowUpRight size={14} />
            </span>
            <strong>{value ?? '—'}</strong>
            <small>{note}</small>
          </button>
        ))}
      </section>
      <div className="commandGrid">
        <section className="fleet">
          <header className="line">
            <h2 className="subhead">Fleet health</h2>
            <input
              aria-label="Find fleet asset"
              placeholder="Filter equipment"
              value={query}
              onChange={(e) => search(e.target.value)}
            />
          </header>
          <div className="line fine">
            <span>Lowest health first · Registry criticality</span>
            {!!fleet.length &&
              s.data?.averageHealthScore != null &&
              Number.isFinite(mean) && (
                <span className="meanKey">Fleet mean {pct(mean)}</span>
              )}
          </div>
          <div className="fleetAxis">
            <span>Equipment</span>
            <span>Class</span>
            <div>
              {[0, 25, 50, 75, 100].map((v) => (
                <span key={v}>{v}</span>
              ))}
            </div>
            <span>Health</span>
          </div>
          <State {...a} />
          {fleet
            .filter((x) =>
              (x.tagNumber + ' ' + x.assetType + ' ' + x.plantArea)
                .toLowerCase()
                .includes(query.toLowerCase()),
            )
            .map((x) => (
              <button
                aria-pressed={x === selected}
                className="fleetLine"
                key={x.id}
                onClick={() => choose(x.id)}
                title={x.plantArea + ' · Inspect ' + x.tagNumber}
              >
                <span className="tools">
                  <EquipmentIcon type={x.assetType} />
                  <span className="grow">
                    <b className="mono">{x.tagNumber}</b>
                    <small>
                      {x.assetType}
                      {i.data &&
                        ' · ' +
                          i.data.filter(
                            (r) => r.assetId === x.id && !r.closedAt,
                          ).length +
                          ' open'}
                    </small>
                  </span>
                </span>
                <b>{x.criticality}</b>
                <span className="plot">
                  {!!fleet.length &&
                    s.data?.averageHealthScore != null &&
                    Number.isFinite(mean) && (
                      <i style={{ left: mean * 100 + '%' }} />
                    )}
                  {x.healthScore != null && (
                    <b style={{ width: x.healthScore * 100 + '%' }} />
                  )}
                </span>
                <code>{pct(x.healthScore)}</code>
              </button>
            ))}
          <a className="more" href={link('dashboard', selected?.id)}>
            Explore telemetry <ArrowRight size={15} />
          </a>
        </section>
        <section className="contextRack">
          {selected && (
            <div className="selectionRack">
              <Origin kind="registered" />{' '}
              <b className="mono">{selected.tagNumber}</b>
              <h2>{selected.assetType}</h2>
              <small className={condition.data?.alerts.length ? 'warn' : ''}>
                {condition.error ||
                  condition.data?.status ||
                  'Checking measurements'}
                {condition.data?.latest && (
                  <>
                    {' '}
                    · {condition.data.latest.source} ·{' '}
                    {condition.data.score == null
                      ? 'Health unavailable'
                      : pct(condition.data.score)}{' '}
                    · {condition.data.alerts.length} active alerts
                  </>
                )}
              </small>
              <p>
                {selected.plantArea} · {selected.oemModel}
              </p>
              <div className="tools">
                <a href={link('dashboard', selected.id)}>Asset dashboard ↗</a>
                <a href={link('chat', 'Investigate ' + selected.tagNumber)}>
                  Ask assistant ↗
                </a>
              </div>
              {!!connected?.length && (
                <details>
                  <summary>
                    {connected.length} graph links · possible samples
                  </summary>
                  {connected.map(({ data: e }, j) => (
                    <a
                      className="row"
                      key={j}
                      href={link('graph', selected.tagNumber)}
                    >
                      {e.source} → {e.label} → {e.target}
                    </a>
                  ))}
                </details>
              )}
            </div>
          )}
          <section className="engineering">
            <div className="line">
              <span className="tools">
                <Box size={18} />
                Engineering model
              </span>
              <span className="badge">Simulation</span>
            </div>
            <a className="machine" href={link('twin', pump?.tagNumber)}>
              <img
                src="/pump-preview.jpg"
                alt="Inspect illustrative centrifugal pump assembly"
              />
              <span>
                <b>{pump?.tagNumber ?? 'Pump'} · Centrifugal pump</b>
                <small>Illustrative assembly · 8 selectable components</small>
              </span>
            </a>
            <div className="tools">
              <a
                className="action primary"
                href={link('twin', pump?.tagNumber)}
              >
                Open twin <ArrowUpRight size={15} />
              </a>
              {pump && (
                <a className="action" href={link('dashboard', pump.id)}>
                  Asset
                </a>
              )}
              {pump &&
                graph.data?.elements.some(
                  (n) =>
                    n.data.type === 'Asset' && n.data.id === pump.tagNumber,
                ) && (
                  <a className="action" href={link('graph', pump.tagNumber)}>
                    <Network size={14} />
                    Graph
                  </a>
                )}
            </div>
          </section>
        </section>
        <section className="priorities">
          <h2>Priority incidents</h2>
          <State {...i} />
          {!!i.data?.length && !open?.length && <p>No open incidents.</p>}
          {open?.slice(0, 4).map((x) => (
            <button className="row" key={x.id} onClick={() => inspect(x)}>
              <b>{x.severity}</b> {x.incidentType} ·{' '}
              {fleet.find((a) => a.id === x.assetId)?.tagNumber ?? x.assetId}
            </button>
          ))}
        </section>
        <section>
          <h2>Recently processed</h2>
          <State {...d} />
          {d.data
            ?.filter((x) => x.processedAt)
            .sort((a, b) => b.processedAt.localeCompare(a.processedAt))
            .slice(0, 3)
            .map((x) => (
              <a key={x.id} href={link('documents', x.id)} className="row">
                <FileText size={15} />
                <Filename name={x.title} />
              </a>
            ))}
        </section>
        <section id="activity" tabIndex={-1}>
          <div className="line">
            <h2 className="subhead">Operational activity</h2>
            <Switcher
              label="Activity type"
              items={['All activity', 'Incidents', 'Documents']}
              value={view}
              change={set}
            />
          </div>
          {view === 'Incidents' && (
            <p>
              All recorded incidents, including closed cases. The active count
              above excludes records with a closure date.
            </p>
          )}
          {!items.length && <p>No matching activity.</p>}
          {items.slice(0, 12).map((x) => {
            const body = (
              <>
                <span className="glyph">
                  {x.incident ? (
                    <CircleAlert size={17} />
                  ) : (
                    <FileText size={17} />
                  )}
                </span>
                <span className="grow">
                  <Filename name={x.title} />
                  <small>{x.detail}</small>
                </span>
                <time>{date(x.time)}</time>
                <ArrowUpRight size={15} />
              </>
            );
            return x.incident ? (
              <button
                key={x.id}
                className="row"
                onClick={() => inspect(x.incident)}
              >
                {body}
              </button>
            ) : (
              <a key={x.id} className="row" href={link('documents', x.id)}>
                {body}
              </a>
            );
          })}
        </section>
        <section className="shortcuts">
          <h2 className="subhead">Investigation & handover</h2>
          <a className="row" href="#chat">
            <MessagesSquare size={18} />
            Ask Operations Assistant <ArrowUpRight size={15} />
          </a>
          <a className="row" href="#events">
            <Activity size={18} />
            Monitor event stream <ArrowUpRight size={15} />
          </a>
          <a className="row" href="#heatmap">
            <Clock3 size={18} />
            Workforce planning <ArrowUpRight size={15} />
          </a>
          <State {...r} />
          {r.data?.map((x) => (
            <p key={x.engineerId}>
              {x.email} · {x.monthsToRetirement} months to retirement
            </p>
          ))}
        </section>
      </div>
      {incident && (
        <Dialog title={incident.incidentType} close={() => inspect(undefined)}>
          <small>
            {incident.severity} · {date(incident.occurredAt)}
          </small>
          <p>{incident.rootCause || 'No root cause recorded.'}</p>
          {fleet.some((x) => x.id === incident.assetId) && (
            <a href={link('dashboard', incident.assetId)}>
              Inspect associated equipment ↗
            </a>
          )}
        </Dialog>
      )}
    </div>
  );
}
