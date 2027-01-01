
import {
  and,
  eq,
  desc,
  asc,
  inArray,
  gte,
  lte,
  count,
  sum,
  sql,
} from "drizzle-orm";

import { db } from "@/db";
import {
  appointments,
  appointmentTreatments,
  charges,
  treatments,
  patients,
} from "@/db/schema";

import type {
  CreateAppointmentInput,
  GetAppointmentsQuery,
  UpdateAppointmentDetailsInput,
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



export async function getAppointments(
  params: GetAppointmentsQuery
) {
  const {
    date,
    startDate,
    endDate,
    status,
    patientId,
    page,
    limit,
    order,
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

  if (patientId) {
    conditions.push(eq(appointments.patientId, patientId));
  }

  const whereCondition = conditions.length
    ? and(...conditions)
    : undefined;

  const sortDirection = order === "asc" ? asc : desc;

  const offset = (page - 1) * limit;

  const [appointmentList, totalResult] = await Promise.all([
    db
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
      .where(whereCondition)
      .orderBy(
        sortDirection(appointments.appointmentDate),
        sortDirection(appointments.appointmentTime),
        // Keeps pages stable when appointments share a slot
        sortDirection(appointments.id)
      )
      .limit(limit)
      .offset(offset),

    db
      .select({ total: count() })
      .from(appointments)
      .where(whereCondition),
  ]);

  const total = Number(totalResult[0]?.total ?? 0);

  const pagination = {
    page,
    limit,
    total,
    totalPages: Math.ceil(total / limit),
  };

  if (appointmentList.length === 0) {
    return { data: [], pagination };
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
    )
    .orderBy(asc(treatments.name));

  const data = appointmentList.map((appointment) => ({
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

  return { data, pagination };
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
      completionRemark: appointments.completionRemark,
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



export async function updateAppointmentDetails(
  id: string,
  data: UpdateAppointmentDetailsInput
) {
  const { treatmentIds, additionalNotes } = data;

  await db.transaction(async (tx) => {
    // Lock the row so its status cannot change during the edit
    const [existingAppointment] = await tx
      .select({ status: appointments.status })
      .from(appointments)
      .where(eq(appointments.id, id))
      .for("update");

    if (!existingAppointment) {
      throw new Error("APPOINTMENT_NOT_FOUND");
    }

    if (
      existingAppointment.status !== "SCHEDULED" &&
      existingAppointment.status !== "ARRIVED"
    ) {
      throw new Error("APPOINTMENT_NOT_EDITABLE");
    }

    if (treatmentIds) {
      const currentTreatments = await tx
        .select({ id: appointmentTreatments.treatmentId })
        .from(appointmentTreatments)
        .where(eq(appointmentTreatments.appointmentId, id));

      const currentIds = currentTreatments.map(
        (treatment) => treatment.id
      );

      const addedIds = treatmentIds.filter(
        (treatmentId) => !currentIds.includes(treatmentId)
      );

      const removedIds = currentIds.filter(
        (treatmentId) => !treatmentIds.includes(treatmentId)
      );

      // Treatments already on the appointment are left untouched,
      // so they keep the price they were booked at.
      if (addedIds.length > 0) {
        const addedTreatments = await tx
          .select({
            id: treatments.id,
            price: treatments.price,
          })
          .from(treatments)
          .where(
            and(
              inArray(treatments.id, addedIds),
              eq(treatments.isActive, true)
            )
          );

        if (addedTreatments.length !== addedIds.length) {
          throw new Error("INVALID_OR_INACTIVE_TREATMENT");
        }

        await tx.insert(appointmentTreatments).values(
          addedTreatments.map((treatment) => ({
            appointmentId: id,
            treatmentId: treatment.id,
            price: treatment.price,
          }))
        );
      }

      if (removedIds.length > 0) {
        await tx
          .delete(appointmentTreatments)
          .where(
            and(
              eq(appointmentTreatments.appointmentId, id),
              inArray(
                appointmentTreatments.treatmentId,
                removedIds
              )
            )
          );
      }
    }

    await tx
      .update(appointments)
      .set({
        ...(additionalNotes !== undefined && {
          additionalNotes: additionalNotes || null,
        }),
        updatedAt: new Date(),
      })
      .where(eq(appointments.id, id));
  });

  return await getAppointmentById(id);
}



/** Changes the remark of a completed visit. An empty one removes it. */
export async function updateRemark(id: string, remark: string | null) {
  // A completed visit can't get another status, so this is never too late
  const [updated] = await db
    .update(appointments)
    .set({ completionRemark: remark || null })
    .where(and(eq(appointments.id, id), eq(appointments.status, "COMPLETED")))
    .returning({
      id: appointments.id,
      completionRemark: appointments.completionRemark,
    });

  if (updated) return updated;

  const [existing] = await db
    .select({ id: appointments.id })
    .from(appointments)
    .where(eq(appointments.id, id));

  throw new Error(existing ? "VISIT_NOT_COMPLETED" : "APPOINTMENT_NOT_FOUND");
}

export async function updateAppointmentStatus(
  id: string,
  newStatus: AppointmentStatus,
  cancellationReason?: string,
  completionRemark?: string | null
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

  // The status and the charge are saved together, or not at all
  return await db.transaction(async (tx) => {
    const [updatedAppointment] = await tx
      .update(appointments)
      .set({
        status: newStatus,
        cancellationReason:
          newStatus === "CANCELLED"
            ? cancellationReason
            : null,
        completionRemark:
          newStatus === "COMPLETED"
            ? completionRemark || null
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

    if (newStatus === "COMPLETED") {
      // Read after the update, which locks the appointment, so its
      // treatments can't change in between
      const [{ total }] = await tx
        .select({ total: sum(appointmentTreatments.price) })
        .from(appointmentTreatments)
        .where(eq(appointmentTreatments.appointmentId, id));

      // Empty when the visit has no treatments, so nothing is owed
      if (total !== null) {
        await tx.insert(charges).values({
          patientId: updatedAppointment.patientId,
          appointmentId: id,
          amount: total,
          chargeDate: updatedAppointment.appointmentDate,
        });
      }
    }

    return updatedAppointment;
  });
}
