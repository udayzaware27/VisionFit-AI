"use client";

import { useMemo, useSyncExternalStore } from "react";

const SERVER_TIMESTAMP = 0;
let currentTimestamp = SERVER_TIMESTAMP;

function subscribe(callback: () => void) {
  currentTimestamp = Date.now();
  callback();
  return () => {};
}

function getSnapshot() {
  return currentTimestamp;
}

function getServerSnapshot() {
  return SERVER_TIMESTAMP;
}

export function useAnalyticsNow(): Date {
  const timestamp = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot
  );
  return useMemo(() => new Date(timestamp), [timestamp]);
}
