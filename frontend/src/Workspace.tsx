import { useContext } from 'react';
import { Session, useWorkspaceSession } from './ui/session';
import { useData, link, type Asset, type Doc, type Incident } from './api/data';
import { LayoutDashboard } from 'lucide-react';
import { lazy, Suspense, useState, useEffect, useRef } from 'react';
import {
  Activity,
  Box,
  ChevronRight,
  FileText,
  Network,
  Users,
  MessagesSquare,
  Radio,
  PanelLeftClose,
  PanelLeftOpen,
  Menu,
  Search,
  Info,
  LogOut,
  ArrowUpRight,
  ChevronDown,
} from 'lucide-react';
import { getApiUrl } from './api/config';
import {
  Button,
  Dialog,
  IconButton,
  Loading,
  ModuleBoundary,
} from './ui/controls';
import '@fontsource-variable/inter/index.css';
import './ui/system.css';

const modules = [
  {
    id: 'overview',
    group: 'Workspace',
    name: 'Command Center',
    icon: LayoutDashboard,
    view: lazy(() => import('./components/Overview')),
    mode: 'Record summary',
    detail:
      'Latest available API records. Open each module to inspect its source.',
  },
  {
    id: 'chat',
    group: 'Intelligence',
    name: 'Operations Assistant',
    icon: MessagesSquare,
    view: lazy(() => import('./components/ChatInterface')),
    mode: 'Source notes',
    detail:
      'The server may answer offline. Check references against original documents.',
  },
  {
    id: 'documents',
    group: 'Intelligence',
    name: 'Document Intelligence',
    icon: FileText,
    view: lazy(() => import('./components/DocumentIntelligence')),
    mode: 'Document records',
    detail:
      'Processing status is polled every three seconds. Scanned files may use simulated OCR. Check extracted text against the original.',
  },
  {
    id: 'graph',
    group: 'Intelligence',
    name: 'Knowledge Graph',
    icon: Network,
    view: lazy(() => import('./components/GraphVisualizer')),
    mode: 'Graph sources',
    detail:
      'Both graph endpoints can return example data without a provenance flag. Verify relationships independently.',
  },
  {
    id: 'dashboard',
    group: 'Operations',
    name: 'Asset Dashboard',
    icon: Activity,
    view: lazy(() => import('./components/AssetDashboard')),
    mode: 'Source notes',
    detail:
      'Inventory comes from the asset API. Telemetry is generated and forecasts are heuristic estimates.',
  },
  {
    id: 'twin',
    group: 'Operations',
    name: 'Digital Twin 3D',
    icon: Box,
    view: lazy(() => import('./components/DigitalTwin3D')),
    mode: 'Simulation',
    detail:
      'Values are calculated locally. Controls affect the simulation only.',
  },
  {
    id: 'events',
    group: 'Operations',
    name: 'Live Event Console',
    icon: Radio,
    view: lazy(() => import('./components/LiveEventFeed')),
    mode: 'Event stream',
    detail:
      'Events use a separate STOMP connection. Check the console for its connection and pause state.',
  },
  {
    id: 'heatmap',
    group: 'People',
    name: 'Workforce Planning',
    icon: Users,
    view: lazy(() => import('./components/KnowledgeLossHeatmap')),
    mode: 'Local schedule',
    detail:
      'Risk information uses the retirement risk API. Capture schedules stay in this browser.',
  },
] as const;
type Id = (typeof modules)[number]['id'];
const find = (id: string | null) => modules.find((m) => m.id === id);
const current = () =>
  find(location.hash.slice(1).split('/')[0]) ??
  find(localStorage.getItem('tacitiq_active_tab')) ??
  modules[0];

