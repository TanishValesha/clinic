# The Daily Derma: design guide

A clinic app for one doctor and one or more receptionists in India. Build the screens below with shadcn/ui, matching the pictures in `design/screens/`.

## How to use this folder

| File | Use it for |
|---|---|
| `screens/*.png` | What each screen must look like. `-desktop` is 1440px wide, `-phone` is 390px wide |
| `theme.css` | Every colour, the radius and the font |
| `prototype/*.html` | Exact spacing, sizes and wording. Read the inline styles |

The prototype files use a private template format (`<x-dc>`, `<sc-for>`, `{{ }}`) and do not open by themselves in a browser. **Do not port that code.** Rebuild each screen with shadcn components. If a picture and this guide disagree, this guide wins on behaviour and the picture wins on looks.

All names, phone numbers, health details and statistics in the pictures are sample data. Never hard-code them in components.

## 1. Look

- **Font:** Google Sans, from `@fontsource-variable/google-sans`. Weight 400 for text, 500 for headings, names, numbers and the text in buttons. Never use 600 or 700.
- **Sizes:** page title 32px (22px on phones), section title 17-18px, body 15px (16px inside phone forms), secondary text 14px, smallest text 13px. Phone bottom-menu labels are 12px.
- **Numbers:** use `tabular-nums` for times, phones, prices and counts.
- **Radius:** 10px for buttons and inputs, 12px for option cards, 14px for popovers and alert boxes, 18px for windows, 24px for the top corners of phone sheets.
- **Heights:** controls are 44px in forms and on phones, 40-42px in desktop toolbars. Never below 44px on a phone.
- **Lines, not boxes:** divide sections with 1px lines. Do not wrap every section in a Card, and do not add shadows except on popovers, windows and floating buttons.
- **Navy (`primary`)** is for the main create or save action. **Violet (`brand`)** is for moving a visit forward, links and switches.
- Avatars are initials in a rounded square, always lavender. No random colours.
- Wording is plain and in sentence case.

## 2. Page frame

**Desktop:** one white page that fills the window, without a coloured border around it. The pictures still show the old lavender border.
1. Top bar: logo, clinic name, notifications, settings.
2. Menu row: Home, Schedule, Patients, Dues, Payments, Reports, More. Some pictures also show Billing and Growth, which were removed. The current page is a lavender pill. The main action button is on the right.
3. Page title area on `muted`, then the white content. On pages from the menu, the section's menu icon stands before the title (desktop only).

**Phone (below 768px):** no top menu. A fixed bottom menu has Home, Schedule, Patients, Dues, More. More opens a small menu with Payments. The page title and main action are at the top.

The logo is `public/logo.png`. The pictures show an older logo and clinic name.

## 3. Components

| Need | Use |
|---|---|
| Add patient, Book appointment, Reschedule, Record payment | One form component shown in `Dialog` on desktop and `Drawer` (from the bottom) on phones |
| Patient search, treatment search | `Combobox`, or `Popover` + `Command` |
| Medical history | Multi-select built from `Popover` + checkboxes, with chosen items as `Badge` |
| WhatsApp, walk-in, online | `Switch` |
| Status | `Badge` with one variant per status |
| Patient list on desktop | `Table` |
| "..." menu | `DropdownMenu` |
| Confirm cancelling | `AlertDialog`, or the small in-menu confirmation in picture 06b |
| Confirmation messages | `Sonner` |
| Date | `Popover` + `Calendar`, or a native date input |
| Day dial, time wheel, visit progress, today's timeline, visit path | Custom components (sections 5, 6, 7, 4, 10) |

Icons are from `lucide-react`, 16-18px, stroke width 2.

On phones a drawer leaves the top 72px of the page visible, scrolls inside, and keeps its buttons fixed at the bottom. If a partly filled form is dismissed, ask before discarding it.

## 4. Home (`/`), pictures 01

