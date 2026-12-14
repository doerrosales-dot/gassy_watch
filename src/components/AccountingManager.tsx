"use client";

import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import { formatPeso } from "@/lib/money";
import type { Transaction } from "@/lib/types";

type RepairIncomeRow = {
  id: number;
  watch_brand: string;
  watch_model: string;
  amount: number;
  status: string;
  date: string;
  user_email: string;
};

type Summary = {
  income: number;
  ledgerIncome: number;
  repairIncome: number;
  expense: number;
  net: number;
  count: number;
  repairCount: number;
};

function monthBounds(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const last = new Date(y, date.getMonth() + 1, 0).getDate();
  return {
    from: `${y}-${m}-01`,
    to: `${y}-${m}-${String(last).padStart(2, "0")}`,
  };
}

const emptyForm = {
  type: "income" as "income" | "expense",
  category: "",
  amount: "",
  date: new Date().toISOString().slice(0, 10),
  notes: "",
};

export default function AccountingManager() {
  const defaults = useMemo(() => monthBounds(), []);
  const [from, setFrom] = useState(defaults.from);
  const [to, setTo] = useState(defaults.to);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [repairs, setRepairs] = useState<RepairIncomeRow[]>([]);
  const [summary, setSummary] = useState<Summary>({
    income: 0,
    ledgerIncome: 0,
    repairIncome: 0,
    expense: 0,
    net: 0,
    count: 0,
    repairCount: 0,
  });
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams({ from, to });
      const res = await fetch(`/api/accounting?${params}`);
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to load accounting");
        setTransactions([]);
        setRepairs([]);
      } else {
        setTransactions(data.transactions);
        setRepairs(data.repairs ?? []);
        setSummary(data.summary);
      }
    } catch {
      setError("Unable to reach the server");
    } finally {
      setLoading(false);
    }
  }, [from, to]);

  useEffect(() => {
    void load();
  }, [load]);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError("");

    const res = await fetch("/api/accounting", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: form.type,
        category: form.category,
        amount: Number(form.amount),
        date: form.date,
        notes: form.notes,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Save failed");
      return;
    }

    setForm({ ...emptyForm, date: form.date });
    await load();
  }

  async function removeTx(id: number) {
    if (!confirm("Delete this transaction?")) return;
    const res = await fetch(`/api/accounting/${id}`, { method: "DELETE" });
    if (!res.ok) {
      const data = await res.json();
      setError(data.error || "Delete failed");
      return;
    }
    await load();
  }

  return (
    <div className="space-y-10">
      <div>
        <h1 className="font-display text-4xl tracking-tight text-ink">Accounting</h1>
        <p className="mt-2 text-muted">
          Income and expense ledger in Philippine pesos, including done repair
          sales.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <div className="panel p-5">
          <p className="text-xs uppercase tracking-[0.14em] text-muted">
            Repair sales
          </p>
          <p className="mt-2 font-display text-3xl text-ok">
            {formatPeso(summary.repairIncome)}
          </p>
          <p className="mt-1 text-xs text-muted">
            {summary.repairCount} done repair
            {summary.repairCount === 1 ? "" : "s"}
          </p>
        </div>
        <div className="panel p-5">
          <p className="text-xs uppercase tracking-[0.14em] text-muted">
            Ledger income
          </p>
          <p className="mt-2 font-display text-3xl text-ok">
            {formatPeso(summary.ledgerIncome)}
          </p>
        </div>
        <div className="panel p-5">
          <p className="text-xs uppercase tracking-[0.14em] text-muted">
            Expense
          </p>
          <p className="mt-2 font-display text-3xl text-danger">
            {formatPeso(summary.expense)}
          </p>
        </div>
        <div className="panel p-5">
          <p className="text-xs uppercase tracking-[0.14em] text-muted">Net</p>
          <p
            className={`mt-2 font-display text-3xl ${
              summary.net >= 0 ? "text-ink" : "text-danger"
            }`}
          >
            {formatPeso(summary.net)}
          </p>
          <p className="mt-1 text-xs text-muted">
            Total income {formatPeso(summary.income)}
          </p>
        </div>
      </div>

      <div className="panel flex flex-wrap items-end gap-4 p-5">
        <label>
          <span className="mb-2 block text-xs uppercase tracking-[0.12em] text-muted">
            From
          </span>
          <input
            className="input-field"
            type="date"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
          />
        </label>
        <label>
          <span className="mb-2 block text-xs uppercase tracking-[0.12em] text-muted">
            To
          </span>
          <input
            className="input-field"
            type="date"
            value={to}
            onChange={(e) => setTo(e.target.value)}
          />
        </label>
        <button type="button" className="btn-ghost" onClick={() => void load()}>
          Apply period
        </button>
      </div>

      <form onSubmit={onSubmit} className="panel grid gap-4 p-6 md:grid-cols-6">
        <label>
          <span className="mb-2 block text-xs uppercase tracking-[0.12em] text-muted">
            Type
          </span>
          <select
            className="input-field"
            value={form.type}
            onChange={(e) =>
              setForm({
                ...form,
                type: e.target.value as "income" | "expense",
              })
            }
          >
            <option value="income">Income</option>
            <option value="expense">Expense</option>
          </select>
        </label>
        <label className="md:col-span-2">
          <span className="mb-2 block text-xs uppercase tracking-[0.12em] text-muted">
            Category
          </span>
          <input
            className="input-field"
            value={form.category}
            onChange={(e) => setForm({ ...form, category: e.target.value })}
            placeholder="Service, Parts, Supplies…"
            required
          />
        </label>
        <label>
          <span className="mb-2 block text-xs uppercase tracking-[0.12em] text-muted">
            Amount (₱)
          </span>
          <input
            className="input-field"
            type="number"
            min="0"
            step="0.01"
            value={form.amount}
            onChange={(e) => setForm({ ...form, amount: e.target.value })}
            required
          />
        </label>
        <label>
          <span className="mb-2 block text-xs uppercase tracking-[0.12em] text-muted">
            Date
          </span>
          <input
            className="input-field"
            type="date"
            value={form.date}
            onChange={(e) => setForm({ ...form, date: e.target.value })}
            required
          />
        </label>
        <label className="md:col-span-6">
          <span className="mb-2 block text-xs uppercase tracking-[0.12em] text-muted">
            Notes
          </span>
          <input
            className="input-field"
            value={form.notes}
            onChange={(e) => setForm({ ...form, notes: e.target.value })}
            placeholder="Optional details"
          />
        </label>
        <div className="md:col-span-6">
          <button type="submit" className="btn-primary">
            Add entry
          </button>
        </div>
      </form>

      {error && <p className="text-sm text-danger">{error}</p>}

      <div className="space-y-4">
        <h2 className="font-display text-2xl tracking-tight text-ink">
          Done repair sales in period
        </h2>
        {loading ? (
          <p className="text-muted">Loading…</p>
        ) : repairs.length === 0 ? (
          <p className="text-muted">
            No done repair sales in this period.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Repair</th>
                  <th>Customer</th>
                  <th>Status</th>
                  <th>Amount</th>
                </tr>
              </thead>
              <tbody>
                {repairs.map((repair) => (
                  <tr key={repair.id}>
                    <td>{repair.date}</td>
                    <td>
                      #{repair.id} · {repair.watch_brand}
                      {repair.watch_model ? ` ${repair.watch_model}` : ""}
                    </td>
                    <td>{repair.user_email}</td>
                    <td className="capitalize">{repair.status.replace("_", " ")}</td>
                    <td className="text-ok">{formatPeso(repair.amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="overflow-x-auto">
        <h2 className="mb-4 font-display text-2xl tracking-tight text-ink">
          Ledger entries
        </h2>
        {loading ? (
          <p className="text-muted">Loading ledger…</p>
        ) : transactions.length === 0 ? (
          <p className="text-muted">No ledger transactions in this period.</p>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Type</th>
                <th>Category</th>
                <th>Amount</th>
                <th>Notes</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {transactions.map((tx) => (
                <tr key={tx.id}>
                  <td>{tx.date}</td>
                  <td
                    className={
                      tx.type === "income" ? "text-ok" : "text-danger"
                    }
                  >
                    {tx.type}
                  </td>
                  <td>{tx.category}</td>
                  <td>{formatPeso(tx.amount)}</td>
                  <td className="max-w-xs truncate text-muted">
                    {tx.notes || "—"}
                  </td>
                  <td className="text-right">
                    <button
                      type="button"
                      className="btn-danger"
                      onClick={() => void removeTx(tx.id)}
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
