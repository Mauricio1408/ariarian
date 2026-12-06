import { buildSeed } from "@/lib/seed";
import { expect, test } from "vitest";
test("seed builds 72 assets", () => { expect(buildSeed().assets).toHaveLength(72); });