- Greeting that follows the time of day, today's date, **Add patient** and **Book appointment**.
- When the appointments can't be loaded: "Appointments couldn’t be loaded" with **Try again**. Never show made-up data.
- **Today's timeline:** one box per appointment in time order, showing its time. Violet = completed, amber = waiting, stripes = coming up, grey = did not come. Clicking a box opens the appointment. One row on desktop, rows of six on phones. Leave out cancelled appointments.
- **Four numbers** under it: Completed, Waiting now, Coming up, Did not come. Their small colour squares double as the key to the timeline.
- **Waiting now** (status Arrived), longest wait first, on a tinted block: minutes waited, name, treatments, health alert, **Complete visit**. 30 minutes or more uses `wait-late`.
- **Coming up** (status Booked, today): time, name, treatments, **Call**, **Mark as arrived**.
- **Follow up:** missed or cancelled patients with no later booking: **Call**, **Rebook**. Rebook opens the booking window with the patient filled in.
- **This week:** appointments per day Monday to Sunday, new and returning patients, five most booked treatments.
- No money on this page.
- These lists share the same columns: a fixed left column (92px desktop, 62px phone), then name, then actions.
- Every list has an empty message, for example "Nobody is waiting right now".

## 5. Schedule (`/schedule`), pictures 04

- The date is the title, followed by a **Today** badge. On any other day the badge is replaced by **Back to today** (on phones, a floating button above the bottom menu).
- **Day dial:** the selected day is large and navy in the centre, and the days on each side get smaller. 6 days each side on desktop, 3 on phones. Click a day to select it. Arrows move one day on desktop and one week on phones. Phones also swipe. Days with no bookings have stripes. Today is always labelled.
- Appointments with the latest time at the top (the pictures show the earliest first): time, patient, treatments, status. The whole row opens the appointment.
- Show all appointments for the day. The "Showing 6 of 11" footer is only there because the sample data was incomplete.
- There is one doctor, so there are no doctor names, tabs or filters anywhere.

## 6. Book appointment, pictures 05

| Field | Rule |
|---|---|
| Patient | Required. Search by name or phone, showing both. Then a card with **Change**. Filled in when opened from a patient or from Rebook |
| Date | Required. Today or later. Starts on the day being viewed |
| Time | Required. Any minute. There are no slots |
| Walk-in, Online | Two independent switches, both off by default |
| Additional notes | Optional |
| Treatments | Optional, one or more. Removable rows with price, total below. An added treatment shows "Added" and cannot be added twice |

- **Never ask for a duration, doctor or category.**
- **Time wheel:** hour, minute and AM/PM columns like a phone alarm. Hours and minutes loop. The button reads "Set 6:20 PM". Support swipe, mouse drag, scroll, click and arrow keys.
- On desktop the time field also accepts typing: `1120am`, `5:30 pm`, `17:05`. Without AM or PM, 1-7 means PM and 8-11 means AM.
- **Same time as another appointment:** show "Vikas Iyer is already booked at 11:20 AM". Warn only, do not block.
- **Time already passed today:** block it, unless Walk-in is on.
- After saving, go to that day in the schedule and show a confirmation.

## 7. Appointment page (`/appointments/[id]`), pictures 06

- Back link, name, status, Walk-in and Online tags, date, time, phone, **Call**, "..." menu and the main button.
- **Progress:** Booked > Arrived > Completed. Main button: Booked shows **Mark as arrived**, Arrived shows **Complete visit**, Completed shows none.
- **"..." menu:** shows only what the current status allows. Booked: Reschedule, Did not come, Cancel appointment (asks first). Arrived: Cancel appointment. Completed, cancelled and missed visits have no menu. Picture 06b shows more than this.
- **Complete visit**, here and on Home, opens a small window with an optional Remark (up to 1,000 characters) before the visit is completed. No picture.
- **Remark** (completed visits only): how the visit went, with **Add remark** or **Edit** at any time after. It is separate from the appointment notes, which are locked after completion. It stands on a lavender (`accent`) background.
- Rescheduling to another day sets the status back to Booked.
- **Health alerts:** allergies, conditions and current medicines. With nothing recorded, show "Nothing recorded yet. Check with the patient before treatment." Never write "None", because nothing recorded does not mean there are no allergies. On phones this comes before treatments.
- Treatments (add, remove, total), editable notes, patient details and past visits.
- Both the doctor and the receptionist can see everything here.
- **Charge** (completed visits only, no picture): what the treatments came to, the discount, paid and still due. **Change or discount** opens a small window with Charge, Discount and an optional Reason. What is already paid can't be taken off.
- A charge that was changed has the tag "Changed by hand" and "Was ₹7,000 from the treatments", with the date and reason of the last change. One that was added to a visit without a charge has "Entered by hand". Setting the original amount again, without a discount, removes the label. The breakdown on the Dues page says it too.
- No prescriptions or photos. Payments are recorded from Patients, Dues and the profile.