function ApiStatus({ token }: { token: string }) {
  const [status, set] = useState('Checking API');
  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    async function check() {
      try {
        const res = await fetch(getApiUrl('/api/dashboard/summary'), {
          headers: { Authorization: 'Bearer ' + token },
          signal: AbortSignal.any([
            controller.signal,
            AbortSignal.timeout(8000),
          ]),
        });
        if (!res.ok || (await res.json()).totalAssets == null) throw Error();
        if (active) set('API online');
      } catch {
        if (active) set('API unavailable');
      }
    }
    check();
    const timer = setInterval(check, 60000);
    return () => {
      active = false;
      controller.abort();
      clearInterval(timer);
    };
  }, [token]);
  const [open, show] = useState(false);
  const { stream } = useContext(Session)!;
  return (
    <>
      <button
        aria-haspopup="dialog"
        className="iq-status"
        data-state={status}
        title="Inspect service status"
        onClick={() => show(true)}
      >
        <span role="status">{status}</span>
        <ChevronDown size={13} />
      </button>
      {open && (
        <Dialog title="Service status" close={() => show(false)}>
          <dl className="services">
            <div>
              <dt>Backend API</dt>
              <dd>{status} · summary checked every minute</dd>
            </div>
            <div>
              <dt>WebSocket</dt>
              <dd>{stream}</dd>
            </div>
            <div>
              <dt>AI provider</dt>
              <dd>Unreported. Answers may use offline rules.</dd>
            </div>
            <div>
              <dt>Extraction</dt>
              <dd>
                No service probe. Inspect each document’s processing state. OCR
                may be simulated.
              </dd>
            </div>
          </dl>
          <Button
            onClick={() => {
              show(false);
              location.hash = 'events';
            }}
          >
            Open event console ↗
          </Button>
        </Dialog>
      )}
    </>
  );
}

