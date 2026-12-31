"use client";

import { useEffect } from "react";

/** Height of the bar, above the main menu. */
const HEIGHT = "69px";

/** The buttons that are always in reach on phones, above the main menu. */
export function PhoneActionBar({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    // Messages at the bottom of the screen appear above the bar
    const { style } = document.documentElement;
    style.setProperty("--action-bar-height", HEIGHT);

    return () => {
      style.removeProperty("--action-bar-height");
    };
  }, []);

  return (
    <div className="fixed inset-x-0 bottom-[calc(55px+max(14px,env(safe-area-inset-bottom)))] z-20 flex gap-2.5 border-t bg-background px-4 py-3 md:hidden">
      {children}
    </div>
  );
}