## 8. Patients (`/patients`), pictures 02

- Tabs: All, Pending dues, Opted out. Search by name, phone or locality. Sort by name, last visit or balance.
- Desktop is a table, phone is a list.
- **Collect** opens Record payment (section 11). On phones, patients with dues have a **Collect ₹25,180** button in their row. The rest of the row opens the profile.

## 9. Add patient, pictures 03

| Field | Rule |
|---|---|
| Full name | Required |
| Phone number | Required, exactly 10 digits, shown with +91. Drop non-digits and a pasted +91 |
| Gender | Required: Female, Male, Other |
| Date of birth | Optional, not in the future |
| Blood group | Optional: A+, A-, B+, B-, AB+, AB-, O+, O- |
| Email address | Optional, checked only if filled in |
| Locality | Optional |
| Medical history | Optional, choose several |
| Allergies, Current medications, Medical notes | Optional text |
| Opt out of WhatsApp communication | Switch, **on by default** |

- The line under the switch follows its state: "This patient won't get WhatsApp messages" or "This patient will get WhatsApp messages".
- Sample medical conditions: diabetes, high blood pressure, thyroid disorder, asthma, heart disease, epilepsy, bleeding disorder, eczema, psoriasis, keloid scarring. Confirm the list with the owner.

**Error messages:** "Enter the patient's full name", "Enter a 10-digit phone number", "Select a gender", "Enter an email like name@example.com", "Choose a patient", "Choose a date", "Choose a time". Show them under the field after submitting, focus the first one, and clear each as it is corrected.

## 10. Patient profile (`/patients/[id]`), pictures 07

- Opens from the Patients list and from **View profile** on an appointment.
- **Top:** back link, initials, name, gender, age, blood group, phone, and the allergy line. With no allergies recorded, show "Allergies not recorded". Actions: **WhatsApp**, **Call**, edit, and **Book appointment** with this patient filled in.
- **WhatsApp** opens `https://wa.me/91<phone>`. If the patient opted out, disable it and label it "WhatsApp off".
- **Visit path (custom component):** one point per appointment in date order, whatever its status, equally spaced, joined by a curved line. Violet tick = completed, white X = did not come, grey = cancelled, clock = booked. When there are more on one day, the time is shown too. The selected point has a ring. A dotted line leads to the next visit. It doesn't pulse. With nothing booked, it leads to a dashed **Book** point. It scrolls sideways when there is no room and starts at the latest visit. The line draws itself once on load. No motion with `prefers-reduced-motion`.
- The height of the points is decoration only and carries no data.
- Title: "9 visits since February". With 3 or more completed visits, also "Usually comes every 6 weeks" (average gap between completed visits, in weeks).
- **Pending dues**, only for a patient who owes money: at the top of the right column, above Details, with "₹25,180", "3 visits, oldest 6 November" and **Collect**, which opens Record payment (section 11). On phones and tablets it is one button, "₹25,180 due", in the top bar or beside WhatsApp and Call. It never moves or narrows the visit panels. The pictures don't show it.
- **Previous visit** panel: the selected visit's date, time, status, treatments and note, with arrows to step through visits. Selecting a point on the path changes it. Titles: "Previous visit" for the latest, "Visit 5 of 9" for others, "Missed visit" for a no-show.
- **Next visit** panel, navy: "Today", "Tomorrow" or "In 2 days", full date and time, treatment, **Reschedule**. With nothing booked: "Nothing booked", a suggested date from the usual gap when known, and **Book next visit**.
- **Appointments** list with filters All, Upcoming, Visits, Missed. Newest first, five rows, then "Show all 11". A row shows the treatment with its Walk-in or Online tag after a vertical bar (violet, or grey for cancelled and missed ones), and the treatment total on desktop (not for cancelled or missed ones). It opens the appointment.
- **Details**, with "Not recorded" for anything missing, and the WhatsApp opt-out switch.
- **Treatments so far:** a count per treatment with a bar. Treatments have no icons anywhere; the pictures still show them. Show it from two completed visits.
- On phones, Next visit comes before Previous visit, and WhatsApp, Call and Book stay fixed at the bottom.
- Do not add tags such as Loyal, print slip, invoices, prescriptions, consent forms, packages or scans.

## 11. Record payment, pictures 08

One form, in a `Dialog` on desktop (580px wide) and a `Drawer` on phones.

