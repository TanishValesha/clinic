"use client";

import { Bell, Settings2 } from "lucide-react";

import { Logo } from "@/components/layout/logo";
import { DesktopNav, PhoneNav } from "@/components/layout/main-nav";
import { Button } from "@/components/ui/button";
import { notAvailable } from "@/lib/not-available";

/**
 * The frame around every page: top bar and menu on desktop, bottom menu on
 * phones. `action` is the page's main button, shown in the desktop menu row.
 */
export function PageFrame({
  action,
  children,
}: {
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-dvh flex-1 flex-col md:bg-app-frame md:p-3">
      <div className="flex flex-1 flex-col bg-background pb-[calc(55px+max(14px,env(safe-area-inset-bottom)))] md:overflow-hidden md:rounded-[20px] md:pb-0">
        <header className="hidden bg-muted md:block">
          <div className="flex items-center gap-3 border-b px-7 py-3.5">
            <Logo />
            <span className="flex-1 text-lg leading-5 font-medium">
              Glow Skin &amp; Laser Clinic
            </span>
            <Button
              variant="outline"
              size="icon"
              aria-label="Notifications"
              onClick={() => notAvailable("Notifications")}
            >
              <Bell className="size-[18px]" />
            </Button>
            <Button
              variant="outline"
              size="icon"
              aria-label="Settings"
              onClick={() => notAvailable("Settings")}
            >
              <Settings2 />
            </Button>
          </div>

          <div className="flex min-h-[67px] items-center justify-between gap-3 border-b px-7 py-3">
            <DesktopNav />
            {action}
          </div>
        </header>

        <main className="flex flex-1 flex-col">{children}</main>
      </div>

      <PhoneNav />
    </div>
  );
}
