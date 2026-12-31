import Image from "next/image";

import { cn } from "@/lib/utils";

/** Decoration next to the clinic's name or the page title, so it isn't read out. */
export function Logo({ className }: { className?: string }) {
  return (
    <Image
      src="/logo.png"
      alt=""
      width={296}
      height={329}
      sizes="40px"
      loading="eager"
      className={cn("size-10 shrink-0 object-contain", className)}
    />
  );
}
