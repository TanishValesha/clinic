import {
  Calendar,
  House,
  IndianRupee,
  type LucideIcon,
  Users,
  Wallet,
} from "lucide-react";

/** The icons of the sections, the same in the menu and in the page title. */
export const sectionIcons = {
  home: House,
  schedule: Calendar,
  patients: Users,
  dues: Wallet,
  payments: IndianRupee,
} satisfies Record<string, LucideIcon>;

/** Goes inside the page title. Phones have the logo there instead. */
export function PageIcon({ section }: { section: keyof typeof sectionIcons }) {
  const Icon = sectionIcons[section];

  return (
    <Icon aria-hidden="true" className="size-[30px] shrink-0 max-md:hidden" />
  );
}