| Field | Rule |
|---|---|
| Payment for | Each unpaid visit with date, treatment and pending amount. Default "All pending visits", which pays the oldest first. With one unpaid visit, show it without a dropdown. Changing it resets the amount |
| Amount received | Whole rupees (paise only when the dues have them), starts at the full pending amount. Keep Indian commas while typing without moving the cursor |
| Quick amounts | Full, Half, ₹500, ₹1,000, ₹2,000. Hide fixed amounts that are not less than the pending amount |
| Paid by | UPI (default), Cash, Card, Bank, Cash + UPI |
| Cash + UPI | Two amounts. Typing one fills in the other, so they always add up to the amount received |
| Date | Today by default, not in the future. Uses the app's own calendar, not the browser's date field in the pictures |
| Note | Optional |

- **Balance bar:** the share being paid, with "Pending ₹9,000" and "₹3,000 left after this" or "Fully paid after this".
- The Save button shows the amount: "Save ₹6,000".
- Errors: "Enter the amount received", "Only ₹9,000 is pending", "Enter both a cash and a UPI amount", "Choose a date", "Date can't be in the future".
- After saving, show "₹6,000 received from Pallavi Gupta" and update the balance and the Dues count.
- On the server: check the rules again, work out the pending amount there, save the payment in one transaction, and prevent double saving. Store cash and UPI parts separately, when it was saved and, once there is sign-in, who saved it. The split across visits is worked out from the selected visit and the oldest-first rule, not stored.
- A saved payment is never edited. A mistake is cancelled on the Payments page (section 13). Do not add receipts or invoices.

## 12. Pending dues (`/dues`), pictures 09

The receptionist sees who owes money, how much and for how long, then collects it.

- **Title:** "Pending dues", with the Dues icon before it on desktop. Below it: "₹1,93,504 across 21 patients", with the amount larger and darker. This is the only total on the page.
- **Sort:** Amount (highest first, default), Oldest, A–Z. Changing it goes back to page 1.
- **No summary boxes, day groups or charts.** The list starts directly below the title.

Each row:

| Part | Rule |
|---|---|
| Name | Initials and full name. Long names wrap, never cut off. Archived patients who still owe money get a small "Archived" tag |
| Breakdown | "View breakdown" with a solid arrow, "Hide breakdown" when open. The pictures show the number of visits and days here instead |
| Amount | Total still unpaid, with Indian commas. Must fit ₹12,34,567 |
| WhatsApp | The same button as on the profile, also "WhatsApp off" for patients who opted out. Pressing it only says that it isn't available yet, until reminders and notifications are built. The pictures call it Remind |
| Collect | Opens Record payment (section 11) for that patient |
| Rest of the row | Opens the patient's profile. Back returns to Dues |

- **Breakdown:** opens a list of visits below the row. Each visit has its date, treatments, "Paid", "Part paid" or "Not paid", and what is still due. Part paid ones also say "₹2,000 of ₹7,500 paid". Unpaid visits come first, oldest first, then the latest 3 paid ones with "Show 4 more paid visits". A charge that was changed by hand and a discount are mentioned. Nothing else goes in it. The pictures don't show it.
- **Phone:** a **Payments** button at the top right opens the Payments page (picture 10h), with the total on its own line below. Name and amount on the first line, "View breakdown" below, then WhatsApp and Collect side by side, 44px high. The three sort options share one row.
- **Pages:** 20 patients each, "Showing 1–20 of 21", Previous and Next. Sort and split into pages on the server.
- **After a payment:** update the row, the total and the Dues count in the menu. A fully paid patient leaves the list. If the last patient on a page leaves, show the previous page.
- **Nobody owes anything:** "No pending dues". Hide the total, sort and Dues count.
- **Loading:** grey placeholder rows. **Error:** "Dues couldn't be loaded" with Try again.
- The total and the count in the menu cover every patient with dues, including archived ones, not only the current page.
- An archived patient's profile shows the Archived tag and **Collect**, without editing or booking.

## 13. Payments (`/payments`), pictures 10

Every payment received on a day, so the receptionist can match the cash drawer in the evening and cancel mistakes. Records only: no invoices, bills or receipts. No charts.

