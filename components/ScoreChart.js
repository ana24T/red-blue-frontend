'use client';

function formatScore(value) {
  if (value > 0) {
    return `+${value}`;
  }
  return `${value}`;
}

export default function ScoreChart({
  rounds,
  player1Name,
  player2Name,
  status,
  abandonedBy,
}) {
  if (!Array.isArray(rounds) || rounds.length === 0) {
    return null;
  }

  const points = [{ label: '0', p1: 0, p2: 0 }];
  let p1Total = 0;
  let p2Total = 0;

  for (const round of rounds) {
    p1Total += round.player1Points || 0;
    p2Total += round.player2Points || 0;
    points.push({
      label: `R${round.roundNumber}`,
      p1: p1Total,
      p2: p2Total,
    });
  }

  if (status === 'abandoned' && (abandonedBy === 'player1' || abandonedBy === 'player2')) {
    if (abandonedBy === 'player1') {
      p1Total -= 24;
    } else {
      p2Total -= 24;
    }
    points.push({
      label: 'Pen.',
      p1: p1Total,
      p2: p2Total,
    });
  }

  const width = 600;
  const height = 220;
  const padLeft = 46;
  const padRight = 22;
  const padTop = 18;
  const padBottom = 30;
  const plotWidth = width - padLeft - padRight;
  const plotHeight = height - padTop - padBottom;

  const allValues = [0];
  for (const pt of points) {
    allValues.push(pt.p1, pt.p2);
  }

  const rawMin = Math.min(...allValues);
  const rawMax = Math.max(...allValues);
  const span = Math.max(12, rawMax - rawMin);
  const padding = Math.ceil(span * 0.18);
  const yMax = rawMax + padding;
  const yMin = rawMin - padding;

  const getX = (index) =>
    padLeft + (index / Math.max(1, points.length - 1)) * plotWidth;
  const getY = (val) =>
    padTop + ((yMax - val) / (yMax - yMin)) * plotHeight;

  const zeroY = getY(0);
  const p1Line = points.map((pt, i) => `${getX(i)},${getY(pt.p1)}`).join(' ');
  const p2Line = points.map((pt, i) => `${getX(i)},${getY(pt.p2)}`).join(' ');

  return (
    <div className="border-2 border-black bg-white shadow-[4px_4px_0px_0px_#000] overflow-hidden">
      <div className="bg-black text-white px-3 sm:px-4 py-2 text-xs font-black uppercase tracking-wider flex flex-wrap items-center justify-between gap-2">
        <span>Evolutie scor</span>
        <div className="flex flex-wrap items-center gap-3 text-[11px]">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 bg-red-600 border border-white inline-block" />
            <span>
              {player1Name} ({formatScore(p1Total)})
            </span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 bg-blue-600 border border-white inline-block" />
            <span>
              {player2Name || 'Jucator 2'} ({formatScore(p2Total)})
            </span>
          </span>
        </div>
      </div>

      <div className="p-3 sm:p-4 bg-white">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-auto block select-none"
          role="img"
          aria-label="Grafic evolutie scor"
        >
          <rect
            x={padLeft}
            y={padTop}
            width={plotWidth}
            height={Math.max(0, zeroY - padTop)}
            fill="#ecfdf5"
          />
          <rect
            x={padLeft}
            y={zeroY}
            width={plotWidth}
            height={Math.max(0, padTop + plotHeight - zeroY)}
            fill="#fef2f2"
          />

          <line
            x1={padLeft}
            y1={padTop}
            x2={padLeft + plotWidth}
            y2={padTop}
            stroke="#cbd5e1"
            strokeWidth="1"
          />
          <line
            x1={padLeft}
            y1={padTop + plotHeight}
            x2={padLeft + plotWidth}
            y2={padTop + plotHeight}
            stroke="#cbd5e1"
            strokeWidth="1"
          />
          <line
            x1={padLeft}
            y1={zeroY}
            x2={padLeft + plotWidth}
            y2={zeroY}
            stroke="#0f172a"
            strokeWidth="1.5"
            strokeDasharray="5 4"
          />

          <rect
            x={padLeft}
            y={padTop}
            width={plotWidth}
            height={plotHeight}
            fill="none"
            stroke="#000000"
            strokeWidth="2"
          />

          <text
            x={padLeft - 8}
            y={padTop + 4}
            textAnchor="end"
            fontSize="10"
            fontWeight="800"
            fill="#334155"
          >
            {formatScore(yMax)}
          </text>
          <text
            x={padLeft - 8}
            y={zeroY + 4}
            textAnchor="end"
            fontSize="10"
            fontWeight="900"
            fill="#000000"
          >
            0
          </text>
          <text
            x={padLeft - 8}
            y={padTop + plotHeight + 4}
            textAnchor="end"
            fontSize="10"
            fontWeight="800"
            fill="#334155"
          >
            {formatScore(yMin)}
          </text>

          {points.map((pt, i) => (
            <g key={pt.label}>
              <line
                x1={getX(i)}
                y1={padTop + plotHeight}
                x2={getX(i)}
                y2={padTop + plotHeight + 4}
                stroke="#000000"
                strokeWidth="1.5"
              />
              <text
                x={getX(i)}
                y={height - 10}
                textAnchor="middle"
                fontSize="10"
                fontWeight="800"
                fill="#0f172a"
              >
                {pt.label}
              </text>
            </g>
          ))}

          <polyline
            fill="none"
            stroke="#dc2626"
            strokeWidth="4"
            strokeLinecap="round"
            strokeLinejoin="round"
            points={p1Line}
          />
          <polyline
            fill="none"
            stroke="#2563eb"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            points={p2Line}
          />

          {points.map((pt, i) => (
            <g key={`dots-${pt.label}`}>
              <circle
                cx={getX(i)}
                cy={getY(pt.p1)}
                r="5.5"
                fill="#dc2626"
                stroke="#000000"
                strokeWidth="1.5"
              >
                <title>{`${player1Name} (${pt.label}): ${formatScore(pt.p1)}`}</title>
              </circle>
              <circle
                cx={getX(i)}
                cy={getY(pt.p2)}
                r="3.5"
                fill="#2563eb"
                stroke="#ffffff"
                strokeWidth="1.2"
              >
                <title>{`${player2Name || 'Jucator 2'} (${pt.label}): ${formatScore(pt.p2)}`}</title>
              </circle>
            </g>
          ))}
        </svg>

        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[10px] font-bold uppercase text-slate-600">
          <span>Linia punctata (0) = pragul de castig (&gt; 0)</span>
          <span>Zona verde = castig | Zona rosie = pierdere</span>
        </div>
      </div>
    </div>
  );
}