import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { StoreProvider, useStore } from "./store";
import { CUSTODIAN_ID, ME_ID } from "./seed";
import { AS_OF } from "./types";

const setup = () => renderHook(() => useStore(), { wrapper: StoreProvider });
const ids = (xs: { id: string }[]) => xs.map((x) => x.id);

beforeEach(() => { localStorage.clear(); sessionStorage.clear(); });

describe("property form numbers", () => {
  it("never reuses a number, even when an asset and an employee end in the same digits", () => {
    const { result } = setup();
    const before = result.current.state.forms;
    // Asset DOST-2024-0342 is held by Juan; Maria's own employee number also ends in 0342.
    act(() => { result.current.issueForms("DOST-2019-0117", ["DOST-2024-0342"]); });
    act(() => { result.current.issueForms("DOST-2020-0342"); });
    const forms = result.current.state.forms;
    expect(new Set(ids(forms)).size).toBe(forms.length);
    expect(forms).toEqual(expect.arrayContaining(before));
    expect(forms.some((f) => f.assetIds.join() === "DOST-2024-0342")).toBe(true);
    expect(forms.some((f) => f.employeeId === "DOST-2020-0342")).toBe(true);
  });

  it("gives each employee their own number when several are issued at once", () => {
    const { result } = setup();
    let issued: string[] = [];
    act(() => { issued = ["DOST-2020-0342", "DOST-2015-0311", "DOST-2021-0088"].flatMap((e) => result.current.issueForms(e)); });
    expect(issued.length).toBeGreaterThan(2);
    expect(new Set(issued).size).toBe(issued.length);
    expect(ids(result.current.state.forms)).toEqual(expect.arrayContaining(issued));
  });

  it("returns the existing form when nothing changed since it was issued", () => {
    const { result } = setup();
    let a: string[] = [], b: string[] = [];
    act(() => { a = result.current.issueForms("DOST-2020-0342"); });
    const count = result.current.state.forms.length;
    act(() => { b = result.current.issueForms("DOST-2020-0342"); });
    expect(b).toEqual(a);
    expect(result.current.state.forms).toHaveLength(count);
  });

  it("records the signed-in person as the issuer", () => {
    const { result } = setup();
    let [id] = [""];
    act(() => { [id] = result.current.issueForms("DOST-2020-0342"); });
    expect(result.current.state.forms.find((f) => f.id === id)?.issuedBy).toBe(result.current.me.id);
  });
});

describe("audit ids", () => {
  it("stay unique after issuing forms and removing several assets", () => {
    const { result } = setup();
    act(() => { result.current.issueForms("DOST-2020-0342"); });
    act(() => { result.current.issueForms("DOST-2015-0311"); });
    act(() => { result.current.dispatch({ type: "removeAssets", ids: result.current.state.assets.slice(0, 3).map((a) => a.id) }); });
    act(() => { result.current.dispatch({ type: "auditPhysicalCount", assetId: result.current.state.assets[0].id }); });
    const all = ids(result.current.state.audit);
    expect(new Set(all).size).toBe(all.length);
  });

  it("repairs duplicates saved by an earlier version", () => {
    const first = setup();
    const saved = JSON.parse(localStorage.getItem("ariarian:v6")!);
    const e = { ...saved.audit[0], id: "AU-L4", fresh: true };
    localStorage.setItem("ariarian:v6", JSON.stringify({ ...saved, seq: 2, audit: [e, { ...e }, ...saved.audit] }));
    first.unmount();
    const { result } = setup();
    act(() => { for (let i = 0; i < 4; i++) result.current.dispatch({ type: "auditPhysicalCount", assetId: saved.assets[0].id }); });
    const all = ids(result.current.state.audit);
    expect(all).toHaveLength(saved.audit.length + 6);
    expect(new Set(all).size).toBe(all.length);
  });
});

describe("custodian limits", () => {
  const asCustodian = () => {
    const h = setup();
    act(() => { h.result.current.dispatch({ type: "login", employeeId: CUSTODIAN_ID, remember: true }); });
    return h;
  };

  it("blocks changes to records", () => {
    const { result } = asCustodian();
    const { assets, employees, workOrders, forms, audit } = result.current.state;
    act(() => {
      const { dispatch, issueForms } = result.current;
      expect(issueForms("DOST-2015-0311")).toEqual([]);
      dispatch({ type: "transfer", assetIds: [assets[0].id], to: ME_ID });
      dispatch({ type: "removeAssets", ids: [assets[0].id] });
      dispatch({ type: "upsertAsset", asset: { ...assets[0], name: "Changed" }, isNew: false });
      dispatch({ type: "upsertEmployee", employee: { ...employees[0], name: "Changed" }, isNew: false });
      dispatch({ type: "removeWorkOrder", woId: workOrders[0].id });
      dispatch({ type: "resolve", woId: workOrders[0].id, outcome: "service", note: "" });
      dispatch({ type: "logService", assetId: assets[0].id, date: AS_OF, cost: 1, provider: "", description: "" });
    });
    expect(result.current.state).toMatchObject({ assets, employees, workOrders, forms, audit });
  });

  it("still allows reporting an issue and doing a physical count", () => {
    const { result } = asCustodian();
    const { assets, workOrders, audit } = result.current.state;
    act(() => {
      result.current.dispatch({ type: "newWorkOrder", wo: { assetId: assets[0].id, problem: "Others", summary: "Loose hinge", priority: "Low", technician: "In-house", stage: "reported", reportedOn: AS_OF, reportedBy: CUSTODIAN_ID, promisedOn: null, closedOn: null, cost: null } });
      result.current.dispatch({ type: "auditPhysicalCount", assetId: assets[1].id, condition: "Fair" });
    });
    expect(result.current.state.workOrders).toHaveLength(workOrders.length + 1);
    expect(result.current.state.audit).toHaveLength(audit.length + 2);
  });
});
