import { useEffect, useRef, useState } from 'react';
import {
  Search,
  Box,
  FileText,
  AlertTriangle,
  GitBranch,
  Wrench,
  Maximize,
  Scan,
  Minus,
  Plus,
  RotateCcw,
} from 'lucide-react';
import { useData, target, link, type Asset, type Doc } from '../api/data';
import { Panel, Select, State } from '../ui/parts';
type Node = { id: string; label: string; type: string };
type Edge = { id: string; label: string; source: string; target: string };
type Graph = { elements: { data: Node | Edge }[] };
const kinds: Record<string, [string, typeof Box]> = {
  Document: ['var(--document)', FileText],
  Asset: ['var(--asset)', Box],
  Incident: ['var(--incident)', AlertTriangle],
  FailureMode: ['var(--failure)', GitBranch],
  Procedure: ['var(--procedure)', Wrench],
};
const style = (t: string) => kinds[t] ?? ['var(--secondary)', GitBranch];
function paths(start: string, edges: Edge[]) {
  const out: Edge[][] = [];
  function walk(id: string, path: Edge[], seen: Set<string>) {
    if (out.length >= 100) return;
    const next = edges.filter(
      (e) => e.source === id && !seen.has(e.target) && e.label !== 'REFERENCES',
    );
    if (!next.length || path.length >= 30) {
      if (path.length) out.push(path);
      return;
    }
    for (const e of next)
      walk(e.target, [...path, e], new Set([...seen, e.target]));
  }
  if (start) walk(start, [], new Set([start]));
  return out;
}
export default function GraphVisualizer() {
  const [trace, run] = useState(''),
    [id, pick] = useState(target()),
    [q, search] = useState(''),
    [type, filter] = useState('All types'),
    [rel, relation] = useState('All relationships'),
    [near, local] = useState(false),
    [full, expand] = useState(false),
    [branch, choose] = useState(0),
    [step, advance] = useState(0),
    [playing, play] = useState(true),
    [hint, describe] = useState(''),
    [center, aim] = useState(''),
    [size, measure] = useState([760, 460]),
    [zoom, scale] = useState(0),
    [pan, move] = useState([0, 0]);
  const graph = useData<Graph>(
      trace
        ? 'graph/traverse?tagNumber=' + encodeURIComponent(trace)
        : 'graph/nodes',
    ),
    assets = useData<Asset[]>('assets'),
    docs = useData<Doc[]>('documents');
  const data = graph.data?.elements.map((e) => e.data) ?? [],
    nodes = data.filter((x): x is Node => 'type' in x),
    edges = data.filter((x): x is Edge => 'source' in x),
    byId = new Map(nodes.map((n) => [n.id, n])),
    selected = id
      ? byId.get(id)
      : (nodes.find((n) => n.type === 'Asset') ?? nodes[0]),
    sid = selected?.id ?? '';
  const degrees = new Map<string, number>();
  for (const e of edges)
    for (const id of new Set([e.source, e.target]))
      degrees.set(id, (degrees.get(id) ?? 0) + 1);
  const routes = paths(trace, edges),
    path = routes[branch] ?? [],
    length = path.length;
  useEffect(() => {
    if (!playing || step >= length) return;
    const timer = setTimeout(
      () =>
        advance(
          matchMedia('(prefers-reduced-motion: reduce)').matches
            ? length
            : step + 1,
        ),
      1350,
    );
    return () => clearTimeout(timer);
  }, [step, length, playing]);
  const active = new Set(path.slice(0, step).map((e) => e.id)),
    links = edges.filter((e) => rel === 'All relationships' || e.label === rel),
    adjacent = links.filter((e) => e.source === sid || e.target === sid),
    related = new Set([sid, ...adjacent.flatMap((e) => [e.source, e.target])]);
  const shown = nodes.filter(
      (n) =>
        (type === 'All types' || n.type === type) &&
        (!near || related.has(n.id)),
    ),
    types = [...new Set(nodes.map((n) => n.type))].sort(
      (a, b) => Object.keys(kinds).indexOf(a) - Object.keys(kinds).indexOf(b),
    );
  const columns = types
    .map((t) => shown.filter((n) => n.type === t))
    .filter((c) => c.length);
  const height = Math.max(340, ...columns.map((c) => c.length * 104 + 60)),
    width = Math.max(250, columns.length * 244);
  const pos = new Map<string, [number, number]>();
  columns.forEach((col, i) =>
    col.forEach((n, j) =>
      pos.set(n.id, [
        122 + i * 244,
        height / 2 + (j - (col.length - 1) / 2) * 104,
      ]),
    ),
  );
  const drag = useRef<number[] | null>(null),
    svg = useRef<SVGSVGElement>(null);
  useEffect(() => {
    const el = svg.current!;
    const observer = new ResizeObserver(([entry]) => {
      const { width: w, height: h } = entry.contentRect;
      if (w && h) measure([w, h]);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  const narrow = size[0] < 560,
    fitScale = Math.min(size[0] / width, size[1] / height, 1.45);
  // Frame whole columns at normal reading size. Fit remains available for the full graph.
  const visibleColumns = Math.max(
    1,
    Math.min(columns.length, Math.round(size[0] / 244)),
  );
  const readingScale = Math.max(
    0.91,
    Math.min(1.18, size[0] / (244 * visibleColumns)),
  );
  const k = zoom < 0 ? fitScale : zoom || Math.max(readingScale, fitScale);
  const current = trace && step ? path[step - 1]?.target : undefined;
  const anchor = pos.get(center || current || id) ||
    pos.get(sid) ||
    pos.values().next().value || [width / 2, height / 2];
  const w = size[0] / k,
    h = size[1] / k;
  const origin = (extent: number, span: number, point: number) =>
    span >= extent
      ? (extent - span) / 2
      : Math.max(0, Math.min(extent - span, point - span / 2));
  const box = [
    origin(width, w, anchor[0]) - pan[0],
    origin(height, h, anchor[1]) - pan[1],
    w,
    h,
  ];
  function fit() {
    scale(-1);
    move([0, 0]);
  }
  function resetView() {
    scale(0);
    move([0, 0]);
    aim('');
  }
  function focus(n: string) {
    pick(n);
    filter('All types');
    local(false);
    search('');
    resetView();
    aim(n);
  }
  function seek(i: number) {
    play(false);
    advance(i);
    resetView();
  }
  function start(tag: string) {
    run(tag);
    pick(tag);
    choose(0);
    advance(0);
    relation('All relationships');
    filter('All types');
    local(false);
    resetView();
    play(true);
    search('');
    describe('');
  }
  const matches = nodes.filter((n) =>
    (n.label + ' ' + n.id).toLowerCase().includes(q.toLowerCase()),
  );
  const asset = assets.data?.find((a) => a.tagNumber === sid),
    doc =
      docs.data?.find((d) => d.id === sid) ??
      (docs.data?.filter((d) => d.title === sid).length === 1
        ? docs.data.find((d) => d.title === sid)
        : undefined);
  return (
    <div
      className={'work instrument atlas ' + (full ? 'expanded' : '')}
      onKeyDown={(e) => {
        if (e.key === 'Escape') expand(false);
      }}
    >
      <div className="line">
        <span className="eyebrow">
          {trace ? 'Traversal / ' + trace : 'Relationship explorer'} ·{' '}
          {shown.length} entities
        </span>
        <div
          className="entitySearch"
          onBlur={(e) => {
            if (
              !e.currentTarget.contains(e.relatedTarget as HTMLElement | null)
            )
              search('');
          }}
          onKeyDown={(e) => {
            if (e.key === 'Escape' && q) {
              e.stopPropagation();
              search('');
              e.currentTarget.querySelector('input')?.focus();
            }
          }}
        >
          <Search size={16} aria-hidden="true" />
          <input
            type="search"
            aria-label="Search entities"
            placeholder="Find an entity or identifier"
            value={q}
            onChange={(e) => search(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && matches[0]) focus(matches[0].id);
              if (e.key === 'ArrowDown') {
                e.preventDefault();
                e.currentTarget.parentElement?.querySelector('button')?.focus();
              }
            }}
          />
          {q && (
            <div
              className="searchMatches"
              onKeyDown={(e) => {
                if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
                  e.preventDefault();
                  const el = e.target as HTMLButtonElement;
                  const next =
                    e.key === 'ArrowDown'
                      ? el.nextElementSibling
                      : el.previousElementSibling;
                  (next as HTMLElement | null)?.focus();
                  if (!next && e.key === 'ArrowUp')
                    e.currentTarget.parentElement
                      ?.querySelector('input')
                      ?.focus();
                }
              }}
            >
              {matches.map((n) => (
                <button
                  className="row"
                  key={n.id}
                  onClick={(e) => {
                    e.currentTarget
                      .closest('.entitySearch')
                      ?.querySelector('input')
                      ?.focus();
                    focus(n.id);
                  }}
                >
                  <span>{n.label}</span>
                  <small>{n.type}</small>
                </button>
              ))}
              {!matches.length && <p>No matching entities.</p>}
            </div>
          )}
        </div>
        <button onClick={() => expand(!full)}>
          <Maximize size={16} />
          {full ? 'Exit fullscreen' : 'Fullscreen'}
        </button>
      </div>
      <div className="split">
        <div className="stack">
          <div className="tools">
            <Select
              label="Entity type"
              options={['All types', ...types]}
              value={type}
              onChange={(v) => {
                filter(v);
                resetView();
              }}
            />
            <Select
              label="Relationship"
              options={[
                'All relationships',
                ...new Set(edges.map((e) => e.label)),
              ]}
              value={rel}
              onChange={relation}
            />
            <button
              aria-pressed={near}
              onClick={() => {
                local(!near);
                resetView();
              }}
            >
              Neighbors
            </button>
            <button onClick={() => start('')}>
              <RotateCcw size={15} />
              Reset graph
            </button>
          </div>
          <div className="plate gridfield">
            <div className="tools">
              <button
                title="Zoom out"
                aria-label="Zoom out"
                onClick={() =>
                  scale(Math.max(Math.min(0.3, fitScale), k / 1.25))
                }
              >
                <Minus size={16} />
              </button>
              <small>{Math.round(k * 100)}%</small>
              <button
                title="Zoom in"
                aria-label="Zoom in"
                onClick={() => scale(Math.min(3, k * 1.25))}
              >
                <Plus size={16} />
              </button>
              <button onClick={fit}>
                <Scan size={15} />
                Fit view
              </button>
              <button onClick={resetView}>Focus</button>
              <small>Drag to pan</small>
            </div>
            {narrow && (
              <Select
                label="Focus entity"
                options={nodes.map((n) => n.id)}
                value={sid ?? ''}
                onChange={focus}
              />
            )}
            <State {...graph} />
            {graph.data && !shown.length && (
              <p>No matching entities. Try resetting the graph.</p>
            )}
            {graph.data && id && !selected && (
              <p>Entity unavailable. Select another node.</p>
            )}
            <svg
              ref={svg}
              className="network"
              aria-label="Knowledge relationships"
              viewBox={box.join(' ')}
              onPointerDown={(e) => {
                if ((e.target as Element).closest('[role=button]')) return;
                e.currentTarget.setPointerCapture(e.pointerId);
                drag.current = [e.clientX, e.clientY, ...pan];
              }}
              onPointerMove={(e) => {
                const d = drag.current;
                if (!d) return;
                const k = e.currentTarget.getScreenCTM()?.a || 1;
                move([
                  d[2] + (e.clientX - d[0]) / k,
                  d[3] + (e.clientY - d[1]) / k,
                ]);
              }}
              onPointerUp={() => (drag.current = null)}
              onPointerCancel={() => (drag.current = null)}
            >
              <defs>
                <marker
                  id="arrow"
                  markerWidth="6"
                  markerHeight="6"
                  refX="5"
                  refY="3"
                  orient="auto"
                >
                  <path d="M0 0L6 3L0 6Z" fill="var(--secondary)" />
                </marker>
              </defs>
              {links.map((e) => {
                const a = pos.get(e.source),
                  b = pos.get(e.target);
                if (!a || !b) return null;
                const same = a[0] === b[0],
                  sign = b[0] > a[0] ? 1 : -1,
                  x = a[0] + (same ? 0 : sign * 88),
                  y = a[1] + (same ? 31 : 0),
                  u = b[0] - (same ? 0 : sign * 88),
                  v = b[1] - (same ? 31 : 0),
                  hot = active.has(e.id),
                  lit = hot || adjacent.includes(e);
                return (
                  <path
                    key={e.id}
                    onPointerEnter={() =>
                      describe(e.source + ' → ' + e.label + ' → ' + e.target)
                    }
                    onPointerLeave={() => describe('')}
                    className={hot ? 'flow' : ''}
                    strokeDasharray={hot ? '9 4' : undefined}
                    d={
                      same
                        ? 'M' + x + ' ' + y + ' L' + u + ' ' + v
                        : 'M' +
                          x +
                          ' ' +
                          y +
                          ' C' +
                          (x + u) / 2 +
                          ' ' +
                          y +
                          ' ' +
                          (x + u) / 2 +
                          ' ' +
                          v +
                          ' ' +
                          u +
                          ' ' +
                          v
                    }
                    fill="none"
                    stroke={hot ? 'var(--interactive)' : lit ? 'var(--asset)' : 'var(--line)'}
                    strokeWidth={lit ? 3 : 1.5}
                    markerEnd="url(#arrow)"
                  >
                    <title>{e.label}</title>
                  </path>
                );
              })}
              {shown.map((n) => {
                const [x, y] = pos.get(n.id)!,
                  [color, Icon] = style(n.type),
                  lit =
                    related.has(n.id) ||
                    path
                      .slice(0, step)
                      .some((e) => [e.source, e.target].includes(n.id));
                return (
                  <g
                    key={n.id}
                    role="button"
                    aria-label={'Inspect ' + n.label}
                    tabIndex={0}
                    transform={'translate(' + x + ' ' + y + ')'}
                    opacity={lit ? 1 : 0.85}
                    aria-pressed={sid === n.id}
                    onFocus={(e) => {
                      if (e.currentTarget.matches(':focus-visible')) {
                        aim(n.id);
                        move([0, 0]);
                      }
                    }}
                    onClick={() => {
                      pick(n.id);
                      aim(n.id);
                      move([0, 0]);
                    }}
                    onKeyDown={(e) => {
                      if (['Enter', ' '].includes(e.key)) {
                        e.preventDefault();
                        pick(n.id);
                      }
                    }}
                  >
                    <title>{n.label}</title>
                    <rect
                      x="-88"
                      y="-31"
                      width="176"
                      height="62"
                      rx="7"
                      fill={
                        current === n.id
                          ? 'var(--elevated)'
                          : sid === n.id
                            ? 'var(--elevated)'
                            : 'var(--surface)'
                      }
                      stroke={color}
                      strokeWidth={sid === n.id ? 3 : 1}
                    />
                    <Icon x="-77" y="-20" size={17} color={color} />
                    <text x="-52" y="-7" fill={color} fontSize="13">
                      {n.type}
                    </text>
                    <foreignObject
                      x="-76"
                      y="-5"
                      width="152"
                      height="35"
                      pointerEvents="none"
                    >
                      <div
                        className="nodeLabel"
                        style={{
                          fontSize: k > 1.3 ? 12 : 14,
                          whiteSpace:
                            n.type === 'Document' && k <= 1.3
                              ? 'nowrap'
                              : undefined,
                          textOverflow: 'ellipsis',
                        }}
                      >
                        {k < 0.75 && n.label.length > 16
                          ? n.label.slice(0, 15) + '…'
                          : n.label}
                        {k > 1.3 && (
                          <small> · {degrees.get(n.id) ?? 0} links</small>
                        )}
                      </div>
                    </foreignObject>
                  </g>
                );
              })}
            </svg>
            <div className="edgeHint">
              {hint ||
                (step && path[step - 1]
                  ? path[step - 1].source +
                    ' → ' +
                    path[step - 1].label +
                    ' → ' +
                    current
                  : 'Hover a connection or select an entity to inspect its relationships.')}
            </div>
            <div className="tools">
              {types.map((t) => (
                <small key={t} style={{ color: style(t)[0] }}>
                  ● {t}
                </small>
              ))}
            </div>
          </div>
          <details className="warn">
            <summary>Paths may include sample data. Check provenance</summary>
            Both graph endpoints can substitute examples without marking them.
            Confirm each link against the original record.
          </details>
        </div>
        <aside className="stack">
          {trace && (
            <Panel title="Investigation path">
              {routes.length > 1 && (
                <Select
                  label="Path"
                  options={routes.map((_, i) => String(i + 1))}
                  value={String(branch + 1)}
                  onChange={(v) => {
                    choose(+v - 1);
                    resetView();
                    play(true);
                    advance(0);
                  }}
                />
              )}
              {!length && <p>No directed path available.</p>}
              {path.map((e, i) => (
                <button
                  key={e.id}
                  className={'row ' + (i < step ? 'active' : '')}
                  onClick={() => {
                    seek(i + 1);
                    pick(e.target);
                  }}
                >
                  <span>
                    <small>
                      {i + 1} / {e.label}
                    </small>
                    {byId.get(e.target)?.label ?? e.target}
                  </span>
                </button>
              ))}
              <div className="tools">
                <small>
                  Step {step} of {length}
                </small>
                <button disabled={!step} onClick={() => seek(step - 1)}>
                  Previous
                </button>
                <button
                  disabled={step >= length}
                  onClick={() => play(!playing)}
                >
                  {playing && step < length ? 'Pause path' : 'Play path'}
                </button>
                <button
                  disabled={step >= length}
                  onClick={() => seek(step + 1)}
                >
                  Next
                </button>
                <button
                  disabled={!length}
                  onClick={() => {
                    seek(0);
                    play(true);
                  }}
                >
                  Replay
                </button>
              </div>{' '}
              <button onClick={() => start('')}>End trace</button>
            </Panel>
          )}
          {selected && (
            <Panel key={sid} title="Entity inspector">
              <div className="reveal">
                {asset && (
                  <small>
                    {asset.assetType} · {asset.plantArea}
                  </small>
                )}
                {doc && (
                  <small>
                    {doc.docType} · {doc.embeddingStatus}
                  </small>
                )}
              </div>
              <span className="eyebrow">{selected.type}</span>
              <h3>{selected.label}</h3>
              {sid !== selected.label && <p>{sid}</p>}
              {selected.type === 'Asset' && !trace && (
                <button className="primary" onClick={() => start(sid)}>
                  Trace relationships
                </button>
              )}
              {asset && (
                <a className="row" href={link('dashboard', asset.id)}>
                  Inspect asset ↗
                </a>
              )}
              {doc && (
                <a className="row" href={link('documents', doc.id)}>
                  Open document ↗
                </a>
              )}
              <p>{adjacent.length} matching relationships</p>
              {adjacent.map((e) => {
                const n = e.source === sid ? e.target : e.source;
                return (
                  <button className="row" key={e.id} onClick={() => focus(n)}>
                    <span>
                      <small>
                        {e.source === sid ? '→' : '←'} {e.label}
                      </small>
                      {byId.get(n)?.label ?? n}
                    </span>
                  </button>
                );
              })}
            </Panel>
          )}
        </aside>
      </div>
    </div>
  );
}
