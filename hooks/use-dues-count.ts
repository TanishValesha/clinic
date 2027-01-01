import { useSyncExternalStore } from "react";

import { fetchDuesCount } from "@/lib/payments";

// Shared, because the menu and the Patients page show the same number
let count: number | null = null;
let latest = 0;
const listeners = new Set<() => void>();

/** Loads the number again, such as after a payment. */
export function refreshDuesCount() {
  const request = ++latest;

  fetchDuesCount().then(
    (loaded) => {
      if (request !== latest) return;
      count = loaded;
      listeners.forEach((notify) => notify());
    },
    // The labels also work without the number
    () => {}
  );
}

function subscribe(notify: () => void) {
  listeners.add(notify);
  // Once for every page that opens
  if (listeners.size === 1) refreshDuesCount();

  return () => {
    listeners.delete(notify);
  };
}

/** How many patients owe money, or null until it is known. */
export function useDuesCount() {
  return useSyncExternalStore(
    subscribe,
    () => count,
    () => null
  );
}
