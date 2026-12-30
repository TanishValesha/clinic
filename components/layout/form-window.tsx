"use client";

import { X } from "lucide-react";
import { useState } from "react";

import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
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

interface FormWindowProps {
  open: boolean;
  title: string;
  description: React.ReactNode;
  /** Asks before closing when something has been filled in. */
  hasChanges: boolean;
  /** Keeps the window open while the form is saving. */
  busy: boolean;
  /** Field to focus when the window is opened with a mouse or keyboard. */
  firstFieldId: string;
  onClose: () => void;
  children: (requestClose: () => void) => React.ReactNode;
}

/** A form in a dialog on desktop, and in a sheet from the bottom on phones. */
export function FormWindow({
  open,
  title,
  description,
  hasChanges,
  busy,
  firstFieldId,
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
      <div className="flex shrink-0 items-center gap-3 border-b bg-muted px-4 py-3 md:px-7">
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
                "--drawer-content-height": "calc(100dvh - 72px)",
                "--drawer-content-max-height": "calc(100dvh - 72px)",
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
            className="flex max-h-[calc(100dvh-48px)] w-[calc(100%-48px)] max-w-[920px] flex-col gap-0 overflow-hidden rounded-[18px] p-0 text-[15px] leading-5 shadow-2xl shadow-primary/30 ring-0 sm:max-w-[920px]"
          >
            {content}
          </DialogContent>
        </Dialog>
      )}

      <AlertDialog open={open && confirming} onOpenChange={setConfirming}>
        <AlertDialogContent className="w-[calc(100%-32px)] gap-0 rounded-[18px] p-5 ring-0 data-[size=default]:max-w-sm">
          <AlertDialogTitle className="text-lg leading-6">
            Discard this form?
          </AlertDialogTitle>
          <AlertDialogDescription className="mt-1 text-[15px]">
            What you filled in will be lost.
          </AlertDialogDescription>
          <div className="mt-5 flex gap-2.5 *:flex-1">
            <Button
              variant="outline"
              size="lg"
              onClick={() => setConfirming(false)}
            >
              Keep editing
            </Button>
            <Button
              variant="destructive"
              size="lg"
              onClick={() => {
                setConfirming(false);
                onClose();
              }}
            >
              Discard
            </Button>
          </div>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
