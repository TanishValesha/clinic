import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { type AppointmentDetails, saveRemark } from "@/lib/appointments";
import { REMARK_LENGTH } from "@/lib/validations/appointment.schema";

const REMARK_ID = "visit-remark";

/** How a completed visit went. Can be changed at any time. */
export function VisitRemark({
  appointment: { id, completionRemark },
  onSaved,
}: {
  appointment: AppointmentDetails;
  onSaved: (remark: string | null) => void;
}) {
  // Null while it isn't being edited
  const [draft, setDraft] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);
  const field = useRef<HTMLTextAreaElement>(null);
  const isEditing = draft !== null;

  useEffect(() => {
    if (!isEditing || !field.current) return;

    const end = field.current.value.length;
    field.current.focus();
    field.current.setSelectionRange(end, end);
  }, [isEditing]);

  function stop() {
    setDraft(null);
    setFailed(false);
  }

  async function save(event: React.FormEvent) {
    event.preventDefault();
    if (saving) return;

    const remark = draft?.trim() || null;
    if (remark === completionRemark) {
      stop();
      return;
    }

    setSaving(true);
    setFailed(false);
    try {
      await saveRemark(id, remark);
      onSaved(remark);
      stop();
      toast(remark ? "Remark saved" : "Remark removed");
    } catch {
      setFailed(true);
    } finally {
      setSaving(false);
    }
  }

  return (
    <section
      aria-label="Remark"
      className="flex flex-col gap-2.5 rounded-[12px] bg-accent p-4"
    >
      <div className="flex min-h-10 items-center justify-between gap-3 max-md:min-h-11">
        <h2 className="text-[17px] leading-6 font-medium">
          {isEditing ? <label htmlFor={REMARK_ID}>Remark</label> : "Remark"}
        </h2>
        {!isEditing && (
          <Button
            variant="outline"
            aria-label={completionRemark ? "Edit remark" : undefined}
            className="max-md:h-11"
            onClick={() => setDraft(completionRemark ?? "")}
          >
            {completionRemark ? "Edit" : "Add remark"}
          </Button>
        )}
      </div>

      {isEditing ? (
        <form onSubmit={save} className="flex flex-col gap-2.5">
          <Textarea
            ref={field}
            id={REMARK_ID}
            className="h-28 max-md:scroll-mb-[154px]"
            maxLength={REMARK_LENGTH}
            placeholder="How the visit went"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
          />
          {failed && (
            <p role="alert" className="text-sm text-destructive">
              The remark wasn’t saved. Please try again.
            </p>
          )}
          <div className="flex justify-end gap-2.5 max-md:*:h-11">
            <Button variant="outline" disabled={saving} onClick={stop}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Saving…" : "Save remark"}
            </Button>
          </div>
        </form>
      ) : completionRemark ? (
        <p className="wrap-anywhere whitespace-pre-line">{completionRemark}</p>
      ) : (
        <p className="text-muted-foreground">No remark for this visit</p>
      )}
    </section>
  );
}
