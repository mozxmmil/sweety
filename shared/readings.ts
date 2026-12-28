export const slots = [
  "Morning fasting",
  "After breakfast",
  "After lunch",
  "After dinner",
] as const;
export type Slot = (typeof slots)[number];
export type Reading = { id: number; date: string; slot: Slot; value: number };
export type Period = "daily" | "mtd" | "monthly" | "week";
export type Report = {
  start: string;
  end: string;
  readings: Reading[];
  count: number;
  highest: number | null;
  lowest: number | null;
  average: number | null;
};

export function today() {
  return new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Asia/Kolkata",
    dateStyle: "short",
  }).format(new Date());
}

export function offset(date: string, days: number) {
  const day = new Date(date + "T00:00:00Z");
  day.setUTCDate(day.getUTCDate() + days);
  return day.toISOString().slice(0, 10);
}

export function range(period: Period, date: string) {
  const first = date.slice(0, 8) + "01";
  if (period === "monthly") {
    const end = offset(first, -1);
    return { start: end.slice(0, 8) + "01", end };
  }
  const start =
    period === "mtd" ? first : period === "week" ? offset(date, -6) : date;
  return { start, end: date };
}
