import { useSyncExternalStore } from "react";

import { todayInIndia } from "@/lib/days";

function subscribe(onChange: () => void) {
  const timer = setInterval(onChange, 60_000);
  document.addEventListener("visibilitychange", onChange);

  return () => {
    clearInterval(timer);
    document.removeEventListener("visibilitychange", onChange);
  };
}

/**
 * Today in India, moving on by itself at midnight. It is null in the page built
 * on the server, which can be served on a later day.
 */
export function useToday() {
  return useSyncExternalStore(subscribe, todayInIndia, () => null);
}
