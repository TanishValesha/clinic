import { z } from "zod";

import { todayInIndia } from "@/lib/days";
import type { PatientRecord } from "@/lib/patients";
import type { CreatePatientInput } from "@/lib/validations/patient.schema";

type StoredCondition = NonNullable<
  CreatePatientInput["medicalHistory"]
>[number];
type StoredBloodGroup = NonNullable<CreatePatientInput["bloodGroup"]>;

/** `stored` is missing where the database has no matching value yet. */
export const conditions: { label: string; stored?: StoredCondition }[] = [
  { label: "Diabetes", stored: "DIABETES" },
  { label: "High blood pressure", stored: "BP" },
  { label: "Thyroid disorder", stored: "THYROID" },
  { label: "Asthma", stored: "ASTHMA" },
  { label: "Heart disease", stored: "HEART_DISEASE" },
  { label: "Epilepsy" },
  { label: "Bleeding disorder" },
  { label: "Eczema" },
  { label: "Psoriasis" },
  { label: "Keloid scarring", stored: "KELOID_TENDENCY" },
];

export const genders = [
  { value: "FEMALE", label: "Female" },
  { value: "MALE", label: "Male" },
  { value: "OTHER", label: "Other" },
] as const;

export const bloodGroups: { value: StoredBloodGroup; label: string }[] = [
  { value: "A_POS", label: "A+" },
  { value: "A_NEG", label: "A−" },
  { value: "B_POS", label: "B+" },
  { value: "B_NEG", label: "B−" },
  { value: "AB_POS", label: "AB+" },
  { value: "AB_NEG", label: "AB−" },
  { value: "O_POS", label: "O+" },
  { value: "O_NEG", label: "O−" },
];

/** Starts the line in the notes with conditions the database can't store. */
const OTHER_CONDITIONS = "Other conditions: ";

const emailError = "Enter an email like name@example.com";

export const patientFormSchema = z.object({
  name: z.string().trim().min(2, "Enter the patient’s full name").max(255),
  phone: z.string().regex(/^\d{10}$/, "Enter a 10-digit phone number"),
  gender: z
    .enum(["", "FEMALE", "MALE", "OTHER"])
    .refine((value): boolean => value !== "", "Select a gender"),
  birthdate: z
    .string()
    .refine(
      (date) => date === "" || date <= todayInIndia(),
      "Date of birth can’t be in the future"
    ),
  bloodGroup: z.string(),
  email: z
    .string()
    .trim()
    .refine(
      (email) => email === "" || z.email().safeParse(email).success,
      emailError
    ),
  locality: z.string().trim().max(255),
  medicalHistory: z.array(z.string()),
  allergies: z.string().trim(),
  currentMeds: z.string().trim(),
  medicalNotes: z.string().trim(),
  whatsappOptOut: z.boolean(),
});

export type PatientFormValues = z.infer<typeof patientFormSchema>;

export const emptyPatient: PatientFormValues = {
  name: "",
  phone: "",
  gender: "",
  birthdate: "",
  bloodGroup: "",
  email: "",
  locality: "",
  medicalHistory: [],
  allergies: "",
  currentMeds: "",
  medicalNotes: "",
  whatsappOptOut: true,
};

/** Keeps the digits and drops a pasted +91 or leading 0. */
export function cleanPhone(text: string) {
  let digits = text.replace(/\D/g, "");

  if (digits.length === 12 && digits.startsWith("91")) digits = digits.slice(2);
  if (digits.length === 11 && digits.startsWith("0")) digits = digits.slice(1);

  return digits.slice(0, 10);
}

