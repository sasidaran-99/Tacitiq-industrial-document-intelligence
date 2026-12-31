import { getApiUrl } from '../api/config';
import { FileImage, FileSpreadsheet } from 'lucide-react';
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
  const [grid, layout] = useState(
      localStorage.getItem('iq.library') === 'grid',
    ),
    [progress, report] = useState<number>();
  const [initial] = useState(
    () => new URLSearchParams(location.hash.split('?')[1]),
  );
  const [id, pick] = useState(target()),
    [q, search] = useState(''),
    [cat, category] = useState(initial.get('category') || 'All categories'),
    [status, filter] = useState(initial.get('state') || 'All states'),
    [sort, order] = useState(
      initial.get('sort') === 'Title' ? 'Title' : 'Newest',
    ),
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
    missing =
      !!id && id !== 'upload' && !!docs.data && !all.some((x) => x.id === id),
    d = missing ? undefined : (list.find((x) => x.id === id) ?? list[0]);
  const record =
    !id || id === 'upload' || missing || !docs.data ? id : (d?.id ?? '');
  useEffect(() => {
    if (!location.hash.startsWith('#documents') || record === 'upload') return;
    const params = new URLSearchParams();
    if (cat !== 'All categories') params.set('category', cat);
    if (status !== 'All states') params.set('state', status);
    if (sort === 'Title') params.set('sort', sort);
    history.replaceState(
      null,
      '',
      link('documents', record) +
        (params.size ? (record ? '?' : '/?') + params.toString() : ''),
    );
  }, [record, cat, status, sort]);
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
      report(undefined);
      const result = await new Promise<Doc>((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open('POST', getApiUrl('/api/documents/upload'));
        xhr.setRequestHeader(
          'Authorization',
          'Bearer ' + localStorage.tacitiq_token,
        );
        xhr.responseType = 'json';
        xhr.timeout = 120000;
        xhr.upload.onprogress = (e) => {
          if (e.lengthComputable)
            report(Math.round((100 * e.loaded) / e.total));
        };
        xhr.onload = () => {
          if (xhr.status === 401) {
            // Re-enter the application's normal token refresh pathway on rejected auth only.
            api<Doc>('documents/upload', { method: 'POST', body: data }).then(
              resolve,
              reject,
            );
          } else if (xhr.status >= 200 && xhr.status < 300 && xhr.response?.id)
            resolve(xhr.response);
          else reject();
        };
        xhr.onerror = xhr.ontimeout = xhr.onabort = () => reject();
        xhr.send(data);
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
            onChange={(e) => {
              search(e.target.value);
            }}
          />
          <div className="filters">
            <Select
              label="Category filter"
              options={[
                'All categories',
                ...new Set(all.map((x) => x.docType)),
              ]}
              value={cat}
              onChange={(v) => {
                category(v);
              }}
            />
            <Select
              label="Processing filter"
              options={[
                'All states',
                ...new Set(all.map((x) => x.embeddingStatus)),
              ]}
              value={status}
              onChange={(v) => {
                filter(v);
              }}
            />
          </div>
          <div className="line">
            <button
              aria-pressed={grid}
              onClick={() => {
                localStorage.setItem('iq.library', grid ? 'list' : 'grid');
                layout(!grid);
                showLibrary(true);
              }}
            >
              {grid ? 'List' : 'Grid'}
            </button>
            <small>{list.length} matching</small>
            <Select
              label="Sort documents"
              options={['Newest', 'Title']}
              value={sort}
              onChange={order}
            />
          </div>
          <details
            className={'libraryList scrollArea ' + (grid ? 'fileGrid' : '')}
            open={library}
            onToggle={(e) => showLibrary(e.currentTarget.open)}
          >
            <summary>Choose document</summary>

            <State {...docs} />
            {list.map((x) => (
              <button
                key={x.id}
                title={x.title}
                className={'row fileRow ' + (d === x ? 'active' : '')}
                aria-current={d === x ? 'true' : undefined}
                onClick={() => {
                  pick(x.id);

                  if (matchMedia('(max-width:960px)').matches)
                    showLibrary(false);
                }}
              >
                {
                  {
                    image: <FileImage size={17} />,
                    sheet: <FileSpreadsheet size={17} />,
                    text: <FileText size={17} />,
                  }[
                    /[.](jpg|png|tiff?|jpeg)$/i.test(x.title)
                      ? 'image'
                      : /[.]xlsx?$/i.test(x.title)
                        ? 'sheet'
                        : 'text'
                  ]
                }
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
          <p>
            {missing
              ? 'Document unavailable. Choose another file.'
              : 'Select a document or upload a file to inspect its extraction.'}
          </p>
        )}
      </div>
      {open && (
        <Dialog
          title="Upload document"
          close={() => {
            if (!busy) {
              modal(false);
              if (id === 'upload') location.replace('#documents');
            }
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
            {busy && (
              <label>
                Transfer {progress == null ? 'in progress' : progress + '%'}{' '}
                <progress value={progress} max={100} />
                {progress === 100 && ' Waiting for server confirmation'}
              </label>
            )}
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
