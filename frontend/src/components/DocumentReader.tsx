import { useState } from 'react';
import {
  FileText,
  Network,
  MessagesSquare,
  ArrowUpRight,
  CheckCircle2,
  Clock3,
} from 'lucide-react';
import { useData, type Doc, type Asset, date, link } from '../api/data';
import {
  Origin,
  Badge,
  Filename,
  Switcher,
  EquipmentIcon,
} from '../ui/precision';
type Entity = {
  id: string;
  type?: string;
  label?: string;
  source?: string;
  target?: string;
};
const absent = (v: unknown): boolean =>
  v == null ||
  (typeof v === 'string' &&
    /^(not found|unknown|n\/a|none|unavailable|not available)?$/i.test(
      v.trim(),
    )) ||
  (Array.isArray(v) && v.every(absent));
const label = (k: string) =>
  k.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/^./, (x) => x.toUpperCase());
function Fields({ rows }: { rows: [string, unknown][] }) {
  return (
    <dl className="valueGrid">
      {rows.map(([k, v]) => (
        <div
          key={k}
          className={
            typeof v === 'object' || String(v).length > 64
              ? 'longField'
              : undefined
          }
        >
          <dt>{label(k)}</dt>
          <dd>
            {Array.isArray(v) ? (
              <ul>
                {v.map((t, i) => (
                  <li key={i}>
                    {typeof t === 'object' ? JSON.stringify(t) : String(t)}
                  </li>
                ))}
              </ul>
            ) : typeof v === 'object' ? (
              <pre>{JSON.stringify(v, null, 2)}</pre>
            ) : /confidence/i.test(k) && typeof v === 'number' ? (
              String(v)
            ) : (
              String(v)
            )}
          </dd>
        </div>
      ))}
    </dl>
  );
}
export default function DocumentReader({
  doc: d,
  assets,
  entities,
  refresh,
  polling,
}: {
  doc: Doc;
  assets: Asset[];
  entities: Entity[];
  refresh: () => void;
  polling: boolean;
}) {
  const progress = useData<{
    progress: number;
    failure_reason?: string;
    version?: number;
    attempts?: number;
    diagnostic?: string;
    graph_pending?: boolean;
    graph_error?: string;
    detected_type?: string;
    embedding_status: string;
  }>('documents/' + d.id + '/processing', polling ? 3000 : 0);
  const [tab, change] = useState('Overview');
  let fields: Record<string, unknown> = {};
  if (d.extractedFindings) {
    try {
      const parsed = JSON.parse(d.extractedFindings);
      fields =
        parsed && typeof parsed === 'object' && !Array.isArray(parsed)
          ? parsed
          : { text: d.extractedFindings };
    } catch {
      fields = { text: d.extractedFindings };
    }
  }
  const extra = {
    equipmentTags: d.extractedTags,
    failureModes: d.extractedFailureModes,
    procedures: d.extractedProcedures,
    safetyReferences: d.extractedSafetyReferences,
    workOrders: d.extractedWorkOrders,
  };
  const all = Object.entries({ ...fields, ...extra }),
    missing = all.filter(([, v]) => absent(v)),
    present = all.filter(([, v]) => !absent(v));
  const groups = [
    ['Equipment & identity', /asset|equipment|tag|docId|model/i],
    ['Inspection record', /date|prepared|author|inspection|location/i],
    ['Risk & observations', /risk|failure|observation|finding|severity/i],
    [
      'Maintenance & safety',
      /recommend|action|procedure|safety|workOrder|follow/i,
    ],
  ] as const;
  const group = (k: string) =>
    /confidence/i.test(k)
      ? 'Heuristic confidence'
      : (groups.find(([, re]) => re.test(k))?.[0] ?? 'Other fields');
  const linked = assets.filter((a) => d.relatedAssets?.includes(a.id)),
    node = entities.find(
      (n) => n.type === 'Document' && (n.id === d.id || n.id === d.title),
    ),
    edges = node
      ? entities.filter((e) => e.source === node.id || e.target === node.id)
      : [];
  const relations = (
    <>
      <h3>Linked equipment</h3>
      {linked.length ? (
        linked.map((a) => (
          <a className="row" key={a.id} href={link('dashboard', a.id)}>
            <EquipmentIcon type={a.assetType} />
            <span className="grow">
              <b>{a.tagNumber}</b>
              <small>{a.assetType}</small>
            </span>
            <ArrowUpRight size={14} />
          </a>
        ))
      ) : (
        <p>No matched equipment records.</p>
      )}
      <h3>Graph references</h3>
      {node ? (
        <>
          <a className="more" href={link('graph', node.id)}>
            <Network size={16} />
            Inspect graph links ↗
          </a>
          {edges.some((e) =>
            absent(
              entities.find(
                (n) => n.id === (e.target === node.id ? e.source : e.target),
              )?.label,
            ),
          ) && (
            <p>
              Some connected entities have no usable label. Inspect the graph
              for the returned records.
            </p>
          )}
          {edges.map((e, index) => {
            const n = entities.find(
              (n) => n.id === (e.target === node.id ? e.source : e.target),
            );
            return (
              n &&
              !absent(n.label) && (
                <a
                  key={e.id + index}
                  className="row"
                  href={link('graph', n.id)}
                >
                  <span>
                    {n.label || n.id}
                    <small>
                      {e.label} · {n.type}
                    </small>
                  </span>
                  ↗
                </a>
              )
            );
          })}
          <small>Graph matches use titles and may include examples.</small>
        </>
      ) : (
        <p>No matching graph record available.</p>
      )}
    </>
  );
  const stages = (
    <div className="stage">
      <div>
        <CheckCircle2 size={17} />
        Library record received
      </div>
      <div>
        <Clock3 size={17} />
        Reported state <Badge value={d.embeddingStatus} />
      </div>
      <div>
        Extraction · {present.length ? 'Fields returned' : 'No fields reported'}
      </div>
      <div>
        Entity identification ·{' '}
        {linked.length
          ? linked.length + ' related assets'
          : 'Not reported separately'}
      </div>
      <div>
        Graph linking ·{' '}
        {edges.length
          ? edges.length + ' matching links, possibly sample'
          : 'No matching links reported'}
      </div>
      <div>
        Index ·{' '}
        {d.embeddingStatus === 'DONE'
          ? 'Available'
          : 'Availability unconfirmed'}
      </div>
      {d.processedAt && (
        <div>
          <CheckCircle2 size={17} />
          Processed {date(d.processedAt)}
        </div>
      )}
      <p>
        {polling
          ? 'Checking for a status change every 3 seconds.'
          : 'Automatic checks are idle. Refresh to request the latest state.'}
      </p>
      {progress.data?.embedding_status && (
        <small>
          {progress.data.detected_type} ·{' '}
          {progress.data.embedding_status === 'DONE'
            ? 100
            : progress.data.progress}
          % {progress.data.failure_reason}
          {progress.data.version && (
            <>
              {' '}
              · Revision {progress.data.version} · Attempts{' '}
              {progress.data.attempts ?? 0}
            </>
          )}
          {progress.data.diagnostic && ' · ' + progress.data.diagnostic}
          {progress.data.graph_pending
            ? ' · Graph synchronization pending'
            : progress.data.graph_error
              ? ' · Graph needs reconciliation'
              : ''}
        </small>
      )}
      <button
        onClick={() => {
          refresh();
          progress.refresh();
        }}
      >
        Refresh status
      </button>
    </div>
  );
  const unavailable = missing.length > 0 && (
    <details>
      <summary>{missing.length} unavailable fields</summary>
      <p>{missing.map(([k]) => label(k)).join(' · ')}</p>
    </details>
  );
  return (
    <>
      <section className="reader pane">
        <header>
          <div className="fileTitle">
            <span className="glyph">
              <FileText size={22} />
            </span>
            <div className="grow">
              <h2 className="big">
                <Filename name={d.title} />
              </h2>
              <small>
                {d.docType} · Version {d.version ?? '—'} · {d.chunkCount ?? '—'}{' '}
                {d.chunkCount === 1 ? 'chunk' : 'chunks'}
              </small>
            </div>
            <span role="status">
              <Badge value={d.embeddingStatus} />
            </span>
          </div>
          <div className="line fine">
            <details className="recordIdentity">
              <summary>Full filename and ID</summary>
              <p>{d.title}</p>
              <small>{d.id}</small>
            </details>
            <span>Processed {date(d.processedAt)}</span>
          </div>
        </header>
        <Switcher
          label="Document sections"
          items={[
            'Overview',
            'Extracted fields',
            'Findings',
            'Relationships',
            'Processing',
          ]}
          value={tab}
          change={change}
        />
        <div className="readerBody scrollArea reveal" key={tab}>
          {tab === 'Overview' && (
            <>
              <h3>Extraction summary</h3>
              {!!fields.reviewRequired && (
                <p className="warn">
                  Verify scanned values and table columns against the original.
                </p>
              )}
              <Origin kind="heuristic" />
              <p>
                Original file preview is unavailable. These fields come from the
                extraction service. Verify OCR and parsed fields against the
                original pages.
              </p>
              <Fields
                rows={[
                  ['availableFields', present.length],
                  ['linkedAssets', linked.length],
                  ['graphReferences', edges.length],
                ]}
              />
              <h3>Record highlights</h3>
              {present.length ? (
                <Fields
                  rows={present
                    .filter(([k]) => !k.toLowerCase().includes('confidence'))
                    .slice(0, 6)}
                />
              ) : (
                <p>No extracted values available.</p>
              )}
              {unavailable}
              <button onClick={() => change('Extracted fields')}>
                Inspect all fields →
              </button>
            </>
          )}
          {tab === 'Extracted fields' && (
            <>
              {[
                ...groups.map(([n]) => n),
                'Other fields',
                'Heuristic confidence',
              ].map((n) => {
                const rows = present.filter(([k]) => group(k) === n);
                return rows.length ? (
                  <details key={n} open={n !== 'Heuristic confidence'}>
                    <summary>
                      {n} · {rows.length}
                    </summary>
                    {n === 'Heuristic confidence' && (
                      <p>These values may include backend defaults.</p>
                    )}
                    <Fields rows={rows} />
                  </details>
                ) : null;
              })}
              {!present.length && <p>No extracted values available.</p>}
              {unavailable}
            </>
          )}
          {tab === 'Findings' && (
            <>
              <h3>Reported findings</h3>
              <p>
                Review these machine-extracted values against the original
                record.
              </p>
              {Object.keys(fields).length ? (
                <Fields
                  rows={Object.entries(fields).filter(([, v]) => !absent(v))}
                />
              ) : (
                <p>No findings returned.</p>
              )}
              {unavailable}
            </>
          )}
          {tab === 'Relationships' && (
            <>
              {relations}
              <a
                className="compactAsk more"
                href={link('chat', 'Review the findings in ' + d.title)}
              >
                Ask about this document ↗
              </a>
            </>
          )}
          {tab === 'Processing' && stages}
        </div>
      </section>
      <aside className="connections pane">
        <h2>Connected intelligence</h2>
        {relations}
        <a
          className="more"
          href={link('chat', 'Review the findings in ' + d.title)}
        >
          <MessagesSquare size={16} />
          Ask about this document
        </a>
      </aside>
    </>
  );
}
