import { describe, expect, it } from "vitest";
import { placePopup } from "./use-anchored";

const view = { width: 1000, height: 800 };
const at = (top: number, left = 100, width = 200) => ({ top, bottom: top + 40, left, right: left + width });

describe("placePopup", () => {
  it("opens below when there is room", () => {
    expect(placePopup(at(100), { width: 200, height: 300 }, view)).toEqual({ side: "bottom", left: 100, maxHeight: 640 });
  });

  it("flips above when the space below is too short", () => {
    expect(placePopup(at(700), { width: 200, height: 300 }, view)).toEqual({ side: "top", left: 100, maxHeight: 680 });
  });

  it("takes the roomier side and caps the height when neither fits", () => {
    expect(placePopup(at(300), { width: 200, height: 900 }, view)).toMatchObject({ side: "bottom", maxHeight: 440 });
    expect(placePopup(at(500), { width: 200, height: 900 }, view)).toMatchObject({ side: "top", maxHeight: 480 });
  });

  it("stays on its current side while that side still fits", () => {
    expect(placePopup(at(400), { width: 200, height: 300 }, view, { prefer: "top" }).side).toBe("top");
  });

  it("keeps 12px from the left and right screen edges", () => {
    expect(placePopup(at(100, 900, 80), { width: 300, height: 100 }, view).left).toBe(688);
    expect(placePopup(at(100, 20, 80), { width: 300, height: 100 }, view, { align: "right" }).left).toBe(12);
  });
});
