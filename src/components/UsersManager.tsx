"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import type { ManagedUser, Role } from "@/lib/types";

type Summary = {
  total: number;
  admins: number;
  users: number;
};

const emptyForm = {
  email: "",
  password: "",
  role: "user" as Role,
};

export default function UsersManager() {
  const [users, setUsers] = useState<ManagedUser[]>([]);
  const [summary, setSummary] = useState<Summary>({
    total: 0,
    admins: 0,
    users: 0,
  });
  const [currentUserId, setCurrentUserId] = useState<number | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [usersRes, meRes] = await Promise.all([
        fetch("/api/users"),
        fetch("/api/auth/me"),
      ]);
      const usersData = await usersRes.json();
      const meData = await meRes.json();

      if (!usersRes.ok) {
        setError(usersData.error || "Failed to load users");
        setUsers([]);
      } else {
        setUsers(usersData.users);
        setSummary(usersData.summary);
      }

      setCurrentUserId(meData.user?.id ?? null);
    } catch {
      setError("Unable to reach the server");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  function startEdit(user: ManagedUser) {
    setEditingId(user.id);
    setForm({
      email: user.email,
      password: "",
      role: user.role,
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
      email: form.email,
      password: form.password,
      role: form.role,
    };

    const url = editingId ? `/api/users/${editingId}` : "/api/users";
    const method = editingId ? "PUT" : "POST";

    if (!editingId && !form.password) {
      setError("Password is required for new accounts");
      return;
    }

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

  async function removeUser(id: number) {
    if (id === currentUserId) {
      setError("You cannot delete your own account");
      return;
    }
    if (!confirm("Delete this user account?")) return;

    const res = await fetch(`/api/users/${id}`, { method: "DELETE" });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Delete failed");
      return;
    }
    if (editingId === id) resetForm();
    await load();
  }

  return (
    <div className="space-y-10">
      <div>
        <h1 className="font-display text-4xl tracking-tight text-ink">
          Admin dashboard
        </h1>
        <p className="mt-2 text-muted">
          Monitor user accounts and manage login credentials.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <div className="panel p-5">
          <p className="text-xs uppercase tracking-[0.14em] text-muted">
            Total accounts
          </p>
          <p className="mt-2 font-display text-3xl text-ink">{summary.total}</p>
        </div>
        <div className="panel p-5">
          <p className="text-xs uppercase tracking-[0.14em] text-muted">Admins</p>
          <p className="mt-2 font-display text-3xl text-ink">{summary.admins}</p>
        </div>
        <div className="panel p-5">
          <p className="text-xs uppercase tracking-[0.14em] text-muted">Users</p>
          <p className="mt-2 font-display text-3xl text-ink">{summary.users}</p>
        </div>
      </div>

      <form onSubmit={onSubmit} className="panel grid gap-4 p-6 md:grid-cols-4">
        <label className="md:col-span-2">
          <span className="mb-2 block text-xs uppercase tracking-[0.12em] text-muted">
            Email
          </span>
          <input
            className="input-field"
            type="email"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            required
          />
        </label>
        <label>
          <span className="mb-2 block text-xs uppercase tracking-[0.12em] text-muted">
            {editingId ? "New password" : "Password"}
          </span>
          <input
            className="input-field"
            type="password"
            autoComplete="new-password"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            placeholder={editingId ? "Leave blank to keep" : undefined}
            required={!editingId}
            minLength={editingId ? undefined : 6}
          />
        </label>
        <label>
          <span className="mb-2 block text-xs uppercase tracking-[0.12em] text-muted">
            Role
          </span>
          <select
            className="input-field"
            value={form.role}
            onChange={(e) =>
              setForm({ ...form, role: e.target.value as Role })
            }
          >
            <option value="user">User</option>
            <option value="admin">Admin</option>
          </select>
        </label>
        <div className="flex items-end gap-3 md:col-span-4">
          <button type="submit" className="btn-primary">
            {editingId ? "Update account" : "Add account"}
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
          <p className="text-muted">Loading accounts…</p>
        ) : users.length === 0 ? (
          <p className="text-muted">No user accounts yet.</p>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Email</th>
                <th>Role</th>
                <th>Status</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {users.map((user) => {
                const isSelf = user.id === currentUserId;
                return (
                  <tr key={user.id}>
                    <td>{user.id}</td>
                    <td className="font-medium text-ink">{user.email}</td>
                    <td className="capitalize">{user.role}</td>
                    <td className="text-muted">
                      {isSelf ? "Signed in" : "—"}
                    </td>
                    <td className="space-x-2 whitespace-nowrap text-right">
                      <button
                        type="button"
                        className="btn-ghost !px-3 !py-1 text-sm"
                        onClick={() => startEdit(user)}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        className="btn-danger"
                        disabled={isSelf}
                        onClick={() => void removeUser(user.id)}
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
