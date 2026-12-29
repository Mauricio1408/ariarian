import type { PropertyForm } from "./types";

/** The next free number for a form type: one above the highest already issued, so a number is never used twice. */
export function nextFormId(forms: PropertyForm[], type: PropertyForm["type"]) {
  const prefix = `DOST-${type}-2026-`;
  const top = forms.reduce((n, f) => (f.id.startsWith(prefix) ? Math.max(n, Number(f.id.slice(prefix.length)) || 0) : n), 0);
  return `${prefix}${String(top + 1).padStart(4, "0")}`;
}

/** The form already covering exactly these assets for this person, if one was issued. */
export function sameForm(forms: PropertyForm[], type: PropertyForm["type"], employeeId: string, assetIds: string[]) {
  const key = [...assetIds].sort().join();
  return forms.find((f) => f.type === type && f.employeeId === employeeId && [...f.assetIds].sort().join() === key);
}
