"use client";

import { MotionConfig } from "motion/react";
import { useEffect } from "react";
import { useStore } from "@/lib/store";

/**
 * App-wide reduced motion. `settings.reduceMotion === true` forces it on;
 * anything else (including older saved state without the key) follows the OS.
 * The dataset flag lets CSS transitions honour the in-app setting too.
 */
export function MotionProvider({ children }: { children: React.ReactNode }) {
  const { state } = useStore();
  const forced = state.settings.reduceMotion === true;

  useEffect(() => {
    document.documentElement.dataset.motion = forced ? "reduced" : "system";
  }, [forced]);

  return <MotionConfig reducedMotion={forced ? "always" : "user"}>{children}</MotionConfig>;
}
