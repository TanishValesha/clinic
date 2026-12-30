import { toast } from "sonner";

/** For controls that are in the design but have nothing behind them yet. */
export function notAvailable(feature: string) {
  toast(`${feature} isn't available yet`, { id: "not-available" });
}
