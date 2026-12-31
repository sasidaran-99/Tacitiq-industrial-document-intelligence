import { memo, useState } from 'react';
import { ArrowUpRight, ChevronLeft, ChevronRight } from 'lucide-react';
import './plant.css';

// Local coordinates in the plant plan. Elevation rises along screen Y.
const at = (x: number, y: number, z = 0) => [
  420 + x - y,
  222 + (x + y) * 0.46 - z,
];
const points = (...a: number[][]) =>
  a.map(([x, y, z]) => at(x, y, z).join(',')).join(' ');
const repeat = (n: number, draw: (i: number) => React.ReactNode) =>
  Array.from({ length: n }, (_, i) => draw(i));
function slab(
  x: number,
  y: number,
  w: number,
  d: number,
  z: number,
  h: number,
  tone = 'steel',
) {
  const a = x + w,
    b = y + d,
    t = z + h;
  return (
    <g className={tone}>
      <polygon
        points={points([x, b, z], [a, b, z], [a, b, t], [x, b, t])}
        fill="var(--west)"
      />
      <polygon
        points={points([a, b, z], [a, y, z], [a, y, t], [a, b, t])}
        fill="var(--east)"
      />
      <polygon
        points={points([x, y, t], [a, y, t], [a, b, t], [x, b, t])}
        fill="var(--roof)"
      />
    </g>
  );
}
function cylinder(x: number, y: number, r: number, h: number, stack = false) {
  const [u, v] = at(x, y);
  return (
    <g transform={'translate(' + u + ' ' + v + ')'}>
      <ellipse rx={r + 7} ry={r * 0.46 + 4} fill="var(--void)" />
      <path
        d={`M${-r} 0v${-h}h${2 * r}v${h}a${r} ${r * 0.46} 0 0 1 ${-2 * r} 0`}
        fill="url(#alloy)"
      />
      {repeat(stack ? 6 : 4, (i) => (
        <path
          key={i}
          d={`M${-r} ${(-(i + 1) * h) / (stack ? 7 : 5)}a${r} ${r * 0.46} 0 0 0 ${2 * r} 0`}
          stroke={stack && i > 3 ? 'var(--rust)' : 'var(--void)'}
          strokeWidth={stack && i > 3 ? 15 : 1.4}
          fill="none"
        />
      ))}
      <path
        d={`M${-r} ${8 - h}a${r} ${r * 0.46} 0 0 0 ${2 * r} 0`}
        fill="none"
        stroke={stack ? 'var(--sun)' : 'var(--glacier)'}
        strokeWidth="4"
      />
      <ellipse
        cy={-h}
        rx={r}
        ry={r * 0.46}
        fill="var(--cap)"
        stroke="var(--rim)"
        strokeWidth="2"
      />
      <ellipse
        cy={-h}
        rx={r * 0.8}
        ry={r * 0.36}
        fill={stack ? 'var(--void)' : 'url(#lid)'}
      />
      {!stack && (
        <>
          <ellipse
            cy={-h - 1}
            rx={r * 0.23}
            ry={r * 0.11}
            fill="var(--cap)"
            stroke="var(--east)"
          />
          <path
            d={`M${r * 0.5} 12v${-h - 16}h7v${h + 12}`}
            stroke="var(--east)"
            strokeWidth="2"
            fill="none"
          />
          {repeat(Math.floor(h / 8), (i) => (
            <path
              key={i}
              d={`M${r * 0.5} ${6 - i * 8}l7 -3`}
              stroke="var(--sun)"
              strokeWidth="1.5"
            />
          ))}
        </>
      )}
      {stack && (
        <circle
          className="beacon"
          cy={-h - 4}
          cx={-r * 0.7}
          r="3"
          fill="var(--sun)"
        />
      )}
    </g>
  );
}
function hall(x: number, y: number, w: number, d: number, h: number) {
  return (
    <g>
      {slab(x - 5, y - 5, w + 10, d + 10, 0, 6, 'navy')}
      {slab(x, y, w, d, 6, h)}
      {repeat(Math.floor(w / 10), (i) => (
        <g key={i}>{slab(x + i * 10, y + d, 2, 2, 6, h, 'trim')}</g>
      ))}
      {repeat(Math.floor(d / 10), (i) => (
        <g key={i}>{slab(x + w, y + i * 10, 2, 2, 6, h, 'navy')}</g>
      ))}
      {repeat(2, (i) => (
        <g key={i}>
          {slab(x + 4, y + d + 2, w - 8, 2, h - 7 - i * 18, 10, 'glass')}
          {slab(x + w + 2, y + 4, 2, d - 8, h - 7 - i * 18, 10, 'glass')}
        </g>
      ))}
      {slab(x - 3, y - 3, w + 6, d + 6, h + 6, 5, 'trim')}
      {slab(x + 2, y + 2, w - 4, d - 4, h + 11, 1, 'navy')}
      {repeat(3, (i) => (
        <g key={i}>
          {slab(
            x + 9 + (i * (w - 12)) / 3,
            y + 10,
            (w - 24) / 3,
            d - 20,
            h + 12,
            6,
          )}
          {slab(
            x + 11 + (i * (w - 12)) / 3,
            y + 12,
            (w - 34) / 3,
            d - 24,
            h + 18,
            1,
            'solar',
          )}
        </g>
      ))}
    </g>
  );
}
function line(nodes: number[][], size = 7, tone = 'var(--glacier)') {
  const route = points(...nodes);
  return (
    <g fill="none" strokeLinejoin="round" strokeLinecap="round">
      <polyline points={route} stroke="var(--void)" strokeWidth={size + 4} />
      <polyline points={route} stroke={tone} strokeWidth={size} />
      <polyline
        points={route}
        stroke="var(--rim)"
        strokeWidth={size * 0.24}
        transform="translate(0 -2)"
      />
      <polyline
        className="transit"
        points={route}
        stroke="white"
        strokeWidth={size * 0.42}
      />
    </g>
  );
}
const Foundry = memo(function Foundry() {
  return (
    <svg
      className="foundry"
      viewBox="0 0 840 630"
      role="img"
      aria-label="Isometric industrial site with steel towers, storage tanks, workshops and a control room"
    >
      <defs>
        <linearGradient id="alloy">
          <stop stopColor="var(--west)" />
          <stop offset=".26" stopColor="var(--rim)" />
          <stop offset=".46" stopColor="var(--cap)" />
          <stop offset=".73" stopColor="var(--east)" />
          <stop offset="1" stopColor="var(--trim)" />
        </linearGradient>
        <linearGradient id="lid" x2=".9" y2=".8">
          <stop stopColor="var(--trim)" />
          <stop offset="1" stopColor="var(--cap)" />
        </linearGradient>
        <pattern
          id="window"
          width="8"
          height="10"
          patternUnits="userSpaceOnUse"
        >
          <rect width="8" height="10" fill="var(--void)" />
          <rect width="6" height="10" fill="var(--glacier)" opacity=".78" />
        </pattern>
        <pattern
          id="cells"
          patternUnits="userSpaceOnUse"
          width="12"
          height="10"
          patternTransform="skewY(25)"
        >
          <rect
            width="12"
            height="10"
            fill="var(--east)"
            stroke="var(--trim)"
            strokeWidth="1"
          />
        </pattern>
      </defs>
      {slab(0, 0, 390, 390, -32, 26, 'navy')}
      {slab(0, 0, 390, 390, -6, 3, 'glass')}
      {slab(0, 0, 390, 390, -3, 3, 'navy')}
      {repeat(14, (i) => (
        <g key={i} stroke="var(--trim)" opacity=".32" fill="none">
          <polyline points={points([i * 30, 0], [i * 30, 390])} />
          <polyline points={points([0, i * 30], [390, i * 30])} />
        </g>
      ))}
      <polygon
        points={points([13, 13], [377, 13], [377, 377], [13, 377])}
        fill="none"
        stroke="var(--trim)"
        strokeWidth="2"
      />
      {repeat(2, (i) => (
        <g key={i}>
          <polyline
            points={
              i ? points([15, 198], [375, 198]) : points([206, 15], [206, 375])
            }
            stroke="var(--void)"
            strokeWidth="18"
          />
          <polyline
            points={
              i ? points([15, 198], [375, 198]) : points([206, 15], [206, 375])
            }
            stroke="var(--rim)"
            strokeDasharray="10 10"
            opacity=".58"
            strokeWidth="1.6"
          />
        </g>
      ))}
      {slab(24, 22, 152, 148, 0, 8)}
      {cylinder(54, 58, 17, 208, true)}
      {cylinder(116, 51, 17, 247, true)}
      {cylinder(144, 115, 26, 148)}
      {cylinder(79, 128, 31, 127)}
      {repeat(4, (i) => (
        <g key={i}>
          {slab(40, 155, 132, 5, 12 + i * 28, 4, 'navy')}
          {slab(40, 112, 4, 46, 12 + i * 28, 4, 'navy')}
        </g>
      ))}
      {repeat(4, (i) => (
        <g key={i}>{slab(41 + 42 * i, 155, 4, 5, 8, 98, 'trim')}</g>
      ))}
      {line(
        [
          [46, 156, 106],
          [174, 156, 106],
          [174, 156, 45],
          [248, 156, 45],
          [248, 108, 45],
        ],
        6,
        'var(--sun)',
      )}
      {slab(232, 22, 134, 146, 0, 7)}
      {cylinder(267, 67, 30, 105)}
      {cylinder(333, 63, 27, 76)}
      {cylinder(304, 130, 39, 102)}
      {line(
        [
          [304, 130, 102],
          [304, 130, 128],
          [350, 130, 128],
          [350, 130, 13],
          [350, 260, 13],
        ],
        7,
      )}
      {hall(30, 234, 135, 106, 69)}
      {repeat(3, (i) => (
        <g key={i}>
          {slab(49 + i * 35, 290, 24, 24, 89, 8, 'navy')}
          <g
            transform={
              'translate(' +
              at(61 + i * 35, 302, 97).join(' ') +
              ') scale(1 .46)'
            }
          >
            <circle
              r="15"
              fill="var(--void)"
              stroke="var(--cap)"
              strokeWidth="2"
            />
            <path
              className="fan"
              d="M-12 -2h24v4h-24zM-2 -12h4v24h-4z"
              fill="var(--cap)"
            />
          </g>
        </g>
      ))}
      {line(
        [
          [76, 343, 31],
          [76, 360, 31],
          [189, 360, 31],
          [189, 221, 31],
          [258, 221, 31],
          [258, 255, 31],
        ],
        6,
      )}
      {line(
        [
          [120, 343, 23],
          [120, 350, 23],
          [180, 350, 23],
          [180, 213, 23],
          [268, 213, 23],
          [268, 255, 23],
        ],
        5,
        'var(--sun)',
      )}
      {hall(241, 247, 100, 88, 64)}
      {slab(250, 302, 10, 10, 82, 41, 'trim')}
      {line(
        [
          [255, 307, 124],
          [255, 307, 154],
        ],
        2,
      )}
      <circle className="beacon" cx="368" cy="326" r="3" fill="var(--sun)" />
      {repeat(5, (i) => (
        <g key={i}>
          {slab(231 + i * 24, 351, 17, 12, 0, 11, i % 2 ? 'copper' : 'steel')}
        </g>
      ))}
      {repeat(6, (i) => (
        <g key={i}>
          {slab(30 + 60 * i, 376, 3, 3, 0, 19, 'trim')}
          {slab(29 + 60 * i, 375, 5, 5, 19, 3, 'glass')}
        </g>
      ))}
    </svg>
  );
});
const locations = [
  [
    'Process towers',
    'Trace how equipment, incidents and failure modes are linked.',
    'relationships',
    'Explore the graph',
    47,
    24,
  ],
  [
    'Tank farm',
    'Compare generated readings and inspect forecast assumptions.',
    'condition',
    'Explore asset health',
    75,
    42,
  ],
  [
    'Workshop',
    'Open the working 3D assembly and inspect its internal components.',
    'digital-twin',
    'Inspect the twin',
    24,
    55,
  ],
  [
    'Control room',
    'See how an operator can investigate a question with records.',
    'assistant',
    'Explore the assistant',
    50,
    66,
  ],
] as const;
export default function Plant() {
  const [index, select] = useState(0);
  const [title, copy, id, action] = locations[index];
  return (
    <div className="plant">
      <div className="siteMap">
        <Foundry />
        {locations.map(([name, , , , x, y], i) => (
          <button
            key={name}
            className="mapPin"
            style={{ left: x + '%', top: y + '%' }}
            aria-label={name}
            aria-pressed={index === i}
            onClick={() => select(i)}
          >
            <span>0{i + 1}</span>
          </button>
        ))}
      </div>
      <div className="siteCaption">
        <div className="plantIndex">
          <span>Illustrated site · 0{index + 1} / 04</span>
          <div>
            <button
              aria-label="Previous area"
              onClick={() => select((index + 3) % 4)}
            >
              <ChevronLeft />
            </button>
            <button
              aria-label="Next area"
              onClick={() => select((index + 1) % 4)}
            >
              <ChevronRight />
            </button>
          </div>
        </div>
        <div key={title} aria-live="polite">
          <h2>{title}</h2>
          <p>{copy}</p>
          <a href={'#' + id}>
            {action}
            <ArrowUpRight />
          </a>
        </div>
      </div>
    </div>
  );
}
