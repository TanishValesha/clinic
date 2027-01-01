import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { cn } from "@/lib/utils";

/** A titled part of a form, with the title on the left on desktop. */
export function FormSection({
  title,
  className,
  children,
}: {
  title: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <section
      aria-label={title}
      className={cn(
        "grid gap-x-7 gap-y-3.5 border-b py-4 last:border-b-0 md:grid-cols-[170px_minmax(0,1fr)]",
        className
      )}
    >
      <h3 className="text-base leading-[22px] font-medium">{title}</h3>
      <div className="flex min-w-0 flex-col gap-4">{children}</div>
    </section>
  );
}

export function FormField({
  id,
  label,
  required,
  error,
  children,
}: {
  id: string;
  label: string;
  required?: boolean;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <Field className="min-w-0 gap-1.5">
      <FieldLabel
        id={`${id}-label`}
        htmlFor={id}
        className="gap-1 leading-5 font-normal text-body-soft"
      >
        {label}
        {required && (
          <span aria-hidden="true" className="text-destructive">
            *
          </span>
        )}
      </FieldLabel>
      {children}
      <FieldError id={`${id}-error`} className="text-[13px] leading-[18px]">
        {error}
      </FieldError>
    </Field>
  );
}

/** Links a field to the error message of its `FormField`. */
export const fieldProps = (id: string, error?: { message?: string }) => ({
  id,
  "aria-invalid": error ? true : undefined,
  "aria-describedby": error ? `${id}-error` : undefined,
});

/**
 * Give this to `handleSubmit` as its second argument, with `shouldFocusError`
 * off. React Hook Form's own version doesn't follow the order on the page.
 */
export function focusFirstError(_errors: unknown, event?: React.BaseSyntheticEvent) {
  const form: unknown = event?.target;
  if (!(form instanceof HTMLFormElement)) return;

  // The fields are only marked after the errors have rendered
  requestAnimationFrame(() =>
    form.querySelector<HTMLElement>("[aria-invalid=true]")?.focus()
  );
}

/** The buttons that stay at the bottom of a form window. */
export function FormFooter({
  action,
  busyAction,
  busy,
  error,
  variant,
  onCancel,
}: {
  action: string;
  busyAction: string;
  busy: boolean;
  error: string | null;
  /** Brand is for moving a visit forward. */
  variant?: "default" | "brand";
  onCancel: () => void;
}) {
  return (
    <div className="shrink-0 border-t bg-background px-4 pt-3 pb-[max(12px,env(safe-area-inset-bottom))] md:px-7">
      {error && (
        <p role="alert" className="mb-3 text-sm text-destructive">
          {error}
        </p>
      )}
      <div className="flex justify-end gap-2.5 max-md:*:flex-1">
        <Button
          variant="outline"
          size="lg"
          className="max-md:text-base max-md:leading-5"
          onClick={onCancel}
        >
          Cancel
        </Button>
        <Button
          type="submit"
          variant={variant}
          size="lg"
          className="px-5 max-md:text-base max-md:leading-5"
          disabled={busy}
        >
          {busy ? busyAction : action}
        </Button>
      </div>
    </div>
  );
}
