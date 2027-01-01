"use client";

import { ChartColumn, LayoutGrid, type LucideIcon, Menu } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { type ComponentType, Suspense } from "react";

import { sectionIcons } from "@/components/layout/page-icon";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useDuesCount } from "@/hooks/use-dues-count";
import { notAvailable } from "@/lib/not-available";
import { cn } from "@/lib/utils";

interface NavItem {
  label: string;
  icon: LucideIcon;
  /** Left out for sections that are not designed yet. */
  href?: string;
  /** Other paths that belong to this section. */
  also?: string;
}

const home: NavItem = { label: "Home", icon: sectionIcons.home, href: "/" };
const schedule: NavItem = {
  label: "Schedule",
  icon: sectionIcons.schedule,
  href: "/schedule",
  also: "/appointments",
};
const patients: NavItem = {
  label: "Patients",
  icon: sectionIcons.patients,
  href: "/patients",
};
const dues: NavItem = { label: "Dues", icon: sectionIcons.dues, href: "/dues" };
const payments: NavItem = {
  label: "Payments",
  icon: sectionIcons.payments,
  href: "/payments",
};

const desktopItems: NavItem[] = [
  home,
  schedule,
  patients,
  dues,
  payments,
  { label: "Reports", icon: ChartColumn },
  { label: "More", icon: LayoutGrid },
];

const phoneItems: NavItem[] = [
  home,
  schedule,
  patients,
  // Payments opens from Dues and More, because there is no room for it here
  { ...dues, also: payments.href },
];

/** What the More button on phones opens. */
const phoneMoreItems = [payments];

function isCurrent({ href, also }: NavItem, pathname: string) {
  if (!href) return false;
  if (href === "/") return pathname === "/";

  return [href, also].some(
    (path) => path && (pathname === path || pathname.startsWith(`${path}/`))
  );
}

function NavEntry({
  item,
  current,
  className,
  children,
}: {
  item: NavItem;
  current: boolean;
  className: string;
  children: React.ReactNode;
}) {
  if (!item.href) {
    return (
      <button
        type="button"
        className={className}
        onClick={() => notAvailable(item.label)}
      >
        {children}
      </button>
    );
  }

  return (
    <Link
      href={item.href}
      aria-current={current ? "page" : undefined}
      className={className}
    >
      {children}
    </Link>
  );
}

const focusRing =
  "focus-visible:outline-3 focus-visible:-outline-offset-3 focus-visible:outline-ring/45";

interface ItemsProps {
  pathname: string;
}

function DesktopItems({ pathname }: ItemsProps) {
  const duesCount = useDuesCount();

  return (
    <nav aria-label="Main" className="flex min-w-0 gap-1 overflow-x-auto">
      {desktopItems.map((item) => {
        const current = isCurrent(item, pathname);

        return (
          <NavEntry
            key={item.label}
            item={item}
            current={current}
            className={cn(
              "flex h-10 shrink-0 items-center gap-2 rounded-lg px-3.5",
              focusRing,
              current
                ? "bg-accent font-medium text-accent-foreground"
                : "text-body-soft hover:bg-secondary"
            )}
          >
            <item.icon aria-hidden="true" className="size-4" />
            {item.label}
            {item.href === dues.href && !!duesCount && (
              <span className="min-w-5 rounded-full bg-brand px-1.5 text-center text-xs leading-5 text-brand-foreground tabular-nums">
                {duesCount}
              </span>
            )}
          </NavEntry>
        );
      })}
    </nav>
  );
}

const phoneEntry = cn(
  "flex h-12 flex-col items-center justify-center gap-1 rounded-lg",
  focusRing
);

function PhoneMore({ pathname }: ItemsProps) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className={cn(
          phoneEntry,
          "text-body-soft aria-expanded:text-accent-foreground"
        )}
      >
        <Menu aria-hidden="true" className="size-5" />
        More
      </DropdownMenuTrigger>
      <DropdownMenuContent
        side="top"
        align="end"
        sideOffset={10}
        className="w-[200px] rounded-[14px] border border-input p-1.5 shadow-xl shadow-primary/15 ring-0"
      >
        {phoneMoreItems.map((item) => (
          <DropdownMenuItem
            key={item.label}
            className="min-h-12 gap-3 rounded-[9px] px-3 text-base"
            render={
              <Link
                href={item.href!}
                aria-current={isCurrent(item, pathname) ? "page" : undefined}
              />
            }
          >
            <item.icon aria-hidden="true" className="size-[18px] text-brand" />
            {item.label}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function PhoneItems({ pathname }: ItemsProps) {
  const duesCount = useDuesCount();

  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-5 border-t bg-muted px-2 pt-1.5 pb-[max(14px,env(safe-area-inset-bottom))] text-xs leading-4 font-medium md:hidden"
    >
      {phoneItems.map((item) => {
        const current = isCurrent(item, pathname);

        return (
          <NavEntry
            key={item.label}
            item={item}
            current={current}
            className={cn(
              phoneEntry,
              current ? "text-accent-foreground" : "text-body-soft"
            )}
          >
            <item.icon
              aria-hidden="true"
              className="size-5"
              strokeWidth={current ? 2.4 : 2}
            />
            {item.href === dues.href && duesCount
              ? `${item.label} ${duesCount}`
              : item.label}
          </NavEntry>
        );
      })}
      <PhoneMore pathname={pathname} />
    </nav>
  );
}

function WithPathname({ items: Items }: { items: ComponentType<ItemsProps> }) {
  return <Items pathname={usePathname()} />;
}

// The path of a page like /appointments/[id] isn't known when it is built, so
// its first HTML has the menu without the current section marked
export const DesktopNav = () => (
  <Suspense fallback={<DesktopItems pathname="" />}>
    <WithPathname items={DesktopItems} />
  </Suspense>
);

export const PhoneNav = () => (
  <Suspense fallback={<PhoneItems pathname="" />}>
    <WithPathname items={PhoneItems} />
  </Suspense>
);
