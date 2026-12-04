"use client";

import { CircleAlert, FileText, Plus, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { addMedicine } from "@/app/(app)/recovery/medicine-actions";
import { PawLoader } from "@/components/design/paw-loader";
import { useLambing } from "@/components/lambing/look-context";
import { FlowQuestion, FlowShell } from "@/components/shell/flow-shell";
import { Button } from "@/components/ui/button";
import {
  FIELD,
  FIELD_LABEL,
  LAMBING_FIELD,
  LAMBING_TEXTAREA,
  TEXTAREA,
} from "@/components/ui/field";
import { cn } from "@/lib/utils";

const FORM = "add-medicine";

/**
 * Adds a medicine to the plan exactly as it's written on the vet's
 * prescription, in the flow shell: its name, the instructions, when to
 * give it (Manila time) and for how long. Pawgaling never suggests a
 * medicine or a dose.
 */
export function MedicineForm({
  petId,
  planId,
  today,
  description,
  closeHref,
}: {
  /** The pet, named in the header. */
  petId: string;
  planId: string;
  /** Manila's date, "YYYY-MM-DD", the default first day. */
  today: string;
  /** The line under the title: whose recovery this is for. */
  description: string;
  /** Back to the recovery plan. */
  closeHref: string;
}) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [instructions, setInstructions] = useState("");
  const [times, setTimes] = useState(["08:00"]);
  const [startOn, setStartOn] = useState(today);
  const [endOn, setEndOn] = useState("");
  const [saving, setSaving] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const lambing = useLambing() !== null;
  const field = lambing ? LAMBING_FIELD : FIELD;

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
    <FlowShell
      petId={petId}
      closeHref={closeHref}
      closeLabel="Close"
      confirmClose={
        name.trim() || instructions.trim()
          ? {
              title: "Leave without saving?",
              description: "The medicine you started typing won't be added.",
            }
          : undefined
      }
      footer={
        <Button
          type="submit"
          form={FORM}
          size="lg"
          disabled={saving || !name.trim() || !instructions.trim()}
        >
          {saving ? (
            <PawLoader label="Saving…" tone="white" />
          ) : (
            "Add the medicine"
          )}
        </Button>
      }
    >
      <FlowQuestion
        stepKey="medicine"
        title="Add a medicine"
        // The new look names the pet in the header; one plan runs at a time.
        description={lambing ? undefined : description}
      >
        <form
          id={FORM}
          className="flex flex-col gap-6"
          onSubmit={(event) => {
            event.preventDefault();
            void submit();
          }}
        >
          {lambing ? (
            <p className="-mt-2 flex gap-3.5 rounded-[18px] bg-paper p-3.5 text-[15px] leading-normal font-semibold text-ink-soft">
              <span
                aria-hidden
                className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-ube-tint text-ube"
              >
                <FileText className="size-[18px]" strokeWidth={2.2} />
              </span>
              <span>
                Copy these from your vet&apos;s prescription, word for word.
                Pawgaling only reminds you; it never suggests a medicine or a
                dose.
              </span>
            </p>
          ) : (
            <p className="rounded-2xl bg-sky-tint px-4 py-3 text-[16px] font-semibold text-sky-ink">
              Copy these from your vet&apos;s prescription, word for word.
              Pawgaling only reminds you; it never suggests a medicine or a
              dose.
            </p>
          )}
          <label className="block">
            <span className={FIELD_LABEL}>Medicine name</span>
            <input
              value={name}
              onChange={(event) => setName(event.target.value)}
              required
              maxLength={80}
              className={field}
            />
          </label>
          <label className="block">
            <span className={FIELD_LABEL}>Instructions, as written</span>
            <textarea
              value={instructions}
              onChange={(event) => setInstructions(event.target.value)}
              required
              maxLength={300}
              rows={3}
              className={lambing ? LAMBING_TEXTAREA : TEXTAREA}
            />
          </label>
          <fieldset className="flex flex-col gap-3">
            <legend className={FIELD_LABEL}>
              When to give it (Manila time)
            </legend>
            {lambing ? (
              // The new look: the times side by side, each with its own
              // remove button once there's more than one.
              <div className="flex flex-wrap gap-x-2 gap-y-3">
                {times.map((time, index) => (
                  <div key={index} className="flex items-center gap-0.5">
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
                      className={cn(LAMBING_FIELD, "w-[136px] pr-2.5")}
                    />
                    {times.length > 1 && (
                      <button
                        type="button"
                        aria-label={`Remove dose time ${index + 1}`}
                        onClick={() =>
                          setTimes(times.filter((_, at) => at !== index))
                        }
                        className="flex size-7 items-center justify-center rounded-full text-muted outline-hidden hover:bg-paper hover:text-ink focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ube focus-visible:outline-solid"
                      >
                        <X
                          aria-hidden
                          className="size-[18px]"
                          strokeWidth={2.4}
                        />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              times.map((time, index) => (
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
                    className={cn(FIELD, "w-44")}
                  />
                  {times.length > 1 && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() =>
                        setTimes(times.filter((_, at) => at !== index))
                      }
                    >
                      <X aria-hidden /> Remove
                    </Button>
                  )}
                </div>
              ))
            )}
            {times.length < 6 && (
              <Button
                type="button"
                variant="secondary"
                size={lambing ? "default" : "sm"}
                className="self-start"
                onClick={() => setTimes([...times, "20:00"])}
              >
                <Plus aria-hidden />{" "}
                {lambing ? "Add a time" : "Add another time"}
              </Button>
            )}
          </fieldset>
          <div
            className={
              lambing ? "grid grid-cols-2 gap-3" : "grid gap-4 sm:grid-cols-2"
            }
          >
            <label className="block">
              <span className={FIELD_LABEL}>First day</span>
              <input
                type="date"
                value={startOn}
                required
                onChange={(event) => setStartOn(event.target.value)}
                className={field}
              />
            </label>
            <label className="block">
              <span className={FIELD_LABEL}>
                {/* Half a phone's width: the note above says to copy it. */}
                {lambing
                  ? "Last day (optional)"
                  : "Last day (if the vet gave one)"}
              </span>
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
            <p role="alert" className="flex gap-2 type-body">
              <CircleAlert aria-hidden className="mt-0.5 size-5 shrink-0" />
              {problem}
            </p>
          )}
        </form>
      </FlowQuestion>
    </FlowShell>
  );
}
