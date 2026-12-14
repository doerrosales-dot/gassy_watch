"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { formatPeso } from "@/lib/money";
import {
  formatRepairDate,
  isWalkInRepair,
  repairCustomerLabel,
  REPAIR_STATUS_LABELS,
} from "@/lib/repair-labels";
import {
  CLOSEABLE_REPAIR_STATUSES,
  REPAIR_STATUSES,
  type RepairRequest,
  type RepairStatus,
} from "@/lib/types";

const emptyWalkIn = {
  customer_name: "",
  customer_phone: "",
  watch_brand: "",
  watch_model: "",
  issue_description: "",
  amount: "",
  staff_notes: "",
};

type QueueDialog =
  | {
      kind: "notice";
      title: string;
      message: string;
    }
  | {
      kind: "confirm";
      title: string;
      message: string;
      confirmLabel: string;
      onConfirm: () => void | Promise<void>;
    };

export default function StaffRepairsQueue() {
  const [repairs, setRepairs] = useState<RepairRequest[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<number | null>(null);
  const [notesRepair, setNotesRepair] = useState<RepairRequest | null>(null);
  const [notesDraft, setNotesDraft] = useState("");
  const [notesSaving, setNotesSaving] = useState(false);
  const [walkInForm, setWalkInForm] = useState(emptyWalkIn);
  const [addingWalkIn, setAddingWalkIn] = useState(false);
  const [dialog, setDialog] = useState<QueueDialog | null>(null);
  const [dialogBusy, setDialogBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/repairs");
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to load repair queue");
        setRepairs([]);
      } else {
        setRepairs(data.repairs);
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

  useEffect(() => {
    if (!notesRepair && !dialog) return;
    function onKey(e: KeyboardEvent) {
      if (e.key !== "Escape" || dialogBusy) return;
      if (dialog) setDialog(null);
      else if (notesRepair && !notesSaving) setNotesRepair(null);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [notesRepair, notesSaving, dialog, dialogBusy]);

  async function updateRepair(
    id: number,
    patch: {
      status?: RepairStatus;
      staff_notes?: string;
      amount?: number;
      closed?: boolean;
    },
  ) {
    setSavingId(id);
    setError("");
    const res = await fetch(`/api/repairs/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    const data = await res.json();
    setSavingId(null);

    if (!res.ok) {
      setError(data.error || "Update failed");
      return null;
    }

    const updated = data.repair as RepairRequest;
    setRepairs((current) => {
      if (Number(updated.closed) === 1) {
        return current.filter((item) => item.id !== id);
      }
      return current.map((item) => (item.id === id ? updated : item));
    });
    return updated;
  }

  function openNotes(repair: RepairRequest) {
    setNotesRepair(repair);
    setNotesDraft(repair.staff_notes || "");
  }

  function closeNotes() {
    if (notesSaving) return;
    setNotesRepair(null);
  }

  async function saveNotes(e: FormEvent) {
    e.preventDefault();
    if (!notesRepair) return;
    setNotesSaving(true);
    const next = notesDraft.trim();
    const updated =
      next === notesRepair.staff_notes
        ? notesRepair
        : await updateRepair(notesRepair.id, { staff_notes: next });
    setNotesSaving(false);
    if (updated) setNotesRepair(null);
  }

  function showNotice(title: string, message: string) {
    setDialog({ kind: "notice", title, message });
  }

  function closeRepair(repair: RepairRequest) {
    if (!CLOSEABLE_REPAIR_STATUSES.includes(repair.status)) {
      showNotice(
        "Cannot close yet",
        "Status must be changed to either Cancelled or Done before closing.",
      );
      return;
    }

    const input = document.querySelector<HTMLInputElement>(
      `input[data-repair-amount="${repair.id}"]`,
    );
    const amount = Number(input?.value ?? repair.amount ?? 0);

    if (repair.status === "done") {
      if (!Number.isFinite(amount) || amount <= 0) {
        showNotice(
          "Amount required",
          `Set an amount for #${repair.id} before closing as Done. Done repairs are added to sales.`,
        );
        return;
      }
      setDialog({
        kind: "confirm",
        title: "Close as Done",
        message: `Close #${repair.id} as Done and add ${formatPeso(amount)} to sales?`,
        confirmLabel: "Close & add to sales",
        onConfirm: async () => {
          await updateRepair(repair.id, {
            status: "done",
            amount,
            closed: true,
          });
        },
      });
      return;
    }

    setDialog({
      kind: "confirm",
      title: "Close as Cancelled",
      message: `Close #${repair.id} as Cancelled? It will leave the queue and will not be added to sales.`,
      confirmLabel: "Close without sales",
      onConfirm: async () => {
        await updateRepair(repair.id, {
          status: "cancelled",
          amount: Number.isFinite(amount) ? amount : Number(repair.amount ?? 0),
          closed: true,
        });
      },
    });
  }

  async function confirmDialog() {
    if (!dialog || dialog.kind !== "confirm") return;
    setDialogBusy(true);
    try {
      await dialog.onConfirm();
      setDialog(null);
    } finally {
      setDialogBusy(false);
    }
  }

  async function addWalkIn(event: FormEvent) {
    event.preventDefault();
    setAddingWalkIn(true);
    setError("");

    const amountValue = walkInForm.amount.trim();
    const amount = amountValue === "" ? 0 : Number(amountValue);
    if (!Number.isFinite(amount) || amount < 0) {
      setError("Invalid walk-in amount");
      setAddingWalkIn(false);
      return;
    }

    const res = await fetch("/api/repairs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        walk_in: true,
        customer_name: walkInForm.customer_name,
        customer_phone: walkInForm.customer_phone,
        watch_brand: walkInForm.watch_brand,
        watch_model: walkInForm.watch_model,
        issue_description: walkInForm.issue_description,
        amount,
        staff_notes: walkInForm.staff_notes,
      }),
    });
    const data = await res.json();
    setAddingWalkIn(false);

    if (!res.ok) {
      setError(data.error || "Could not add walk-in repair");
      return;
    }

    setWalkInForm(emptyWalkIn);
    setRepairs((current) => [data.repair as RepairRequest, ...current]);
  }

  const openCount = repairs.length;

  return (
    <div className="space-y-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl tracking-tight text-ink">
            Repair queue
          </h1>
          <p className="mt-2 max-w-3xl text-muted">
            Set Status, then click Close. Done closes and adds the amount to
            sales; Cancelled closes without sales.
          </p>
        </div>
        <p className="text-sm uppercase tracking-[0.14em] text-steel-dim">
          {openCount} open
        </p>
      </div>

      <form
        onSubmit={addWalkIn}
        className="panel grid gap-4 p-6 md:grid-cols-2 xl:grid-cols-4"
      >
        <div className="md:col-span-2 xl:col-span-4">
          <h2 className="font-display text-2xl tracking-tight text-ink">
            Walk-in repair
          </h2>
          <p className="mt-1 text-sm text-muted">
            Log a counter customer who does not have an online account.
          </p>
        </div>
        <label>
          <span className="mb-2 block text-xs uppercase tracking-[0.12em] text-muted">
            Customer name
          </span>
          <input
            className="input-field"
            value={walkInForm.customer_name}
            onChange={(e) =>
              setWalkInForm({ ...walkInForm, customer_name: e.target.value })
            }
            placeholder="Full name"
            required
          />
        </label>
        <label>
          <span className="mb-2 block text-xs uppercase tracking-[0.12em] text-muted">
            Phone
          </span>
          <input
            className="input-field"
            value={walkInForm.customer_phone}
            onChange={(e) =>
              setWalkInForm({ ...walkInForm, customer_phone: e.target.value })
            }
            placeholder="Optional"
          />
        </label>
        <label>
          <span className="mb-2 block text-xs uppercase tracking-[0.12em] text-muted">
            Watch brand
          </span>
          <input
            className="input-field"
            value={walkInForm.watch_brand}
            onChange={(e) =>
              setWalkInForm({ ...walkInForm, watch_brand: e.target.value })
            }
            placeholder="Seiko, Omega…"
            required
          />
        </label>
        <label>
          <span className="mb-2 block text-xs uppercase tracking-[0.12em] text-muted">
            Model
          </span>
          <input
            className="input-field"
            value={walkInForm.watch_model}
            onChange={(e) =>
              setWalkInForm({ ...walkInForm, watch_model: e.target.value })
            }
            placeholder="Optional"
          />
        </label>
        <label className="md:col-span-2 xl:col-span-2">
          <span className="mb-2 block text-xs uppercase tracking-[0.12em] text-muted">
            Issue
          </span>
          <input
            className="input-field"
            value={walkInForm.issue_description}
            onChange={(e) =>
              setWalkInForm({
                ...walkInForm,
                issue_description: e.target.value,
              })
            }
            placeholder="What’s wrong with the watch?"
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
            value={walkInForm.amount}
            onChange={(e) =>
              setWalkInForm({ ...walkInForm, amount: e.target.value })
            }
            placeholder="0.00"
          />
        </label>
        <label>
          <span className="mb-2 block text-xs uppercase tracking-[0.12em] text-muted">
            Staff notes
          </span>
          <input
            className="input-field"
            value={walkInForm.staff_notes}
            onChange={(e) =>
              setWalkInForm({ ...walkInForm, staff_notes: e.target.value })
            }
            placeholder="Optional"
          />
        </label>
        <div className="flex items-end md:col-span-2 xl:col-span-4">
          <button type="submit" className="btn-primary" disabled={addingWalkIn}>
            {addingWalkIn ? "Adding…" : "Add to queue"}
          </button>
        </div>
      </form>

      {error && <p className="text-sm text-danger">{error}</p>}

      <div className="-mx-1 overflow-x-auto pb-2">
        {loading ? (
          <p className="text-muted">Loading queue…</p>
        ) : repairs.length === 0 ? (
          <p className="text-muted">No repair requests yet.</p>
        ) : (
          <table className="data-table min-w-[80rem] table-fixed">
            <colgroup>
              <col className="w-[4.5rem]" />
              <col className="w-[14rem]" />
              <col className="w-[12rem]" />
              <col className="w-[16rem]" />
              <col className="w-[8.5rem]" />
              <col className="w-[12rem]" />
              <col className="w-[14rem]" />
              <col className="w-[8rem]" />
              <col className="w-[10rem]" />
            </colgroup>
            <thead>
              <tr>
                <th>ID</th>
                <th>Customer</th>
                <th>Watch</th>
                <th>Issue</th>
                <th>Amount (₱)</th>
                <th>Status</th>
                <th>Staff notes</th>
                <th>Close</th>
                <th>Updated</th>
              </tr>
            </thead>
            <tbody>
              {repairs.map((repair) => {
                const busy = savingId === repair.id;
                const notePreview = repair.staff_notes?.trim() || "Add note…";
                return (
                  <tr key={repair.id}>
                    <td>#{repair.id}</td>
                    <td className="text-ink">
                      <span className="break-words">
                        {repairCustomerLabel(repair)}
                      </span>
                      {isWalkInRepair(repair) ? (
                        <span className="mt-1 block text-xs uppercase tracking-[0.12em] text-muted">
                          Walk-in
                        </span>
                      ) : null}
                    </td>
                    <td>
                      {repair.watch_brand}
                      {repair.watch_model ? ` ${repair.watch_model}` : ""}
                    </td>
                    <td className="text-sm leading-snug text-muted">
                      {repair.issue_description}
                    </td>
                    <td>
                      <input
                        className="input-field w-full min-w-[6.5rem]"
                        type="number"
                        min="0"
                        step="0.01"
                        defaultValue={repair.amount ?? 0}
                        key={`${repair.id}-amount-${repair.updated_at}`}
                        disabled={busy}
                        data-repair-amount={repair.id}
                        aria-label={`Amount in pesos for repair ${repair.id}`}
                        onBlur={(e) => {
                          const next = Number(e.target.value);
                          if (
                            Number.isFinite(next) &&
                            next >= 0 &&
                            next !== Number(repair.amount ?? 0)
                          ) {
                            void updateRepair(repair.id, { amount: next });
                          }
                        }}
                      />
                    </td>
                    <td>
                      <select
                        className="input-field w-full"
                        value={repair.status}
                        disabled={busy}
                        onChange={(e) =>
                          void updateRepair(repair.id, {
                            status: e.target.value as RepairStatus,
                          })
                        }
                      >
                        {REPAIR_STATUSES.map((status) => (
                          <option key={status} value={status}>
                            {REPAIR_STATUS_LABELS[status]}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td>
                      <button
                        type="button"
                        className="w-full truncate rounded-sm border border-line bg-white px-3 py-2 text-left text-sm text-ink transition hover:border-ink"
                        onClick={() => openNotes(repair)}
                        title={
                          repair.staff_notes?.trim()
                            ? repair.staff_notes
                            : "Open staff notes"
                        }
                      >
                        <span
                          className={
                            repair.staff_notes?.trim()
                              ? "text-ink"
                              : "text-muted"
                          }
                        >
                          {notePreview}
                        </span>
                      </button>
                    </td>
                    <td>
                      <button
                        type="button"
                        className="btn-primary !px-3 !py-2 text-sm whitespace-nowrap"
                        disabled={busy}
                        onClick={() => void closeRepair(repair)}
                      >
                        Close
                      </button>
                    </td>
                    <td className="whitespace-nowrap text-sm text-muted">
                      {formatRepairDate(repair.updated_at)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {notesRepair ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#132033]/45 px-4 py-8"
          role="presentation"
          onClick={closeNotes}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby={`repair-notes-${notesRepair.id}`}
            className="panel w-full max-w-2xl p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs uppercase tracking-[0.14em] text-muted">
                  Staff notes
                </p>
                <h2
                  id={`repair-notes-${notesRepair.id}`}
                  className="mt-1 font-display text-2xl text-ink"
                >
                  Repair #{notesRepair.id}
                </h2>
                <p className="mt-1 text-sm text-muted">
                  {notesRepair.watch_brand}
                  {notesRepair.watch_model
                    ? ` ${notesRepair.watch_model}`
                    : ""}{" "}
                  · {repairCustomerLabel(notesRepair)}
                </p>
              </div>
              <button
                type="button"
                className="btn-ghost !px-3 !py-1 text-sm"
                onClick={closeNotes}
                disabled={notesSaving}
              >
                Close
              </button>
            </div>

            <form onSubmit={saveNotes} className="mt-6 space-y-4">
              <label className="block">
                <span className="mb-2 block text-xs uppercase tracking-[0.12em] text-muted">
                  Full note
                </span>
                <textarea
                  className="input-field min-h-48 resize-y leading-relaxed"
                  value={notesDraft}
                  onChange={(e) => setNotesDraft(e.target.value)}
                  placeholder="Internal workshop notes…"
                  autoFocus
                />
              </label>
              <div className="flex flex-wrap gap-3">
                <button
                  type="submit"
                  className="btn-primary"
                  disabled={notesSaving}
                >
                  {notesSaving ? "Saving…" : "Save note"}
                </button>
                <button
                  type="button"
                  className="btn-ghost"
                  onClick={closeNotes}
                  disabled={notesSaving}
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {dialog ? (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-[#132033]/45 px-4 py-8"
          role="presentation"
          onClick={() => {
            if (!dialogBusy) setDialog(null);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="queue-dialog-title"
            className="panel w-full max-w-md p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <p className="text-xs uppercase tracking-[0.14em] text-muted">
              Repair queue
            </p>
            <h2
              id="queue-dialog-title"
              className="mt-1 font-display text-2xl tracking-tight text-ink"
            >
              {dialog.title}
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-muted">
              {dialog.message}
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              {dialog.kind === "notice" ? (
                <button
                  type="button"
                  className="btn-primary"
                  autoFocus
                  onClick={() => setDialog(null)}
                >
                  OK
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    className="btn-primary"
                    disabled={dialogBusy}
                    autoFocus
                    onClick={() => void confirmDialog()}
                  >
                    {dialogBusy ? "Working…" : dialog.confirmLabel}
                  </button>
                  <button
                    type="button"
                    className="btn-ghost"
                    disabled={dialogBusy}
                    onClick={() => setDialog(null)}
                  >
                    Cancel
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
