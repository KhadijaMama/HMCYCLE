"use client";

import { useEffect, useState } from "react";

/** Current time in ms, refreshed every `intervalMs`. 0 until the first tick (avoids reading the clock during render). */
export function useNow(intervalMs = 30000) {
  const [now, setNow] = useState(0);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    const first = setTimeout(tick, 0);
    const timer = setInterval(tick, intervalMs);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
    };
  }, [intervalMs]);
  return now;
}
