import { useState } from "react";
import { offset, type Report } from "../shared/readings";
import { cx } from "@/utils/cx";
export function pretty(
  date: string,
  options: Intl.DateTimeFormatOptions = {
    month: "short",
    day: "numeric",
    year: "numeric",
  },
) {
  return new Date(date + "T12:00:00Z").toLocaleDateString("en-US", {
    ...options,
    timeZone: "UTC",
  });
}

export function Trend({ report }: { report: Report }) {
  const [active, setActive] = useState<number | null>(null);
  const points = [];
  for (let date = report.start; date <= report.end; date = offset(date, 1)) {
    const rows = report.readings.filter((r) => r.date === date);
    points.push({
      date,
      value: rows.length
        ? rows.reduce((sum, r) => sum + r.value, 0) / rows.length
        : null,
    });
  }
  const values = points.flatMap((p) => (p.value === null ? [] : [p.value]));
  if (!values.length)
    return (
      <p className="grid min-h-48 place-items-center text-body-regular text-text-secondary">
        No readings in this period.
      </p>
    );
  const low = Math.max(0, Math.floor(Math.min(...values) / 10) * 10 - 10);
  const step = Math.max(
    10,
    Math.ceil((Math.max(...values) + 4 - low) / 20) * 5,
  );
  const coords = points.map(({ value, date }, i) => ({
    date,
    value,
    x: points.length === 1 ? 50 : (i * 100) / (points.length - 1),
    y: value === null ? 0 : 100 - ((value - low) * 25) / step,
  }));
  const segments: (typeof coords)[] = [];
  coords.forEach((p, i) => {
    if (p.value === null) return;
    if (!i || coords[i - 1].value === null) segments.push([]);
    segments.at(-1)!.push(p);
  });
  return (
    <div className="relative ms-10 me-3 mt-9 mb-9 h-48 text-caption-1-medium text-text-secondary">
      {[0, 1, 2, 3, 4].map((i) => (
        <div
          key={i}
          style={{ bottom: i * 25 + "%" }}
          className="absolute w-full border-t border-dashed border-separator-border"
        >
          <span className="absolute -start-10 -translate-y-1/2">
            {low + i * step}
          </span>
        </div>
      ))}
      <svg
        aria-hidden
        className="absolute inset-0 size-full overflow-visible"
        preserveAspectRatio="none"
        viewBox="0 0 100 100"
      >
        <defs>
          <linearGradient id="fade" x2="0" y2="1">
            <stop stopColor="var(--color-accent-400)" stopOpacity=".38" />
            <stop
              offset="1"
              stopColor="var(--color-accent-200)"
              stopOpacity=".05"
            />
          </linearGradient>
        </defs>
        {segments.map((seg) => {
          let path = "M" + seg[0].x + " " + seg[0].y;
          for (let i = 1; i < seg.length; i++) {
            const a = seg[i - 1],
              b = seg[i],
              mid = (a.x + b.x) / 2;
            path +=
              " C" +
              mid +
              " " +
              a.y +
              " " +
              mid +
              " " +
              b.y +
              " " +
              b.x +
              " " +
              b.y;
          }
          return (
            <g key={seg[0].date}>
              <path
                d={path + " L" + seg.at(-1)!.x + " 100 L" + seg[0].x + " 100Z"}
                fill="url(#fade)"
              />
              <path
                d={path}
                fill="none"
                stroke="var(--color-accent-600)"
                vectorEffect="non-scaling-stroke"
                strokeWidth="3"
              />
            </g>
          );
        })}
      </svg>
      {coords.map(({ date, value, x, y }, i) => (
        <div
          key={date}
          style={{ left: x + "%" }}
          className="absolute top-0 h-full"
        >
          {value !== null && (
            <button
              style={{ top: y + "%" }}
              type="button"
              aria-label={
                pretty(date) + " average " + value.toFixed(1) + " mg/dL"
              }
              onMouseEnter={() => setActive(i)}
              onFocus={() => setActive(i)}
              onMouseLeave={() => setActive(null)}
              onBlur={() => setActive(null)}
              onClick={() => setActive(i)}
              className="absolute grid size-6 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full focus-visible:ring-2 focus-visible:ring-border-focus-ring"
            >
              <span
                className={cx(
                  "block rounded-full border-2 border-accent-600 bg-background-primary-default",
                  coords.length <= 7 ? "size-3" : "size-2",
                  active === i && "bg-accent-600",
                )}
              />
              {active === i && (
                <span
                  className={cx(
                    "absolute bottom-full z-10 whitespace-nowrap rounded-lg bg-accent-950 px-2 py-1 text-text-white",
                    x < 25 ? "start-0" : x > 75 ? "end-0" : "",
                  )}
                >
                  {pretty(date, { month: "short", day: "numeric" })} ·{" "}
                  {value.toFixed(1)}
                </span>
              )}
            </button>
          )}
          {i % Math.ceil(coords.length / 7) === 0 && (
            <span className="absolute top-full mt-3 -translate-x-1/2 whitespace-nowrap">
              {pretty(
                date,
                coords.length === 7 ? { weekday: "short" } : { day: "numeric" },
              )}
            </span>
          )}
        </div>
      ))}
    </div>
  );
}
