"use client";

import { Combobox } from "@base-ui/react";
import { Search } from "lucide-react";

import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

/**
 * A search box with a list to pick from. The parent filters the items, and
 * keeps what was picked.
 */
export function SearchPicker<Item extends { id: string; name: string }>({
  items,
  query,
  onQueryChange,
  onPick,
  isDisabled,
  message,
  listLabel,
  side = "bottom",
  itemClassName,
  renderItem,
  ...inputProps
}: Omit<
  React.ComponentProps<typeof Input>,
  "value" | "onChange" | "defaultValue"
> & {
  items: Item[];
  query: string;
  onQueryChange: (query: string) => void;
  onPick: (item: Item) => void;
  isDisabled?: (item: Item) => boolean;
  /** Shown instead of an empty list. */
  message: string;
  listLabel: string;
  side?: "top" | "bottom";
  itemClassName?: string;
  renderItem: (item: Item) => React.ReactNode;
}) {
  return (
    <Combobox.Root
      items={items}
      filter={null}
      value={null}
      onValueChange={(item: Item | null) => {
        if (item) onPick(item);
      }}
      inputValue={query}
      onInputValueChange={(next, details) => {
        // Picking would otherwise write the name into the box
        if (details.reason !== "item-press") onQueryChange(next);
      }}
      itemToStringLabel={(item: Item) => item.name}
      isItemEqualToValue={(a: Item, b: Item) => a.id === b.id}
      autoHighlight
    >
      <div className="relative">
        <Search
          aria-hidden="true"
          className="pointer-events-none absolute top-3.5 left-[13px] size-4 text-muted-foreground"
        />
        <Combobox.Input
          {...inputProps}
          render={<Input className="pl-[38px]" />}
        />
      </div>

      <Combobox.Portal>
        <Combobox.Positioner
          side={side}
          sideOffset={6}
          align="start"
          className="isolate z-50"
        >
          <Combobox.Popup className="max-h-[min(258px,var(--available-height))] w-(--anchor-width) overflow-y-auto overscroll-contain rounded-[14px] border border-input bg-popover p-1.5 text-base leading-5 text-popover-foreground shadow-xl shadow-primary/15 outline-hidden md:text-[15px]">
            <Combobox.Empty>
              <p className="px-3 py-[18px] text-muted-foreground">{message}</p>
            </Combobox.Empty>
            <Combobox.List aria-label={listLabel}>
              {(item: Item) => (
                <Combobox.Item
                  key={item.id}
                  value={item}
                  disabled={isDisabled?.(item)}
                  className={cn(
                    "flex w-full cursor-pointer items-center rounded-[9px] outline-hidden select-none data-disabled:cursor-default data-disabled:text-muted-foreground data-highlighted:bg-secondary",
                    itemClassName
                  )}
                >
                  {renderItem(item)}
                </Combobox.Item>
              )}
            </Combobox.List>
          </Combobox.Popup>
        </Combobox.Positioner>
      </Combobox.Portal>
    </Combobox.Root>
  );
}
