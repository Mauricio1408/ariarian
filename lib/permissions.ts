import { useStore } from "./store";

export type Role = "admin" | "custodian";

/**
 * What a property custodian may do: look around, report an issue and run the physical count.
 * Everything that changes an asset, a person, a work order or a form belongs to the admin.
 * The store ignores any other action, so a screen that forgets to hide a button still can't change data.
 */
const CUSTODIAN_ACTIONS: ReadonlySet<string> = new Set([
  "hydrate", "reset", "role", "login", "logout", "requestAccess", "registryEmpty",
  "readNotifications", "settings", "newWorkOrder", "auditPhysicalCount",
]);

export const allowed = (role: Role, action: string) => role === "admin" || CUSTODIAN_ACTIONS.has(action);

/** True when the signed-in person may change records, not only view them. */
export const useCanManage = () => useStore().state.role === "admin";
