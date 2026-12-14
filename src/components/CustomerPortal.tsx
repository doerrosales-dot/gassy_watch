"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { formatPeso } from "@/lib/money";
import { formatRepairDate, REPAIR_STATUS_LABELS } from "@/lib/repair-labels";
import type { RepairRequest, SessionUser } from "@/lib/types";

const emptyForm = {
  watch_brand: "",
  watch_model: "",
  issue_description: "",
};

export default function CustomerPortal() {
  const [session, setSession] = useState<SessionUser | null>(null);
  const [repairs, setRepairs] = useState<RepairRequest[]>([]);
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [meRes, repairsRes] = await Promise.all([
        fetch("/api/auth/me", { cache: "no-store" }),
        fetch("/api/repairs", { cache: "no-store" }),
      ]);
      const meData = await meRes.json();
      const repairsData = await repairsRes.json();

      const me = (meData.user ?? null) as SessionUser | null;
      setSession(me);

      if (!meRes.ok || !me || me.role !== "user") {
        setError("Sign in with your customer account to view your requests.");
        setRepairs([]);
        return;
      }

      if (!repairsRes.ok) {
        setError(repairsData.error || "Failed to load repair requests");
        setRepairs([]);
        return;
      }

      const mine = ((repairsData.repairs ?? []) as RepairRequest[]).filter(
        (repair) =>
          Number(repair.user_id) === Number(me.id) &&
          Number(repair.walk_in ?? 0) === 0,
      );
      setRepairs(mine);
    } catch {
      setError("Unable to reach the server");
      setRepairs([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError("");

    const res = await fetch("/api/repairs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
      cache: "no-store",
    });
    const data = await res.json();
    setSaving(false);

    if (!res.ok) {
      setError(data.error || "Could not submit request");
      return;
    }

    setForm(emptyForm);
    await load();
  }

  async function cancelRepair(id: number) {
    if (!session || session.role !== "user") return;
    const owned = repairs.find(
      (repair) =>
        repair.id === id && Number(repair.user_id) === Number(session.id),
    );
    if (!owned) {
      setError("You can only cancel your own repair requests.");
      return;
    }
    if (!confirm("Cancel this repair request?")) return;
    const res = await fetch(`/api/repairs/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "cancelled" }),
      cache: "no-store",
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Could not cancel request");
      return;
    }
    await load();
  }

  return (
    <div className="space-y-10">
      <div>
        <h1 className="font-display text-4xl tracking-tight text-ink">
          My repairs
        </h1>
        <p className="mt-2 text-muted">
          Submit a new watch repair and follow only your own requests through
          the workshop.
        </p>
      </div>

      <form onSubmit={onSubmit} className="panel grid gap-4 p-6 md:grid-cols-2">
        <label>
          <span className="mb-2 block text-xs uppercase tracking-[0.12em] text-muted">
            Watch brand
          </span>
          <input
            className="input-field"
            value={form.watch_brand}
            onChange={(e) => setForm({ ...form, watch_brand: e.target.value })}
            placeholder="Seiko, Omega, Rolex…"
            required
          />
        </label>
        <label>
          <span className="mb-2 block text-xs uppercase tracking-[0.12em] text-muted">
            Model
          </span>
          <input
            className="input-field"
            value={form.watch_model}
            onChange={(e) => setForm({ ...form, watch_model: e.target.value })}
            placeholder="Optional"
          />
        </label>
        <label className="md:col-span-2">
          <span className="mb-2 block text-xs uppercase tracking-[0.12em] text-muted">
            What’s wrong?
          </span>
          <textarea
            className="input-field min-h-28 resize-y"
            value={form.issue_description}
            onChange={(e) =>
              setForm({ ...form, issue_description: e.target.value })
            }
            placeholder="Describe the issue, when it started, and any recent service history."
            required
          />
        </label>
        <div className="md:col-span-2">
          <button type="submit" className="btn-primary" disabled={saving}>
            {saving ? "Submitting…" : "Submit repair request"}
          </button>
        </div>
      </form>

      {error && <p className="text-sm text-danger">{error}</p>}

      <div className="space-y-4">
        <h2 className="font-display text-2xl tracking-tight text-ink">
          Request history
        </h2>
        <p className="text-sm text-muted">
          Visible only to you
          {session?.email ? (
            <>
              {" "}
              (<span className="text-ink">{session.email}</span>)
            </>
          ) : null}
          . Staff can review all requests in the repair queue.
        </p>
        {loading ? (
          <p className="text-muted">Loading requests…</p>
        ) : repairs.length === 0 ? (
          <p className="text-muted">No repair requests yet for your account.</p>
        ) : (
          <ul className="space-y-4">
            {repairs.map((repair) => (
              <li key={repair.id} className="panel p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-medium text-ink">
                      {repair.watch_brand}
                      {repair.watch_model ? ` · ${repair.watch_model}` : ""}
                    </p>
                    <p className="mt-1 text-sm text-muted">
                      #{repair.id} · Updated{" "}
                      {formatRepairDate(repair.updated_at)}
                    </p>
                  </div>
                  <span className="text-right text-xs uppercase tracking-[0.12em] text-steel-dim">
                    {REPAIR_STATUS_LABELS[repair.status]}
                    {Number(repair.amount) > 0 && (
                      <span className="mt-1 block normal-case tracking-normal text-ink">
                        {formatPeso(Number(repair.amount))}
                      </span>
                    )}
                  </span>
                </div>
                <p className="mt-4 text-sm leading-relaxed text-ink">
                  {repair.issue_description}
                </p>
                {repair.staff_notes && (
                  <p className="mt-3 border-t border-line pt-3 text-sm text-muted">
                    Workshop note: {repair.staff_notes}
                  </p>
                )}
                {repair.status === "pending" && Number(repair.closed) !== 1 && (
                  <button
                    type="button"
                    className="btn-danger mt-4"
                    onClick={() => void cancelRepair(repair.id)}
                  >
                    Cancel request
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
