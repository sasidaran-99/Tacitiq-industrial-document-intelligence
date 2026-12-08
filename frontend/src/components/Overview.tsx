import {
  useData,
  link,
  pct,
  type Asset,
  type Doc,
  type Risk,
  type Incident,
} from '../api/data';
import { Panel, Metric, Bar, State } from '../ui/parts';
import { ArrowUpRight } from 'lucide-react';
export default function Overview() {
  const a = useData<Asset[]>('assets'),
    d = useData<Doc[]>('documents'),
    r = useData<Risk[]>('agents/retirement-risk'),
    i = useData<Incident[]>('incidents'),
    s = useData<{ averageHealthScore: string; activeIncidentsCount: number }>(
      'dashboard/summary',
    );
  return (
    <div className="work">
      <div className="line">
        <span className="eyebrow">Operations / latest records</span>
        <a className="action primary" href="#chat">
          Ask Operations Assistant <ArrowUpRight size={16} />
        </a>
      </div>
      <div className="metrics">
        <Metric label="Registered assets" value={a.data?.length ?? '—'} />
        <Metric label="Mean health" value={pct(s.data?.averageHealthScore)} />
        <Metric
          label="Active incidents"
          value={s.data?.activeIncidentsCount ?? '—'}
        />
        <Metric
          label="Indexed documents"
          value={
            d.data?.filter((x) => x.embeddingStatus === 'DONE').length ?? '—'
          }
        />
      </div>
      <div className="split">
        <div className="stack">
          <Panel
            title="Fleet health · lowest first"
            action={<a href="#dashboard">Inspect fleet ↗</a>}
          >
            <State {...a} />
            {a.data
              ?.slice()
              .sort((x, y) => x.healthScore - y.healthScore)
              .map((x) => (
                <a key={x.id} className="row" href={link('dashboard', x.id)}>
                  <div>
                    <b className="mono">{x.tagNumber}</b> · {x.assetType}
                    <small>
                      {x.plantArea} / Class {x.criticality}
                    </small>
                  </div>
                  <div style={{ width: '30%' }}>
                    {pct(x.healthScore)}
                    <Bar value={x.healthScore} />
                  </div>
                </a>
              ))}
          </Panel>
          <Panel title="Incident register">
            <State {...i} />
            {i.data?.map((x) => (
              <a className="row" key={x.id} href={link('dashboard', x.assetId)}>
                <span>
                  {x.severity} · {x.incidentType}
                </span>
                {x.closedAt ? 'Closed' : 'Open'}
              </a>
            ))}
          </Panel>
        </div>
        <div className="stack">
          <Panel title="Engineering workspace">
            <a href="#twin" aria-label="Explore illustrative centrifugal pump">
              <img
                className="equipment-preview"
                src="/pump-preview.jpg"
                alt="Illustrative centrifugal pump assembly"
              />
            </a>
            <a className="row" href="#twin">
              Inspect pump simulation ↗
            </a>
            <a className="row" href="#graph">
              Trace relationships ↗
            </a>
            <a className="row" href="#events">
              Open event stream ↗
            </a>
          </Panel>
          <Panel title="Recently processed">
            <State {...d} />
            {d.data
              ?.filter((x) => x.processedAt)
              .sort((a, b) => b.processedAt.localeCompare(a.processedAt))
              .slice(0, 5)
              .map((x) => (
                <a className="row" key={x.id} href={link('documents', x.id)}>
                  {x.title}
                </a>
              ))}
          </Panel>
          <Panel title="Knowledge retention">
            <State {...r} />
            {r.data?.map((x) => (
              <a className="row" key={x.engineerId} href="#heatmap">
                {x.email} · {x.priorityRating}
              </a>
            ))}
          </Panel>
        </div>
      </div>
    </div>
  );
}
