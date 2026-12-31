import { useContext } from 'react';
import { Session } from '../ui/session';
import { useEffect, useState } from 'react';
import { Client } from '@stomp/stompjs';
import { Radio } from 'lucide-react';
import { api, useData, link, type Asset, type Doc } from '../api/data';
import { Dialog } from '../ui/controls';
import { Panel, Select, Metric } from '../ui/parts';
type EventRow = {
  id: string;
  time: string;
  type: string;
  severity: string;
  payload: Record<string, unknown>;
};
export default function LiveEventFeed() {
  const [follow, track] = useState(false);
  const [rows, set] = useState<EventRow[]>([]),
    [frozen, pause] = useState<EventRow[] | null>(null),
    [status, state] = useState('Connecting'),
    [q, search] = useState(''),
    [type, filter] = useState('All categories'),
    [severity, level] = useState('All severities'),
    [item, inspect] = useState<EventRow | null>(null),
    [invalid, count] = useState(0);
  useEffect(() => {
    if (follow && !frozen && rows.length && !item)
      document
        .querySelector('.eventRows button')
        ?.scrollIntoView({ block: 'nearest' });
  }, [follow, frozen, rows, item]);
  const { report } = useContext(Session)!;
  useEffect(() => {
    report(status);
    return () => report('Not monitored outside Event Console');
  }, [report, status]);
  const assets = useData<Asset[]>(item ? 'assets' : ''),
    docs = useData<Doc[]>(item ? 'documents' : '');
  useEffect(() => {
    let active = true;
    const client = new Client({
      brokerURL:
        (location.protocol === 'https:' ? 'wss://' : 'ws://') +
        location.host +
        '/ws/websocket',
      reconnectDelay: 5000,
      connectionTimeout: 9000,
      heartbeatIncoming: 4000,
      heartbeatOutgoing: 4000,
      debug: () => {},
    });
    client.beforeConnect = async () => {
      client.connectHeaders = {
        Authorization: 'Bearer ' + localStorage.tacitiq_token,
      };
    };
    client.onConnect = () => {
      if (!active) return;
      client.subscribe('/topic/events', async (msg) => {
        if (!active) return;
        try {
          const b = JSON.parse(msg.body);
          if (typeof b.eventType !== 'string') throw Error();
          if (
            b.payload?.docId &&
            typeof b.payload.docId === 'string' &&
            !b.payload.title
          ) {
            try {
              const doc = await api<Doc>(
                'documents/' + encodeURIComponent(b.payload.docId),
              );
              if (!active) return;
              b.payload.title = doc.title;
            } catch {
              return;
            }
          }
          const row = {
            id: msg.headers['message-id'] || crypto.randomUUID(),
            time: new Date().toLocaleString(),
            type: b.eventType,
            severity: String(
              b.severity ?? b.payload?.severity ?? 'Unspecified',
            ),
            payload: b.payload ?? {},
          };
          set((prev) =>
            [row, ...prev.filter((x) => x.id !== row.id)].slice(0, 300),
          );
        } catch {
          count((n) => n + 1);
        }
      });
      state('Connected');
    };
    client.onWebSocketClose = () => {
      if (active) state('Disconnected · retrying');
    };
    client.onStompError = () => {
      if (active) state('Broker error');
    };
    client.activate();
    return () => {
      active = false;
      void client.deactivate();
    };
  }, []);
  const shown = frozen ?? rows,
    list = shown.filter(
      (x) =>
        (type === 'All categories' || x.type === type) &&
        (severity === 'All severities' || severity === x.severity) &&
        JSON.stringify(x).toLowerCase().includes(q.toLowerCase()),
    );
  return (
    <div className="work consoleFeed">
      <div className="line">
        <span
          role="status"
          className={status === 'Connected' ? 'good' : 'warn'}
        >
          ● {status}
        </span>
        <div className="tools">
          <button
            disabled={!!frozen}
            aria-pressed={follow}
            onClick={() => track(!follow)}
          >
            Follow newest · {follow ? 'On' : 'Off'}
          </button>
          <button onClick={() => pause(frozen ? null : rows)}>
            {frozen ? 'Resume display' : 'Pause display'}
          </button>
          <button
            onClick={() => {
              set([]);
              search('');
              pause(null);
              filter('All categories');
              level('All severities');
              count(0);
            }}
          >
            Clear buffer
          </button>
        </div>
      </div>
      <div className="metrics">
        <div className="bufferStat">
          <Metric label="Buffered / 300" value={rows.length} />
          <meter
            min={0}
            max={300}
            value={rows.length}
            aria-label="Event buffer usage"
          />
        </div>
        <Metric label="Visible events" value={list.length} />
        <Metric label="Unreadable messages" value={invalid} />
        <small>
          Last received
          <br />
          <time>{rows[0]?.time ?? 'No messages yet'}</time>
        </small>
      </div>
      <Panel title="Event stream" action={<small>STOMP /topic/events</small>}>
        <div className="tools">
          <input
            style={{ width: 'min(320px,100%)' }}
            aria-label="Search events"
            placeholder="Search event or payload"
            value={q}
            onChange={(e) => search(e.target.value)}
          />
          <Select
            label="Category"
            options={['All categories', ...new Set(shown.map((x) => x.type))]}
            value={type}
            onChange={filter}
          />
          <Select
            label="Severity"
            options={[
              'All severities',
              ...new Set(shown.map((x) => x.severity)),
            ]}
            value={severity}
            onChange={level}
          />
        </div>
        <p>
          {frozen
            ? 'Display paused. Incoming events continue to enter the buffer.'
            : 'Newest first. Times show local receipt. Leaving clears the buffer.'}
        </p>
        {!list.length && (
          <div
            className="plate gridfield"
            style={{ padding: '4vh 20px', textAlign: 'center' }}
          >
            <Radio
              size={42}
              style={{ margin: 'auto', color: 'var(--asset)' }}
            />
            <h3>
              {shown.length
                ? 'No matching events'
                : status === 'Connected'
                  ? 'Waiting for the next event'
                  : 'No events received'}
            </h3>
            <p>
              {shown.length
                ? 'Clear the search or change the category and severity filters.'
                : 'New broker messages appear here. Open a row to inspect its payload and related records.'}
            </p>
          </div>
        )}
        {!!list.length && (
          <div className="eventColumns">
            <small>Received</small>
            <small>Event</small>
            <small>Record</small>
            <small>Severity</small>
          </div>
        )}
        <div
          className="eventRows"
          role="log"
          aria-live={frozen ? 'off' : 'polite'}
        >
          {list.map((x) => (
            <button
              key={x.id}
              className="row reveal"
              onClick={() => inspect(x)}
            >
              <time>{x.time}</time>
              <b>{x.type}</b>
              <span>
                {String(
                  x.payload.tagNumber ??
                    x.payload.assetTag ??
                    x.payload.title ??
                    x.payload.documentId ??
                    x.payload.assetId ??
                    '—',
                )}
              </span>
              <code
                className={
                  /critical|error|p1/i.test(x.severity) ? 'bad' : 'blue'
                }
              >
                {x.severity} ↗
              </code>
            </button>
          ))}
        </div>
      </Panel>
      {item && (
        <Dialog
          variant="event-drawer"
          title={item.type}
          close={() => inspect(null)}
        >
          <small>
            {item.time} / {item.id}
          </small>
          <p>Severity · {item.severity}</p>
          <pre>{JSON.stringify(item.payload, null, 2)}</pre>
          {assets.data
            ?.filter(
              (a) =>
                a.id === item.payload.assetId ||
                a.tagNumber === item.payload.tagNumber ||
                a.tagNumber === item.payload.assetTag,
            )
            .map((a) => (
              <p key={a.id}>
                <a href={link('dashboard', a.id)}>Inspect {a.tagNumber} ↗</a>
              </p>
            ))}
          {docs.data
            ?.filter(
              (d) =>
                d.id === item.payload.docId || d.id === item.payload.documentId,
            )
            .map((d) => (
              <p key={d.id}>
                <a href={link('documents', d.id)}>Open {d.title} ↗</a>
              </p>
            ))}
        </Dialog>
      )}
    </div>
  );
}
