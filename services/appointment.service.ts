
import {
  and,
  eq,
  desc,
  asc,
  inArray,
  gte,
  lte,
  count,
  sql,
} from "drizzle-orm";

import { db } from "@/db";
import {
  appointments,
  appointmentTreatments,
  treatments,
  patients,
} from "@/db/schema";

import type {
  CreateAppointmentInput,
  UpdateAppointmentInput,
} from "@/lib/validations/appointment.schema";
import { assertAppointmentTimeReached, assertFutureAppointment } from "@/lib/appointment-time";
import { AppointmentStatus, assertValidStatusTransition } from "@/lib/appointment-status";

export async function createAppointment(
  data: CreateAppointmentInput
) {
   assertFutureAppointment(
    data.appointmentDate,
    data.appointmentTime
  );

  return await db.transaction(async (tx) => {
    // 1. Verify patient exists and is active
    const [patient] = await tx
      .select({ id: patients.id })
      .from(patients)
      .where(
        and(
          eq(patients.id, data.patientId),
          eq(patients.isArchived, false)
        )
      )
      .limit(1);

    if (!patient) {
      throw new Error("PATIENT_NOT_FOUND");
    }

    // 2. Verify all selected treatments exist and are active
    const selectedTreatments = await tx
      .select({
        id: treatments.id,
        name: treatments.name,
        price: treatments.price,
      })
      .from(treatments)
      .where(
        and(
          inArray(treatments.id, data.treatmentIds),
          eq(treatments.isActive, true)
        )
      );

    if (selectedTreatments.length !== data.treatmentIds.length) {
      throw new Error("INVALID_OR_INACTIVE_TREATMENT");
    }

    // 3. Normalize time to PostgreSQL TIME format
    const appointmentTime =
      data.appointmentTime.length === 5
        ? `${data.appointmentTime}:00`
        : data.appointmentTime;

    // 4. Create appointment
    const [appointment] = await tx
      .insert(appointments)
      .values({
        patientId: data.patientId,
        appointmentDate: data.appointmentDate,
        appointmentTime,
        additionalNotes: data.additionalNotes ?? null,
        isWalkIn: data.isWalkIn ?? false,
        isOnline: data.isOnline ?? false,
      })
      .returning();

    // 5. Connect selected treatments with appointment
    await tx
      .insert(appointmentTreatments)
      .values(
        selectedTreatments.map((treatment) => ({
          appointmentId: appointment.id,
          treatmentId: treatment.id,
          name: treatment.name,
          price: treatment.price,
        }))
      );

    // 6. Return created appointment
    return {
      ...appointment,
      treatments: selectedTreatments,
    };
  });
}



interface GetAppointmentsParams {
  date?: string;
  startDate?: string;
  endDate?: string;
  status?: typeof appointments.$inferSelect.status;
  page: number;
  limit: number;
  order?: "asc" | "desc";
}

