import { useEffect, useState } from "react";
import {
  RiAddLine,
  RiPencilLine,
  RiArrowUpLine,
  RiArrowDownLine,
  RiLogoutBoxRLine,
  RiPulseLine,
  RiFileList3Line,
  RiSunFoggyLine,
  RiCupLine,
  RiSunLine,
  RiMoonLine,
  RiArrowLeftSLine,
  RiArrowRightSLine,
} from "@remixicon/react";
import { Button } from "@/components/base/buttons/button";
import { Avatar } from "@/components/base/avatar/avatar";
import {
  SegmentedControl,
  SegmentedControlItem as Item,
} from "@/components/base/segmented-control/segmented-control";
import { cx } from "@/utils/cx";
import {
  today,
  offset,
  slots,
  type Reading,
  type Report,
  type Period,
} from "../shared/readings";
import { api, type User } from "./api";
import { Brand, Landscape } from "./Brand";
import { Editor, Calendar, type Draft } from "./Editor";
import { Trend, pretty } from "./Trend";

const views = ["Overview", "History", "Reports"] as const;
const periods = {
  daily: "Daily",
  mtd: "Month to date",
  monthly: "Previous month",
};
const slotIcons = [RiSunFoggyLine, RiCupLine, RiSunLine, RiMoonLine];
function Stats({ report: r }: { report: Report }) {
  const items = [
    { label: "Average", value: r.average?.toFixed(1), Icon: RiPulseLine },
    { label: "Highest", value: r.highest, Icon: RiArrowUpLine },
    { label: "Lowest", value: r.lowest, Icon: RiArrowDownLine },
    { label: "Readings", value: r.count, Icon: RiFileList3Line },
  ];
  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
      {items.map(({ label, value, Icon }, i) => (
        <article key={label} className="panel p-4 sm:p-6">
          <div className="flex items-center gap-2.5 text-body-medium text-text-secondary">
            <span className={cx("badge", "tone" + i)}>
              <Icon size={19} />
            </span>
            {label}
          </div>
          <div className="mt-3 flex flex-wrap items-baseline gap-2 text-title-1-semibold tabular-nums sm:text-display-4-semibold">
            {value ?? "—"}
            <span className="text-body-2-regular text-text-secondary">
              {i === 3 ? (r.start === r.end ? "of 4" : "total") : "mg/dL"}
            </span>
          </div>
        </article>
      ))}
    </div>
  );
}