export default function Workspace({
  user,
  token,
  logout,
}: {
  user: {
    displayName?: string;
    email?: string;
    role?: string;
    profilePicture?: string;
  } | null;
  token: string;
  logout: () => void;
}) {
  const session = useWorkspaceSession();
  const [tip, tooltip] = useState<{ name: string; y: number } | null>(null);
  const [route, setRoute] = useState(location.hash);
  const page = find(route.slice(1).split('/')[0]) ?? current();
  const [contrast, theme] = useState(
    localStorage.getItem('iq.theme') === 'contrast',
  );
  useEffect(() => {
    document.documentElement.dataset.theme = contrast ? 'contrast' : 'midnight';
    localStorage.setItem('iq.theme', document.documentElement.dataset.theme);
  }, [contrast]);
  const [small, collapse] = useState(
    () => localStorage.getItem('iq.compact') === 'true',
  );
  const [panel, open] = useState<'nav' | 'search' | 'profile' | 'info' | null>(
    null,
  );
  const [query, filter] = useState('');
  const main = useRef<HTMLElement>(null);
  const name = user?.displayName || user?.email || 'Operator';
  const close = () => {
    open(null);
    filter('');
  };
  useEffect(() => {
    const sync = () => {
      setRoute(location.hash);
      close();
    };
    const key = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        if (document.querySelector('.work.expanded')) return;
        e.preventDefault();
        filter('');
        open((v) => (v === 'search' ? null : 'search'));
      }
    };
    const desktop = matchMedia('(min-width: 960px)');
    const resize = () => open((v) => (v === 'nav' ? null : v));
    desktop.addEventListener('change', resize);
    window.addEventListener('hashchange', sync);
    window.addEventListener('keydown', key);
    return () => {
      desktop.removeEventListener('change', resize);
      window.removeEventListener('hashchange', sync);
      window.removeEventListener('keydown', key);
    };
  }, []);
  useEffect(() => {
    localStorage.setItem('tacitiq_active_tab', page.id);
    document.title = page.name + ' · TacitIQ';
    if (!find(location.hash.slice(1).split('/')[0]))
      history.replaceState(null, '', '#' + page.id);
    main.current?.scrollTo(0, 0);
    main.current?.focus();
  }, [page, route]);
  function go(id: Id) {
    if (find(id)) {
      close();
      location.hash = id;
    }
  }
  const results = modules.filter((m) =>
    (m.name + ' ' + m.group).toLowerCase().includes(query.trim().toLowerCase()),
  );
  const assets = useData<Asset[]>(panel === 'search' ? 'assets' : '');
  const docs = useData<Doc[]>(panel === 'search' ? 'documents' : '');
  const incidents = useData<Incident[]>(panel === 'search' ? 'incidents' : '');
  const graph = useData<{
    elements: { data: { id: string; type?: string; label: string } }[];
  }>(panel === 'search' ? 'graph/nodes' : '');
  const hits = [
    ...(assets.data ?? []).map((a) => ({
      name: a.tagNumber + ' · ' + a.assetType,
      url: link('dashboard', a.id),
    })),
    ...(docs.data ?? []).map((d) => ({
      name: d.title,
      url: link('documents', d.id),
    })),
    ...(incidents.data ?? []).map((i) => ({
      name: 'Incident · ' + i.id + ' · ' + i.incidentType,
      url:
        link('dashboard', i.assetId) + '?incident=' + encodeURIComponent(i.id),
    })),
    ...(graph.data?.elements ?? [])
      .filter((e) => e.data.type)
      .map(({ data: n }) => ({
        name: 'Graph · ' + n.type + ' · ' + n.label + ' · ' + n.id,
        url: link('graph', n.id),
      })),
    { name: 'Upload a document', url: '#documents/upload' },
    { name: 'Inspect pump assembly', url: '#twin' },
  ].filter((h) => h.name.toLowerCase().includes(query.trim().toLowerCase()));
  const nav = (
    <nav aria-label="Workspace">
      {['Workspace', 'Intelligence', 'Operations', 'People'].map((group) => (
        <section key={group}>
          <h2>{group}</h2>
          {modules
            .filter((m) => m.group === group)
            .map((m) => (
              <a
                key={m.id}
                href={'#' + m.id}
                title={small ? undefined : m.name}
                onMouseEnter={(e) =>
                  tooltip({
                    name: m.name,
                    y: e.currentTarget.getBoundingClientRect().top + 4,
                  })
                }
                onMouseLeave={() => tooltip(null)}
                onFocus={(e) =>
                  tooltip({
                    name: m.name,
                    y: e.currentTarget.getBoundingClientRect().top + 4,
                  })
                }
                onBlur={() => tooltip(null)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') tooltip(null);
                }}
                aria-label={m.name}
                aria-current={page === m ? 'page' : undefined}
                onClick={close}
              >
                <m.icon />
                <span>{m.name}</span>
              </a>
            ))}
        </section>
      ))}
    </nav>
  );
  const View = page.view;
  return (
    <Session.Provider value={session}>
      <div className={'iq ' + (small ? 'compact' : '')}>
        <a
          className="iq-skip"
          href="#workspace"
          onClick={(e) => {
            e.preventDefault();
            main.current?.focus();
          }}
        >
          Skip to workspace
        </a>
        <aside className="iq-rail">
          {small && tip && (
            <span role="tooltip" className="railTip" style={{ top: tip.y }}>
              {tip.name}
            </span>
          )}
          <div className="iq-brand">
            <svg viewBox="0 0 36 36" aria-hidden="true">
              <path
                fill="var(--asset)"
                d="M2 5h32l-4 7H2zm0 10h12v17H7V22H2zm15 0h11l-4 7v10h-7z"
              />
            </svg>
            <strong>
              Tacit<span>IQ</span>
            </strong>
          </div>
          {nav}
          <Button
            className="iq-collapse"
            title={small ? 'Expand navigation' : 'Collapse navigation'}
            aria-label={small ? 'Expand navigation' : 'Collapse navigation'}
            aria-expanded={!small}
            onClick={() => {
              collapse(!small);
              localStorage.setItem('iq.compact', String(!small));
            }}
          >
            {small ? <PanelLeftOpen /> : <PanelLeftClose />}
            <span>Collapse sidebar</span>
          </Button>
        </aside>
        <div className="iq-body">
          <header className="iq-bar">
            <IconButton
              className="iq-mobile"
              label="Open navigation"
              onClick={() => open('nav')}
            >
              <Menu />
            </IconButton>
            <span className="iq-path">
              <a href="#overview">Home</a> <ChevronRight /> {page.group}{' '}
              <ChevronRight />
              {page.name}
            </span>
            <Button
              className="iq-search"
              aria-label="Search modules"
              aria-keyshortcuts="Control+k Meta+k"
              onClick={() => open('search')}
            >
              <Search />
              <span>Search workspace</span>
              <kbd>{navigator.platform.includes('Mac') ? '⌘' : 'Ctrl'} K</kbd>
            </Button>
            <ApiStatus token={token} />
            <IconButton label="Open event console" onClick={() => go('events')}>
              <Radio />
            </IconButton>
            <Button
              aria-label="User profile menu"
              aria-haspopup="dialog"
              onClick={() => open('profile')}
            >
              <span className="iq-avatar">
                {user?.profilePicture ? (
                  <img src={user.profilePicture} alt="" />
                ) : (
                  name
                    .split(' ')
                    .slice(0, 2)
                    .map((n) => n[0])
                    .join('')
                )}
              </span>
              <ChevronDown />
            </Button>
          </header>
          <div className="iq-heading" data-page={page.id}>
            <h1>{page.name}</h1>
            <Button
              className="iq-mode"
              aria-label={page.mode + ' details'}
              onClick={() => open('info')}
            >
              <Info />
              {page.mode}
            </Button>
          </div>
          <main
            id="workspace"
            data-module={page.id}
            ref={main}
            tabIndex={-1}
            aria-label={page.name}
          >
            <ModuleBoundary key={route}>
              <Suspense fallback={<Loading />}>
                <View />
              </Suspense>
            </ModuleBoundary>
          </main>
        </div>
        {panel === 'nav' && (
          <Dialog variant="drawer" title="TacitIQ" close={close}>
            {nav}
          </Dialog>
        )}
        {panel === 'search' && (
          <Dialog title="Find a module" close={close}>
            <div
              className="finder"
              onKeyDown={(e) => {
                if (!['ArrowUp', 'ArrowDown'].includes(e.key)) return;
                e.preventDefault();
                const items = Array.from(
                  e.currentTarget.querySelectorAll<HTMLElement>(
                    'input,.iq-result',
                  ),
                );
                const i = items.indexOf(e.target as HTMLElement);
                items[
                  (i + (e.key === 'ArrowUp' ? -1 : 1) + items.length) %
                    items.length
                ]?.focus();
              }}
            >
              <input
                className="iq-input"
                aria-label="Filter modules"
                placeholder="Find equipment, documents, incidents or entities"
                value={query}
                onChange={(e) => filter(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    if (results.length) go(results[0].id);
                    else if (hits.length) {
                      location.hash = hits[0].url;
                      close();
                    }
                  }
                }}
              />
              {results.map((m) => (
                <Button
                  className="iq-result"
                  key={m.id}
                  onClick={() => go(m.id)}
                >
                  <m.icon />
                  {m.name}
                  <ArrowUpRight />
                </Button>
              ))}
              <small>
                Equipment, documents, incidents and graph · may include samples
              </small>
              {hits.map((h, index) => (
                <Button
                  key={h.url + h.name + index}
                  className="iq-result"
                  onClick={() => {
                    location.hash = h.url;
                    close();
                  }}
                >
                  {h.name}
                  <ArrowUpRight />
                </Button>
              ))}
              {(assets.error ||
                docs.error ||
                graph.error ||
                incidents.error) && <p>Some records are unavailable.</p>}
              {!hits.length && !results.length && (
                <p role="status">No matching modules.</p>
              )}
            </div>
          </Dialog>
        )}
        {panel === 'info' && (
          <Dialog title={page.mode} close={close}>
            <p>{page.detail}</p>
            <Button onClick={() => open('search')}>
              Switch module <ArrowUpRight />
            </Button>
          </Dialog>
        )}
        {panel === 'profile' && (
          <Dialog variant="account" title="Your account" close={close}>
            <strong>{name}</strong>
            <p>
              {user?.email}
              <br />
              {user?.role?.replaceAll('_', ' ')}
            </p>
            <p>
              Your identity administrator manages account settings. Use Ctrl or
              Command + K to find a module.
            </p>
            <Button aria-pressed={contrast} onClick={() => theme(!contrast)}>
              High contrast · {contrast ? 'On' : 'Off'}
            </Button>
            <Button className="iq-primary" onClick={logout}>
              <LogOut />
              Sign out
            </Button>
          </Dialog>
        )}
      </div>
    </Session.Provider>
  );
}
