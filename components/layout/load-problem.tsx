import { Button } from "@/components/ui/button";

/** Shown in place of one part of a page that couldn't be loaded. */
export function LoadProblem({
  text,
  onRetry,
}: {
  text: string;
  onRetry: () => void;
}) {
  return (
    <div role="alert" className="flex flex-wrap items-center gap-x-3 gap-y-2">
      <p>{text}</p>
      <Button variant="outline" className="max-md:h-11" onClick={onRetry}>
        Try again
      </Button>
    </div>
  );
}
