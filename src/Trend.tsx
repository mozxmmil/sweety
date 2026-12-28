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
  const index = Math.min(active ?? coords.length - 1, coords.length - 1);
  const selected = coords[index];
  const display = selected.value?.toFixed(1) ?? "No reading";
  const last = coords.length - 1;
  const move = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setActive(
      Math.max(
        0,
        Math.min(
          last,
          Math.round(((e.clientX - rect.left) * last) / rect.width),
        ),
      ),
    );
  };
  return (
    <>
      <div className="flex flex-wrap items-baseline gap-2 text-body-regular text-text-secondary">
        <strong className="metric text-display-4-semibold text-accent-700 tabular-nums">
          {display}
        </strong>
        {selected.value !== null && "mg/dL"}
        <span className="ms-auto text-body-2-medium">
          {pretty(selected.date, {
            weekday: "short",
            month: "short",
            day: "numeric",
          })}
        </span>
      </div>
      <div
        role="slider"
        aria-label="Daily average by date"
        aria-valuemin={0}
        aria-valuemax={last}
        aria-valuenow={index}
        aria-valuetext={
          pretty(selected.date) +
          ", " +
          display +
          (selected.value !== null ? " mg/dL" : "")
        }
        tabIndex={0}
        onKeyDown={(e) => {
          const targets: Record<string, number> = {
            ArrowLeft: index - 1,
            ArrowDown: index - 1,
            ArrowRight: index + 1,
            ArrowUp: index + 1,
            Home: 0,
            End: last,
          };
          if (Object.hasOwn(targets, e.key)) {
            e.preventDefault();
            setActive(Math.max(0, Math.min(last, targets[e.key])));
          }
        }}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          move(e);
        }}
        onPointerMove={(e) => {
          if (e.buttons || e.pointerType === "mouse") move(e);
        }}
        className="relative ms-9 me-4 mt-8 mb-10 h-44 touch-pan-y cursor-crosshair rounded-sm text-caption-1-medium text-text-secondary focus-visible:ring-2 focus-visible:ring-border-focus-ring sm:h-48"
      >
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
                  d={
                    path + " L" + seg.at(-1)!.x + " 100 L" + seg[0].x + " 100Z"
                  }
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
            className="pointer-events-none absolute top-0 h-full"
          >
            {index === i && (
              <span className="absolute top-0 h-full border-s border-dashed border-accent-400" />
            )}
            {value !== null && (
              <span
                style={{ top: y + "%" }}
                className={cx(
                  "absolute block -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-accent-600 bg-background-primary-default",
                  coords.length <= 7 ? "size-2.5" : "size-1.5 sm:size-2",
                  index === i &&
                    "size-3 bg-accent-600 ring-4 ring-accent-200 sm:size-3",
                )}
              />
            )}
            {i % Math.ceil(coords.length / 7) === 0 && (
              <span
                className={cx(
                  "absolute top-full mt-3 -translate-x-1/2 whitespace-nowrap",
                  index === i && "text-accent-800",
                )}
              >
                {pretty(
                  date,
                  coords.length === 7
                    ? { weekday: "short" }
                    : { day: "numeric" },
                )}
              </span>
            )}
          </div>
        ))}
      </div>
    </>
  );
}
