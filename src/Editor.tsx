import { useState, type FormEvent } from "react";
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
import { slots, today, type Reading, type Slot } from "../shared/readings";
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
export type Draft = Pick<Reading, "date" | "slot"> & Partial<Reading>;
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
  const [slot, setSlot] = useState<Slot>(draft.slot);
  const [value, setValue] = useState(draft.value?.toString() ?? "");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [remove, setRemove] = useState(false);
  async function submit(e: FormEvent) {
    e.preventDefault();
    if (
      !remove &&
      (!/^\d+$/.test(value.trim()) || +value < 40 || +value > 600)
    ) {
      setError("Enter a whole number from 40 to 600 mg/dL.");
      return;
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
              Remove the {draft.slot.toLowerCase()} reading of {draft.value}{" "}
              mg/dL on {draft.date}? This cannot be undone.
            </p>
          ) : (
            <>
              <div className="flex items-center justify-between text-body-medium">
                Date <Calendar date={date} change={setDate} />
              </div>
              <div>
                <p className="mb-3 text-body-medium">Time slot</p>
                <RadioGroup
                  aria-label="Time slot"
                  value={slot}
                  onChange={(v) => setSlot(v as Slot)}
                  className="grid gap-3 sm:grid-cols-2"
                >
                  {slots.map((s) => (
                    <Radio key={s} value={s}>
                      {s}
                    </Radio>
                  ))}
                </RadioGroup>
              </div>
              <Input
                label="Blood glucose (mg/dL)"
                placeholder="40–600"
                inputMode="numeric"
                value={value}
                onChange={setValue}
                fieldClassName="h-11"
              />
            </>
          )}
          {error && (
            <p
              role="alert"
              className="text-body-medium text-text-error-primary"
            >
              {error}
            </p>
          )}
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
          disabled={busy}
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
