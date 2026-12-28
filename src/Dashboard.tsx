import { useEffect, useState } from "react";
import {
  RiAddLine,
  RiPencilLine,
  RiHome5Line,
  RiHistoryLine,
  RiArrowRightLine,
  RiLogoutBoxRLine,
  RiFileList3Line,
  RiSunFoggyLine,
  RiCupLine,
  RiSunLine,
  RiMoonLine,
  RiArrowLeftSLine,
  RiArrowRightSLine,
} from "@remixicon/react";
import { Button } from "@/components/base/buttons/button";
import { Skeleton } from "@/components/base/skeleton/skeleton";
import { Avatar } from "@/components/base/avatar/avatar";
import {
  SegmentedControl,
  SegmentedControlItem as Item,
} from "@/components/base/segmented-control/segmented-control";
import { cx } from "@/utils/cx";
import {
  today,
  offset,
  range,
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
function Stats({
  report: r,
  compact = false,
}: {
  report?: Report;
  compact?: boolean;
}) {
  const items = [
    ["Average", r?.average?.toFixed(1)],
    ["Highest", r?.highest],
    ["Lowest", r?.lowest],
    ...(compact ? [] : [["Readings", r?.count]]),
  ];
  return (
    <dl
      className={cx(
        "panel grid py-5 text-center tabular-nums",
        compact ? "grid-cols-3" : "grid-cols-2 gap-y-6 sm:grid-cols-4",
      )}
    >
      {items.map(([label, value], i) => (
        <div
          key={label}
          className={cx(
            "border-separator-border",
            i !== 0 && "border-s",
            !compact && i === 2 && "max-sm:border-s-0",
          )}
        >
          <dt className="text-body-2-medium text-text-secondary">{label}</dt>
          <dd className="mt-1 flex flex-wrap items-baseline justify-center gap-x-1 text-title-1-semibold sm:text-display-4-semibold">
            {!r ? (
              <span className="grid h-[1lh] place-items-center" aria-hidden>
                <Skeleton
                  shape="text"
                  className={cx("h-5 sm:h-6", i === 0 ? "w-16" : "w-12")}
                />
              </span>
            ) : (
              <span className="metric">{value ?? "—"}</span>
            )}
            {r && i !== 3 && (
              <span
                className={cx(
                  "text-caption-1-regular text-text-secondary",
                  compact && "max-sm:sr-only",
                )}
              >
                mg/dL
              </span>
            )}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function DailyLog({
  report,
  edit,
}: {
  report?: Report;
  edit: (draft: Draft) => void;
}) {
  const full = report?.count === slots.length;
  const first =
    report &&
    slots.find((slot) => !report.readings.some((row) => row.slot === slot));
  return (
    <section className="grid gap-4 sm:gap-5">
      <article className="panel px-4 pt-5 pb-2 sm:px-7 sm:pt-7 sm:pb-3">
        <div className="flex items-center justify-between">
          <h2 className="text-title-2-semibold">Daily log</h2>
          <span className="text-body-2-medium text-accent-700">
            {report ? (
              `${report.count} of 4 readings`
            ) : (
              <Skeleton shape="text" className="h-3 w-24" />
            )}
          </span>
        </div>
        <div className="mt-4 mb-2 flex gap-2" aria-hidden>
          {slots.map((slot, i) => (
            <div
              key={slot}
              className={cx(
                "h-1.5 flex-1 rounded-full",
                report && i < report.count ? "bg-accent-600" : "bg-accent-100",
              )}
            />
          ))}
        </div>
        {full && (
          <p
            role="status"
            className="mt-4 text-body-2-regular text-text-secondary"
          >
            All four slots are filled. Select a reading to edit it.
          </p>
        )}
        {report?.count === 0 && (
          <p className="mt-4 text-body-2-regular text-text-secondary">
            No readings yet. Choose a time below to get started.
          </p>
        )}
        {slots.map((slot, i) => {
          const row = report?.readings.find((r) => r.slot === slot);
          const Icon = slotIcons[i];
          return (
            <div
              key={slot}
              className="slot-row flex items-center gap-2 border-b border-separator-border py-3.5 last:border-0 sm:gap-3 sm:py-4"
            >
              <span className="badge">
                <Icon size={20} />
              </span>
              <p className="grow text-body-medium sm:text-headline-medium">
                {slot}
              </p>
              {!report ? (
                <span className="flex h-10 items-center gap-4" aria-hidden>
                  <Skeleton shape="text" className="h-4 w-14 sm:w-20" />
                  <Skeleton className="size-5 rounded-md" />
                </span>
              ) : row ? (
                <>
                  <p className="text-title-3-semibold tabular-nums sm:text-title-2-semibold">
                    {row.value}{" "}
                    <span className="text-caption-1-regular text-text-secondary sm:text-body-2-regular">
                      mg/dL
                    </span>
                  </p>
                  <Button
                    variant="ghost"
                    className="subtle text-text-secondary"
                    aria-label={"Edit " + slot}
                    leadingIcon={RiPencilLine}
                    iconOnly
                    onClick={() => edit(row)}
                  />
                </>
              ) : (
                <Button
                  className="record"
                  variant={slot === first ? "primary" : "secondary"}
                  aria-label={"Add " + slot}
                  leadingIcon={RiAddLine}
                  onClick={() => edit({ date: report.start, slot })}
                >
                  <span>
                    Add<span className="max-[375px]:hidden"> reading</span>
                  </span>
                </Button>
              )}
            </div>
          );
        })}
      </article>
      <Stats report={report} compact />
    </section>
  );
}
function TrendPlaceholder() {
  return (
    <div aria-hidden>
      <div className="flex h-10 items-center justify-between">
        <Skeleton shape="text" className="h-6 w-24" />
        <Skeleton shape="text" className="h-3 w-20" />
      </div>
      <div className="relative mt-8 mb-10 flex h-44 flex-col justify-between sm:h-48">
        {[0, 1, 2, 3, 4].map((i) => (
          <div key={i} className="flex h-0 items-center gap-3">
            <Skeleton shape="text" className="h-2 w-6" />
            <span className="grow border-t border-dashed border-separator-border" />
          </div>
        ))}
        <Skeleton className="absolute inset-y-0 start-9 end-0 bg-accent-50/60" />
        <div className="absolute -bottom-6 start-9 end-0 flex justify-between">
          {Array.from({ length: 7 }, (_, i) => (
            <Skeleton key={i} shape="text" className="h-2.5 w-5" />
          ))}
        </div>
      </div>
    </div>
  );
}

function TablePlaceholder({ rows }: { rows: number }) {
  return (
    <tbody aria-hidden>
      {Array.from({ length: rows }, (_, i) => (
        <tr key={i} className="border-t border-separator-border">
          <td className="pe-2 py-3 sm:py-4">
            <span className="grid h-[1lh] items-center">
              <Skeleton shape="text" className="h-3.5 w-4/5 max-w-24" />
            </span>
          </td>
          <td>
            <Skeleton
              shape="text"
              className={cx(
                "h-3.5 w-4/5",
                i % 3 === 0
                  ? "max-w-28"
                  : i % 3 === 1
                    ? "max-w-20"
                    : "max-w-24",
              )}
            />
          </td>
          <td>
            <Skeleton shape="text" className="h-3.5 w-8" />
          </td>
          <td className="w-9">
            <Skeleton className="mx-auto size-4 rounded-md" />
          </td>
        </tr>
      ))}
    </tbody>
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
  const pending = !current && !error;
  const selectedRange = range(period, date);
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
  const signOut = async () => {
    try {
      await api("session", "DELETE");
      logout();
    } catch (e) {
      setError((e as Error).message);
    }
  };
  const initials = user.name
    .split(/\s+/)
    .slice(0, 2)
    .map((n) => n[0])
    .join("")
    .toUpperCase();
  return (
    <>
      <header className="border-b border-separator-border bg-background-primary-default">
        <div className="wrap flex flex-wrap items-center justify-between gap-3 py-3 sm:py-4">
          <Brand />
          <nav
            aria-label="Main"
            className="order-last flex w-full justify-between gap-1 sm:order-none sm:w-auto"
          >
            {views.map((v, i) => (
              <Button
                key={v}
                variant="ghost"
                leadingIcon={[RiHome5Line, RiHistoryLine, RiFileList3Line][i]}
                aria-current={view === v ? "page" : undefined}
                className={cx(
                  "subtle rounded-full",
                  view === v ? "text-accent-700" : "text-text-secondary",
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
            <Avatar initials={initials} className="profile" size="md" />
            <bdi className="hidden max-w-36 truncate text-body-medium lg:block">
              {user.name}
            </bdi>
            <Button
              aria-label="Sign out"
              title="Sign out"
              variant="ghost"
              className="subtle text-text-secondary"
              iconOnly
              leadingIcon={RiLogoutBoxRLine}
              onClick={signOut}
            />
          </div>
        </div>
      </header>
      <span role="status" className="sr-only">
        {pending ? "Loading " + view.toLowerCase() + "…" : ""}
      </span>
      <main
        aria-busy={pending}
        className="wrap grid gap-4 pt-5 pb-10 sm:gap-6 sm:pt-10"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-title-1-semibold sm:text-display-4-semibold">
            {overview
              ? date === today()
                ? "Today"
                : "Daily logbook"
              : history
                ? "Reading history"
                : "Glucose reports"}
          </h1>
          {history ? (
            <Button
              className="cta"
              leadingIcon={RiAddLine}
              onClick={() => setDraft({ date: today() })}
            >
              Add reading
            </Button>
          ) : (
            <div className="date-controls flex items-center gap-1">
              {date !== today() && (
                <Button
                  className="subtle hidden sm:flex"
                  variant="ghost"
                  onClick={() => setDate(today())}
                >
                  Today
                </Button>
              )}
              <Button
                variant="ghost"
                className="subtle"
                iconOnly
                leadingIcon={RiArrowLeftSLine}
                aria-label="Previous day"
                disabled={date === "0002-01-01"}
                onClick={() => setDate(offset(date, -1))}
              />
              <Calendar date={date} change={setDate} />
              <Button
                variant="ghost"
                className="subtle"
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
                <Item
                  key={id}
                  id={id}
                  className="px-2 text-body-2-medium max-[370px]:px-1"
                >
                  {label}
                </Item>
              ))}
            </SegmentedControl>
            <p className="text-body-medium text-text-secondary">
              {pretty(selectedRange.start)}
              {selectedRange.start !== selectedRange.end
                ? " – " + pretty(selectedRange.end)
                : ""}
            </p>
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
        {(current || pending) && (
          <div className="dashboard-content grid min-w-0 gap-4 sm:gap-6">
            {view === "Reports" && <Stats report={report} />}
            {overview && (
              <div className="grid items-start gap-5 lg:grid-cols-[1.05fr_1fr] lg:gap-6">
                <DailyLog report={report} edit={setDraft} />
                <article className="panel flex min-w-0 flex-col overflow-hidden lg:h-full">
                  <div className="relative isolate overflow-hidden bg-accent-50 px-5 py-6 sm:px-7">
                    <div className="panorama absolute inset-y-0 end-0 w-1/2">
                      <Landscape />
                    </div>
                    <h2 className="relative text-title-2-semibold">
                      Glucose trend
                    </h2>
                    <p className="relative mt-1 text-body-2-regular text-text-secondary">
                      Daily average · Last 7 days
                    </p>
                  </div>
                  <div className="flex grow flex-col justify-center p-5 sm:px-7">
                    {current?.trend ? (
                      <Trend key={key} report={current.trend} />
                    ) : (
                      <TrendPlaceholder />
                    )}
                  </div>
                  <div className="flex items-center justify-between border-t border-separator-border px-4 py-3 sm:px-6">
                    <span className="text-body-2-medium text-text-secondary">
                      {current?.trend ? (
                        `${current.trend.count} readings`
                      ) : (
                        <Skeleton shape="text" className="h-3 w-20" />
                      )}
                    </span>
                    <Button
                      className="subtle"
                      variant="ghost"
                      trailingIcon={RiArrowRightLine}
                      onClick={() => {
                        setPeriod("daily");
                        setView("Reports");
                      }}
                    >
                      View reports
                    </Button>
                  </div>
                </article>
              </div>
            )}
            {!overview && (
              <>
                {!history &&
                  period !== "daily" &&
                  (pending || !!report?.count) && (
                    <article className="panel p-6">
                      <h2 className="text-title-3-semibold">
                        Daily average · mg/dL
                      </h2>
                      {report ? (
                        <Trend key={key} report={report} />
                      ) : (
                        <TrendPlaceholder />
                      )}
                    </article>
                  )}
                <section className="panel overflow-hidden px-4 py-3 sm:px-6">
                  {current?.rows.length === 0 ? (
                    <p className="py-10 text-center text-body-medium text-text-secondary">
                      No readings here yet. Add a reading or try a different
                      date.
                    </p>
                  ) : (
                    <table className="readings-table w-full table-fixed text-start text-body-2-regular sm:text-body-regular tabular-nums">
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
                      {!current ? (
                        <TablePlaceholder
                          rows={!history && period === "daily" ? 4 : 12}
                        />
                      ) : (
                        <tbody>
                          {current.rows.map((row) => (
                            <tr
                              key={row.id}
                              className="border-t border-separator-border"
                            >
                              <td className="pe-2 py-3 sm:py-4">
                                {pretty(row.date)}
                              </td>
                              <td>{row.slot}</td>
                              <td className="text-body-semibold">
                                {row.value}
                              </td>
                              <td className="w-9">
                                <Button
                                  variant="ghost"
                                  className="subtle"
                                  aria-label={
                                    "Edit " + row.slot + " " + row.date
                                  }
                                  iconOnly
                                  leadingIcon={RiPencilLine}
                                  onClick={() => setDraft(row)}
                                />
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      )}
                    </table>
                  )}
                </section>
                {history && current && (page > 1 || current.more) && (
                  <div className="flex items-center justify-center gap-4 text-body-medium">
                    <Button
                      variant="secondary"
                      disabled={page === 1}
                      onClick={() => setPage(page - 1)}
                    >
                      Previous
                    </Button>
                    <span aria-live="polite">Page {page}</span>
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
          </div>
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
