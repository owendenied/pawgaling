"use client";

import { CircleAlert, Plus, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { addMedicine } from "@/app/(app)/recovery/medicine-actions";
import { Button } from "@/components/ui/button";

const field =
  "rounded-2xl border-2 border-input bg-card p-3 font-normal outline-hidden focus-visible:outline-3 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ube";

/**
 * Adds a medicine to the plan exactly as it's written on the vet's
 * prescription: its name, the instructions, when to give it (Manila
 * time) and for how long. Pawgaling never suggests a medicine or a dose.
 */
export function MedicineForm({
  planId,
  today,
}: {
  planId: string;
  /** Manila's date, "YYYY-MM-DD", the default first day. */
  today: string;
}) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [instructions, setInstructions] = useState("");
  const [times, setTimes] = useState(["08:00"]);
  const [startOn, setStartOn] = useState(today);
  const [endOn, setEndOn] = useState("");
  const [saving, setSaving] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  async function submit() {
    setSaving(true);
    setProblem(null);
    const result = await addMedicine({
      planId,
      name: name.trim(),
      instructions: instructions.trim(),
      doseTimes: times,
      startOn,
      endOn: endOn || null,
    }).catch(() => ({
      error:
        "We couldn't save the medicine. Check your connection and try again.",
    }));
    if ("error" in result) {
      setProblem(result.error);
      setSaving(false);
      return;
    }
    router.push(`/recovery?pet=${result.petId}`);
  }

  return (
    <form
      className="flex flex-col gap-6"
      onSubmit={(event) => {
        event.preventDefault();
        void submit();
      }}
    >
      <p className="rounded-2xl border-2 border-border bg-card p-4">
        Copy these from your vet&apos;s prescription, word for word. Pawgaling
        only reminds you; it never suggests a medicine or a dose.
      </p>
      <label className="flex flex-col gap-2 font-extrabold">
        Medicine name
        <input
          value={name}
          onChange={(event) => setName(event.target.value)}
          required
          maxLength={80}
          className={field}
        />
      </label>
      <label className="flex flex-col gap-2 font-extrabold">
        Instructions, as written
        <textarea
          value={instructions}
          onChange={(event) => setInstructions(event.target.value)}
          required
          maxLength={300}
          rows={3}
          className={field}
        />
      </label>
      <fieldset className="flex flex-col gap-3">
        <legend className="mb-2 font-extrabold">
          When to give it (Manila time)
        </legend>
        {times.map((time, index) => (
          <div key={index} className="flex items-center gap-3">
            <input
              type="time"
              value={time}
              required
              aria-label={`Dose time ${index + 1}`}
              onChange={(event) =>
                setTimes(
                  times.map((item, at) =>
                    at === index ? event.target.value : item,
                  ),
                )
              }
              className={field}
            />
            {times.length > 1 && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setTimes(times.filter((_, at) => at !== index))}
              >
                <X aria-hidden /> Remove
              </Button>
            )}
          </div>
        ))}
        {times.length < 6 && (
          <Button
            type="button"
            variant="secondary"
            size="sm"
            className="self-start"
            onClick={() => setTimes([...times, "20:00"])}
          >
            <Plus aria-hidden /> Add another time
          </Button>
        )}
      </fieldset>
      <div className="flex flex-wrap gap-4">
        <label className="flex flex-col gap-2 font-extrabold">
          First day
          <input
            type="date"
            value={startOn}
            required
            onChange={(event) => setStartOn(event.target.value)}
            className={field}
          />
        </label>
        <label className="flex flex-col gap-2 font-extrabold">
          Last day (if the vet gave one)
          <input
            type="date"
            value={endOn}
            min={startOn}
            onChange={(event) => setEndOn(event.target.value)}
            className={field}
          />
        </label>
      </div>
      {problem && (
        <p role="alert" className="flex gap-2">
          <CircleAlert aria-hidden className="mt-0.5 size-5 shrink-0" />
          {problem}
        </p>
      )}
      <Button
        type="submit"
        size="lg"
        disabled={saving || !name.trim() || !instructions.trim()}
      >
        {saving ? "Saving…" : "Add the medicine"}
      </Button>
    </form>
  );
}