export function Dashboard({
  user,
  logout,
}: {
  user: User;
  logout: () => void;
}) {
  const [view, setView] = useState<(typeof views)[number]>("Overview");
  const [date, setDate] = useState(today);
  const [period, setPeriod] = useState<Exclude<Period, "week">>("daily");
  const [page, setPage] = useState(1);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [error, setError] = useState("");
  const [version, refresh] = useState(0);
  const [data, setData] = useState<{
    key: string;
    report?: Report;
    trend?: Report;
    rows: Reading[];
    more?: boolean;
  }>();
  const key = [view, date, period, page, version].join("/");
  const current = data?.key === key ? data : undefined;
  const report = current?.report;
  const overview = view === "Overview";
  const history = view === "History";
  useEffect(() => {
    let stale = false;
    setError("");
    async function load() {
      if (history) {
        const result = await api<{ readings: Reading[]; more: boolean }>(
          "readings?page=" + page,
        );
        if (stale) return;
        if (!result.readings.length && page > 1) {
          setPage(page - 1);
          return;
        }
        setData({ key, rows: result.readings, more: result.more });
      } else {
        const get = (p: Period) =>
          api<Report>("reports?date=" + date + "&period=" + p);
        const [r, week] = await Promise.all([
          get(overview ? "daily" : period),
          overview ? get("week") : undefined,
        ]);
        if (!stale) setData({ key, report: r, trend: week, rows: r.readings });
      }
    }
    load().catch((err) => {
      if (!stale) setError(err.message);
    });
    return () => {
      stale = true;
    };
  }, [key]);
  const startNew = () =>
    setDraft({
      date: history ? today() : date,
      slot:
        slots.find(
          (s) => !report?.readings.some((r) => r.date === date && r.slot === s),
        ) ?? slots[0],
    });
  const signOut = async () => {
    try {
      await api("session", "DELETE");
      logout();
    } catch (e) {
      setError((e as Error).message);
    }
  };
  const dayLabel =
    date === today()
      ? "Today"
      : pretty(date, { month: "short", day: "numeric" });
  const initials = user.name
    .split(/\s+/)
    .slice(0, 2)
    .map((n) => n[0])
    .join("")
    .toUpperCase();
  return (
    <>
      <header className="border-b border-separator-border bg-background-primary-default">
        <div className="wrap flex flex-wrap items-center justify-between gap-4 py-4">
          <Brand />
          <nav className="order-last flex w-full justify-center gap-2 sm:order-none sm:w-auto">
            {views.map((v) => (
              <Button
                key={v}
                variant="ghost"
                aria-current={view === v ? "page" : undefined}
                className={cx(
                  "rounded-full px-3",
                  view === v
                    ? "bg-accent-50 text-accent-700"
                    : "text-text-secondary",
                )}
                onClick={() => {
                  setView(v);
                  setPage(1);
                }}
              >
                {v}
              </Button>
            ))}
          </nav>
          <div className="flex items-center gap-3">
            <Avatar initials={initials} color="pink" size="md" />
            <bdi className="hidden max-w-36 truncate text-body-medium lg:block">
              {user.name}
            </bdi>
            <Button
              aria-label="Sign out"
              title="Sign out"
              variant="ghost"
              iconOnly
              leadingIcon={RiLogoutBoxRLine}
              onClick={signOut}
            />
          </div>
        </div>
      </header>
      <main className="wrap grid gap-5 py-6 sm:gap-6 sm:py-9">
        {overview && (
          <div className="panel relative isolate overflow-hidden bg-accent-100">
            <div className="panorama absolute inset-y-0 end-0 w-2/3">
              <Landscape />
            </div>
            <div className="relative p-6 sm:p-8">
              <p className="mb-1 text-body-medium text-accent-800">
                {pretty(today(), {
                  weekday: "long",
                  month: "long",
                  day: "numeric",
                })}
              </p>
              <h1 className="mb-5 max-w-[70%] truncate text-title-1-semibold text-accent-950 sm:text-display-4-semibold">
                Hello, {user.name.split(" ")[0]}
              </h1>
              <Button
                leadingIcon={RiAddLine}
                className="cta"
                onClick={startNew}
              >
                Add reading
              </Button>
            </div>
          </div>
        )}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-title-2-semibold sm:text-title-1-semibold">
            {overview
              ? dayLabel + (date === today() ? "’s overview" : " overview")
              : history
                ? "Reading history"
                : "Glucose reports"}
          </h2>
          {history ? (
            <Button className="cta" leadingIcon={RiAddLine} onClick={startNew}>
              Add reading
            </Button>
          ) : (
            <div className="flex items-center gap-1">
              <Button
                variant="ghost"
                iconOnly
                leadingIcon={RiArrowLeftSLine}
                aria-label="Previous day"
                disabled={date === "0002-01-01"}
                onClick={() => setDate(offset(date, -1))}
              />
              <Calendar date={date} change={setDate} />
              <Button
                variant="ghost"
                iconOnly
                leadingIcon={RiArrowRightSLine}
                aria-label="Next day"
                disabled={date >= today()}
                onClick={() => setDate(offset(date, 1))}
              />
            </div>
          )}
        </div>
        {view === "Reports" && (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <SegmentedControl
              aria-label="Report period"
              selectedKeys={[period]}
              onSelectionChange={(keys) => {
                const p = Array.from(keys)[0];
                if (p) setPeriod(p as typeof period);
              }}
            >
              {Object.entries(periods).map(([id, label]) => (
                <Item key={id} id={id} className="px-2 text-body-2-medium">
                  {label}
                </Item>
              ))}
            </SegmentedControl>
            {report && (
              <p className="text-body-medium text-text-secondary">
                {pretty(report.start)}
                {report.start !== report.end ? " – " + pretty(report.end) : ""}
              </p>
            )}
          </div>
        )}
        {error && (
          <div
            role="alert"
            className="text-body-medium text-text-error-primary"
          >
            {error}{" "}
            <Button variant="secondary" onClick={() => refresh(version + 1)}>
              Retry
            </Button>
          </div>
        )}
        {!current && !error && <p role="status">Loading readings…</p>}
        {report && <Stats report={report} />}
        {overview && report && current?.trend && (
          <section className="grid gap-5 lg:grid-cols-[1.45fr_1fr]">
            <article className="panel min-w-0 p-5 sm:p-6">
              <h2 className="text-title-3-semibold">Glucose trend</h2>
              <p className="mt-1 text-body-2-regular text-text-secondary">
                Daily average in mg/dL · Last 7 days
              </p>
              <Trend report={current.trend} />
            </article>
            <article className="panel p-5 sm:p-6">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-title-3-semibold">Daily log</h2>
                <Button
                  variant="ghost"
                  size="small"
                  className="text-accent-700"
                  onClick={() => setView("History")}
                >
                  View history
                </Button>
              </div>
              {report.count === 0 && (
                <p className="text-body-2-regular text-text-secondary">
                  No readings yet. Pick a slot to get started.
                </p>
              )}
              {slots.map((slot, i) => {
                const row = report.readings.find((r) => r.slot === slot);
                const Icon = slotIcons[i];
                return (
                  <div
                    key={slot}
                    className="flex items-center gap-2 border-b border-separator-border py-4 last:border-0 sm:gap-3"
                  >
                    <span className={cx("badge", "tone" + [1, 3, 2, 0][i])}>
                      <Icon size={18} />
                    </span>
                    <p className="grow text-body-medium">{slot}</p>
                    {row && (
                      <p className="text-headline-semibold">
                        {row.value}{" "}
                        <span className="text-caption-1-regular text-text-secondary">
                          mg/dL
                        </span>
                      </p>
                    )}
                    <Button
                      variant={row ? "ghost" : "secondary"}
                      aria-label={(row ? "Edit " : "Add ") + slot}
                      size="small"
                      leadingIcon={row ? RiPencilLine : RiAddLine}
                      iconOnly
                      onClick={() => setDraft(row ?? { slot, date })}
                    />
                  </div>
                );
              })}
            </article>
          </section>
        )}
        {!overview && current && (
          <>
            {report && period !== "daily" && report.count > 0 && (
              <article className="panel p-6">
                <h2 className="text-title-3-semibold">Daily average · mg/dL</h2>
                <Trend report={report} />
              </article>
            )}
            <section className="panel overflow-hidden px-4 py-3 sm:px-6">
              {current.rows.length === 0 ? (
                <p className="py-10 text-center text-body-medium text-text-secondary">
                  No readings here yet. Add a reading or try a different date.
                </p>
              ) : (
                <table className="w-full text-start text-body-2-regular sm:text-body-regular">
                  <thead className="text-text-secondary">
                    <tr>
                      {["Date", "Time slot", "mg/dL", "Edit"].map((s) => (
                        <th
                          key={s}
                          className="py-3 text-start text-body-2-medium"
                        >
                          {s}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {current.rows.map((row) => (
                      <tr
                        key={row.id}
                        className="border-t border-separator-border"
                      >
                        <td className="pe-2 py-3">{pretty(row.date)}</td>
                        <td>{row.slot}</td>
                        <td className="text-body-semibold">{row.value}</td>
                        <td className="w-9">
                          <Button
                            variant="ghost"
                            aria-label={"Edit " + row.slot + " " + row.date}
                            iconOnly
                            leadingIcon={RiPencilLine}
                            onClick={() => setDraft(row)}
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </section>
            {history && (page > 1 || current.more) && (
              <div className="flex items-center justify-center gap-4 text-body-medium">
                <Button
                  variant="secondary"
                  disabled={page === 1}
                  onClick={() => setPage(page - 1)}
                >
                  Previous
                </Button>
                Page {page}
                <Button
                  variant="secondary"
                  disabled={!current.more}
                  onClick={() => setPage(page + 1)}
                >
                  Next
                </Button>
              </div>
            )}
          </>
        )}
      </main>
      {draft && (
        <Editor
          draft={draft}
          close={() => setDraft(null)}
          saved={(d, removed) => {
            setDraft(null);
            if (
              overview ||
              (!removed && view === "Reports" && period !== "monthly")
            )
              setDate(d);
            refresh(version + 1);
          }}
        />
      )}
    </>
  );
}
