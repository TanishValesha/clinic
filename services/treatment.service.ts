import { db } from "@/db";
import { treatments } from "@/db/schema/treatment";
import { CreateTreatmentInput, UpdateTreatmentInput } from "@/lib/validations/treatment.schema";
import { asc, eq } from "drizzle-orm";


export async function createTreatment(
  data: CreateTreatmentInput
) {
  const [treatment] = await db
    .insert(treatments)
    .values({
      name: data.name,
      description: data.description ?? null,
      price: data.price.toFixed(2),
    })
    .returning();

  return treatment;
}

export async function getAllTreatments(
  includeInactive = false
) {
  return await db
    .select()
    .from(treatments)
    .where(
      includeInactive
        ? undefined
        : eq(treatments.isActive, true)
    )
    .orderBy(asc(treatments.name));
}


export async function getTreatmentById(id: string) {
  const [treatment] = await db
    .select()
    .from(treatments)
    .where(eq(treatments.id, id))
    .limit(1);

  return treatment ?? null;
}

export async function updateTreatment(
  id: string,
  data: UpdateTreatmentInput
) {
  const { price, ...rest } = data;

  const [updatedTreatment] = await db
    .update(treatments)
    .set({
      ...rest,

      ...(price !== undefined && {
        price: price.toFixed(2),
      }),

      updatedAt: new Date(),
    })
    .where(eq(treatments.id, id))
    .returning();

  return updatedTreatment ?? null;
}

export async function updateTreatmentStatus(
  id: string,
  isActive: boolean
) {
  const [updatedTreatment] = await db
    .update(treatments)
    .set({
      isActive,
      updatedAt: new Date(),
    })
    .where(eq(treatments.id, id))
    .returning();

  return updatedTreatment ?? null;
}