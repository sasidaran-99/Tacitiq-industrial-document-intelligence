import { trapInstrument } from '../ui/trap';
import { arrange } from './arrange';
import { Origin } from '../ui/precision';
import './atlas.css';
import { useEffect, useMemo, useRef, useState } from 'react';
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
  const [initial] = useState(
    () => new URLSearchParams(location.hash.split('?')[1]),
  );
  const [mode, setMode] = useState(
      ['Focus', 'Root cause', 'List'].find((m) => initial.get('view') === m) ??
        'Network',
    ),
    [hops, setHops] = useState(initial.get('depth') === '2' ? 2 : 1),
    [inspector, inspect] = useState(true);
  const [sort, order] = useState('source' as 'label' | 'source' | 'target'),
    [desc, reverse] = useState(false);
  const [hidden, hide] = useState<string[]>([]);
  const [edge, highlight] = useState('');
  const [trace, run] = useState(''),
    [id, pick] = useState(target()),
    [q, search] = useState(''),
    [type, filter] = useState(initial.get('type') || 'All types'),
    [rel, relation] = useState(initial.get('relation') || 'All relationships'),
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
  const { nodes, edges, types, byId, network, root } = useMemo(() => {
    const data = graph.data?.elements.map((e) => e.data) ?? [];
    const byId = new Map(
      data.filter((x): x is Node => 'type' in x).map((n) => [n.id, n]),
    );
    const nodes = [...byId.values()];
    const edges = data.filter((x): x is Edge => 'source' in x);
    const types = [...new Set(nodes.map((n) => n.type))].sort(
      (a, b) => Object.keys(kinds).indexOf(a) - Object.keys(kinds).indexOf(b),
    );
    const causes = edges.filter(
      (e) =>
        e.label === 'CAUSED_BY' &&
        byId.get(e.source)?.type === 'Incident' &&
        byId.get(e.target)?.type === 'FailureMode',
    );
    const involved = new Set(causes.flatMap((e) => [e.source, e.target]));
    return {
      nodes,
      edges,
      types,
      byId,
      network: arrange(nodes, edges, types),
      root: arrange(
        nodes.filter((n) => involved.has(n.id)),
        causes,
        ['Incident', 'FailureMode'],
      ),
    };
  }, [graph.data]);
  const selected = id
      ? byId.get(id)
      : (nodes.find((n) => n.type === 'Asset') ?? nodes[0]),
    sid = selected?.id ?? '';
  useEffect(() => {
    if (trace || !location.hash.startsWith('#graph') || !graph.data) return;
    const params = new URLSearchParams();
    if (mode !== 'Network') params.set('view', mode);
    if (mode === 'Focus' && hops === 2) params.set('depth', '2');
    if (type !== 'All types') params.set('type', type);
    if (rel !== 'All relationships') params.set('relation', rel);
    const route = link('graph', id || (params.size ? sid : ''));
    history.replaceState(
      null,
      '',
      route +
        (params.size
          ? (route.includes('/') ? '?' : '/?') + params.toString()
          : ''),
    );
  }, [graph.data, trace, sid, id, mode, hops, type, rel]);
  const degrees = new Map<string, number>();
  for (const e of edges)
    for (const id of new Set([e.source, e.target]))
      degrees.set(id, (degrees.get(id) ?? 0) + 1);
  const routes = useMemo(() => paths(trace, edges), [trace, edges]),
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
    neighbors = links.filter((e) => e.source === sid || e.target === sid),
    related = new Set([sid, ...neighbors.flatMap((e) => [e.source, e.target])]);
  const cause = mode === 'Root cause';
  const { pos, height, width } = cause ? root : network;
  const causal = links.filter(
    (e) =>
      e.label === 'CAUSED_BY' &&
      byId.get(e.source)?.type === 'Incident' &&
      byId.get(e.target)?.type === 'FailureMode',
  );
  const family = new Set(causal.flatMap((e) => [e.source, e.target]));
  const scope = new Set(related);
  if (hops === 2)
    for (const e of links)
      if (related.has(e.source) || related.has(e.target)) {
        scope.add(e.source);
        scope.add(e.target);
      }
  const endpoints = new Set(links.flatMap((e) => [e.source, e.target]));
  const shown = nodes.filter(
    (n) =>
      !hidden.includes(n.type) &&
      (type === 'All types' || n.type === type) &&
      (mode !== 'Focus' || scope.has(n.id)) &&
      (!cause || family.has(n.id)) &&
      (rel === 'All relationships' || endpoints.has(n.id)),
  );
  const visible = new Set(shown.map((n) => n.id));
  const eligible = (cause ? causal : links).filter(
    (e) =>
      ![e.source, e.target].some((key) =>
        hidden.includes(byId.get(key)?.type ?? ''),
      ) &&
      (visible.has(e.source) || visible.has(e.target)),
  );
  const adjacent = eligible.filter((e) => e.source === sid || e.target === sid);
  const drawn =
    mode === 'List'
      ? eligible
      : eligible.filter((e) => visible.has(e.source) && visible.has(e.target));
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
  const k = zoom < 0 ? fitScale : zoom || (mode === 'Focus' ? 1 : fitScale);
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
    ((mode === 'Focus' || center) && zoom >= 0
      ? anchor[0] - w / 2
      : origin(width, w, anchor[0])) - pan[0],
    ((mode === 'Focus' || center) && zoom >= 0
      ? anchor[1] - h / 2
      : origin(height, h, anchor[1])) - pan[1],
    w,
    h,
  ];
  function fit() {
    aim('');
    scale(-1);
    move([0, 0]);
  }
  function resetView() {
    scale(0);
    move([0, 0]);
    aim('');
  }
  function focus(n: string) {
    hide([]);
    filter('All types');
    relation('All relationships');
    search('');
    resetView();
    selectNode(n);
    setMode('Focus');
    setHops(1);
  }
  function selectNode(n: string) {
    highlight('');
    pick(n);
    aim(n);
    move([0, 0]);
    inspect(true);
  }
  function seek(i: number) {
    play(false);
    advance(i);
    resetView();
  }
  function start(tag: string) {
    hide([]);
    highlight('');
    run(tag);
    history.replaceState(null, '', link('graph', tag));
    pick(tag);
    choose(0);
    advance(0);
    relation('All relationships');
    filter('All types');
    setMode('Network');
    inspect(true);
    resetView();
    play(true);
    search('');
    describe('');
  }
  const graphLabel = selected?.label || sid;
  const matches = nodes.filter((n) =>
    (n.label + ' ' + n.id).toLowerCase().includes(q.toLowerCase()),
  );
  const asset =
      selected?.type === 'Asset'
        ? assets.data?.find((a) => a.tagNumber === sid)
        : undefined,
    doc =
      selected?.type !== 'Document'
        ? undefined
        : (docs.data?.find((d) => d.id === sid) ??
          (docs.data?.filter((d) => d.title === sid).length === 1
            ? docs.data.find((d) => d.title === sid)
            : undefined));
  return (
    <div
      role={full ? 'dialog' : undefined}
      aria-modal={full || undefined}
      aria-label={full ? 'Graph fullscreen' : undefined}
      className={'work instrument atlas ' + (full ? 'expanded' : '')}
      onKeyDown={(e) => {
        if (full) trapInstrument(e);
        if (e.key === 'Escape') {
          expand(false);
          e.currentTarget
            .querySelector<HTMLButtonElement>('[data-expand]')
            ?.focus();
        }
      }}
    >
      <div className="line">
        <div className="tools modes">
          {['Network', 'Focus', 'Root cause', 'List'].map((m) => (
            <button
              key={m}
              aria-pressed={mode === m}
              onClick={() => {
                setMode(m);
                setHops(1);
                hide([]);
                resetView();
                highlight('');
                if (m === 'Focus') {
                  filter('All types');
                  relation('All relationships');
                }
                if (m === 'Root cause') {
                  filter('All types');
                  relation('All relationships');
                  const first = edges.find(
                    (e) =>
                      e.label === 'CAUSED_BY' &&
                      byId.get(e.source)?.type === 'Incident',
                  );
                  if (first) selectNode(first.source);
                }
              }}
            >
              {m}
            </button>
          ))}
        </div>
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
        <button data-expand onClick={() => expand(!full)}>
          <Maximize size={16} />
          {full ? 'Exit fullscreen' : 'Fullscreen'}
        </button>
      </div>
      <div className={'split ' + (inspector ? '' : 'wideAtlas')}>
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
            {mode === 'Focus' && (
              <button onClick={() => setHops(hops === 1 ? 2 : 1)}>
                {hops === 1 ? 'Expand two hops' : 'One hop'}
              </button>
            )}
            <button
              aria-expanded={inspector}
              onClick={() => inspect(!inspector)}
            >
              {inspector ? 'Hide' : 'Show'} inspector
            </button>
            <button onClick={() => start('')}>
              <RotateCcw size={15} />
              Reset graph
            </button>
          </div>
          {mode === 'List' && (
            <div className="edgeTable">
              <table>
                <caption>Directed relationships · {drawn.length}</caption>
                <thead>
                  <tr>
                    {(['source', 'label', 'target'] as const).map((field) => (
                      <th
                        key={field}
                        aria-sort={
                          sort !== field
                            ? 'none'
                            : desc
                              ? 'descending'
                              : 'ascending'
                        }
                      >
                        <button
                          onClick={() => {
                            order(field);
                            reverse(field === sort ? !desc : false);
                          }}
                        >
                          {field === 'label'
                            ? 'Relationship'
                            : field === 'source'
                              ? 'Source'
                              : 'Target'}{' '}
                          {sort === field ? (desc ? '↓' : '↑') : ''}
                        </button>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {[...drawn]
                    .sort(
                      (a, b) =>
                        a[sort].localeCompare(b[sort]) * (desc ? -1 : 1),
                    )
                    .map((e, i) => (
                      <tr key={i}>
                        <td>
                          <button onClick={() => focus(e.source)}>
                            {e.source}
                          </button>
                        </td>
                        <td>{e.label} →</td>
                        <td>
                          <button onClick={() => focus(e.target)}>
                            {e.target}
                          </button>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
              {!drawn.length && <p>No matching relationships.</p>}
              <State {...graph} />
            </div>
          )}
          <div
            className="plate gridfield"
            style={mode === 'List' ? { display: 'none' } : undefined}
          >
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
              <button
                onClick={() => {
                  aim(current || sid);
                  scale(Math.max(1, fitScale));
                  move([0, 0]);
                }}
              >
                Center
              </button>
              {!narrow && <small>Drag to pan</small>}
              <svg
                className="mini"
                aria-label="Network overview"
                viewBox={[0, 0, width, height].join(' ')}
              >
                {shown.map((n) => (
                  <circle
                    key={n.id}
                    cx={pos.get(n.id)![0]}
                    cy={pos.get(n.id)![1]}
                    r="15"
                    fill={style(n.type)[0]}
                  />
                ))}
                <rect
                  x={Math.max(4, box[0])}
                  y={Math.max(4, box[1])}
                  width={Math.max(
                    0,
                    Math.min(width - 4, box[0] + w) - Math.max(4, box[0]),
                  )}
                  height={Math.max(
                    0,
                    Math.min(height - 4, box[1] + h) - Math.max(4, box[1]),
                  )}
                  stroke="var(--text)"
                  strokeWidth="9"
                  fill="none"
                />
              </svg>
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
              <p>
                {cause
                  ? 'No explicit incident-to-failure links match this view.'
                  : 'No matching entities. Try resetting the graph.'}
              </p>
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
                if ((e.target as Element).closest('[role=button], path'))
                  return;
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
              {drawn.map((e, i) => {
                const [x, y] = pos.get(e.source)!,
                  [u, v] = pos.get(e.target)!;
                const d = Math.max(1, Math.hypot(u - x, v - y)),
                  dx = (u - x) / d,
                  dy = (v - y) / d;
                const key = JSON.stringify([e.id, e.source, e.target, i]),
                  hot = active.has(e.id) || edge === key;
                const label = e.source + ' → ' + e.label + ' → ' + e.target;
                const lit = hot || (!edge && adjacent.includes(e));
                const bend = ((i % 3) - 1) * 12;
                return (
                  <path
                    key={key}
                    className={hot ? 'flow' : ''}
                    d={
                      d === 1
                        ? 'M' + x + ' ' + (y - 18) + 'c45 -60 70 25 21 18'
                        : 'M' +
                          (x + dx * 20) +
                          ' ' +
                          (y + dy * 20) +
                          ' Q' +
                          ((x + u) / 2 - dy * bend) +
                          ' ' +
                          ((y + v) / 2 + dx * bend) +
                          ' ' +
                          (u - dx * 25) +
                          ' ' +
                          (v - dy * 25)
                    }
                    stroke={
                      hot
                        ? 'var(--ai)'
                        : lit
                          ? 'var(--asset)'
                          : 'var(--secondary)'
                    }
                    opacity={lit ? 1 : 0.42}
                    strokeWidth={lit ? 2.5 : 1.4}
                    fill="none"
                    markerEnd="url(#arrow)"
                    onPointerEnter={() => describe(label)}
                    onPointerLeave={() => describe('')}
                    onClick={() => {
                      highlight(key);
                      pick(e.source);
                      inspect(true);
                    }}
                  >
                    <title>{label}</title>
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
                    opacity={lit ? 1 : 0.73}
                    aria-pressed={sid === n.id}
                    onFocus={(e) => {
                      if (e.currentTarget.matches(':focus-visible')) {
                        aim(n.id);
                        move([0, 0]);
                      }
                    }}
                    onClick={() => {
                      selectNode(n.id);
                      aim(n.id);
                      move([0, 0]);
                    }}
                    onKeyDown={(e) => {
                      if (['Enter', ' '].includes(e.key)) {
                        e.preventDefault();
                        selectNode(n.id);
                      }
                    }}
                  >
                    <title>{n.label}</title>
                    <circle
                      r={sid === n.id ? 23 : 19}
                      fill="var(--elevated)"
                      stroke={color}
                      strokeWidth={sid === n.id ? 3 : 1.4}
                    />
                    <Icon x="-10" y="-10" size={20} color={color} />
                    {k >= 0.62 && (
                      <foreignObject
                        x="-82"
                        y="26"
                        width="164"
                        height="65"
                        pointerEvents="none"
                      >
                        <div
                          className="atlasLabel"
                          style={{
                            fontSize: (n.label || n.id).length > 52 ? 10 : 13,
                          }}
                        >
                          {n.label || n.id}
                          {k > 1.18 && (
                            <small>
                              {n.type} · {degrees.get(n.id) ?? 0} links
                            </small>
                          )}
                        </div>
                      </foreignObject>
                    )}
                  </g>
                );
              })}
            </svg>
            <div className="edgeHint" aria-live="polite">
              {hint ||
                (edge &&
                  drawn
                    .map((e, i) =>
                      JSON.stringify([e.id, e.source, e.target, i]) === edge
                        ? e.source + ' → ' + e.label + ' → ' + e.target
                        : '',
                    )
                    .find(Boolean)) ||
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
                <button
                  key={t}
                  aria-pressed={!hidden.includes(t)}
                  title={'Toggle ' + t + ' cluster'}
                  onClick={() =>
                    hide(
                      hidden.includes(t)
                        ? hidden.filter((x) => x !== t)
                        : [...hidden, t],
                    )
                  }
                  style={{ color: style(t)[0] }}
                >
                  ● {t}
                </button>
              ))}
            </div>
          </div>
          <details className="warn">
            <summary>Paths may include sample data. Check provenance</summary>
            Both graph endpoints can substitute examples without marking them.
            Confirm each link against the original record.
          </details>
        </div>
        {inspector && (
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
                <span className="eyebrow"> {selected.type}</span>
                <h3>{graphLabel}</h3>
                <code>{sid}</code>
                <small>
                  Possible <Origin kind="sample" />
                </small>
                <p>
                  {cause
                    ? 'Reported cause · confirmation unavailable.'
                    : 'Graph service · possible sample data.'}
                </p>
                <a
                  className="row"
                  href={link(
                    'chat',
                    asset
                      ? 'Investigate ' + sid
                      : 'Review ' +
                          selected.type +
                          ' ' +
                          selected.label +
                          ' (' +
                          sid +
                          ')',
                  )}
                >
                  Ask Assistant ↗
                </a>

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
                {adjacent.map((e, index) => {
                  const n = e.source === sid ? e.target : e.source;
                  return (
                    <button
                      className="row"
                      key={e.id + index}
                      onClick={() => focus(n)}
                    >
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
        )}
      </div>
    </div>
  );
}
