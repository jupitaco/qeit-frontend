"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ApiError,
  call,
  type CallInput,
  type Result,
  type RouteId,
} from "./api";

/** Loads one route, with a reload function and the error, if any. `null` input skips the call. */
export function useCall<K extends RouteId>(id: K, input: CallInput<K> | null) {
  const [data, setData] = useState<Result<K> | null>(null);
  const [error, setError] = useState<ApiError | null>(null);
  const [loading, setLoading] = useState(input !== null);
  const key =
    input === null
      ? null
      : JSON.stringify({ id, params: input.params, query: input.query });
  const latest = useRef(input);
  latest.current = input;
  const reload = useCallback(async () => {
    if (key === null || !latest.current) return;
    setLoading(true);
    try {
      setData(await call(id, latest.current));
      setError(null);
    } catch (e) {
      setError(
        e instanceof ApiError
          ? e
          : new ApiError(0, "network", (e as Error).message),
      );
    } finally {
      setLoading(false);
    }
  }, [id, key]);
  useEffect(() => {
    void reload();
  }, [reload]);
  return { data, error, loading, reload, setData };
}
