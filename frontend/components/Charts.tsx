"use client";

export function DonutRing({
  percentage,
  primaryLabel,
  secondaryLabel,
  size = 132,
  strokeWidth = 14,
  trackColor = "rgba(155, 175, 165, 0.2)",
  accentColor = "#9bff35",
}: {
  percentage: number;
  primaryLabel: string;
  secondaryLabel?: string;
  size?: number;
  strokeWidth?: number;
  trackColor?: string;
  accentColor?: string;
}) {
  const clamped = Math.max(0, Math.min(100, percentage));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  return (
    <div
      className="vf-donut-wrap"
      style={{ width: size, height: size }}
      role="img"
      aria-label={`${primaryLabel} ${secondaryLabel ?? ""}`.trim()}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={trackColor}
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={accentColor}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
          style={{
            filter: "drop-shadow(0 0 8px rgba(155, 255, 53, 0.35))",
          }}
        />
      </svg>
      <div className="vf-donut-center">
        <strong>{primaryLabel}</strong>
        {secondaryLabel && <span>{secondaryLabel}</span>}
      </div>
    </div>
  );
}

export function RepBarChart({ scores }: { scores: number[] }) {
  const visibleScores = scores.slice(0, 20);
  const yTicks = [100, 90, 80, 70, 60];

  return (
    <div className="vf-rep-chart">
      <div className="vf-rep-y-axis">
        {yTicks.map((tick) => (
          <span key={tick}>{tick}%</span>
        ))}
      </div>

      <div className="vf-rep-plot">
        {yTicks.map((tick, idx) => (
          <div
            key={tick}
            className="vf-rep-grid-line"
            style={{ top: `${idx * 25}%` }}
          />
        ))}

        <div className="vf-rep-bars">
          {visibleScores.map((score, index) => {
            const clamped = Math.max(60, Math.min(100, score));
            const heightPct = ((clamped - 60) / 40) * 100;
            return (
              <div
                key={index}
                className="vf-rep-bar-col"
                title={`Rep ${index + 1}: ${score}%`}
              >
                <div className="vf-rep-bar-track">
                  <div
                    className="vf-rep-bar-fill"
                    style={{ height: `${Math.max(8, heightPct)}%` }}
                  />
                </div>
                <span>{index + 1}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
