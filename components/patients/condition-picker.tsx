"use client";

import { ChevronDown } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { conditions } from "@/lib/validations/patient-form.schema";

export function ConditionPicker({
  id,
  labelId,
  value,
  onChange,
}: {
  id: string;
  labelId: string;
  value: string[];
  onChange: (value: string[]) => void;
}) {
  return (
    <Popover>
      <PopoverTrigger
        id={id}
        aria-labelledby={`${labelId} ${id}`}
        className="relative flex min-h-11 w-full flex-wrap items-center gap-1.5 rounded-lg border border-input bg-background py-[7px] pr-[38px] pl-3 text-left focus-visible:outline-3 focus-visible:outline-offset-1 focus-visible:outline-ring/45"
      >
        {value.length === 0 && (
          <span className="text-muted-foreground">Select conditions</span>
        )}
        {value.map((label) => (
          <Badge
            key={label}
            variant="secondary"
            className="h-[26px] rounded-[7px] bg-accent px-2 text-sm font-normal"
          >
            {label}
          </Badge>
        ))}
        <ChevronDown
          aria-hidden="true"
          className="absolute top-3.5 right-3 size-4 text-muted-foreground"
        />
      </PopoverTrigger>

      <PopoverContent
        role="group"
        aria-labelledby={labelId}
        align="start"
        sideOffset={6}
        className="grid max-h-[236px] w-(--anchor-width) grid-cols-[repeat(auto-fit,minmax(min(200px,100%),1fr))] gap-0 overflow-y-auto p-1.5 text-base leading-5 md:text-[15px]"
      >
        {conditions.map(({ label }) => (
          <label
            key={label}
            className="flex min-h-11 cursor-pointer items-center gap-2.5 rounded-md px-2.5 has-data-checked:bg-surface-tint"
          >
            <Checkbox
              checked={value.includes(label)}
              onCheckedChange={(checked) =>
                onChange(
                  checked
                    ? [...value, label]
                    : value.filter((item) => item !== label)
                )
              }
            />
            {label}
          </label>
        ))}
      </PopoverContent>
    </Popover>
  );
}