/** `current` is the patient who is being edited. */
export function toPatientInput(
  values: PatientFormValues,
  current?: PatientRecord
): CreatePatientInput {
  const chosen = conditions.filter(({ label }) =>
    values.medicalHistory.includes(label)
  );
  const medicalHistory = [
    ...chosen.flatMap(({ stored }) => stored ?? []),
    ...(current ? conditionsNotInForm(current) : []),
  ];

  // Conditions the database can't store yet are written into the notes,
  // so that no health information is lost
  const unstored = chosen.filter(({ stored }) => !stored);
  const notes = [values.medicalNotes];
  if (unstored.length > 0) {
    if (!medicalHistory.includes("OTHER")) medicalHistory.push("OTHER");
    notes.push(
      `${OTHER_CONDITIONS}${unstored.map(({ label }) => label).join(", ")}`
    );
  }

  return {
    name: values.name,
    phone: values.phone,
    gender: values.gender as CreatePatientInput["gender"],
    birthdate: values.birthdate || null,
    bloodGroup: (values.bloodGroup || null) as StoredBloodGroup | null,
    email: values.email || null,
    locality: values.locality || null,
    medicalHistory,
    allergies: values.allergies || null,
    currentMeds: values.currentMeds || null,
    medicalNotes: notes.filter(Boolean).join("\n") || null,
    whatsappOptOut: values.whatsappOptOut,
  };
}

const isInForm = (name: string) =>
  conditions.some(({ label }) => label === name);

/** Whether a line in the notes was added by `toPatientInput`. */
const isConditionLine = (line: string) =>
  line.startsWith(OTHER_CONDITIONS) &&
  line.slice(OTHER_CONDITIONS.length).split(", ").every(isInForm);

/**
 * Recorded conditions that can't be shown in the form, such as PCOS. They are
 * kept as they are when the patient is edited.
 */
function conditionsNotInForm({
  medicalHistory,
  medicalNotes,
}: PatientRecord): StoredCondition[] {
  const isNamed = (medicalNotes ?? "").split("\n").some(isConditionLine);

  return ((medicalHistory ?? []) as StoredCondition[]).filter((condition) =>
    condition === "OTHER"
      ? !isNamed
      : !conditions.some(({ stored }) => stored === condition)
  );
}

/** The values to start with when a patient is edited. */
export function toFormValues(patient: PatientRecord): PatientFormValues {
  const lines = (patient.medicalNotes ?? "").split("\n");
  const named = lines
    .filter(isConditionLine)
    .flatMap((line) => line.slice(OTHER_CONDITIONS.length).split(", "));

  return {
    name: patient.name,
    phone: patient.phone,
    gender: patient.gender ?? "",
    birthdate: patient.birthdate ?? "",
    bloodGroup: patient.bloodGroup ?? "",
    email: patient.email ?? "",
    locality: patient.locality ?? "",
    medicalHistory: conditions
      .filter(
        ({ label, stored }) =>
          named.includes(label) ||
          (stored && patient.medicalHistory?.includes(stored))
      )
      .map(({ label }) => label),
    allergies: patient.allergies ?? "",
    currentMeds: patient.currentMeds ?? "",
    // Anything else after "Other conditions" was typed, so it stays as it is
    medicalNotes: lines
      .filter((line) => !isConditionLine(line))
      .join("\n")
      .trim(),
    whatsappOptOut: patient.whatsappOptOut,
  };
}

/**
 * The reverse of `toPatientInput` for the medical history: the names of the
 * conditions, and the notes without the line that `toPatientInput` added.
 */
export function readMedicalHistory({
  medicalHistory,
  medicalNotes,
}: Pick<PatientRecord, "medicalHistory" | "medicalNotes">) {
  const lines = (medicalNotes ?? "").split("\n");
  const unstored = lines
    .filter((line) => line.startsWith(OTHER_CONDITIONS))
    .map((line) => line.slice(OTHER_CONDITIONS.length));

  const names = (medicalHistory ?? []).flatMap((condition) => {
    if (condition === "OTHER") {
      return unstored.length > 0 ? unstored : "Other condition";
    }
    // PCOS is in the database, but not in the form
    return (
      conditions.find(({ stored }) => stored === condition)?.label ?? condition
    );
  });

  return {
    conditions: names,
    notes: lines
      .filter((line) => !line.startsWith(OTHER_CONDITIONS))
      .join("\n")
      .trim(),
  };
}
