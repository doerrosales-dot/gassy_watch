export type Role = "admin" | "user";

export type SessionUser = {
  id: number;
  email: string;
  role: Role;
};

export type ManagedUser = {
  id: number;
  email: string;
  role: Role;
};

export type Transaction = {
  id: number;
  type: "income" | "expense";
  category: string;
  amount: number;
  date: string;
  notes: string;
  created_by: number;
};

export type InventoryItem = {
  id: number;
  sku: string;
  name: string;
  quantity: number;
  unit_cost: number;
  reorder_at: number;
};

export type RepairStatus =
  | "pending"
  | "in_progress"
  | "for_pickup"
  | "cancelled"
  | "done";

export type RepairRequest = {
  id: number;
  user_id: number;
  user_email?: string;
  watch_brand: string;
  watch_model: string;
  issue_description: string;
  status: RepairStatus;
  staff_notes: string;
  amount: number;
  walk_in: number;
  customer_name: string;
  customer_phone: string;
  closed: number;
  created_at: string;
  updated_at: string;
};

export const REPAIR_STATUSES: RepairStatus[] = [
  "pending",
  "in_progress",
  "for_pickup",
  "cancelled",
  "done",
];

export const CLOSEABLE_REPAIR_STATUSES: RepairStatus[] = [
  "cancelled",
  "done",
];

export type CarouselImage = {
  id: number;
  filename: string;
  original_name: string;
  alt_text: string;
  sort_order: number;
  created_at: string;
  url: string;
};
