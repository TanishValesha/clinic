# Frontend and backend gaps

What the design needs that the backend doesn't do yet. When an item is done,
make the change in the last column and delete the row.

## Patients page (built)

| Missing in the backend | What the page does for now | To connect it |
|---|---|---|
| Last visit in `GET /api/patient` | Shows "–" | Return `lastVisit` (`YYYY-MM-DD`, or `null` if never visited). It shows by itself |
| Balance due in `GET /api/patient` | Shows "–", and no Collect button | Return `balanceDue` in rupees. Amounts and Collect show by themselves |
| Sort by last visit and by balance | Clicking the heading says it isn't available. Newest patients come first | Add the `sortBy` values, then add them to `sortParams` in `lib/patients.ts`. The design's default sort is last visit, newest first |
| Search by locality | A locality finds nothing. Name, phone and email work | Add `locality` to the search in `patient.service.ts`. No page change |
| Filter by WhatsApp opt-out | Loads every patient and filters in the browser. Correct, but slow with many patients | Add the filter, then replace the loop in `fetchPatients` in `lib/patients.ts` |
| Pending dues filter and count | The tab says dues will show once billing is set up | Needs billing first |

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

The appointment page isn't built. Until then, rows call `openAppointment` in
`appointment-list.tsx`.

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

## Not designed or not built

These controls show "isn't available yet": Billing, Dues, Reports, Growth, More,
Notifications, Settings, Import, Collect, the patient profile and the
appointment page. Search the code
for `notAvailable(`.

The original logo file is still needed. Replace `components/layout/logo.tsx`.

## Coming screens

| Design | Backend today | Screen |
|---|---|---|
| A status can be moved back | Completed, missed and cancelled are final | Appointment |
| Arrived patients can be rescheduled or marked "Did not come" | Blocked | Appointment |
| Cancelling only asks for confirmation | A reason is required | Appointment |
| Minutes waited | Arrival time isn't stored | Home |

## Before real patient data

- Nothing requires sign-in yet, including the API.
- Patient searches send the name or phone number in the API URL, and a failed
  database query logs its values. Both can put patient details in server logs.
