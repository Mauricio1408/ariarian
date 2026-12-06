import "@testing-library/jest-dom/vitest";
import { MotionGlobalConfig } from "motion/react";

// Tests assert end states, not tweens.
MotionGlobalConfig.skipAnimations = true;
