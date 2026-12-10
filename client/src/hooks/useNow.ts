import { useEffect, useState } from "react";

// The current time in milliseconds, read again every few seconds, so a
// countdown on the screen keeps moving without a refresh.
export function useNow(tickMilliseconds: number) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const timer = window.setInterval(() => {
      setNow(Date.now());
    }, tickMilliseconds);

    // Stop the clock when the screen closes.
    return () => window.clearInterval(timer);
  }, [tickMilliseconds]);

  return now;
}
