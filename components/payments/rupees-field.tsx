import { useLayoutEffect, useRef } from "react";

import { Input } from "@/components/ui/input";
import { cleanAmount, cursorPosition, withCommas } from "@/lib/rupee-input";
import { cn } from "@/lib/utils";

/** An amount that gets its commas while it is typed. */
export function RupeesField({
  value,
  onChange,
  allowPaise,
  large,
  className,
  ...props
}: Omit<React.ComponentProps<typeof Input>, "value" | "onChange" | "type"> & {
  /** Without commas. */
  value: string;
  onChange: (amount: string) => void;
  allowPaise: boolean;
  large?: boolean;
}) {
  const input = useRef<HTMLInputElement>(null);
  /** How many digits are behind the cursor, from a change until it is shown. */
  const behind = useRef<number | null>(null);
  const shown = withCommas(value);

  // Runs after every change, also one that leaves the text the same
  useLayoutEffect(() => {
    if (behind.current === null || !input.current) return;

    const position = cursorPosition(shown, behind.current);
    behind.current = null;
    input.current.setSelectionRange(position, position);
  });

  return (
    <div className="relative">
      <span
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-muted-foreground",
          large ? "text-[26px]" : "text-lg"
        )}
      >
        ₹
      </span>
      <Input
        {...props}
        ref={input}
        type="text"
        inputMode={allowPaise ? "decimal" : "numeric"}
        autoComplete="off"
        // Keeps its own text size on phones, see globals.css
        data-large-text
        value={shown}
        onChange={(event) => {
          const { value: text, selectionStart } = event.target;
          const cursor = selectionStart ?? text.length;
          let before = text.slice(0, cursor);
          let after = text.slice(cursor);

          // Only a comma was deleted, so delete the digit next to it
          if (
            text.length < shown.length &&
            cleanAmount(text, allowPaise) === value
          ) {
            const { inputType } = event.nativeEvent as InputEvent;
            if (inputType === "deleteContentForward") after = after.slice(1);
            else before = before.slice(0, -1);
          }

          behind.current = after.replace(/,/g, "").length;
          onChange(cleanAmount(before + after, allowPaise));
        }}
        className={cn(
          "font-medium tabular-nums",
          large
            ? "h-15 pr-3.5 pl-[38px] text-[26px] md:text-[26px]"
            : "h-12 pr-3.5 pl-8 text-lg md:text-lg",
          className
        )}
      />
    </div>
  );
}
