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
type Message = { q: string; answer?: string; error?: boolean };
export default function ChatInterface() {
  const assets = useData<Asset[]>('assets'),
    docs = useData<Doc[]>('documents');
  const [id] = useState(() => crypto.randomUUID()),
    [messages, set] = useState<Message[]>([]),
    [input, write] = useState(target()),
    [context, toggle] = useState(true),
    [notice, say] = useState('');
  const end = useRef<HTMLDivElement>(null),
    box = useRef<HTMLTextAreaElement>(null);
  const last = messages.at(-1),
    busy = !!last && !last.answer && !last.error;
  const tag = assets.data?.[0]?.tagNumber;
  useEffect(() => {
    if (messages.length) end.current?.scrollIntoView({ block: 'nearest' });
  }, [messages]);
  async function send(q: string, retry = false) {
    if (!q.trim() || busy) return;
    const prior = retry ? messages.slice(0, -1) : messages;
    set([...prior, { q }]);
    write('');
    say('');
    try {
      const { response } = await api<{ response: string }>('agents/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: q, conversationId: id }),
        signal: AbortSignal.timeout(90000),
      });
      if (!response) throw Error();
      set([...prior, { q, answer: response }]);
    } catch {
      set([...prior, { q, error: true }]);
    }
  }
  function draft(s: string) {
    write(s);
    box.current?.focus();
  }
  return (
    <div className="work">
      <div className="line">
        <span className="eyebrow">Investigation / current session</span>
        <button aria-expanded={context} onClick={() => toggle(!context)}>
          {context ? 'Hide' : 'Show'} context
        </button>
      </div>
      <div className={context ? 'split' : ''}>
        <div className="stack conversation">
          {!messages.length && (
            <section className="plate gridfield intro">
              <ScanLine size={38} color="#6fc9ff" />
              <h2 className="big">What are you investigating?</h2>
              <p>
                Start with an equipment tag, an incident or a procedure. Check
                answers against the original records.
              </p>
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
                  FileText,
                  'Which safety procedures are referenced in the indexed documents?',
                ],
              ].map(
                ([Icon, q]) =>
                  typeof Icon !== 'string' &&
                  typeof q === 'string' && (
                    <button key={q} className="row" onClick={() => draft(q)}>
                      <Icon size={20} />
                      <span style={{ flex: 1 }}>{q}</span>↗
                    </button>
                  ),
              )}
            </section>
          )}
          {messages.map((m, i) => {
            const answer = m.answer ?? '',
              refs = (docs.data ?? []).filter((d) => answer.includes(d.title)),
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
                            say('Copy unavailable. Select the response text.');
                          }
                        }}
                      >
                        <Copy size={16} />
                      </button>
                    }
                  >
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
                          {d.title} ↗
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
          <form
            className="composer plate"
            onSubmit={(e) => {
              e.preventDefault();
              send(input);
            }}
          >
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
                'Answers may use offline rules. Shift + Enter adds a line. Leaving clears this conversation.'}
            </small>
          </form>
        </div>
        {context && (
          <aside className="stack">
            <Panel title="Equipment context">
              <State {...assets} />
              {assets.data?.map((a) => (
                <button
                  key={a.id}
                  className="row"
                  onClick={() => draft('Investigate ' + a.tagNumber + ' — ')}
                >
                  <b className="mono">{a.tagNumber}</b>
                  <small>{a.assetType}</small>
                </button>
              ))}
            </Panel>
            <Panel title="Document library">
              <State {...docs} />
              {docs.data?.slice(0, 6).map((d) => (
                <a className="row" key={d.id} href={link('documents', d.id)}>
                  {d.title} ↗
                </a>
              ))}
              <a href="#graph">Explore knowledge graph →</a>
            </Panel>
          </aside>
        )}
      </div>
    </div>
  );
}
