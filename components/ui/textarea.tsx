import * as React from "react"
import { cn } from "cn"

function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        "block h-[68px] min-h-[68px] resize-y w-full rounded-lg border border-input bg-background px-3 py-2.5 text-base leading-[22px] transition-colors focus-visible:outline-3 focus-visible:outline-offset-1 focus-visible:outline-ring/45 placeholder:text-muted-foreground disabled:cursor-not-allowed disabled:bg-input/50 disabled:opacity-50 aria-invalid:border-destructive md:text-[15px]/[22px] dark:bg-input/30 dark:disabled:bg-input/80 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40",
        className
      )}
      {...props}
    />
  )
}

export { Textarea }
