/** SVG artwork from the design: neural network, code window, server stack. */
const NODES = [
  [[60, 250], [60, 385], [60, 520]],
  [[240, 50], [240, 185], [240, 320], [240, 455], [240, 590]],
  [[420, 115], [420, 250], [420, 385], [420, 520]],
  [[565, 250], [565, 385]],
];

export function NetworkArt({ className = '', animated = true }) {
  const edges = NODES.slice(0, -1).flatMap((layer, i) => layer.flatMap((a) => NODES[i + 1].map((b) => [a, b])));
  return (
    <svg viewBox="0 0 640 640" className={className} aria-hidden="true" preserveAspectRatio="xMidYMid slice">
      <g stroke="#fff3e4" strokeOpacity=".5" strokeWidth="1.6">
        {edges.map(([a, b], i) => <line key={i} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} />)}
      </g>
      {animated && (
        <g stroke="rgb(var(--c-spark))" strokeWidth="3" strokeLinecap="round" strokeDasharray="10 50">
          {edges.filter((_, i) => i % 7 === 0).map(([a, b], i) => (
            <line key={i} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} style={{ animation: `pulse-line ${2 + (i % 3) * 0.6}s linear infinite` }} />
          ))}
        </g>
      )}
      <g fill="#fffaf5" stroke="rgb(var(--c-flame))" strokeWidth="5">
        {NODES.flat().map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r="21" />)}
      </g>
    </svg>
  );
}

const LINES = [
  [0, 62, 'crimson', 74, 130, 'flame'], [36, 62, 'crimson', 110, 170, 'soft'], [72, 62, 'crimson', 146, 100, 'amber'],
  [72, 62, 'crimson', 146, 215, 'flame'], [36, 62, 'crimson', 110, 60, 'soft'], [0, 62, 'crimson', 74, 158, 'amber'],
  [36, 62, 'crimson', 110, 236, 'flame'], [72, 62, 'crimson', 146, 90, 'soft'], [0, 62, 'crimson', 74, 65, 'amber'],
];
const LINE_COLOR = { crimson: 'rgb(var(--c-crimson))', flame: 'rgb(var(--c-flame))', amber: '#f59e0b', soft: '#ffe3bd' };

export function CodeWindowArt({ className = '' }) {
  return (
    <svg viewBox="0 0 480 400" className={className} aria-hidden="true">
      <g transform="skewY(-5) translate(0 40)">
        <rect x="4" y="4" width="466" height="344" rx="24" fill="#fff1e4" fillOpacity=".92" />
        {['crimson', 'amber', 'flame'].map((c, i) => <circle key={c} cx={34 + i * 25} cy="34" r="7.5" fill={LINE_COLOR[c]} />)}
        {LINES.map(([x, w, a, x2, w2, b], i) => (
          <g key={i} transform={`translate(40 ${66 + i * 29})`}>
            <rect x={x} width={w} height="10" rx="5" fill={LINE_COLOR[a]} />
            <rect x={x2} width={w2} height="10" rx="5" fill={LINE_COLOR[b]} />
          </g>
        ))}
      </g>
    </svg>
  );
}

export function ServerArt({ className = '', count = 4 }) {
  return (
    <svg viewBox={`0 0 240 ${150 + (count - 1) * 84}`} className={className} aria-hidden="true">
      {Array.from({ length: count }, (_, i) => count - 1 - i).map((i) => (
        <g key={i} transform={`translate(0 ${i * 84})`}>
          <path d="M0 55 L120 103 V139 L0 91Z" fill="#c2410c" />
          <path d="M240 55 L120 103 V139 L240 91Z" fill="#fffaf5" />
          <path d="M120 6 L240 55 L120 103 L0 55Z" fill="#ffedd5" />
          {[0, 1, 2, 3].map((d) => <circle key={d} cx={144 + d * 24} cy={112 - d * 9.6} r="5.5" fill="rgb(var(--c-flame))" />)}
        </g>
      ))}
    </svg>
  );
}

/** Header art for a project without its own image; varies by position. */
export function ProjectArt({ index = 0, className = '' }) {
  const kind = index % 3;
  return (
    <div className={`art-panel relative overflow-hidden ${className}`} aria-hidden="true">
      <span className="absolute -right-[6%] -top-[70%] aspect-square w-[42%] rounded-full bg-flame/50" />
      {kind === 0 && <NetworkArt animated={false} className="absolute inset-0 h-full w-full" />}
      {kind === 1
        ? <ServerArt count={3} className="absolute left-1/2 top-[-22%] w-[46%] -translate-x-1/2" />
        : <CodeWindowArt className="absolute left-1/2 top-[4%] w-[62%] -translate-x-1/2" />}
    </div>
  );
}

/** Original anime-style developer portrait: favicon and photo placeholder. */
export function AnimeAvatar({ className = '', title }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src="/favicon.svg" alt={title || ''} className={className} />
  );
}
