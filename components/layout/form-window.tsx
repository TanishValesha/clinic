"use client";

import { X } from "lucide-react";
import { useState } from "react";

import { ConfirmDialog } from "@/components/layout/confirm-dialog";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerTitle,
} from "@/components/ui/drawer";
import { useIsMobile } from "@/hooks/use-mobile";
import { cn } from "@/lib/utils";

interface FormWindowProps {
  open: boolean;
  /** Shown before the title, such as the patient's initials. */
  leading?: React.ReactNode;
  title: string;
  description: React.ReactNode;
  /** Asks before closing when something has been filled in. */
  hasChanges: boolean;
  /** Keeps the window open while the form is saving. */
  busy: boolean;
  /** Field to focus when the window is opened with a mouse or keyboard. */
  firstFieldId: string;
  /**
   * Small is for a form of a few fields: narrower, and as high as needed.
   * Narrow is for a form of one column, and compact for a short one.
   */
  size?: "default" | "small" | "narrow" | "compact";
  onClose: () => void;
  children: (requestClose: () => void) => React.ReactNode;
}

const widths = {
  default: "sm:max-w-[920px]",
  small: "sm:max-w-[760px]",
  narrow: "sm:max-w-[580px]",
  compact: "sm:max-w-[480px]",
};

/** A form in a dialog on desktop, and in a sheet from the bottom on phones. */
export function FormWindow({
  open,
  leading,
  title,
  description,
  hasChanges,
  busy,
  firstFieldId,
  size = "default",
  onClose,
  children,
}: FormWindowProps) {
  const isPhone = useIsMobile();
  const [confirming, setConfirming] = useState(false);

  function requestClose() {
    if (busy) return;
    if (hasChanges) setConfirming(true);
    else onClose();
  }

  function handleOpenChange(
    nextOpen: boolean,
    details: { cancel: () => void }
  ) {
    if (nextOpen) return;
    if (busy || hasChanges) details.cancel();
    requestClose();
  }

  const Title = isPhone ? DrawerTitle : DialogTitle;
  const Description = isPhone ? DrawerDescription : DialogDescription;

  const content = (
    <>
      <div
        className={cn(
          "flex shrink-0 items-center gap-3 border-b bg-muted px-4 py-3",
          size === "narrow" || size === "compact" ? "md:px-6" : "md:px-7"
        )}
      >
        {leading}
        <div className="min-w-0 flex-1">
          <Title className="text-[22px] leading-7 font-medium">{title}</Title>
          <Description className="text-sm leading-5">{description}</Description>
        </div>
        <Button
          variant="outline"
          size="icon-lg"
          aria-label="Close"
          onClick={requestClose}
        >
          <X className="size-[18px]" />
        </Button>
      </div>
      {children(requestClose)}
    </>
  );

  return (
    <>
      {isPhone ? (
        <Drawer open={open} onOpenChange={handleOpenChange}>
          <DrawerContent
            className="text-base leading-5 data-[swipe-direction=down]:rounded-t-[24px] data-[swipe-direction=down]:border-t-0"
            style={
              {
                "--drawer-content-height":
                  size === "small" || size === "compact"
                    ? "auto"
                    : "calc(var(--screen-height) - 72px)",
                "--drawer-content-max-height":
                  "calc(var(--screen-height) - 72px)",
              } as React.CSSProperties
            }
          >
            {content}
          </DrawerContent>
        </Drawer>
      ) : (
        <Dialog open={open} onOpenChange={handleOpenChange}>
          <DialogContent
            showCloseButton={false}
            initialFocus={() => document.getElementById(firstFieldId)}
            className={cn(
              "flex max-h-[calc(var(--screen-height)-48px)] w-[calc(100%-48px)] flex-col gap-0 overflow-hidden rounded-[18px] p-0 text-[15px] leading-5 shadow-2xl shadow-primary/30 ring-0",
              widths[size]
            )}
          >
            {content}
          </DialogContent>
        </Dialog>
      )}

      <ConfirmDialog
        open={open && confirming}
        title="Discard this form?"
        description="What you filled in will be lost."
        keepLabel="Keep editing"
        confirmLabel="Discard"
        onClose={() => setConfirming(false)}
        onConfirm={onClose}
      />
    </>
  );
}
