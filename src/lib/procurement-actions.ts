import { getDB, setDB } from "./crm-store";
import { createProcurement, receiveProcurement, type ProcurementDraft } from "./procurement-logic";

export function saveProcurement(drafts: ProcurementDraft[], employeeId: number): { procurement_id: number } | { error: string } {
  const result = createProcurement(getDB(), drafts, employeeId, new Date().toISOString());
  if ("error" in result) return result;
  setDB(result.db);
  return { procurement_id: result.procurement_id };
}

export function saveReceipt(groupId: number, lineId: number, received: number, employeeId: number): string | null {
  const result = receiveProcurement(getDB(), groupId, lineId, received, employeeId, new Date().toISOString());
  if ("error" in result) return result.error;
  setDB(result.db);
  return null;
}