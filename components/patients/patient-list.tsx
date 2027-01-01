import { ArrowDown, ArrowUp, ChevronRight } from "lucide-react";
import Link from "next/link";

import { PatientAvatar } from "@/components/patients/patient-avatar";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { notAvailable } from "@/lib/not-available";
import {
  canSortBy,
  formatLastVisit,
  formatPhone,
  formatRupees,
  type PatientQuery,
  type PatientRow,
  type PatientSort,
} from "@/lib/patients";
import { cn } from "@/lib/utils";

const profileHref = ({ id }: PatientRow) => `/patients/${id}`;

/** Shown where the API doesn't send a value yet. */
function Unknown() {
  return (
    <span className="text-muted-foreground">
      <span aria-hidden="true">–</span>
      <span className="sr-only">Not available yet</span>
    </span>
  );
}

function LastVisit({ patient }: { patient: PatientRow }) {
  if (patient.lastVisit === undefined) return <Unknown />;
  if (patient.lastVisit === null) return "No visits yet";
  return formatLastVisit(patient.lastVisit);
}

function SortableHead({
  label,
  by,
  sort,
  onSort,
  className,
}: {
  label: string;
  by: PatientSort;
  sort: PatientQuery["sort"];
  onSort: (by: PatientSort) => void;
  className?: string;
}) {
  const order = sort?.by === by ? sort.order : null;
  const Arrow = order === "asc" ? ArrowUp : ArrowDown;

  return (
    <TableHead
      scope="col"
      aria-sort={
        order ? (order === "asc" ? "ascending" : "descending") : undefined
      }
      className={cn("h-11 px-3 font-normal", className)}
    >
      <button
        type="button"
        onClick={() =>
          canSortBy(by) ? onSort(by) : notAvailable(`Sorting by ${label.toLowerCase()}`)
        }
        className="inline-flex h-8 items-center gap-1 rounded-md text-sm text-body-soft hover:text-accent-foreground focus-visible:outline-3 focus-visible:outline-ring/45"
      >
        {label}
        {order && <Arrow aria-hidden="true" className="size-3.5" />}
      </button>
    </TableHead>
  );
}

export function PatientTable({
  patients,
  sort,
  onSort,
  onCollect,
}: {
  patients: PatientRow[];
  sort: PatientQuery["sort"];
  onSort: (by: PatientSort) => void;
  onCollect: (patient: PatientRow) => void;
}) {
  return (
    <Table className="min-w-[700px] table-fixed text-[15px] tabular-nums">
      <TableHeader className="bg-muted">
        <TableRow className="hover:bg-transparent">
          <SortableHead
            label="Patient"
            by="name"
            sort={sort}
            onSort={onSort}
            className="xl:w-[32%]"
          />
          <TableHead
            scope="col"
            className="w-[19%] px-3 text-center text-sm font-normal text-body-soft"
          >
            Phone
          </TableHead>
          <SortableHead
            label="Last visit"
            by="lastVisit"
            sort={sort}
            onSort={onSort}
            className="w-[17%] text-center"
          />
          <SortableHead
            label="Balance due"
            by="balance"
            sort={sort}
            onSort={onSort}
            className="w-[16%] text-center"
          />
          <TableHead scope="col" className="w-[150px] xl:w-[16%]">
            <span className="sr-only">Actions</span>
          </TableHead>
        </TableRow>
      </TableHeader>

      <TableBody>
        {patients.map((patient) => (
          <TableRow
            key={patient.id}
            className="relative h-[60px] border-row-border hover:bg-surface-tint/50 [tbody_&:last-child]:border-b"
          >
            <TableHead scope="row" className="px-3">
              <span className="flex items-center gap-3">
                <PatientAvatar
                  name={patient.name}
                  className="size-9 rounded-lg text-xs text-body-soft"
                />
                <span className="truncate" title={patient.name}>
                  {patient.name}
                </span>
              </span>
            </TableHead>
            <TableCell className="px-3 text-center">
              <a
                href={`tel:+91${patient.phone}`}
                className="relative z-1 text-body-soft hover:text-accent-foreground"
              >
                {formatPhone(patient.phone)}
              </a>
            </TableCell>
            <TableCell className="px-3 text-center text-body-soft">
              <LastVisit patient={patient} />
            </TableCell>
            <TableCell className="px-3 text-center">
              {patient.balanceDue === undefined ? (
                <Unknown />
              ) : patient.balanceDue > 0 ? (
                <span className="font-medium">
                  {formatRupees(patient.balanceDue)}
                </span>
              ) : (
                <span className="text-muted-foreground">No dues</span>
              )}
            </TableCell>
            <TableCell className="pr-2 pl-3">
              <div className="flex items-center justify-end gap-2">
                {!!patient.balanceDue && (
                  <Button
                    variant="outline"
                    size="sm"
                    aria-label={`Collect dues from ${patient.name}`}
                    onClick={() => onCollect(patient)}
                    className="relative z-1 font-medium text-brand hover:text-brand"
                  >
                    Collect
                  </Button>
                )}
                {/* Covers the whole row. It can't move when pressed, because then
                    it would only cover itself */}
                <Link
                  href={profileHref(patient)}
                  aria-label={`Open ${patient.name}`}
                  className={cn(
                    buttonVariants({ variant: "ghost", size: "icon-sm" }),
                    "text-muted-foreground after:absolute after:inset-0 active:not-aria-[haspopup]:translate-none"
                  )}
                >
                  <ChevronRight />
                </Link>
              </div>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

export function PatientPhoneList({
  patients,
  onCollect,
}: {
  patients: PatientRow[];
  onCollect: (patient: PatientRow) => void;
}) {
  return (
    <ul>
      {patients.map((patient) => (
        <li
          key={patient.id}
          className="relative flex min-h-[78px] items-center gap-3 border-b border-row-border px-4 py-2"
        >
          <PatientAvatar
            name={patient.name}
            className="size-10 rounded-[12px] text-[13px] text-accent-foreground"
          />
          <span className="flex min-w-0 flex-1 flex-col gap-px">
            {/* Covers the whole row, except for the button */}
            <Link
              href={profileHref(patient)}
              className="truncate font-medium outline-hidden after:absolute after:inset-0 focus-visible:after:outline-3 focus-visible:after:-outline-offset-3 focus-visible:after:outline-ring/45"
            >
              {patient.name}
            </Link>
            <span className="text-[13px] leading-[18px] text-muted-foreground tabular-nums">
              {formatPhone(patient.phone)}
            </span>
            {patient.lastVisit !== undefined && (
              <span className="text-[13px] leading-4 text-muted-foreground">
                <LastVisit patient={patient} />
              </span>
            )}
          </span>
          {!!patient.balanceDue && (
            <Button
              variant="outline"
              aria-label={`Collect ${formatRupees(patient.balanceDue)} from ${patient.name}`}
              onClick={() => onCollect(patient)}
              className="relative z-1 h-11 border-timeline-completed px-3 text-sm font-medium text-brand tabular-nums hover:text-brand"
            >
              Collect {formatRupees(patient.balanceDue)}
            </Button>
          )}
        </li>
      ))}
    </ul>
  );
}
