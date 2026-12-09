import { useEffect } from 'react';
import DocumentReader from './DocumentReader';
import { Badge, Filename } from '../ui/precision';
import { useState } from 'react';
import { Upload, FileText } from 'lucide-react';
import { api, useData, target, link, type Asset, type Doc } from '../api/data';
import { Dialog } from '../ui/controls';
import { State, Select } from '../ui/parts';
const categories = ['SOP', 'manual', 'incident', 'inspection'],
  extensions = '.pdf,.docx,.xlsx,.xls,.txt,.png,.jpg,.jpeg,.tif,.tiff';
export default function DocumentIntelligence() {
  const docs = useData<Doc[]>('documents'),
    assets = useData<Asset[]>('assets'),
    graph = useData<{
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
    d = id && id !== 'upload' ? all.find((x) => x.id === id) : list[0];
  const [checks, count] = useState(0);
  const selected = d?.id,
    phase = d?.embeddingStatus,
    refresh = docs.refresh,
    reloadGraph = graph.refresh;
  const polling =
    !!selected &&
    !['DONE', 'FAILED', 'ERROR', 'COMPLETED'].includes(phase ?? '') &&
    checks < 40;
  const [library, showLibrary] = useState(
    !matchMedia('(max-width:960px)').matches,
  );
  useEffect(() => {
    const m = matchMedia('(max-width:960px)');
    const update = () => showLibrary(!m.matches);
    m.addEventListener('change', update);
    return () => m.removeEventListener('change', update);
  }, []);
  useEffect(() => {
    count(0);
  }, [selected]);
  useEffect(() => {
    if (phase === 'DONE') reloadGraph();
  }, [phase, reloadGraph]);
  useEffect(() => {
    if (!polling) return;
    const timer = setTimeout(() => {
      if (!document.hidden) {
        refresh();
        count((v) => v + 1);
      } else count((v) => v + 1);
    }, 3000);
    return () => clearTimeout(timer);
  }, [polling, checks, refresh]);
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
    <div className="work dock documents">
      <div className="panes docPanes">
        <section className="library pane">
          <div className="line">
            <h2>Library · {all.length}</h2>
            <button className="primary" onClick={() => modal(true)}>
              <Upload size={15} />
              Upload document
            </button>
          </div>
          <input
            aria-label="Search library"
            placeholder="Search title or tag"
            value={q}
            onChange={(e) => search(e.target.value)}
          />
          <div className="filters">
            <Select
              label="Category filter"
              options={[
                'All categories',
                ...new Set(all.map((x) => x.docType)),
              ]}
              value={cat}
              onChange={category}
            />
            <Select
              label="Processing filter"
              options={[
                'All states',
                ...new Set(all.map((x) => x.embeddingStatus)),
              ]}
              value={status}
              onChange={filter}
            />
          </div>
          <div className="line">
            <small>{list.length} matching</small>
            <Select
              label="Sort documents"
              options={['Newest', 'Title']}
              value={sort}
              onChange={order}
            />
          </div>
          <details
            className="libraryList scrollArea"
            open={library}
            onToggle={(e) => showLibrary(e.currentTarget.open)}
          >
            <summary>Choose document</summary>
            {id && id !== 'upload' && docs.data && !d && (
              <p>Document unavailable. Choose another file.</p>
            )}
            <State {...docs} />
            {list.map((x) => (
              <button
                key={x.id}
                title={x.title}
                className={'row fileRow ' + (d === x ? 'active' : '')}
                aria-current={d === x ? 'true' : undefined}
                onClick={() => {
                  pick(x.id);
                  history.replaceState(null, '', link('documents', x.id));
                  if (matchMedia('(max-width:960px)').matches)
                    showLibrary(false);
                }}
              >
                <FileText size={17} />
                <span>
                  <Filename name={x.title} />
                  <small>
                    {x.docType} · <Badge value={x.embeddingStatus} />
                  </small>
                </span>
              </button>
            ))}
            {!list.length && !!all.length && <p>No matching files.</p>}
          </details>
        </section>
        {d ? (
          <DocumentReader
            key={d.id}
            doc={d}
            assets={assets.data ?? []}
            entities={graph.data?.elements.map((e) => e.data) ?? []}
            polling={polling}
            refresh={() => {
              count(0);
              refresh();
            }}
          />
        ) : (
          <p>Select a document or upload a file to inspect its extraction.</p>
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
