import {
  Banknote,
  CreditCard,
  Landmark,
  type LucideProps,
} from "lucide-react";
import type { ComponentType } from "react";

import type { FormMode } from "@/lib/validations/payment-form.schema";

// Drawn like the other icons, which don't include these two
const ownIcon = (drawing: React.ReactNode) =>
  function OwnIcon({ className }: LucideProps) {
    return (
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
        {drawing}
      </svg>
    );
  };

/** A phone with a tick. */
const UpiIcon = ownIcon(
  <>
    <rect x="6" y="2" width="12" height="20" rx="2.5" />
    <path d="M11 18h2M9.5 9.5l2 2 3.5-4" />
  </>
);

/** Two arrows, one each way. */
const SplitIcon = ownIcon(<path d="M4 8h13l-3-3M20 16H7l3 3" />);

const modes: {
  id: FormMode;
  name: string;
  icon: ComponentType<LucideProps>;
}[] = [
  { id: "UPI", name: "UPI", icon: UpiIcon },
  { id: "CASH", name: "Cash", icon: Banknote },
  { id: "CARD", name: "Card", icon: CreditCard },
  { id: "BANK", name: "Bank", icon: Landmark },
  { id: "SPLIT", name: "Cash + UPI", icon: SplitIcon },
];

export function ModePicker({
  value,
  onChange,
}: {
  value: FormMode;
  onChange: (mode: FormMode) => void;
}) {
  return (
    <div className="grid grid-cols-6 gap-2 md:grid-cols-5">
      {modes.map(({ id, name, icon: Icon }) => (
        <button
          key={id}
          type="button"
          aria-pressed={value === id}
          onClick={() => onChange(id)}
          className="col-span-2 flex h-[62px] flex-col items-center justify-center gap-[5px] rounded-[12px] border border-outline-border bg-background px-1 text-sm whitespace-nowrap text-body-soft transition-colors nth-4:col-span-3 nth-5:col-span-3 hover:bg-surface-tint focus-visible:outline-3 focus-visible:outline-offset-1 focus-visible:outline-ring/45 aria-pressed:border-chart-4 aria-pressed:bg-accent aria-pressed:text-secondary-foreground md:col-span-1 md:nth-4:col-span-1 md:nth-5:col-span-1"
        >
          <Icon aria-hidden="true" className="size-5" />
          {name}
        </button>
      ))}
    </div>
  );
}
