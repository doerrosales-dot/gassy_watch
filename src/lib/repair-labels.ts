import type { RepairRequest, RepairStatus } from "./types";

export const REPAIR_STATUS_LABELS: Record<RepairStatus, string> = {
  pending: "Pending",
  in_progress: "In Progress",
  for_pickup: "For Pickup",
  cancelled: "Cancelled",
  done: "Done",
};

export function isRepairClosed(repair: Pick<RepairRequest, "closed">) {
  return Number(repair.closed) === 1;
}

export function repairCustomerLabel(repair: {
  walk_in?: number;
  customer_name?: string;
  customer_phone?: string;
  user_email?: string;
}) {
  if (repair.walk_in) {
    const name = repair.customer_name?.trim() || "Walk-in customer";
    const phone = repair.customer_phone?.trim();
    return phone ? `${name} · ${phone}` : name;
  }
  return repair.user_email || "Customer";
}

export function isWalkInRepair(repair: Pick<RepairRequest, "walk_in">) {
  return Number(repair.walk_in) === 1;
}

export function formatRepairDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}
