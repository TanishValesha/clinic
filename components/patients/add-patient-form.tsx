"use client";

import { Controller, type UseFormReturn } from "react-hook-form";

import { ConditionPicker } from "@/components/patients/condition-picker";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { todayInIndia } from "@/lib/patients";
import {
  bloodGroups,
  cleanPhone,
  genders,
  type PatientFormValues,
} from "@/lib/validations/patient-form.schema";

export const NAME_FIELD_ID = "patient-name";

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section
      aria-label={title}
      className="grid gap-x-7 gap-y-3.5 border-b py-4 last:border-b-0 md:grid-cols-[170px_minmax(0,1fr)]"
    >
      <h3 className="text-base leading-[22px] font-medium">{title}</h3>
      <div className="flex min-w-0 flex-col gap-4">{children}</div>
    </section>
  );
}

function FormField({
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

function OptionSelect({
  id,
  value,
  options,
  canClear,
  onChange,
  ...triggerProps
}: Omit<React.ComponentProps<typeof SelectTrigger>, "value" | "onChange"> & {
  value: string;
  options: readonly { value: string; label: string }[];
  canClear?: boolean;
  onChange: (value: string) => void;
}) {
  return (
    <Select value={value} onValueChange={(next) => onChange(next ?? "")}>
      <SelectTrigger id={id} className="w-full data-placeholder:text-foreground" {...triggerProps}>
        <SelectValue>
          {(current: string) =>
            options.find((option) => option.value === current)?.label ??
            "Select"
          }
        </SelectValue>
      </SelectTrigger>
      <SelectContent alignItemWithTrigger={false} sideOffset={6}>
        <SelectGroup className="p-1.5">
          {canClear && <SelectItem value="">Select</SelectItem>}
          {options.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  );
}

export function AddPatientForm({
  form,
  saveError,
  onSubmit,
  onCancel,
}: {
  form: UseFormReturn<PatientFormValues>;
  saveError: string | null;
  onSubmit: (values: PatientFormValues) => Promise<void>;
  onCancel: () => void;
}) {
  const {
    control,
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = form;

  /** Links a field to its error message. */
  const invalid = (id: string, error?: { message?: string }) => ({
    id,
    "aria-invalid": error ? true : undefined,
    "aria-describedby": error ? `${id}-error` : undefined,
  });

  return (
    <form
      noValidate
      onSubmit={handleSubmit(onSubmit)}
      className="flex min-h-0 flex-1 flex-col"
    >
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 md:px-7">
        <Section title="Personal information">
          <div className="grid gap-4 md:grid-cols-2">
            <FormField
              id={NAME_FIELD_ID}
              label="Full name"
              required
              error={errors.name?.message}
            >
              <Input
                {...invalid(NAME_FIELD_ID, errors.name)}
                {...register("name")}
                required
                maxLength={255}
                autoComplete="off"
              />
            </FormField>

            <FormField
              id="patient-phone"
              label="Phone number"
              required
              error={errors.phone?.message}
            >
              <div className="relative">
                <span
                  aria-hidden="true"
                  className="absolute top-3 left-3 text-muted-foreground"
                >
                  +91
                </span>
                <Controller
                  control={control}
                  name="phone"
                  render={({ field }) => (
                    <Input
                      {...invalid("patient-phone", errors.phone)}
                      {...field}
                      onChange={(event) =>
                        field.onChange(cleanPhone(event.target.value))
                      }
                      type="tel"
                      inputMode="numeric"
                      required
                      autoComplete="off"
                      className="pl-12 tabular-nums"
                    />
                  )}
                />
              </div>
            </FormField>
          </div>

          <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
            <FormField
              id="patient-gender"
              label="Gender"
              required
              error={errors.gender?.message}
            >
              <Controller
                control={control}
                name="gender"
                render={({ field }) => (
                  <OptionSelect
                    {...invalid("patient-gender", errors.gender)}
                    ref={field.ref}
                    onBlur={field.onBlur}
                    value={field.value}
                    onChange={field.onChange}
                    options={genders}
                  />
                )}
              />
            </FormField>

            <FormField
              id="patient-birthdate"
              label="Date of birth"
              error={errors.birthdate?.message}
            >
              <Input
                {...invalid("patient-birthdate", errors.birthdate)}
                {...register("birthdate")}
                type="date"
                max={todayInIndia()}
              />
            </FormField>

            <FormField id="patient-blood-group" label="Blood group">
              <Controller
                control={control}
                name="bloodGroup"
                render={({ field }) => (
                  <OptionSelect
                    id="patient-blood-group"
                    ref={field.ref}
                    onBlur={field.onBlur}
                    value={field.value}
                    onChange={field.onChange}
                    options={bloodGroups}
                    canClear
                  />
                )}
              />
            </FormField>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <FormField
              id="patient-email"
              label="Email address"
              error={errors.email?.message}
            >
              <Input
                {...invalid("patient-email", errors.email)}
                {...register("email")}
                type="email"
                autoComplete="off"
              />
            </FormField>

            <FormField id="patient-locality" label="Locality">
              <Input
                id="patient-locality"
                {...register("locality")}
                maxLength={255}
                autoComplete="off"
              />
            </FormField>
          </div>
        </Section>

        <Section title="Medical information">
          <div className="flex flex-col gap-1.5">
            <span
              id="patient-history-label"
              className="text-sm leading-5 text-body-soft"
            >
              Medical history
            </span>
            <Controller
              control={control}
              name="medicalHistory"
              render={({ field }) => (
                <ConditionPicker
                  id="patient-history"
                  labelId="patient-history-label"
                  value={field.value}
                  onChange={field.onChange}
                />
              )}
            />
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <FormField id="patient-allergies" label="Allergies">
              <Textarea
                id="patient-allergies"
                {...register("allergies")}
                placeholder="Medicines, food, latex"
              />
            </FormField>

            <FormField id="patient-meds" label="Current medications">
              <Textarea
                id="patient-meds"
                {...register("currentMeds")}
                placeholder="Name and dose"
              />
            </FormField>
          </div>

          <FormField id="patient-notes" label="Medical notes">
            <Textarea id="patient-notes" {...register("medicalNotes")} />
          </FormField>
        </Section>

        <Section title="Communication preferences">
          <Controller
            control={control}
            name="whatsappOptOut"
            render={({ field }) => (
              <label className="flex min-h-11 cursor-pointer items-center gap-3.5">
                <Switch
                  aria-labelledby="patient-opt-out-label"
                  aria-describedby="patient-opt-out-note"
                  checked={field.value}
                  onCheckedChange={field.onChange}
                />
                <span className="flex flex-col gap-0.5">
                  <span id="patient-opt-out-label">
                    Opt out of WhatsApp communication
                  </span>
                  <span
                    id="patient-opt-out-note"
                    className="text-[13px] leading-[18px] text-muted-foreground"
                  >
                    {field.value
                      ? "This patient won’t get WhatsApp messages"
                      : "This patient will get WhatsApp messages"}
                  </span>
                </span>
              </label>
            )}
          />
        </Section>
      </div>

      <div className="shrink-0 border-t bg-background px-4 pt-3 pb-[max(12px,env(safe-area-inset-bottom))] md:px-7">
        {saveError && (
          <p role="alert" className="mb-3 text-sm text-destructive">
            {saveError}
          </p>
        )}
        <div className="flex justify-end gap-2.5 max-md:*:flex-1">
          <Button variant="outline" size="lg" onClick={onCancel}>
            Cancel
          </Button>
          <Button
            type="submit"
            size="lg"
            className="px-5"
            disabled={isSubmitting}
          >
            {isSubmitting ? "Adding…" : "Add patient"}
          </Button>
        </div>
      </div>
    </form>
  );
}
