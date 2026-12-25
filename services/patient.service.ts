import {
  and,
  or,
  eq,
  ilike,
  desc,
  asc,
  count,
  arrayContains,
} from "drizzle-orm";

import { db } from "@/db";
import { patients } from "@/db/schema/patient";
import { CreatePatientInput, UpdatePatientInput } from "@/lib/validations/patient.schema";

interface GetPatientsParams {
  page: number;
  limit: number;
  search?: string;
  gender?: "MALE" | "FEMALE" | "OTHER";
  bloodGroup?: string;
  medicalCondition?: string;
  sortBy?: "name" | "createdAt" | "updatedAt";
  order?: "asc" | "desc";
  includeArchived?: boolean;
}

export async function createPatient(data: CreatePatientInput) {
  const [patient] = await db
    .insert(patients)
    .values(data)
    .returning();

  return patient;
}

export async function getPatients(params: GetPatientsParams) {
  const {
    page,
    limit,
    search,
    gender,
    bloodGroup,
    medicalCondition,
    sortBy = "createdAt",
    order = "desc",
    includeArchived = false,
  } = params;

  const conditions = [];

  if (!includeArchived) {
    conditions.push(eq(patients.isArchived, false));
  }

  if (search) {
    conditions.push(
      or(
        ilike(patients.name, `%${search}%`),
        ilike(patients.phone, `%${search}%`),
        ilike(patients.email, `%${search}%`)
      )!
    );
  }

  if (gender) {
    conditions.push(eq(patients.gender, gender));
  }

  if (bloodGroup) {
    conditions.push(eq(patients.bloodGroup, bloodGroup as any));
  }

  if (medicalCondition) {
    conditions.push(
      arrayContains(
        patients.medicalHistory,
        [medicalCondition as any]
      )
    );
  }

  const whereCondition = conditions.length
    ? and(...conditions)
    : undefined;

  const sortColumn = {
    name: patients.name,
    createdAt: patients.createdAt,
    updatedAt: patients.updatedAt,
  }[sortBy];

  const sortDirection = order === "asc"
    ? asc(sortColumn)
    : desc(sortColumn);

  const offset = (page - 1) * limit;

  const [data, totalResult] = await Promise.all([
    db
      .select({
        id: patients.id,
        name: patients.name,
        phone: patients.phone,
        email: patients.email,
        gender: patients.gender,
        birthdate: patients.birthdate,
        bloodGroup: patients.bloodGroup,
        locality: patients.locality,
        medicalHistory: patients.medicalHistory,
        whatsappOptOut: patients.whatsappOptOut,
        isArchived: patients.isArchived,
        createdAt: patients.createdAt,
        updatedAt: patients.updatedAt,
      })
      .from(patients)
      .where(whereCondition)
      .orderBy(sortDirection)
      .limit(limit)
      .offset(offset),

    db
      .select({ total: count() })
      .from(patients)
      .where(whereCondition),
  ]);

  const total = Number(totalResult[0]?.total ?? 0);

  return {
    data,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
}

export async function updatePatient(
  id: string,
  data: UpdatePatientInput
) {
  const [patient] = await db
    .update(patients)
    .set(data)
    .where(
      and(
        eq(patients.id, id),
        eq(patients.isArchived, false)
      )
    )
    .returning();

  return patient ?? null;
}

export async function getPatientById(id: string) {
  const [patient] = await db
    .select()
    .from(patients)
    .where(
      and(
        eq(patients.id, id),
        eq(patients.isArchived, false)
      )
    )
    .limit(1);

  return patient ?? null;
}

export async function archivePatient(id: string) {
  const [patient] = await db
    .update(patients)
    .set({ isArchived: true })
    .where(
      and(
        eq(patients.id, id),
        eq(patients.isArchived, false)
      )
    )
    .returning();

  return patient ?? null;
}

export async function restorePatient(id: string) {
  const [patient] = await db
    .update(patients)
    .set({ isArchived: false })
    .where(
      and(
        eq(patients.id, id),
        eq(patients.isArchived, true)
      )
    )
    .returning();

  return patient ?? null;
}

