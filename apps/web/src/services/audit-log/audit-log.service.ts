// src/services/audit-log/audit-log.service.ts
import { api } from "@/lib/api";
import type {
  ListAuditLogParams,
  ListAuditLogResult,
} from "./audit-log.interface";

export async function listAuditLogs(
  params?: ListAuditLogParams,
): Promise<ListAuditLogResult> {
  const { data } = await api.get<ListAuditLogResult>("/log", { params });
  return data;
}
