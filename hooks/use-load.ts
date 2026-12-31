import { useEffect, useEffectEvent, useState } from "react";

/**
 * Loads data when `key` changes, and again when the page is shown again. What
 * was loaded before stays in place while it is refreshed.
 */
export function useLoad<Data>(
  key: string | null,
  load: (signal: AbortSignal) => Promise<Data>
) {
  const [attempt, setAttempt] = useState(0);
  const [loaded, setLoaded] = useState<{ key: string; data: Data } | null>(
    null
  );
  const [failed, setFailed] = useState<{
    request: string;
    error: unknown;
  } | null>(null);

  const request = `${key}|${attempt}`;
  const start = useEffectEvent(load);

  useEffect(() => {
    if (key === null) return;

    const controller = new AbortController();
    start(controller.signal).then(
      (data) => {
        if (controller.signal.aborted) return;
        setLoaded({ key, data });
        setFailed(null);
      },
      (error: unknown) => {
        if (!controller.signal.aborted) setFailed({ request, error });
      }
    );

    return () => controller.abort();
  }, [key, request]);

  const data = loaded && loaded.key === key ? loaded.data : null;

  return {
    /** Null until it has loaded. */
    data,
    /** The same, but keeps what was loaded for an earlier key until then. */
    latest: loaded?.data ?? null,
    /** Why there is nothing to show, or null. */
    error: !data && failed?.request === request ? failed.error : null,
    retry: () => setAttempt((count) => count + 1),
    /** Changes the loaded data in place, such as after saving. */
    update: (change: (data: Data) => Data) =>
      setLoaded(
        (current) => current && { ...current, data: change(current.data) }
      ),
  };
}
