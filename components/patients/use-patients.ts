import { useEffect, useState } from "react";

import {
  fetchPatients,
  type PatientPage,
  type PatientQuery,
} from "@/lib/patients";

interface Result {
  request: string;
  page: PatientPage | null;
  failed: boolean;
}

export function usePatients({ tab, search, page, sort }: PatientQuery) {
  const [reloads, setReloads] = useState(0);
  const [result, setResult] = useState<Result | null>(null);
  const [totalPatients, setTotalPatients] = useState<number | null>(null);

  const sortBy = sort?.by;
  const order = sort?.order;
  const request = [tab, search, page, sortBy, order, reloads].join("|");

  useEffect(() => {
    const controller = new AbortController();

    fetchPatients(
      {
        tab,
        search,
        page,
        sort: sortBy && order ? { by: sortBy, order } : null,
      },
      controller.signal
    ).then(
      (loaded) => {
        if (controller.signal.aborted) return;
        setResult({ request, page: loaded, failed: false });
        if (tab === "all" && !search) setTotalPatients(loaded.total);
      },
      () => {
        if (controller.signal.aborted) return;
        setResult({ request, page: null, failed: true });
      }
    );

    return () => controller.abort();
  }, [request, tab, search, page, sortBy, order]);

  const loading = result?.request !== request;

  return {
    /** The previous page stays available while the next one loads. */
    patients: result?.page ?? null,
    loading,
    failed: !loading && result.failed,
    totalPatients,
    reload: () => setReloads((count) => count + 1),
  };
}
