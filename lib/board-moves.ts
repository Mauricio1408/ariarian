import type { WorkOrderStage } from "./types";

const MOVES: Record<WorkOrderStage, WorkOrderStage[]> = {
  reported: ["in_repair", "resolved"],
  in_repair: ["reported", "resolved"],
  resolved: [],
};

export function movesFor(stage: WorkOrderStage): WorkOrderStage[] {
  return MOVES[stage];
}
