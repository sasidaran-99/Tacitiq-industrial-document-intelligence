import { useEffect, useRef, useState } from 'react';
import {
  Box,
  FileText,
  AlertTriangle,
  GitBranch,
  Wrench,
  Maximize,
} from 'lucide-react';
import { useData, target, link, type Asset, type Doc } from '../api/data';
import { Panel, Select, State } from '../ui/parts';
type Node = { id: string; label: string; type: string };
type Edge = { id: string; label: string; source: string; target: string };
type Graph = { elements: { data: Node | Edge }[] };
const kinds: Record<string, [string, typeof Box]> = {
  Document: ['#50dfc4', FileText],
  Asset: ['#78acff', Box],
  Incident: ['#ffba61', AlertTriangle],
  FailureMode: ['#ff878e', GitBranch],
  Procedure: ['#56d6f1', Wrench],
};
const style = (t: string) => kinds[t] ?? ['#bdcce0', GitBranch];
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
    [zoom, scale] = useState(1),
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
    selected =
      byId.get(id) ?? nodes.find((n) => n.type === 'Asset') ?? nodes[0],
    sid = selected?.id;
  const routes = paths(trace, edges),
    path = routes[branch] ?? [],
    length = path.length;
  useEffect(() => {
    if (step >= length) return;
    const timer = setTimeout(
      () =>
        advance(
          matchMedia('(prefers-reduced-motion: reduce)').matches
            ? length
            : step + 1,
        ),
      600,
    );
    return () => clearTimeout(timer);
  }, [step, length]);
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
  const [narrow, narrowSet] = useState(matchMedia('(max-width:850px)').matches);
  useEffect(() => {
    const m = matchMedia('(max-width:850px)');
    const change = () => {
      narrowSet(m.matches);
      scale(1);
      move([0, 0]);
    };
    m.addEventListener('change', change);
    return () => m.removeEventListener('change', change);
  }, []);
  const ci = pos.get(sid) ?? [width / 2, height / 2];
  const mobileFocus =
    narrow && zoom === 1 && pan[0] === 0 && pan[1] === 0 && near === false;
  const drag = useRef<number[] | null>(null),
    svg = useRef<SVGSVGElement>(null);
  function fit() {
    scale(0.999);
    move([0, 0]);
  }
  function focus(n: string) {
    pick(n);
    filter('All types');
    local(false);
    search('');
    const p = pos.get(n);
    if (p) {
      move([width / 2 - p[0], height / 2 - p[1]]);
      scale(Math.max(1.4, width / (narrow ? 340 : 620)));
    } else fit();
  }
  function start(tag: string) {
    run(tag);
    pick(tag);
    choose(0);
    advance(0);
    relation('All relationships');
    filter('All types');
    local(false);
    fit();
  }
  const matches = nodes.filter((n) =>
    (n.label + ' ' + n.id).toLowerCase().includes(q.toLowerCase()),
  );
  const asset = assets.data?.find((a) => a.tagNumber === sid),
    doc = docs.data?.find((d) => d.title === sid);
  return (
    <div
      className={'work ' + (full ? 'expanded' : '')}
      onKeyDown={(e) => {
        if (e.key === 'Escape') expand(false);
      }}
    >
      <div className="line">
        <span className="eyebrow">
          {trace ? 'Traversal / ' + trace : 'Relationship explorer'} ·{' '}
          {shown.length} entities
        </span>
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
                fit();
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
                fit();
              }}
            >
              Neighbors
            </button>
            <button onClick={() => start('')}>Reset graph</button>
          </div>
          <div className="plate gridfield">
            <div className="tools">
              <button
                aria-label="Zoom out"
                onClick={() => scale((z) => Math.max(0.35, z / 1.35))}
              >
                −
              </button>
              <button
                aria-label="Zoom in"
                onClick={() => {
                  if (mobileFocus) {
                    move([width / 2 - ci[0], height / 2 - ci[1]]);
                    scale(width / 260);
                  } else scale((z) => z * 1.35);
                }}
              >
                +
              </button>
              <button onClick={fit}>Fit view</button>
              <small>Drag to pan · Select an entity</small>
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
            <svg
              ref={svg}
              className="network"
              aria-label="Knowledge relationships"
              viewBox={
                mobileFocus
                  ? [ci[0] - 180, ci[1] - 195, 360, 390].join(' ')
                  : [
                      -pan[0] + width / 2 - width / (2 * zoom),
                      -pan[1] + height / 2 - height / (2 * zoom),
                      width / zoom,
                      height / zoom,
                    ].join(' ')
              }
              onPointerDown={(e) => {
                if ((e.target as Element).closest('[role=button]')) return;
                e.currentTarget.setPointerCapture(e.pointerId);
                if (mobileFocus) {
                  scale(width / 360);
                  move([width / 2 - ci[0], height / 2 - ci[1]]);
                }
                drag.current = [
                  e.clientX,
                  e.clientY,
                  ...(mobileFocus
                    ? [width / 2 - ci[0], height / 2 - ci[1]]
                    : pan),
                ];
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
                  <path d="M0 0L6 3L0 6Z" fill="#91bddf" />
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
                    stroke={hot ? '#4ee1fa' : lit ? '#82acff' : '#4b627c'}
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
                    opacity={lit ? 1 : 0.67}
                    onClick={() => pick(n.id)}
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
                      fill={sid === n.id ? '#203f64' : '#111e30'}
                      stroke={color}
                      strokeWidth={sid === n.id ? 3 : 1}
                    />
                    <Icon x="-77" y="-20" size={17} color={color} />
                    <text x="-52" y="-7" fill={color} fontSize="13">
                      {n.type}
                    </text>
                    <text x="-76" y="17" fill="white" fontSize="14">
                      {n.label.length > 18
                        ? n.label.slice(0, 17) + '…'
                        : n.label}
                    </text>
                  </g>
                );
              })}
            </svg>
            <div className="tools">
              {types.map((t) => (
                <small key={t} style={{ color: style(t)[0] }}>
                  ● {t}
                </small>
              ))}
            </div>
          </div>
          <p className="warn">
            Treat paths as illustrative until verified. Both graph endpoints can
            substitute sample relationships without identifying them.
          </p>
        </div>
        <aside className="stack">
          <Panel title="Find an entity">
            <input
              aria-label="Search entities"
              value={q}
              placeholder="Name or identifier"
              onChange={(e) => search(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && matches[0]) focus(matches[0].id);
              }}
            />
            {q && (
              <div className="scroll">
                {matches.map((n) => (
                  <button
                    className="row"
                    key={n.id}
                    onClick={() => focus(n.id)}
                  >
                    {n.label}
                  </button>
                ))}
                {!matches.length && <p>No matches.</p>}
              </div>
            )}
          </Panel>
          {trace && (
            <Panel title="Investigation path">
              {routes.length > 1 && (
                <Select
                  label="Path"
                  options={routes.map((_, i) => String(i + 1))}
                  value={String(branch + 1)}
                  onChange={(v) => {
                    choose(+v - 1);
                    advance(0);
                  }}
                />
              )}
              {!length && <p>No directed path available.</p>}
              {path.map((e, i) => (
                <button
                  key={e.id}
                  className={'row ' + (i < step ? 'active' : '')}
                  onClick={() => focus(e.target)}
                >
                  <span>
                    <small>
                      {i + 1} / {e.label}
                    </small>
                    {byId.get(e.target)?.label ?? e.target}
                  </span>
                </button>
              ))}
              <button onClick={() => advance(0)}>Replay</button>{' '}
              <button onClick={() => start('')}>End trace</button>
            </Panel>
          )}
          {selected && (
            <Panel title="Entity inspector">
              <span className="eyebrow">{selected.type}</span>
              <h3>{selected.label}</h3>
              <p className="mono">{sid}</p>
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