- **Opens from:** the desktop menu, and the Payments button on Dues on phones. On phones it has a back arrow to Dues, and Dues stays highlighted in the bottom menu.
- **Day picker:** previous arrow, date, next arrow. Text: "Today, 29 December", "Yesterday, 28 December", "Saturday, 26 December". Pressing the date opens the calendar (picture 10i), weeks start on Monday. Future days can't be chosen and the next arrow is off on today. Other days show a **Today** button.
- **Totals:** "Received" is the largest number, then UPI, Cash, Card and Bank. Cash has a light violet background because it is matched with the drawer. A split payment adds its cash part to Cash and its UPI part to UPI. Cancelled payments never count.

Each row, newest first:

| Part | Rule |
|---|---|
| Time | When it was saved, such as "5:25 PM" |
| Patient | Initials and name. The name is a violet link to the profile. Long names wrap |
| Paid by | UPI, Cash, Card or Bank. A split is one row: "Cash ₹5,000 + UPI ₹2,500" |
| Note | Only when there is one, grey |
| Amount | Indian commas. Must fit ₹12,34,567 |
| "..." menu | One item: **Cancel payment**, in red |

- **Cancelled rows** stay in place with a "Cancelled" tag, the reason, and the amount crossed out. They have no menu.

**Cancel window**
- "Cancel this payment?", then patient, amount, paid by and date.
- "₹10,450 will be added back to Arjun Mehta's dues. The payment stays in the list as cancelled."
- Reason, required: Wrong amount, Wrong patient, Entered twice, Other. Other opens a text field, also required.
- Errors: "Choose a reason" and, for an empty Other, "Write the reason".
- **Keep payment** (outlined), and **Cancel payment** filled navy (`primary`), like the main button in every other window. Not red. Escape closes the window without cancelling.
- Then show "Payment cancelled. ₹10,450 is due again" and update the row, the totals and the Dues count.
- Payments can't be edited and cancelling can't be undone. To correct one, cancel it and record it again.

**On the server**
- Never delete a payment. Save when it was cancelled, the reason and, once there is sign-in, who did it.
- Dues are worked out from visits minus payments that aren't cancelled, so cancelling brings them back by itself. Cancelling the same payment twice is refused.
- A payment belongs to the day chosen in Record payment. The time shown is when it was saved. When that was on another day, the day is shown too: "Saved 31 Dec, 5:25 PM". Use Asia/Kolkata for days.

**Other states:** "No payments on this day", grey placeholder rows while loading, and "Payments couldn't be loaded" with Try again. The day picker stays usable in all of them.

## 14. Data

Suggested types. If the project already has a schema, keep it and map to it.

```ts
type Gender = "female" | "male" | "other"
type BloodGroup = "A+" | "A-" | "B+" | "B-" | "AB+" | "AB-" | "O+" | "O-"
type AppointmentStatus = "booked" | "arrived" | "completed" | "no_show" | "cancelled"

interface Patient {
  id: string
  fullName: string
  phone: string // 10 digits
  gender: Gender
  dateOfBirth?: string // YYYY-MM-DD
  bloodGroup?: BloodGroup
  email?: string
  locality?: string
  medicalHistory: string[]
  allergies?: string
  currentMedications?: string
  medicalNotes?: string
  whatsappOptOut: boolean // default true in the form
}

interface Treatment { id: string; name: string; price: number | null } // rupees

interface Appointment {
  id: string
  patientId: string
  startsAt: string // ISO, shown in Asia/Kolkata
  status: AppointmentStatus
  isWalkIn: boolean
  isOnline: boolean
  notes?: string
  treatments: { treatmentId: string; name: string; price: number | null }[] // price copied at booking
  arrivedAt?: string // set on Mark as arrived, used for waiting time
}
```

- Prices use `Intl.NumberFormat("en-IN")`, for example ₹14,160.
- If any price is missing, show "Price missing" instead of a wrong total.
- Patient records are private health data. Keep them behind sign-in, check access on the server, and keep them out of logs and URLs.

## 15. Accessibility

- Text contrast of at least 4.5:1. The theme colours already meet this, so do not lighten them.
- Every input has a visible label, and every icon-only button has an `aria-label`.
- Status is always written as text, never shown by colour alone.
- Everything works by keyboard, with a visible focus ring.
- Respect `prefers-reduced-motion`.

## 16. Not decided yet: ask, do not invent

- Invoices and receipts
- Who is allowed to cancel a payment. Until decided, anyone who can record one can cancel it
- Editing a patient (use the Add patient form with the values filled in, unless the owner says otherwise)
- Reports, Settings, More, Import, and reminders and notifications, with the wording of each message
- Full treatment list with prices
- Whether treatments lock after a visit is completed
