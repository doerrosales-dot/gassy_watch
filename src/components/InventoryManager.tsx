"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { formatPeso } from "@/lib/money";
import type { InventoryItem } from "@/lib/types";

const emptyForm = {
  sku: "",
  name: "",
  quantity: "0",
  unit_cost: "0",
  reorder_at: "0",
};

export default function InventoryManager() {
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/inventory");
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to load inventory");
        setItems([]);
      } else {
        setItems(data.items);
      }
    } catch {
      setError("Unable to reach the server");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  function startEdit(item: InventoryItem) {
    setEditingId(item.id);
    setForm({
      sku: item.sku,
      name: item.name,
      quantity: String(item.quantity),
      unit_cost: String(item.unit_cost),
      reorder_at: String(item.reorder_at),
    });
  }

  function resetForm() {
    setEditingId(null);
    setForm(emptyForm);
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError("");

    const payload = {
      sku: form.sku,
      name: form.name,
      quantity: Number(form.quantity),
      unit_cost: Number(form.unit_cost),
      reorder_at: Number(form.reorder_at),
    };

    const url = editingId ? `/api/inventory/${editingId}` : "/api/inventory";
    const method = editingId ? "PUT" : "POST";

    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json();

    if (!res.ok) {
      setError(data.error || "Save failed");
      return;
    }

    resetForm();
    await load();
  }

  async function removeItem(id: number) {
    if (!confirm("Delete this inventory item?")) return;
    const res = await fetch(`/api/inventory/${id}`, { method: "DELETE" });
    if (!res.ok) {
      const data = await res.json();
      setError(data.error || "Delete failed");
      return;
    }
    if (editingId === id) resetForm();
    await load();
  }

  const lowStockCount = items.filter((i) => i.quantity <= i.reorder_at).length;

  return (
    <div className="space-y-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl tracking-tight text-ink">Inventory</h1>
          <p className="mt-2 text-muted">
            Parts and supplies on the bench — low stock is highlighted.
          </p>
        </div>
        {lowStockCount > 0 && (
          <p className="low-stock-pulse text-sm uppercase tracking-[0.14em] text-danger">
            {lowStockCount} low-stock item{lowStockCount === 1 ? "" : "s"}
          </p>
        )}
      </div>

      <form onSubmit={onSubmit} className="panel grid gap-4 p-6 md:grid-cols-6">
        <label className="md:col-span-1">
          <span className="mb-2 block text-xs uppercase tracking-[0.12em] text-parchment-muted">
            SKU
          </span>
          <input
            className="input-field"
            value={form.sku}
            onChange={(e) => setForm({ ...form, sku: e.target.value })}
            required
          />
        </label>
        <label className="md:col-span-2">
          <span className="mb-2 block text-xs uppercase tracking-[0.12em] text-parchment-muted">
            Name
          </span>
          <input
            className="input-field"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            required
          />
        </label>
        <label>
          <span className="mb-2 block text-xs uppercase tracking-[0.12em] text-parchment-muted">
            Qty
          </span>
          <input
            className="input-field"
            type="number"
            min="0"
            step="1"
            value={form.quantity}
            onChange={(e) => setForm({ ...form, quantity: e.target.value })}
            required
          />
        </label>
        <label>
          <span className="mb-2 block text-xs uppercase tracking-[0.12em] text-parchment-muted">
            Unit cost (₱)
          </span>
          <input
            className="input-field"
            type="number"
            min="0"
            step="0.01"
            value={form.unit_cost}
            onChange={(e) => setForm({ ...form, unit_cost: e.target.value })}
            required
          />
        </label>
        <label>
          <span className="mb-2 block text-xs uppercase tracking-[0.12em] text-parchment-muted">
            Reorder at
          </span>
          <input
            className="input-field"
            type="number"
            min="0"
            step="1"
            value={form.reorder_at}
            onChange={(e) => setForm({ ...form, reorder_at: e.target.value })}
            required
          />
        </label>
        <div className="flex items-end gap-3 md:col-span-6">
          <button type="submit" className="btn-primary">
            {editingId ? "Update item" : "Add item"}
          </button>
          {editingId && (
            <button type="button" className="btn-ghost" onClick={resetForm}>
              Cancel
            </button>
          )}
        </div>
      </form>

      {error && <p className="text-sm text-danger">{error}</p>}

      <div className="overflow-x-auto">
        {loading ? (
          <p className="text-parchment-muted">Loading inventory…</p>
        ) : items.length === 0 ? (
          <p className="text-parchment-muted">No inventory items yet.</p>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>SKU</th>
                <th>Name</th>
                <th>Qty</th>
                <th>Unit cost</th>
                <th>Reorder</th>
                <th>Status</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {items.map((item) => {
                const low = item.quantity <= item.reorder_at;
                return (
                  <tr key={item.id} className={low ? "low-stock-pulse" : undefined}>
                    <td className="font-medium text-ink">{item.sku}</td>
                    <td>{item.name}</td>
                    <td>{item.quantity}</td>
                    <td>{formatPeso(item.unit_cost)}</td>
                    <td>{item.reorder_at}</td>
                    <td className={low ? "text-danger" : "text-ok"}>
                      {low ? "Low stock" : "OK"}
                    </td>
                    <td className="space-x-2 whitespace-nowrap text-right">
                      <button
                        type="button"
                        className="btn-ghost !px-3 !py-1 text-sm"
                        onClick={() => startEdit(item)}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        className="btn-danger"
                        onClick={() => void removeItem(item.id)}
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
