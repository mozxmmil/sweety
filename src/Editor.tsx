import { useState, useEffect, type FormEvent } from "react";
import { parseDate } from "@internationalized/date";
import { RiDeleteBinLine } from "@remixicon/react";
import {
  Modal,
  ModalHeader,
  ModalBody,
  ModalFooter,
} from "@/components/base/modal/modal";
import { Input } from "@/components/base/input/input";
import { Button } from "@/components/base/buttons/button";
import { DatePicker } from "@/components/base/date-picker/date-picker";
import { Radio, RadioGroup } from "@/components/base/radio/radio";
import {
  slots,
  today,
  type Reading,
  type Slot,
  type Report,
} from "../shared/readings";
import { api } from "./api";

export function Calendar({
  date,
  change,
}: {
  date: string;
  change: (date: string) => void;
}) {
  return (
    <DatePicker
      value={parseDate(date)}
      minValue={parseDate("0002-01-01")}
      maxValue={parseDate(today())}
      onChange={(d) => {
        if (d) change(d.toString());
      }}
    />
  );
}
export type Draft = Pick<Reading, "date"> & Partial<Reading>;

function validate(value: string) {
  if (!value.trim()) return "Enter a glucose reading.";
  if (!/^-?\d+$/.test(value.trim()))
    return "Use a whole number without decimals.";
  if (+value < 40) return "Enter at least 40 mg/dL.";
  if (+value > 600) return "Enter no more than 600 mg/dL.";
  return "";
}

export function Editor({
  draft,
  close,
  saved,
}: {
  draft: Draft;
  close: () => void;
  saved: (date: string, removed: boolean) => void;
}) {
  const [date, setDate] = useState(draft.date);
  const [chosen, choose] = useState<Slot | undefined>(draft.slot);
  const [day, setDay] = useState<Report>();
  const [loadError, setLoadError] = useState(false);
  const [retry, reload] = useState(0);
  const [value, setValue] = useState(draft.value?.toString() ?? "");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [remove, setRemove] = useState(false);
  useEffect(() => {
    let stale = false;
    setLoadError(false);
    api<Report>("reports?period=daily&date=" + date)
      .then((data) => {
        if (!stale) setDay(data);
      })
      .catch(() => {
        if (!stale) setLoadError(true);
      });
    return () => {
      stale = true;
    };
  }, [date, retry]);
  const ready = day?.start === date;
  const occupied =
    day?.readings.filter((r) => r.id !== draft.id).map((r) => r.slot) ?? [];
  const full = ready && occupied.length === 4;
  const slot = chosen ?? slots.find((s) => !occupied.includes(s));
  const conflict = ready && slot && occupied.includes(slot);
  const warning = full
    ? "All four slots are filled. Edit an existing reading or choose another date."
    : conflict
      ? slot +
        " already has a reading. Choose a free slot or edit the existing reading."
      : "";
  const message = error || warning;
  async function submit(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    if (!remove) {
      if (!ready || warning || !slot) return;
      const issue = validate(value);
      if (issue) {
        setError(issue);
        return;
      }
    }
    setBusy(true);
    setError("");
    try {
      const path = draft.id ? "readings/" + draft.id : "readings";
      await api(
        path,
        remove ? "DELETE" : draft.id ? "PUT" : "POST",
        remove ? undefined : { date, slot, value: +value },
      );
      saved(remove ? draft.date : date, remove);
    } catch (err) {
      setError((err as Error).message);
      reload((n) => n + 1);
      setBusy(false);
    }
  }
  return (
    <Modal
      size="sm"
      isOpen
      onOpenChange={(v) => {
        if (!v && !busy) close();
      }}
      aria-label="Glucose reading"
    >
      <ModalHeader
        title={
          remove ? "Delete reading?" : draft.id ? "Edit reading" : "Add reading"
        }
        showCloseButton={!busy}
      />
      <ModalBody>
        <form id="reading" className="grid gap-5" onSubmit={submit}>
          {remove ? (
            <p className="text-body-regular">
              Remove the {draft.slot?.toLowerCase()} reading of {draft.value}{" "}
              mg/dL on {draft.date}? This cannot be undone.
            </p>
          ) : (
            <>
              <div className="flex items-center justify-between text-body-medium">
                Date{" "}
                <Calendar
                  date={date}
                  change={(d) => {
                    setError("");
                    setDate(d);
                  }}
                />
              </div>
              <div>
                <p className="mb-3 text-body-medium">Time slot</p>
                <RadioGroup
                  aria-label="Time slot"
                  value={slot ?? ""}
                  onChange={(v) => {
                    choose(v as Slot);
                    setError("");
                  }}
                  className="grid gap-3 sm:grid-cols-2"
                >
                  {slots.map((s) => (
                    <Radio key={s} value={s}>
                      {s}
                      {ready && occupied.includes(s) && (
                        <span className="ms-1 text-caption-1-medium text-text-secondary">
                          · Logged
                        </span>
                      )}
                    </Radio>
                  ))}
                </RadioGroup>
              </div>
              <Input
                label="Blood glucose (mg/dL)"
                placeholder="40–600"
                inputMode="numeric"
                value={value}
                onChange={(v) => {
                  setError("");
                  setValue(v);
                }}
                fieldClassName="entry"
              />
            </>
          )}
          {!remove && loadError ? (
            <p role="alert">
              Could not check the slots.{" "}
              <Button variant="secondary" onClick={() => reload((n) => n + 1)}>
                Retry
              </Button>
            </p>
          ) : message && !remove ? (
            <p
              role="alert"
              className="text-body-medium text-text-error-primary"
            >
              {message}
            </p>
          ) : error ? (
            <p role="alert">{error}</p>
          ) : null}
        </form>
      </ModalBody>
      <ModalFooter>
        {draft.id && !remove && (
          <Button
            variant="ghost"
            leadingIcon={RiDeleteBinLine}
            iconOnly
            aria-label="Delete reading"
            className="me-auto text-text-error-primary"
            disabled={busy}
            onClick={() => {
              setError("");
              setRemove(true);
            }}
          />
        )}
        <Button
          variant="secondary"
          disabled={busy}
          onClick={() => {
            if (remove) {
              setError("");
              setRemove(false);
            } else close();
          }}
        >
          Cancel
        </Button>
        <Button
          type="submit"
          form="reading"
          disabled={busy || (!remove && (!ready || !!warning || loadError))}
          variant={remove ? "danger" : "primary"}
          className={remove ? "" : "cta"}
        >
          {busy
            ? "Saving…"
            : remove
              ? "Delete"
              : draft.id
                ? "Save changes"
                : "Save reading"}
        </Button>
      </ModalFooter>
    </Modal>
  );
}
