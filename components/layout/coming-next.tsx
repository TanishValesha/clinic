import { Logo } from "@/components/layout/logo";
import { PageFrame } from "@/components/layout/page-frame";

/** Holds a page's place in the menu until its screen is built. */
export function ComingNext({ title }: { title: string }) {
  return (
    <PageFrame>
      <div className="flex items-center gap-3 border-b bg-muted p-4 md:px-7 md:pt-6 md:pb-[22px]">
        <Logo className="md:hidden" />
        <h1 className="text-[22px] leading-[26px] font-medium md:text-[32px] md:leading-[38px]">
          {title}
        </h1>
      </div>
      <p className="px-4 py-14 text-center text-muted-foreground">
        This page isn&apos;t built yet
      </p>
    </PageFrame>
  );
}
