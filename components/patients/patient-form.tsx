"use client";

import { Controller, type UseFormReturn } from "react-hook-form";

import { DateField } from "@/components/layout/date-field";
import {
  fieldProps,
  focusFirstError,
  FormField,
  FormFooter,
  FormSection,
} from "@/components/layout/form-parts";
import { ConditionPicker } from "@/components/patients/condition-picker";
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
import { addDays, todayInIndia } from "@/lib/days";
import {
  bloodGroups,
  cleanPhone,
  genders,
  type PatientFormValues,
} from "@/lib/validations/patient-form.schema";

export const NAME_FIELD_ID = "patient-name";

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

export function PatientForm({
  form,
  action,
  busyAction,
  saveError,
  onSubmit,
  onCancel,
}: {
  form: UseFormReturn<PatientFormValues>;
  action: string;
  busyAction: string;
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

  return (
    <form
      noValidate
      onSubmit={handleSubmit(onSubmit, focusFirstError)}
      className="flex min-h-0 flex-1 flex-col"
    >
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 md:px-7">
        <FormSection title="Personal information">
          <div className="grid gap-4 md:grid-cols-2">
            <FormField
              id={NAME_FIELD_ID}
              label="Full name"
              required
              error={errors.name?.message}
            >
              <Input
                {...fieldProps(NAME_FIELD_ID, errors.name)}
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
                      {...fieldProps("patient-phone", errors.phone)}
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
                    {...fieldProps("patient-gender", errors.gender)}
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
              <Controller
                control={control}
                name="birthdate"
                render={({ field }) => (
                  <DateField
                    {...fieldProps("patient-birthdate", errors.birthdate)}
                    ref={field.ref}
                    onBlur={field.onBlur}
                    value={field.value}
                    onChange={field.onChange}
                    max={todayInIndia()}
                    startMonth={addDays(todayInIndia(), -30 * 365)}
                    pickYear
                    canClear
                  />
                )}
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
                {...fieldProps("patient-email", errors.email)}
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
        </FormSection>

        <FormSection title="Medical information">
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
        </FormSection>

        <FormSection title="Communication preferences">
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
        </FormSection>
      </div>

      <FormFooter
        action={action}
        busyAction={busyAction}
        busy={isSubmitting}
        error={saveError}
        onCancel={onCancel}
      />
    </form>
  );
}
