import { useEffect, useRef, useState } from "react";

/**
 * Smoothly interpolates numeric values on change (used in KPI cards and What-If Simulator).
 */
export default function AnimatedNumber({ value = 0, formatter, duration = 420 }) {
  const target = Number(value) || 0;
  const [display, setDisplay] = useState(target);
  const currentRef = useRef(target);

  useEffect(() => {
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (prefersReduced) {
      currentRef.current = target;
      return undefined;
    }

    const startVal = currentRef.current;
    const delta = target - startVal;
    if (Math.abs(delta) < 0.01) {
      currentRef.current = target;
      return undefined;
    }

    let rafId = 0;
    const startTime = performance.now();

    const step = (now) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      const nextVal = startVal + delta * eased;
      currentRef.current = nextVal;
      setDisplay(nextVal);

      if (progress < 1) {
        rafId = requestAnimationFrame(step);
      } else {
        currentRef.current = target;
        setDisplay(target);
      }
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [target, duration]);

  const shown = Math.abs(target - display) < 0.5 ? target : display;
  return <>{formatter ? formatter(shown) : Math.round(shown)}</>;
}
