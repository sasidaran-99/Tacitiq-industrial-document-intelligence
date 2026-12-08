import { useState } from 'react';
import { Upload, FileText } from 'lucide-react';
import {
  api,
  useData,
  date,
  target,
  link,
  type Asset,
  type Doc,
} from '../api/data';
import { Dialog } from '../ui/controls';
import { Panel, State, Select, Metric } from '../ui/parts';
const categories = ['SOP', 'manual', 'incident', 'inspection'],
  extensions = '.pdf,.docx,.xlsx,.xls,.txt,.png,.jpg,.jpeg,.tif,.tiff';
function Findings({ text }: { text: string }) {
  let fields: unknown;
  try {
    fields = JSON.parse(text);
  } catch {
    return <p>{text || 'No findings returned.'}</p>;
  }
  if (!fields || typeof fields !== 'object') return <p>{text}</p>;
  return (
    <dl className="findings">
      {Object.entries(fields).map(([k, v]) => (
        <div key={k}>
          <dt>{k.replace(/([A-Z])/g, ' $1')}</dt>
          <dd>
            {Array.isArray(v) && v.every((x) => typeof x === 'string') ? (
              v.join(' · ')
            ) : typeof v === 'object' ? (
              <pre>{JSON.stringify(v, null, 2)}</pre>
            ) : /confidence/i.test(k) && typeof v === 'number' ? (
              v + '%'
            ) : (
              String(v)
            )}
          </dd>
        </div>
      ))}
    </dl>
  );
}
export default function DocumentIntelligence() {
  const docs = useData<Doc[]>('documents', 3000),
    assets = useData<Asset[]>('assets'),
    graph = useData<{ elements: { data: { id: string; type: string } }[] }>(
      'graph/nodes',
    );
  const [id, pick] = useState(target()),
    [q, search] = useState(''),
    [cat, category] = useState('All categories'),
    [status, filter] = useState('All states'),
    [sort, order] = useState('Newest'),
    [open, modal] = useState(target() === 'upload'),
    [file, choose] = useState<File>(),
    [kind, type] = useState('SOP'),
    [busy, set] = useState(false),
    [error, fail] = useState('');
  const all = docs.data ?? [],
    list = all
      .filter(
        (d) =>
          (cat === 'All categories' || cat === d.docType) &&
          (status === 'All states' || status === d.embeddingStatus) &&
          (d.title + ' ' + d.extractedTags)
            .toLowerCase()
            .includes(q.toLowerCase()),
      )
      .sort((a, b) =>
        sort === 'Title'
          ? a.title.localeCompare(b.title)
          : (b.processedAt ?? '').localeCompare(a.processedAt ?? ''),
      ),
    d = list.find((x) => x.id === id) ?? list[0];
  function select(f?: File) {
    const valid =
      !f ||
      extensions.split(',').some((ext) => f.name.toLowerCase().endsWith(ext));
    fail(valid ? '' : 'Unsupported file type. Choose a listed format.');
    choose(valid ? f : undefined);
  }
  async function upload() {
    if (!file || busy) return;
    set(true);
    fail('');
    const data = new FormData();
    data.append('file', file);
    data.append('docType', kind);
    try {
      const result = await api<Doc>('documents/upload', {
        method: 'POST',
        body: data,
      });
      pick(result.id);
      search('');
      category('All categories');
      filter('All states');
      choose(undefined);
      modal(false);
      docs.refresh();
      location.hash = link('documents', result.id);
    } catch {
      fail('Upload could not be confirmed. Check the library before retrying.');
    } finally {
      set(false);
    }
  }
  return (
    <div className="work">
      <div className="line">
        <span className="eyebrow">Library / {all.length} records</span>
        <button className="primary" onClick={() => modal(true)}>
          <Upload size={17} />
          Upload document
        </button>
      </div>
      <div className="studio">
        <Panel title="Library">
          <div className="stack">
            <input
              aria-label="Search library"
              placeholder="Title or tag"
              value={q}
              onChange={(e) => search(e.target.value)}
            />
            <Select
              label="Category filter"
              options={[
                'All categories',
                ...new Set(all.map((x) => x.docType)),
              ]}
              value={cat}
              onChange={category}
            />
            <div className="tools">
              <Select
                label="Processing filter"
                options={[
                  'All states',
                  ...new Set(all.map((x) => x.embeddingStatus)),
                ]}
                value={status}
                onChange={filter}
              />
              <Select
                label="Sort documents"
                options={['Newest', 'Title']}
                value={sort}
                onChange={order}
              />
            </div>
          </div>
          <State {...docs} />
          {list.map((x) => (
            <button
              key={x.id}
              className={'row ' + (x === d ? 'active' : '')}
              onClick={() => {
                pick(x.id);
                history.replaceState(null, '', link('documents', x.id));
              }}
            >
              <span>
                {x.title}
                <small>
                  {x.docType} / {x.embeddingStatus}
                </small>
              </span>
            </button>
          ))}
          {!list.length && !!all.length && <p>No matches.</p>}
        </Panel>
        {d && (
          <>
            <div className="stack">
              <section className="plate">
                <FileText color="#74adff" />
                <h2 className="big">{d.title}</h2>
                <p role="status">
                  Processing ·{' '}
                  <b className={d.embeddingStatus === 'DONE' ? 'good' : 'warn'}>
                    {d.embeddingStatus}
                  </b>
                </p>
                <div className="metrics">
                  <Metric label="Chunks" value={d.chunkCount ?? '—'} />
                  <Metric label="Version" value={d.version ?? '—'} />
                </div>
                <p>
                  Processed {date(d.processedAt)} · Status checked every 3
                  seconds.
                </p>
              </section>
              <Panel title="Extracted findings">
                <small>
                  The API exposes extracted fields only. Scans and images may
                  use mock OCR. Confidence values are heuristic percentages and
                  may include defaults. Verify against the original file.
                </small>
                <Findings text={d.extractedFindings} />
              </Panel>
            </div>
            <Panel title="Connected intelligence">
              {Object.entries({
                'Equipment tags': d.extractedTags,
                'Failure modes': d.extractedFailureModes,
                Procedures: d.extractedProcedures,
                Safety: d.extractedSafetyReferences,
                'Work orders': d.extractedWorkOrders,
              }).map(([k, v]) => (
                <div key={k}>
                  <small>{k}</small>
                  <p>{v || '—'}</p>
                </div>
              ))}
              {assets.data
                ?.filter((a) => d.relatedAssets?.includes(a.id))
                .map((a) => (
                  <a className="row" key={a.id} href={link('dashboard', a.id)}>
                    {a.tagNumber} ↗
                  </a>
                ))}
              {graph.data?.elements.some(
                (n) => n.data.type === 'Document' && n.data.id === d.title,
              ) && (
                <a className="row" href={link('graph', d.title)}>
                  Inspect graph links ↗
                </a>
              )}
              <a
                className="row"
                href={link('chat', 'Review the findings in ' + d.title)}
              >
                Ask assistant ↗
              </a>
            </Panel>
          </>
        )}
      </div>
      {open && (
        <Dialog
          title="Upload document"
          close={() => {
            if (!busy) modal(false);
          }}
        >
          <div className="stack">
            <label
              className="drop"
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                if (!busy) select(e.dataTransfer.files[0]);
              }}
            >
              Drop a file here or browse
              <input
                type="file"
                disabled={busy}
                accept={extensions}
                onChange={(e) => {
                  select(e.target.files?.[0]);
                  e.target.value = '';
                }}
              />
              <small>{extensions}</small>
            </label>
            {file && (
              <button disabled={busy} onClick={() => select()}>
                Remove {file.name}
              </button>
            )}
            <label>
              Document category
              <Select
                label="Document category"
                options={categories}
                value={kind}
                onChange={type}
              />
            </label>
            {error && <p role="alert">{error}</p>}
            <button
              className="primary"
              disabled={!file || busy}
              onClick={upload}
            >
              {busy ? 'Uploading…' : 'Upload and process'}
            </button>
          </div>
        </Dialog>
      )}
    </div>
  );
}
