import { LoadProblem } from "@/components/layout/load-problem";
import { shortWeekday, weekday } from "@/lib/days";
import type { summariseWeek } from "@/lib/home";
import { cn } from "@/lib/utils";

const headingStyle = "text-lg leading-6 font-medium";

const share = (count: number, most: number) =>
  most === 0 ? "0%" : `${(count / most) * 100}%`;

function barColor(day: string, today: string) {
  if (day === today) return "bg-chart-1";
  return day < today ? "bg-chart-2" : "bg-chart-3";
}

/** This week's numbers. There are no amounts of money on the Home page. */
export function WeekPanel({
  week: { total, days, patients, newPatients, topTreatments },
  today,
  newPatientsFailed,
  onRetry,
}: {
  week: ReturnType<typeof summariseWeek>;
  today: string;
  newPatientsFailed: boolean;
  onRetry: () => void;
}) {
  // One more than the busiest day, so that its bar doesn't fill the track
  const most = Math.max(...days.map(({ count }) => count)) + 1;
  const returning = newPatients === null ? null : patients - newPatients;

  return (
    <>
      <section aria-label="This week" className="flex flex-col gap-4">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className={headingStyle}>This week</h2>
          <span className="text-muted-foreground">
            {total} {total === 1 ? "appointment" : "appointments"}
          </span>
        </div>
        <ul aria-label="Appointments per day" className="flex gap-2">
          {days.map(({ day, count }) => {
            const isToday = day === today;

            return (
              <li
                key={day}
                aria-label={`${weekday(day)}${isToday ? ", today" : ""}: ${count}`}
                className="flex min-w-0 flex-1 flex-col items-center gap-1.5"
              >
                <span aria-hidden="true" className="font-medium tabular-nums">
                  {count}
                </span>
                <span className="flex h-[130px] w-full items-end overflow-hidden rounded-[12px] bg-stripes md:h-44">
                  <span
                    className={cn(
                      "w-full rounded-[12px]",
                      barColor(day, today)
                    )}
                    style={{ height: share(count, most) }}
                  />
                </span>
                <span
                  aria-hidden="true"
                  className={cn(
                    "text-sm leading-5",
                    isToday ? "font-medium" : "text-muted-foreground"
                  )}
                >
                  {isToday ? "Today" : shortWeekday(day)}
                </span>
              </li>
            );
          })}
        </ul>
      </section>

      <section
        aria-label="New and returning patients"
        className="flex flex-col gap-3"
      >
        <h2 className={headingStyle}>New and returning</h2>
        {newPatientsFailed ? (
          <LoadProblem
            text="New patients couldn’t be loaded"
            onRetry={onRetry}
          />
        ) : (
          <>
            <div aria-hidden="true" className="flex h-3 gap-[3px]">
              {(patients === 0 || newPatients === null) && (
                <span className="flex-1 rounded-[6px] bg-chart-5" />
              )}
              {newPatients !== null && newPatients > 0 && (
                <span
                  className="rounded-[3px] bg-chart-1 first:rounded-l-[6px] last:rounded-r-[6px]"
                  style={{ flex: newPatients }}
                />
              )}
              {returning !== null && returning > 0 && (
                <span
                  className="rounded-[3px] bg-chart-2 first:rounded-l-[6px] last:rounded-r-[6px]"
                  style={{ flex: returning }}
                />
              )}
            </div>
            <div className="flex justify-between gap-3">
              <span>
                <span className="font-medium">{newPatients ?? "–"}</span> new{" "}
                {newPatients === 1 ? "patient" : "patients"}
              </span>
              <span>
                <span className="font-medium">{returning ?? "–"}</span>{" "}
                returning
              </span>
            </div>
          </>
        )}
      </section>

      <section
        aria-label="Most booked treatments"
        className="flex flex-col gap-3.5"
      >
        <h2 className={headingStyle}>Most booked treatments</h2>
        {topTreatments.length === 0 ? (
          <p className="text-muted-foreground">
            No treatments booked this week
          </p>
        ) : (
          <ul className="flex flex-col gap-3.5">
            {topTreatments.map(({ name, count }) => (
              <li key={name} className="flex flex-col gap-1.5">
                <span className="flex justify-between gap-3">
                  <span className="min-w-0 wrap-anywhere">{name}</span>
                  <span className="font-medium tabular-nums">{count}</span>
                </span>
                <span
                  aria-hidden="true"
                  className="h-1.5 rounded-[3px] bg-chart-5"
                >
                  <span
                    className="block h-full rounded-[3px] bg-chart-4"
                    style={{ width: share(count, topTreatments[0].count) }}
                  />
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
