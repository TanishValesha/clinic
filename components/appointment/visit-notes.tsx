import { useEffect, useEffectEvent, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { type AppointmentDetails, saveDetails } from "@/lib/appointments";
import { isOpen } from "@/lib/visit-status";

/** How long typing has to stop before the notes are saved. */
const SAVE_DELAY = 1000;

/** Notes save by themselves, after a pause and when leaving the field. */
export function VisitNotes({
  appointment: { id, status, additionalNotes },
  onSaved,
}: {
  appointment: AppointmentDetails;
  onSaved: (notes: string) => void;
}) {
  // Null while there is nothing to save
  const [draft, setDraft] = useState<string | null>(null);
  const [progress, setProgress] = useState<
    "saving" | "saved" | "failed" | null
  >(null);
  const latest = useRef<string | null>(null);
  const saving = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  async function save() {
    clearTimeout(timer.current);
    if (saving.current) return;
    saving.current = true;

    // Again if something was typed while saving
    while (latest.current !== null) {
      const text = latest.current;
      setProgress("saving");

      try {
        await saveDetails(id, { additionalNotes: text.trim() || null });
      } catch {
        setProgress("failed");
        break;
      }

      onSaved(text);
      if (latest.current === text) {
        latest.current = null;
        setDraft(null);
        setProgress("saved");
      }
    }
    saving.current = false;
  }

  function type(text: string) {
    latest.current = text;
    setDraft(text);
    setProgress(null);
    clearTimeout(timer.current);
    timer.current = setTimeout(save, SAVE_DELAY);
  }

  function saveDraft() {
    if (latest.current !== null) void save();
  }

  const saveNow = useEffectEvent(saveDraft);

  useEffect(() => {
    window.addEventListener("pagehide", saveNow);

    return () => {
      window.removeEventListener("pagehide", saveNow);
      saveNow();
    };
  }, []);

  const notes = draft ?? additionalNotes ?? "";
  const canEdit = isOpen(status) || draft !== null;

  return (
    <section
      aria-label="Appointment notes"
      className="flex flex-col gap-2.5"
    >
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-[17px] leading-6 font-medium">
          {canEdit ? (
            <label htmlFor="visit-notes">Appointment notes</label>
          ) : (
            "Appointment notes"
          )}
        </h2>
        <span role="status" className="text-sm leading-5 text-muted-foreground">
          {progress === "saving" && "Saving…"}
          {progress === "saved" && "Saved"}
        </span>
      </div>

      {canEdit ? (
        <Textarea
          id="visit-notes"
          className="h-24"
          placeholder="Anything to remember for this visit"
          value={notes}
          onChange={(event) => type(event.target.value)}
          onBlur={saveDraft}
        />
      ) : notes ? (
        <p className="wrap-anywhere whitespace-pre-line">{notes}</p>
      ) : (
        <p className="text-muted-foreground">No notes for this visit</p>
      )}

      {progress === "failed" && (
        <div role="alert" className="flex flex-wrap items-center gap-3">
          <p className="text-sm text-destructive">The notes weren’t saved</p>
          <Button variant="outline" className="max-md:h-11" onClick={save}>
            Try again
          </Button>
        </div>
      )}
    </section>
  );
}
