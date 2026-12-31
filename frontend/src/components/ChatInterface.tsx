import { useContext } from 'react';
import { Session } from '../ui/session';
import {
  Switcher,
  Origin,
  EquipmentIcon,
  DocumentRow,
  Filename,
} from '../ui/precision';
import { pct } from '../api/data';
import { X, PanelRight, ArrowUpRight } from 'lucide-react';
import { useState, useRef, useEffect } from 'react';
import Markdown from 'react-markdown';
import gfm from 'remark-gfm';
import {
  ArrowUp,
  Copy,
  ScanLine,
  FileText,
  Network,
  Activity,
} from 'lucide-react';
import { api, useData, target, link, type Asset, type Doc } from '../api/data';
import { Panel, State } from '../ui/parts';
export default function ChatInterface() {
  const provider = useData<{ availability: string; model: string }>(
    'agents/provider',
    30000,
  );
  const [reviewStatus, mark] = useState('');
  const saved = useData<
    {
      id: string;
      question: string;
      answer: string;
      mode: string;
      decision?: string;
      note?: string;
    }[]
  >('agents/investigations');
  const assets = useData<Asset[]>('assets'),
    docs = useData<Doc[]>('documents');
  const {
    id,
    messages,
    set,
    identify,
    equipment: selected,
    select,
  } = useContext(Session)!;
  const [width, resizePanel] = useState(32);
  const [tab, change] = useState(
      target().includes('findings in') ? 'Documents' : 'Equipment',
    ),
    [input, write] = useState(target()),
    [context, toggle] = useState(!matchMedia('(max-width:960px)').matches),
    [notice, say] = useState('');
  const end = useRef<HTMLDivElement>(null),
    box = useRef<HTMLTextAreaElement>(null);
  const last = messages.at(-1),
    busy = !!last && !last.answer && !last.error;
  useEffect(() => {
    const prompt = target();
    if (prompt.startsWith('Investigate ')) select(prompt.slice(12));
    else if (prompt) select('');
  }, [select]);
  useEffect(() => {
    const compact = matchMedia('(max-width:960px)');
    const resize = () => toggle(!compact.matches);
    compact.addEventListener('change', resize);
    return () => compact.removeEventListener('change', resize);
  }, []);
  useEffect(() => {
    if (
      selected &&
      assets.data &&
      !assets.data.some((a) => a.tagNumber === selected)
    ) {
      select('');
      say('Selected equipment is unavailable. Choose a current record.');
    }
  }, [assets.data, selected, select]);
  const tag = selected || assets.data?.[0]?.tagNumber;
  const combined = messages.map((m) => m.answer ?? '').join('\n');
  const evidence = (docs.data ?? []).filter((d) => combined.includes(d.title));
  useEffect(() => {
    if (messages.length) end.current?.scrollIntoView({ block: 'nearest' });
  }, [messages]);
  async function send(q: string, retry = false) {
    if (!q.trim() || busy) return;
    if (!retry && selected && !q.includes(selected)) q = selected + ' — ' + q;
    const prior = retry ? messages.slice(0, -1) : messages;
    set([...prior, { q }]);
    write('');
    say('');
    try {
      const { response, mode, providerStatus } = await api<{
        response: string;
        mode?: string;
        providerStatus?: string;
      }>('agents/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: q, conversationId: id }),
        signal: AbortSignal.timeout(90000),
      });
      if (!response) throw Error();
      saved.refresh();
      provider.refresh();
      set([
        ...prior,
        {
          q,
          answer: mode
            ? (mode === 'live' ? 'Live model' : 'Evidence review · offline') +
              ' · ' +
              providerStatus +
              '\n\n' +
              response
            : response,
        },
      ]);
    } catch {
      set([...prior, { q, error: true }]);
    }
  }
  function draft(s: string) {
    write(s);
    box.current?.focus();
  }
  return (
    <div
      className="work dock investigation"
      style={{ ['--context' as string]: width + '%' }}
    >
      <div className={'panes chatPanes ' + (context ? '' : 'soloChat')}>
        <div className="thread">
          <header className="line">
            <span className="tools">
              <ScanLine size={19} color="var(--cyan)" />
              <b>Investigation</b>
              {provider.data?.availability && (
                <small title={provider.data.model}>
                  {provider.data.availability}
                </small>
              )}
            </span>
            <div className="tools">
              {!!messages.length && (
                <button
                  disabled={busy}
                  onClick={() => {
                    set([]);
                    identify(crypto.randomUUID());
                    select('');
                    say('Conversation cleared');
                  }}
                >
                  Clear conversation
                </button>
              )}
              <button aria-expanded={context} onClick={() => toggle(!context)}>
                <PanelRight size={16} />
                {context ? 'Hide' : 'Show'} context
              </button>
            </div>
          </header>
          <div className="messages scrollArea">
            <State {...docs} />
            {!messages.length && (
              <section className="startChat">
                <h2>What do you need to investigate?</h2>
                <p>
                  Check equipment history, trace a failure or review a
                  procedure. Answers can use offline rules.
                </p>
                <div className="tools">
                  {assets.data?.slice(0, 5).map((a) => (
                    <button
                      key={a.id}
                      aria-pressed={selected === a.tagNumber}
                      onClick={() => {
                        select(selected === a.tagNumber ? '' : a.tagNumber);
                        box.current?.focus();
                      }}
                    >
                      {a.tagNumber}
                    </button>
                  ))}
                </div>
                <h3>Start an investigation</h3>
                <div className="questionGrid">
                  {[
                    [
                      Activity,
                      tag
                        ? 'Review the health and failure risks of ' + tag
                        : 'Review fleet health',
                    ],
                    [
                      Network,
                      'Summarize open incidents and their contributing factors',
                    ],
                    [
                      ScanLine,
                      'Which maintenance records are available' +
                        (tag ? ' for ' + tag : '') +
                        '?',
                    ],
                    [
                      FileText,
                      'Which safety procedures are referenced in the indexed documents?',
                    ],
                  ].map(
                    ([Icon, q], index) =>
                      typeof Icon !== 'string' &&
                      typeof q === 'string' && (
                        <button
                          key={q}
                          className="row"
                          onClick={() => draft(q)}
                        >
                          <b>
                            <Icon size={18} />{' '}
                            {
                              [
                                'Asset health',
                                'Incidents',
                                'Maintenance',
                                'Safety',
                              ][index]
                            }
                          </b>
                          <span style={{ flex: 1 }}>{q}</span>↗
                        </button>
                      ),
                  )}
                </div>
              </section>
            )}
            {messages.map((m, i) => {
              const answer = m.answer ?? '',
                refs = (docs.data ?? []).filter(
                  (d) =>
                    answer.includes(d.id) ||
                    (!answer.includes(', chunk ') && answer.includes(d.title)),
                ),
                equipment = (assets.data ?? []).filter((a) =>
                  answer.includes(a.tagNumber),
                ),
                sources = answer
                  .split('\n')
                  .filter((l) => /source\*{0,2}\s*:/i.test(l));
              return (
                <section key={i} className="stack reveal">
                  <div className="question">{m.q}</div>
                  {m.error ? (
                    <p role="alert">
                      No answer received.{' '}
                      {i === messages.length - 1 && (
                        <button onClick={() => send(m.q, true)}>Retry</button>
                      )}
                    </p>
                  ) : m.answer ? (
                    <Panel
                      title="Operations Assistant"
                      action={
                        <button
                          aria-label="Copy response"
                          onClick={async () => {
                            try {
                              await navigator.clipboard.writeText(answer);
                              say('Response copied');
                            } catch {
                              say(
                                'Copy unavailable. Select the response text.',
                              );
                            }
                          }}
                        >
                          <Copy size={16} />
                        </button>
                      }
                    >
                      {/^### Dynamic offline fallback response generated\./.test(
                        answer,
                      ) ? (
                        <Origin kind="offline" />
                      ) : (
                        <small>
                          Generation method unreported · AI or offline rules.
                          Verify the response against source records.
                        </small>
                      )}
                      <div className="prosebox">
                        <Markdown
                          remarkPlugins={[gfm]}
                          skipHtml
                          components={{ img: () => null }}
                        >
                          {answer}
                        </Markdown>
                      </div>
                      <details>
                        <summary>Evidence and mentioned records</summary>
                        {sources.map((s, j) => (
                          <p key={j}>{s.replaceAll('*', '')}</p>
                        ))}
                        {!sources.length && (
                          <p>No structured source list was returned.</p>
                        )}
                        {refs.map((d) => (
                          <a
                            className="row"
                            key={d.id}
                            href={link('documents', d.id)}
                          >
                            <Filename name={d.title} /> ↗
                          </a>
                        ))}
                        {equipment.map((a) => (
                          <a
                            className="row"
                            key={a.id}
                            href={link('dashboard', a.id)}
                          >
                            {a.tagNumber} ↗
                          </a>
                        ))}
                        <small>
                          Links match names in the response. The API supplies no
                          independent confidence score.
                        </small>
                      </details>
                    </Panel>
                  ) : (
                    <p className="pulse" role="status">
                      Waiting for the assistant…
                    </p>
                  )}
                </section>
              );
            })}
            <div ref={end} />
          </div>
          <form
            className="composer plate"
            onSubmit={(e) => {
              e.preventDefault();
              send(input);
            }}
          >
            {selected && (
              <button
                type="button"
                aria-label="Remove equipment context"
                onClick={() => select('')}
              >
                {selected} · Included in query <X size={14} />
              </button>
            )}
            <div className="line">
              <textarea
                ref={box}
                style={{ flex: 1 }}
                rows={2}
                aria-label="Ask Operations Assistant"
                placeholder="Query Operations Assistant…"
                value={input}
                onChange={(e) => write(e.target.value)}
                onKeyDown={(e) => {
                  if (
                    e.key === 'Enter' &&
                    !e.shiftKey &&
                    !e.nativeEvent.isComposing
                  ) {
                    e.preventDefault();
                    send(input);
                  }
                }}
              />
              <button
                className="primary"
                aria-label="Send message"
                disabled={!input.trim() || busy}
              >
                <ArrowUp />
              </button>
            </div>
            <small role="status">
              {notice ||
                'Offline answers possible · Shift + Enter for a new line · Clearing this view keeps saved investigations.'}
            </small>
          </form>
        </div>
        {context && (
          <aside className="chatContext pane reveal">
            {Array.isArray(saved.data) && saved.data.length > 0 && (
              <details>
                <summary>Saved investigations · {saved.data.length}</summary>
                {saved.data.map((row) => (
                  <details key={row.id}>
                    <summary>
                      {row.question} · {row.mode}
                    </summary>
                    <p
                      style={{
                        whiteSpace: 'pre-wrap',
                        overflowWrap: 'anywhere',
                      }}
                    >
                      {row.answer}
                    </p>
                    {docs.data
                      ?.filter((d) => row.answer.includes(d.id))
                      .map((d) => (
                        <a
                          key={d.id}
                          className="row"
                          href={link('documents', d.id)}
                        >
                          {d.title} ↗
                        </a>
                      ))}
                    <form
                      onSubmit={async (e) => {
                        e.preventDefault();
                        const values = new FormData(e.currentTarget);
                        try {
                          await api(
                            'agents/investigations/' + row.id + '/review',
                            {
                              method: 'POST',
                              headers: { 'Content-Type': 'application/json' },
                              body: JSON.stringify(Object.fromEntries(values)),
                            },
                          );
                          saved.refresh();
                          mark(row.id + ' saved');
                        } catch {
                          mark(row.id + ' failed');
                        }
                      }}
                    >
                      <label>
                        Finding{' '}
                        <select
                          name="decision"
                          defaultValue={row.decision ?? 'needs_evidence'}
                        >
                          <option value="needs_evidence">Needs evidence</option>
                          <option value="supported">Supported</option>
                          <option value="disputed">Disputed</option>
                        </select>
                      </label>
                      <textarea
                        name="note"
                        required
                        maxLength={1500}
                        aria-label="Review note"
                        defaultValue={row.note ?? ''}
                      />
                      <button>Save review</button>
                      <small role="status">
                        {reviewStatus.startsWith(row.id)
                          ? reviewStatus.endsWith('saved')
                            ? 'Review saved'
                            : 'Could not save review'
                          : row.decision}
                      </small>
                    </form>
                  </details>
                ))}
              </details>
            )}
            <label className="panelWidth">
              Context width{' '}
              <input
                type="range"
                min="27"
                max="46"
                value={width}
                onChange={(e) => resizePanel(+e.target.value)}
              />
            </label>
            <Switcher
              label="Investigation context"
              items={['Equipment', 'Documents', 'Evidence']}
              value={tab}
              change={change}
            />
            {tab === 'Equipment' && (
              <>
                <p>Select a tag to include it in your next question.</p>
                <State {...assets} />
                {assets.data?.map((a) => (
                  <div key={a.id} className="assetChoice">
                    <button
                      className={
                        'row ' + (selected === a.tagNumber ? 'active' : '')
                      }
                      aria-pressed={selected === a.tagNumber}
                      onClick={() => {
                        select(a.tagNumber);
                        box.current?.focus();
                      }}
                    >
                      <EquipmentIcon type={a.assetType} />
                      <span className="grow">
                        <b className="mono">{a.tagNumber}</b>
                        <small>{a.assetType}</small>
                      </span>
                      <code title="Registry health">{pct(a.healthScore)}</code>
                    </button>
                    <a
                      title={'Open ' + a.tagNumber}
                      aria-label={'Open ' + a.tagNumber}
                      href={link('dashboard', a.id)}
                    >
                      <ArrowUpRight size={16} />
                    </a>
                  </div>
                ))}
                <a
                  className="more"
                  href={selected ? link('graph', selected) : '#graph'}
                >
                  Explore knowledge graph →
                </a>
              </>
            )}
            {tab === 'Documents' && (
              <>
                <p>
                  Inspect a library record. Opening a file keeps this
                  conversation in memory.
                </p>
                {docs.data?.map((d) => (
                  <DocumentRow key={d.id} doc={d} />
                ))}
              </>
            )}
            {tab === 'Evidence' && (
              <>
                <p>
                  References reported in this conversation. Verify them against
                  the source.
                </p>
                {combined
                  .split('\n')
                  .filter((l) => /source\*{0,2}\s*:/i.test(l))
                  .map((l, i) => (
                    <p key={i}>{l.replaceAll('*', '')}</p>
                  ))}
                {evidence.map((d) => (
                  <DocumentRow key={d.id} doc={d} />
                ))}
                {!evidence.length && <p>No library titles matched yet.</p>}
              </>
            )}
          </aside>
        )}
      </div>
    </div>
  );
}
