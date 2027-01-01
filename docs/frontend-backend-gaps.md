# Frontend and backend gaps

What the design needs that the backend doesn't do yet. When an item is done,
make the change in the last column and delete the row.

## Home page (built)

| Missing in the backend | What the page does for now | To connect it |
|---|---|---|
| Arrival time of a patient | Counts the wait from `updatedAt`, which editing the visit restarts | Store and return `arrivedAt`, then use it in `fetchArrivals` in `lib/home.ts` |
| Health details in `GET /api/appointment` | Loads each waiting patient separately | Return them with today's appointments, then simplify `fetchArrivals` |
| Weekly numbers and the follow-up list | Works them out in the browser from every appointment of the last 30 days and later. Correct, but slow for a very busy clinic | Add an endpoint for each, then replace `summariseWeek` and `findFollowUps` |

## Patients page (built)

| Missing in the backend | What the page does for now | To connect it |
|---|---|---|
| Sort by last visit and by balance | Clicking the heading says it isn't available. Newest patients come first | Add the `sortBy` values, then add them to `sortParams` in `lib/patients.ts`. The design's default sort is last visit, newest first |
| Search by locality | A locality finds nothing. Name, phone and email work | Add `locality` to the search in `patient.service.ts`. No page change |
| Filter by WhatsApp opt-out | Loads every patient and filters in the browser. Correct, but slow with many patients | Add the filter, then replace the loop in `fetchPatients` in `lib/patients.ts` |

## Record payment (built)

| Missing in the backend | What the window does for now | To connect it |
|---|---|---|
| Who saved a payment | Nothing. Only the time is stored | Needs sign-in. Then add the user to `payments` in `createPayment` |

The split across visits isn't stored. It is worked out from the selected visit
and the oldest-first rule in `lib/allocate-payments.ts`.

## Payments page (built)

| Missing in the backend | What the page does for now | To connect it |
|---|---|---|
| Who cancelled a payment, and who may | Nothing. Anyone can cancel, and only the time and reason are stored | Needs sign-in. Then check and store the user in `cancelPayment` in `payment.service.ts` |

## Charge on the appointment page (built)

| Missing in the backend | What the page does for now | To connect it |
|---|---|---|
| Who changed a charge | Nothing. Only the time, the reason and the original amount are stored | Needs sign-in. Then store the user in `charge.service.ts` |
| Every change, when a charge is changed more than once | Keeps the original amount and the last change only | Add a table with one row per change |

## Add patient form (built)

| Missing in the backend | What the form does for now | To connect it |
|---|---|---|
| Epilepsy, bleeding disorder, eczema and psoriasis in `medical_condition` | Saved as `OTHER`, with the names added to medical notes, so nothing is lost | Add the enum values in a migration and in `patient.schema.ts`, then set `stored` for each in `patient-form.schema.ts`. Move old ones out of the notes |
| Rejecting a future date of birth | Checked in the form only | Add the check to `patient.schema.ts` |

The database also has `PCOS`, which the design doesn't offer. Confirm the final
list with the clinic owner.

## Schedule page (built)

| Missing in the backend | What the page does for now | To connect it |
|---|---|---|
| Amount billed for a day | Shows the number of appointments only | Needs billing first. Then add it to `summarise` in `schedule-screen.tsx` |
| Number of bookings per day | Loads every appointment for the 15 days around the selected day to find the days without bookings. Correct, but slow for a very busy clinic | Add an endpoint that returns counts per day, then load only the selected day in `use-schedule.ts` |

Cancelled appointments stay in the list but don't count as bookings: a day with
only cancelled ones is striped. Confirm this with the clinic owner.

## Book appointment form (built)

The form allows these, as designed. The API refuses them, and the form shows the
reason. The messages are in `explainBookingError` in `lib/booking.ts`.

| Design | Backend today |
|---|---|
| Two bookings at the same time only show a warning | Blocked by a unique index |
| Treatments are optional | At least one is required |
| Walk-ins can use a time that has passed | Blocked |

To open it from another page, such as Rebook, give `BookAppointmentWindow` a
request with the `patient` and `day` filled in.

## Appointment page (built)

The "..." menu shows only what the API allows for the current status. It reads
the rule in `lib/appointment-status.ts`, so a status change that is added there
shows by itself. Rescheduling has its own rule, `canReschedule` in
`lib/visit-status.ts`.

| Design | Today |
|---|---|
| A status can be moved back | Not allowed, so not shown |
| Arrived patients can be marked "Did not come" or rescheduled | Not allowed, so not shown |
| Every treatment can be removed | At least one is required. The page shows the reason |

Also:

- Cancelling needs a reason in the API, but the design only asks for
  confirmation. `changeStatus` in `lib/appointments.ts` sends a fixed one.
- Completing a visit, or marking "Did not come", is blocked before its time.
- Treatments and notes are read-only once a visit is completed, missed or
  cancelled, because the API refuses changes. The rule is `isOpen` in
  `lib/visit-status.ts`.

## Patient profile (built)

| Missing in the backend | What the page does for now | To connect it |
|---|---|---|
| PCOS and unnamed "other" conditions in the patient form | Shown on the profile and kept when the patient is edited, but they can't be removed there | Agree on the list of conditions, then add them to `conditions` in `patient-form.schema.ts` |
| Rescheduling an arrived patient | Shows "Open appointment" instead of Reschedule | Allow it in the API and in `canReschedule` |

A booking from an earlier day that was never closed is only in the "All" list. It
is neither a visit nor the next visit.

## Not designed or not built

These controls show "isn't available yet": Reports, More,
Notifications, Settings, Import, and WhatsApp on the Dues page. Search the code for
`notAvailable(`.

## Before real patient data

- Nothing requires sign-in yet, including the API.
- Patient searches send the name or phone number in the API URL, and a failed
  database query logs its values. Both can put patient details in server logs.
