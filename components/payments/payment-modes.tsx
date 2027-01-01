import { Banknote, CreditCard, Landmark, type LucideProps } from "lucide-react";
import type { ComponentType } from "react";

import type { PaymentMode } from "@/lib/day-payments";

/** A phone with a tick, drawn like the other icons, which don't include it. */
const UpiIcon = ({ className }: LucideProps) => (
  <svg
    aria-hidden="true"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={2}
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
  >
    <rect x="6" y="2" width="12" height="20" rx="2.5" />
    <path d="M11 18h2M9.5 9.5l2 2 3.5-4" />
  </svg>
);

export const modeIcons: Record<PaymentMode, ComponentType<LucideProps>> = {
  UPI: UpiIcon,
  CASH: Banknote,
  CARD: CreditCard,
  BANK: Landmark,
};
