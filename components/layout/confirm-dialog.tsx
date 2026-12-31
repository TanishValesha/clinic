import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";

/** Asks before something that can't easily be undone. */
export function ConfirmDialog({
  open,
  title,
  description,
  keepLabel,
  confirmLabel,
  onClose,
  onConfirm,
}: {
  open: boolean;
  title: string;
  description: string;
  keepLabel: string;
  confirmLabel: string;
  onClose: () => void;
  onConfirm: () => void;
}) {
  return (
    <AlertDialog open={open} onOpenChange={(next) => !next && onClose()}>
      <AlertDialogContent className="w-[calc(100%-32px)] gap-0 rounded-[18px] p-5 ring-0 data-[size=default]:max-w-sm">
        <AlertDialogTitle className="text-lg leading-6">
          {title}
        </AlertDialogTitle>
        <AlertDialogDescription className="mt-1 text-[15px]">
          {description}
        </AlertDialogDescription>
        <div className="mt-5 flex gap-2.5 *:flex-1">
          <Button variant="outline" size="lg" onClick={onClose}>
            {keepLabel}
          </Button>
          <Button
            variant="destructive"
            size="lg"
            onClick={() => {
              onClose();
              onConfirm();
            }}
          >
            {confirmLabel}
          </Button>
        </div>
      </AlertDialogContent>
    </AlertDialog>
  );
}