export async function getAppointments(
  params: GetAppointmentsParams
) {
  const {
    date,
    startDate,
    endDate,
    status,
    page,
    limit,
    order = "asc",
  } = params;

  const conditions = [];

  if (date) {
    conditions.push(eq(appointments.appointmentDate, date));
  } else {
    if (startDate) {
      conditions.push(
        gte(appointments.appointmentDate, startDate)
      );
    }

    if (endDate) {
      conditions.push(
        lte(appointments.appointmentDate, endDate)
      );
    }
  }

  if (status) {
    conditions.push(eq(appointments.status, status));
  }

  const whereCondition = conditions.length
    ? and(...conditions)
    : undefined;

  const sortDirection =
    order === "asc"
      ? asc(appointments.appointmentTime)
      : desc(appointments.appointmentTime);

  const offset = (page - 1) * limit;

  const [data, totalResult] = await Promise.all([
    db
      .select({
        id: appointments.id,
        appointmentDate: appointments.appointmentDate,
        appointmentTime: appointments.appointmentTime,
        status: appointments.status,
        additionalNotes: appointments.additionalNotes,
        isWalkIn: appointments.isWalkIn,
        isOnline: appointments.isOnline,

        patient: {
          id: patients.id,
          name: patients.name,
          phone: patients.phone,
        },
      })
      .from(appointments)
      .innerJoin(
        patients,
        eq(appointments.patientId, patients.id)
      )
      .where(whereCondition)
      .orderBy(sortDirection)
      .limit(limit)
      .offset(offset),

    db
      .select({ total: count() })
      .from(appointments)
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

export async function getAppointmentsByDate(
  date: string
) {
  const appointmentList = await db
    .select({
      id: appointments.id,
      patientId: appointments.patientId,
      appointmentDate: appointments.appointmentDate,
      appointmentTime: appointments.appointmentTime,
      status: appointments.status,
      additionalNotes: appointments.additionalNotes,
      isWalkIn: appointments.isWalkIn,
      isOnline: appointments.isOnline,

      patient: {
        id: patients.id,
        name: patients.name,
        phone: patients.phone,
      },
    })
    .from(appointments)
    .innerJoin(
      patients,
      eq(appointments.patientId, patients.id)
    )
    .where(
      eq(appointments.appointmentDate, date)
    )
    .orderBy(asc(appointments.appointmentTime));

  if (appointmentList.length === 0) {
    return [];
  }

  const appointmentIds = appointmentList.map(
    (appointment) => appointment.id
  );

  const treatmentList = await db
    .select({
      appointmentId:
        appointmentTreatments.appointmentId,

      id: treatments.id,
      name: treatments.name,

      price: appointmentTreatments.price,
    })
    .from(appointmentTreatments)
    .innerJoin(
      treatments,
      eq(
        appointmentTreatments.treatmentId,
        treatments.id
      )
    )
    .where(
      inArray(
        appointmentTreatments.appointmentId,
        appointmentIds
      )
    );

  return appointmentList.map((appointment) => ({
    ...appointment,

    treatments: treatmentList
      .filter(
        (treatment) =>
          treatment.appointmentId === appointment.id
      )
      .map((treatment) => ({
        id: treatment.id,
        name: treatment.name,
        price: treatment.price,
      })),
  }));
}



export async function getAppointmentById(id: string) {
  const [appointment] = await db
    .select({
      id: appointments.id,
      appointmentDate: appointments.appointmentDate,
      appointmentTime: appointments.appointmentTime,
      status: appointments.status,
      additionalNotes: appointments.additionalNotes,
      isWalkIn: appointments.isWalkIn,
      isOnline: appointments.isOnline,
      cancellationReason: appointments.cancellationReason,
      createdAt: appointments.createdAt,
      updatedAt: appointments.updatedAt,

      patient: {
        id: patients.id,
        name: patients.name,
        phone: patients.phone,
      },
    })
    .from(appointments)
    .innerJoin(
      patients,
      eq(appointments.patientId, patients.id)
    )
    .where(eq(appointments.id, id));

  if (!appointment) {
    return null;
  }

  const appointmentTreatmentList = await db
    .select({
      id: treatments.id,
      name: treatments.name,
      price: appointmentTreatments.price,
    })
    .from(appointmentTreatments)
    .innerJoin(
      treatments,
      eq(appointmentTreatments.treatmentId, treatments.id)
    )
    .where(eq(appointmentTreatments.appointmentId, id));

  return {
    ...appointment,
    treatments: appointmentTreatmentList,
  };
}

export async function rescheduleAppointment(
  id: string,
  appointmentDate: string,
  appointmentTime: string
) {
  // Check whether the new date and time are valid
  assertFutureAppointment(
    appointmentDate,
    appointmentTime
  );

  const [existingAppointment] = await db
    .select()
    .from(appointments)
    .where(eq(appointments.id, id));

  if (!existingAppointment) {
    throw new Error("APPOINTMENT_NOT_FOUND");
  }

  // Only scheduled appointments can be rescheduled
  if (existingAppointment.status !== "SCHEDULED") {
    throw new Error("APPOINTMENT_NOT_RESCHEDULABLE");
  }

  const [updatedAppointment] = await db
    .update(appointments)
    .set({
      appointmentDate,
      appointmentTime,
      updatedAt: new Date(),
    })
    .where(
      and(
        eq(appointments.id, id),
        eq(appointments.status, "SCHEDULED")
      )
    )
    .returning();

  if (!updatedAppointment) {
    throw new Error("APPOINTMENT_NOT_RESCHEDULABLE");
  }

  return updatedAppointment;
}



export async function updateAppointmentStatus(
  id: string,
  newStatus: AppointmentStatus,
  cancellationReason?: string
) {
  const [existingAppointment] = await db
    .select()
    .from(appointments)
    .where(eq(appointments.id, id));

  if (!existingAppointment) {
    throw new Error("APPOINTMENT_NOT_FOUND");
  }

  assertValidStatusTransition(
    existingAppointment.status,
    newStatus
  );

  // Completed and no-show appointments must not
  // be moved into the past-status bucket prematurely.
  if (
    newStatus === "COMPLETED" ||
    newStatus === "NO_SHOW"
  ) {
    assertAppointmentTimeReached(
      existingAppointment.appointmentDate,
      existingAppointment.appointmentTime
    );
  }

  const [updatedAppointment] = await db
    .update(appointments)
    .set({
      status: newStatus,
      cancellationReason:
        newStatus === "CANCELLED"
          ? cancellationReason
          : null,
      updatedAt: new Date(),
    })
    .where(
      and(
        eq(appointments.id, id),
        eq(
          appointments.status,
          existingAppointment.status
        ),
        sql`${appointments.appointmentDate} = ${existingAppointment.appointmentDate}`,
        sql`${appointments.appointmentTime} = ${existingAppointment.appointmentTime}`
      )
    )
    .returning();

  if (!updatedAppointment) {
    throw new Error("APPOINTMENT_CHANGED");
  }

  return updatedAppointment;
}



export async function updateAppointment(
  id: string,
  data: UpdateAppointmentInput
) {
  return await db.transaction(async (tx) => {
    const [existing] = await tx
      .select()
      .from(appointments)
      .where(eq(appointments.id, id))
      .limit(1);

    if (!existing) return null;

    if (
      existing.status === "CANCELLED" ||
      existing.status === "NO_SHOW"
    ) {
      throw new Error("APPOINTMENT_NOT_EDITABLE");
    }

    const {
      treatmentIds,
      appointmentTime,
      ...appointmentFields
    } = data;

    if (treatmentIds) {
      const selectedTreatments = await tx
        .select({
          id: treatments.id,
          price: treatments.price,
        })
        .from(treatments)
        .where(
          and(
            inArray(treatments.id, treatmentIds),
            eq(treatments.isActive, true)
          )
        );

      if (selectedTreatments.length !== treatmentIds.length) {
        throw new Error("INVALID_OR_INACTIVE_TREATMENT");
      }

      await tx
        .delete(appointmentTreatments)
        .where(eq(appointmentTreatments.appointmentId, id));

      await tx
        .insert(appointmentTreatments)
        .values(
          selectedTreatments.map((treatment) => ({
            appointmentId: id,
            treatmentId: treatment.id,
            price: treatment.price,
          }))
        );
    }

    const updateData = {
      ...appointmentFields,
      ...(appointmentTime !== undefined && {
        appointmentTime:
          appointmentTime.length === 5
            ? `${appointmentTime}:00`
            : appointmentTime,
      }),
    };

    const [updated] = await tx
      .update(appointments)
      .set(updateData)
      .where(eq(appointments.id, id))
      .returning();

    return updated;
  });
}




