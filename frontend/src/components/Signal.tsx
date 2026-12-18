import { useState } from 'react';
import { date } from '../api/data';

type Point = { time: string; value: number };
export default function Signal({
  points,
  label,
}: {
  points: Point[];
  label: string;
}) {
  const last = points.length - 1;
  const [first, start] = useState(0),
    [end, stop] = useState(last),
    [cursor, inspect] = useState(last);
  const slice = points.slice(first, end + 1);
  const values = slice.map((p) => p.value);
  const lo = Math.min(...values),
    hi = Math.max(...values);
  const selected = Math.min(end, Math.max(first, cursor));
  const times = slice.map((p) => Date.parse(p.time));
  const span = times[times.length - 1] - times[0];
  const xs = times.map((t, i) =>
    span
      ? (100 * (t - times[0])) / span
      : (100 * i) / Math.max(1, times.length - 1),
  );
  const y = (v: number) => (hi === lo ? 50 : 94 - (88 * (v - lo)) / (hi - lo));
  const line = values.map((v, i) => xs[i] + ',' + y(v)).join(' ');
  const x = xs[selected - first],
    point = points[selected];
  const time = (i: number) =>
    new Date(points[i].time).toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });
  if (!point) return <p>No numeric samples for this measurement.</p>;
  return (
    <section className="signal" aria-label={label}>
      <div className="line">
        <b>{label}</b>
        <output>
          {date(point.time)} · {point.value.toFixed(2)} {label.split(' · ')[1]}
        </output>
      </div>
      <div className="scope">
        {(hi === lo ? [0.5] : [0, 0.25, 0.5, 0.75, 1]).map((f) => (
          <small key={f} style={{ top: y(lo + f * (hi - lo)) + '%' }}>
            {(lo + f * (hi - lo)).toFixed(1)}
          </small>
        ))}
        <svg
          aria-label={label + ' by sample time'}
          role="img"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          onPointerMove={(e) => {
            const b = e.currentTarget.getBoundingClientRect(),
              at = (100 * (e.clientX - b.left)) / b.width;
            inspect(
              first +
                xs.reduce(
                  (best, n, i) =>
                    Math.abs(n - at) < Math.abs(xs[best] - at) ? i : best,
                  0,
                ),
            );
          }}
        >
          <defs>
            <linearGradient id="signalArea" x2="0" y2="1">
              <stop stopColor="var(--interactive)" stopOpacity=".36" />
              <stop offset="1" stopColor="var(--interactive)" stopOpacity="0" />
            </linearGradient>
          </defs>
          <polygon
            points={'0,100 ' + line + ' 100,100'}
            fill="url(#signalArea)"
          />
          <polyline
            vectorEffect="non-scaling-stroke"
            points={line}
            fill="none"
            stroke="var(--interactive)"
            strokeWidth="2"
          />
          <path
            vectorEffect="non-scaling-stroke"
            d={'M' + x + ' 0v100 M0 ' + y(point.value) + 'h100'}
            stroke="var(--ai)"
            strokeDasharray="4 3"
          />
        </svg>
        <i style={{ top: y(point.value) + '%', left: x + '%' }} />
      </div>
      <div className="line">
        <time>{time(first)}</time>
        <small>Sample time</small>
        <time>{time(end)}</time>
      </div>
      {last > 0 && (
        <>
          <label>
            Inspect
            <input
              type="range"
              min={first}
              max={end}
              value={selected}
              aria-valuetext={date(point.time) + ' ' + point.value}
              onChange={(e) => inspect(+e.target.value)}
            />
          </label>
          <div className="line">
            <label>
              Start
              <input
                type="range"
                min={0}
                max={last}
                value={first}
                onChange={(e) => start(Math.min(end - 1, +e.target.value))}
              />
            </label>
            <label>
              End
              <input
                type="range"
                min={0}
                max={last}
                value={end}
                onChange={(e) => stop(Math.max(first + 1, +e.target.value))}
              />
            </label>
            <button
              onClick={() => {
                start(0);
                stop(last);
              }}
              disabled={!first && end === last}
            >
              Reset zoom
            </button>
          </div>
        </>
      )}
    </section>
  );
}
