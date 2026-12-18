import { useState } from 'react';
import { CalendarPlus } from 'lucide-react';
import { useData, pct, type Risk } from '../api/data';
import { Dialog } from '../ui/controls';
import { Panel, Bar, Metric, State } from '../ui/parts';
type Session = {
  id: string;
  email: string;
  topic: string;
  start: string;
  duration: string;
};
function read(key: string): Session[] {
  try {
    return JSON.parse(localStorage.getItem(key) ?? '[]');
  } catch {
    return [];
  }
}
export default function KnowledgeLossHeatmap() {
  const risks = useData<Risk[]>('agents/retirement-risk'),
    people = risks.data ?? [],
    key = 'iq.schedule.' + JSON.parse(localStorage.tacitiq_user || '{}')?.email;
  const [items, save] = useState(() => read(key)),
    [draft, edit] = useState<Session | null>(null),
    [error, fail] = useState(''),
    [query, search] = useState(''),
    [skill, filter] = useState('');
  const skills = new Map<string, number>();
  people.forEach((p) =>
    p.expertiseAreas?.forEach((s) => skills.set(s, (skills.get(s) ?? 0) + 1)),
  );
  function start(p?: Risk) {
    fail('');
    edit({
      id: crypto.randomUUID(),
      email: p?.email ?? '',
      topic: p?.expertiseAreas?.[0] ?? '',
      start: '',
      duration: '60',
    });
  }
  function update(next: Session[]) {
    try {
      localStorage.setItem(key, JSON.stringify(next));
      save(next);
      edit(null);
      fail('');
    } catch {
      fail('This browser could not save the schedule.');
    }
  }
  return (
    <div className="work workforce">
      <div className="line">
        <span className="eyebrow">Knowledge retention / risk register</span>
        <button className="primary" onClick={() => start()}>
          <CalendarPlus size={18} />
          Schedule capture
        </button>
      </div>
      <div className="metrics">
        <Metric
          label="Assessed experts"
          value={risks.data ? people.length : '—'}
        />
        <Metric
          label="Critical priority"
          value={
            risks.data
              ? people.filter((p) => p.priorityRating === 'CRITICAL').length
              : '—'
          }
        />
        <Metric
          label="Expertise areas"
          value={risks.data ? skills.size : '—'}
        />
        <Metric label="Local sessions" value={items.length} />
      </div>
      <div className="split">
        <div className="stack">
          <Panel
            title="Expert risk profiles"
            action={
              skill && (
                <button onClick={() => filter('')}>Clear skill filter</button>
              )
            }
          >
            <State {...risks} />
            <p>
              Ordered by time to retirement. Select an expert below to plan
              capture.
            </p>
            <div className="horizon">
              {[0, 12, 24].map((m) => {
                const group = people.filter(
                  (p) =>
                    p.monthsToRetirement >= m &&
                    (m === 24 || p.monthsToRetirement < m + 12),
                );
                return (
                  <section key={m}>
                    <small>
                      {m === 24 ? '24+ months' : m + '–' + (m + 11) + ' months'}
                    </small>
                    <strong>{group.length}</strong>
                    {group.map((p) => (
                      <button
                        key={p.engineerId}
                        title={p.email}
                        onClick={() => start(p)}
                      >
                        {p.email.split('@')[0]} · {p.monthsToRetirement} mo
                      </button>
                    ))}
                  </section>
                );
              })}
            </div>
            {people
              .filter((p) => !skill || p.expertiseAreas?.includes(skill))
              .sort((a, b) => a.monthsToRetirement - b.monthsToRetirement)
              .map((p) => (
                <article className="well profileRisk" key={p.engineerId}>
                  <div className="line">
                    <h3>{p.email}</h3>
                    <span
                      className={
                        p.priorityRating === 'CRITICAL' ? 'bad' : 'warn'
                      }
                    >
                      {p.priorityRating}
                    </span>
                  </div>
                  <p>
                    {p.yearsExperience} years of experience ·{' '}
                    {p.monthsToRetirement} months to retirement
                  </p>
                  <div className="line">
                    Composite risk <code>{pct(p.compositeRiskScore)}</code>
                  </div>
                  <Bar value={p.compositeRiskScore} />
                  <p>{p.expertiseAreas?.join(' · ')}</p>
                  <button onClick={() => start(p)}>Plan interview</button>
                </article>
              ))}
          </Panel>
        </div>
        <div className="stack">
          <Panel title="Skills matrix">
            <input
              type="search"
              value={query}
              aria-label="Find assessed expert"
              placeholder="Search expertise or email"
              onChange={(e) => search(e.target.value)}
            />
            {query &&
              !people.some((p) =>
                [p.email, ...(p.expertiseAreas ?? [])]
                  .join(' ')
                  .toLowerCase()
                  .includes(query.toLowerCase()),
              ) && <p>No assessed experts match.</p>}
            <div className="skillMatrix">
              {people
                .filter((p) =>
                  [p.email, ...(p.expertiseAreas ?? [])]
                    .join(' ')
                    .toLowerCase()
                    .includes(query.toLowerCase()),
                )
                .map((p) => (
                  <div key={p.engineerId}>
                    <strong>{p.email}</strong>
                    <div className="tools">
                      {[...skills.keys()].map((s) => (
                        <button
                          key={s}
                          disabled={!p.expertiseAreas?.includes(s)}
                          aria-pressed={skill === s}
                          onClick={() => filter(skill === s ? '' : s)}
                        >
                          {p.expertiseAreas?.includes(s) ? '✓' : '—'} {s}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
            </div>
            <small>
              Only reported expertise is marked. Certification, shifts and
              availability are not supplied.
            </small>
          </Panel>
          <Panel title="Capture calendar">
            <p>
              Stored in this browser for your account. Times are local. No
              invitations are sent.
            </p>
            {!items.length && <p>No sessions scheduled.</p>}
            {items
              .slice()
              .sort((a, b) => a.start.localeCompare(b.start))
              .map((x) => (
                <details key={x.id}>
                  <summary>
                    {new Date(x.start).toLocaleString()} · {x.topic}
                  </summary>
                  <p>
                    {x.email} · {x.duration} minutes
                  </p>
                  <div className="tools">
                    <button onClick={() => edit(x)}>Edit session</button>
                    <button
                      onClick={() => update(items.filter((i) => i.id !== x.id))}
                    >
                      Remove local session
                    </button>
                  </div>
                </details>
              ))}
            {error && !draft && <p role="alert">{error}</p>}
          </Panel>
          <Panel title="Expertise concentration">
            <p>
              Skills with the fewest assessed experts appear first. Select a
              skill to filter profiles.
            </p>
            {[...skills]
              .sort((a, b) => a[1] - b[1])
              .map(([s, n]) => (
                <button
                  className="row"
                  aria-pressed={skill === s}
                  key={s}
                  onClick={() => filter(skill === s ? '' : s)}
                >
                  <span style={{ flex: 1 }}>
                    {s}
                    <Bar value={n / people.length} />
                  </span>
                  {n} / {people.length}
                </button>
              ))}
          </Panel>
        </div>
      </div>
      {draft && (
        <Dialog title="Schedule knowledge capture" close={() => edit(null)}>
          <form
            className="stack"
            onSubmit={(e) => {
              e.preventDefault();
              if (!draft.topic.trim()) {
                fail('Enter a topic.');
                return;
              }
              update([...items.filter((x) => x.id !== draft.id), draft]);
            }}
          >
            {(['email', 'topic', 'start', 'duration'] as const).map((k) => (
              <label key={k}>
                {
                  {
                    email: 'Expert email',
                    topic: 'Capture topic',
                    start: 'Local date and time',
                    duration: 'Duration in minutes',
                  }[k]
                }
                <input
                  required
                  type={
                    {
                      email: 'email',
                      topic: 'text',
                      start: 'datetime-local',
                      duration: 'number',
                    }[k]
                  }
                  min={k === 'duration' ? 1 : undefined}
                  value={draft[k]}
                  onChange={(e) => edit({ ...draft, [k]: e.target.value })}
                />
              </label>
            ))}
            {error && <p role="alert">{error}</p>}
            <button className="primary">Save locally</button>
          </form>
        </Dialog>
      )}
    </div>
  );
}
