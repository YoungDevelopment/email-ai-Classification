"use client";

import * as React from "react";
import { apiGet } from "@/lib/client";

export function usePoll<T>(url: string, intervalMs = 2000) {
  const [data, setData] = React.useState<T | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(true);

  const load = React.useCallback(async () => {
    try {
      const result = await apiGet<T>(url);
      setData(result);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  }, [url]);

  React.useEffect(() => {
    let active = true;
    setLoading(true);
    void load();
    const id = setInterval(() => {
      if (active) void load();
    }, intervalMs);
    return () => {
      active = false;
      clearInterval(id);
    };
  }, [load, intervalMs]);

  return { data, error, loading, refresh: load };
}
