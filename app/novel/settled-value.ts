import { useEffect, useState } from "react";

/**
 * The value once it has stopped changing for `delay` milliseconds. The first value counts as
 * settled.
 */
export function useSettledValue<T extends string>(value: T, delay: number): T {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => {
      setSettled(value);
    }, delay);
    return () => {
      clearTimeout(timer);
    };
  }, [delay, value]);
  return settled;
}
