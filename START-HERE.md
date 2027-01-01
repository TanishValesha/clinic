# How to use this with Claude Code

1. Copy the `design` folder into the main folder of your project in VS Code.
2. Open Claude Code in that project.
3. Paste prompt 1. When you're happy with the result, paste the next one.

Building one screen at a time gives a much better match than asking for everything at once.

## Prompt 1: setup

```
Read design/DESIGN.md and design/theme.css fully, and look at every image in design/screens.

First tell me what you found in this project: framework, Tailwind version, whether shadcn/ui is set up, and any existing data models. Then give me a short plan. Don't write code until I say yes.

After that, do the setup only:
- Set up shadcn/ui if it's missing, and add the components listed in DESIGN.md section 3. Use `npx shadcn@latest docs <component>` to check current usage.
- Merge design/theme.css into our main CSS file. It's written for Tailwind v4, so convert it if we're on v3.
- Install @fontsource-variable/google-sans and make it the default font.
- Build the page frame from section 2: desktop top bar and menu, and the phone bottom menu.
- Add a line to CLAUDE.md saying that all UI work must follow design/DESIGN.md.

Use theme tokens everywhere, never raw hex colours in components. Don't port the code in design/prototype. Use it only to check exact spacing and wording.
```

## Prompt 2: Patients

```
Build the Patients page and the Add patient form from sections 8 and 9 of design/DESIGN.md. Match the 02 and 03 images on desktop and phone. Use one form component inside a Dialog on desktop and a Drawer on phones, with react-hook-form and zod.

When done, run the app, take screenshots at 1440px and 390px wide, compare them with the images, and fix the differences.
```

## Prompt 3: Schedule

```
Build the Schedule page from section 5 of design/DESIGN.md, including the day dial as a reusable component. Match the 04 images. Then compare screenshots at 1440px and 390px and fix the differences.
```

## Prompt 4: Book appointment

```
Build the Book appointment form from section 6 of design/DESIGN.md, including the time wheel as a reusable component. Match the 05 images. Write tests for reading typed times, the same-time warning and the past-time rule. Then compare screenshots and fix the differences.
```

## Prompt 5: Appointment page

```
Build the appointment page from section 7 of design/DESIGN.md. Match the 06 images. Reuse the booking form's date and time fields for Reschedule. Write tests for every status change. Then compare screenshots and fix the differences.
```

## Prompt 6: Home

```
Build the Home page from section 4 of design/DESIGN.md using real data from the earlier screens. Match the 01 images. Then compare screenshots and fix the differences.
```

## Prompt 7: Patient profile

```
Build the patient profile from section 10 of design/DESIGN.md, including the visit path as a reusable component. Match the 07 images on desktop and phone, and handle patients with no visits and one visit. Link it from the Patients list and from View profile on the appointment page. Write tests for the usual gap, the suggested date and the "In 2 days" wording. Then compare screenshots and fix the differences.
```

## Prompt 8: Record payment

```
Build the Record payment window from section 11 of design/DESIGN.md. Match the 08 images on desktop and phone. Show me a short plan first, including any database changes. Write tests for paying the oldest visit first, the Cash + UPI split, paying too much and double saving. Then compare screenshots and fix the differences.
```

## Prompt 9: Dues

```
Build the Pending dues page from section 12 of design/DESIGN.md. Match the 09 images on desktop and phone, including the WhatsApp off, empty, loading and error ones. Reuse the Record payment window for Collect. Show me a short plan first. Write tests for the total, the day count, sorting, pages and a patient leaving the list once fully paid. Then compare screenshots and fix the differences.
```

## Prompt 10: Payments

```
Build the Payments page and the cancel window from section 13 of design/DESIGN.md. Match the 10 images on desktop and phone, and add the Payments button to Dues on phones. Show me a short plan first, including any database changes. Write tests for the day's totals, split payments, cancelled payments not counting, dues coming back after cancelling, and cancelling twice. Then compare screenshots and fix the differences.
```

## If something looks wrong

Point at the picture and name the difference, for example:

```
Compare the schedule page with design/screens/04-schedule-desktop.png. The centre day is too small and the side days should shrink more. Check the exact sizes in design/prototype/Schedule.html.
```
