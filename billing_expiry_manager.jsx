import React, { useState, useEffect, useMemo } from "react";
import {
  Plus,
  X,
  CalendarClock,
  AlertTriangle,
  CheckCircle2,
  Trash2,
  Pencil,
  Repeat,
  Ban,
} from "lucide-react";

const STORAGE_KEY = "billing-items";

const CATEGORIES = [
  { id: "subscription", label: "Subscription" },
  { id: "product", label: "Product / Warranty" },
  { id: "policy", label: "Policy / Insurance" },
  { id: "membership", label: "Membership" },
  { id: "other", label: "Other" },
];

const CYCLES = [
  { id: "monthly", label: "Monthly" },
  { id: "yearly", label: "Yearly" },
  { id: "one-time", label: "One-time" },
];

const uid = () => Math.random().toString(36).slice(2, 10);

function daysUntil(dateStr) {
  if (!dateStr) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(dateStr + "T00:00:00");
  return Math.round((target - today) / 86400000);
}

function getStatus(dateStr) {
  const d = daysUntil(dateStr);
  if (d === null) return "none";
  if (d < 0) return "expired";
  if (d <= 30) return "expiring";
  return "active";
}

function expiryLabel(dateStr) {
  const d = daysUntil(dateStr);
  if (d === null) return "No expiry set";
  if (d < 0) return `Expired ${Math.abs(d)}d ago`;
  if (d === 0) return "Expires today";
  return `Expires in ${d}d`;
}

const STATUS_META = {
  active: { label: "Active", color: "var(--stamp-green)" },
  expiring: { label: "Due Soon", color: "var(--stamp-amber)" },
  expired: { label: "Expired", color: "var(--stamp-red)" },
  none: { label: "Open", color: "var(--ink-dim)" },
};

const emptyForm = {
  name: "",
  category: "subscription",
  amount: "",
  cycle: "monthly",
  purchaseDate: "",
  expiryDate: "",
  notes: "",
};

export default function App() {
  const [items, setItems] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [filter, setFilter] = useState("all");
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);

  useEffect(() => {
    (async () => {
      try {
        const res = await window.storage.get(STORAGE_KEY, false);
        if (res && res.value) setItems(JSON.parse(res.value));
      } catch (e) {
        // no data yet
      } finally {
        setLoaded(true);
      }
    })();
  }, []);

  async function persist(next) {
    setItems(next);
    try {
      await window.storage.set(STORAGE_KEY, JSON.stringify(next), false);
    } catch (e) {
      console.error("Storage error", e);
    }
  }

  const sorted = useMemo(() => {
    return [...items].sort((a, b) => {
      const da = daysUntil(a.expiryDate);
      const db = daysUntil(b.expiryDate);
      if (da === null) return 1;
      if (db === null) return -1;
      return da - db;
    });
  }, [items]);

  const filtered = useMemo(() => {
    if (filter === "all") return sorted;
    return sorted.filter((it) => getStatus(it.expiryDate) === filter);
  }, [sorted, filter]);

  const stats = useMemo(() => {
    let monthly = 0;
    let expiring = 0;
    let expired = 0;
    items.forEach((it) => {
      const amt = parseFloat(it.amount) || 0;
      if (it.cycle === "monthly") monthly += amt;
      if (it.cycle === "yearly") monthly += amt / 12;
      const st = getStatus(it.expiryDate);
      if (st === "expiring") expiring += 1;
      if (st === "expired") expired += 1;
    });
    return { monthly, expiring, expired };
  }, [items]);

  function openAdd() {
    setForm(emptyForm);
    setEditingId(null);
    setSheetOpen(true);
  }

  function openEdit(item) {
    setForm({
      name: item.name,
      category: item.category,
      amount: item.amount,
      cycle: item.cycle,
      purchaseDate: item.purchaseDate || "",
      expiryDate: item.expiryDate || "",
      notes: item.notes || "",
    });
    setEditingId(item.id);
    setSheetOpen(true);
  }

  function closeSheet() {
    setSheetOpen(false);
    setEditingId(null);
  }

  function submitForm(e) {
    e.preventDefault();
    if (!form.name.trim()) return;
    if (editingId) {
      const next = items.map((it) =>
        it.id === editingId ? { ...it, ...form } : it
      );
      persist(next);
    } else {
      const next = [...items, { id: uid(), ...form }];
      persist(next);
    }
    closeSheet();
  }

  function deleteItem(id) {
    persist(items.filter((it) => it.id !== id));
  }

  const FILTERS = [
    { id: "all", label: "All" },
    { id: "expiring", label: "Due Soon" },
    { id: "expired", label: "Expired" },
    { id: "active", label: "Active" },
  ];

  return (
    <div className="w-full min-h-screen flex justify-center" style={{ background: "var(--bg)" }}>
      <style>{`
        :root {
          --bg: #14181f;
          --surface: #1c222c;
          --surface-2: #232b37;
          --ink: #ededE0;
          --ink-dim: #8d94a1;
          --gold: #d4a24c;
          --stamp-green: #6fa287;
          --stamp-amber: #d8935b;
          --stamp-red: #c1584c;
          --line: #333c49;
        }
        .app-shell { font-family: ui-sans-serif, system-ui, -apple-system, sans-serif; color: var(--ink); }
        .font-ledger { font-family: Georgia, 'Times New Roman', serif; }
        .font-num { font-family: 'SFMono-Regular', Consolas, 'Liberation Mono', Menlo, monospace; font-variant-numeric: tabular-nums; }
        .eyebrow { letter-spacing: 0.14em; text-transform: uppercase; font-size: 10.5px; color: var(--ink-dim); }
        .ticket { position: relative; background: var(--surface); border-radius: 14px; overflow: visible; }
        .perf { position: relative; height: 0; border-top: 2px dashed var(--line); margin: 0 -1px; }
        .perf::before, .perf::after {
          content: '';
          position: absolute;
          top: 50%;
          width: 18px; height: 18px;
          border-radius: 50%;
          background: var(--bg);
          transform: translateY(-50%);
        }
        .perf::before { left: -25px; }
        .perf::after { right: -25px; }
        .stamp {
          transform: rotate(-6deg);
          border: 1.5px dashed currentColor;
          border-radius: 6px;
          padding: 2px 8px;
          font-size: 10px;
          letter-spacing: 0.12em;
          text-transform: uppercase;
          font-weight: 700;
          white-space: nowrap;
        }
        .pill { transition: background 0.15s ease, color 0.15s ease; }
        .sheet-enter {
          animation: sheetUp 0.22s ease-out;
        }
        @keyframes sheetUp {
          from { transform: translateY(24px); opacity: 0; }
          to { transform: translateY(0); opacity: 1; }
        }
        input, select, textarea {
          background: var(--surface-2);
          border: 1px solid var(--line);
          color: var(--ink);
        }
        input::placeholder, textarea::placeholder { color: var(--ink-dim); }
        input:focus, select:focus, textarea:focus {
          outline: none;
          border-color: var(--gold);
        }
        ::-webkit-scrollbar { width: 6px; }
        ::-webkit-scrollbar-thumb { background: var(--line); border-radius: 4px; }
      `}</style>

      <div className="app-shell w-full max-w-md min-h-screen flex flex-col" style={{ background: "var(--bg)" }}>
        {/* Header */}
        <div className="px-5 pt-7 pb-4 flex items-start justify-between">
          <div>
            <div className="font-ledger text-2xl italic" style={{ color: "var(--ink)" }}>
              Ledger
            </div>
            <div className="eyebrow mt-1">billing &amp; expiry manager</div>
          </div>
          <button
            onClick={openAdd}
            className="w-10 h-10 rounded-full flex items-center justify-center active:scale-95"
            style={{ background: "var(--gold)", color: "#1b1405" }}
            aria-label="Add item"
          >
            <Plus size={20} strokeWidth={2.5} />
          </button>
        </div>

        {/* Summary strip */}
        <div className="mx-5 rounded-2xl grid grid-cols-3 overflow-hidden" style={{ border: "1px solid var(--line)" }}>
          <div className="px-3 py-3 text-center" style={{ borderRight: "1px solid var(--line)" }}>
            <div className="font-num text-lg" style={{ color: "var(--gold)" }}>
              ${stats.monthly.toFixed(2)}
            </div>
            <div className="eyebrow mt-0.5">per month</div>
          </div>
          <div className="px-3 py-3 text-center" style={{ borderRight: "1px solid var(--line)" }}>
            <div className="font-num text-lg" style={{ color: "var(--stamp-amber)" }}>
              {stats.expiring}
            </div>
            <div className="eyebrow mt-0.5">due soon</div>
          </div>
          <div className="px-3 py-3 text-center">
            <div className="font-num text-lg" style={{ color: "var(--stamp-red)" }}>
              {stats.expired}
            </div>
            <div className="eyebrow mt-0.5">expired</div>
          </div>
        </div>

        {/* Filters */}
        <div className="flex gap-2 px-5 mt-5 overflow-x-auto pb-1">
          {FILTERS.map((f) => (
            <button
              key={f.id}
              onClick={() => setFilter(f.id)}
              className="pill px-3.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap"
              style={{
                background: filter === f.id ? "var(--gold)" : "var(--surface-2)",
                color: filter === f.id ? "#1b1405" : "var(--ink-dim)",
              }}
            >
              {f.label}
            </button>
          ))}
        </div>

        {/* List */}
        <div className="flex-1 px-5 mt-4 pb-28 flex flex-col gap-5">
          {loaded && filtered.length === 0 && (
            <div className="mt-10 text-center">
              <div className="eyebrow mb-2">nothing here</div>
              <div className="font-ledger text-lg mb-4" style={{ color: "var(--ink)" }}>
                {filter === "all"
                  ? "Add your first bill, subscription, or item to track."
                  : "No items match this filter."}
              </div>
              {filter === "all" && (
                <button
                  onClick={openAdd}
                  className="px-4 py-2 rounded-full text-sm font-medium"
                  style={{ background: "var(--gold)", color: "#1b1405" }}
                >
                  Add an item
                </button>
              )}
            </div>
          )}

          {filtered.map((item) => {
            const status = getStatus(item.expiryDate);
            const meta = STATUS_META[status];
            const cat = CATEGORIES.find((c) => c.id === item.category);
            return (
              <div key={item.id} className="ticket" style={{ boxShadow: "0 6px 18px rgba(0,0,0,0.28)" }}>
                <div className="px-4 pt-4 pb-3 flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="eyebrow">{cat ? cat.label : "Other"}</div>
                    <div className="text-base font-semibold mt-0.5 truncate" style={{ color: "var(--ink)" }}>
                      {item.name}
                    </div>
                  </div>
                  <div className="stamp shrink-0" style={{ color: meta.color }}>
                    {meta.label}
                  </div>
                </div>

                <div className="perf" />

                <div className="px-4 pt-4 pb-4">
                  <div className="flex items-center justify-between">
                    <div className="font-num text-xl" style={{ color: "var(--gold)" }}>
                      ${parseFloat(item.amount || 0).toFixed(2)}
                    </div>
                    <div className="flex items-center gap-1 eyebrow" style={{ color: "var(--ink-dim)" }}>
                      {item.cycle === "one-time" ? <Ban size={11} /> : <Repeat size={11} />}
                      {CYCLES.find((c) => c.id === item.cycle)?.label}
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 mt-2 text-xs" style={{ color: meta.color }}>
                    <CalendarClock size={13} />
                    {expiryLabel(item.expiryDate)}
                  </div>

                  {item.notes && (
                    <div className="text-xs mt-2" style={{ color: "var(--ink-dim)" }}>
                      {item.notes}
                    </div>
                  )}

                  <div className="flex gap-2 mt-3.5">
                    <button
                      onClick={() => openEdit(item)}
                      className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-medium"
                      style={{ background: "var(--surface-2)", color: "var(--ink)" }}
                    >
                      <Pencil size={13} /> Edit
                    </button>
                    <button
                      onClick={() => deleteItem(item.id)}
                      className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-medium"
                      style={{ background: "var(--surface-2)", color: "var(--stamp-red)" }}
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Add / Edit sheet */}
        {sheetOpen && (
          <div className="fixed inset-0 z-20 flex items-end justify-center" style={{ background: "rgba(0,0,0,0.55)" }}>
            <div
              className="sheet-enter w-full max-w-md rounded-t-3xl px-5 pt-5 pb-6 max-h-[88vh] overflow-y-auto"
              style={{ background: "var(--surface)", borderTop: "1px solid var(--line)" }}
            >
              <div className="flex items-center justify-between mb-4">
                <div className="font-ledger text-lg italic">
                  {editingId ? "Edit item" : "New item"}
                </div>
                <button onClick={closeSheet} className="w-8 h-8 flex items-center justify-center rounded-full" style={{ background: "var(--surface-2)" }}>
                  <X size={16} color="var(--ink-dim)" />
                </button>
              </div>

              <form onSubmit={submitForm} className="flex flex-col gap-3.5">
                <div>
                  <label className="eyebrow block mb-1.5">Name</label>
                  <input
                    autoFocus
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="Netflix, Car insurance, Blender warranty…"
                    className="w-full rounded-lg px-3 py-2.5 text-sm"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="eyebrow block mb-1.5">Category</label>
                    <select
                      value={form.category}
                      onChange={(e) => setForm({ ...form, category: e.target.value })}
                      className="w-full rounded-lg px-3 py-2.5 text-sm"
                    >
                      {CATEGORIES.map((c) => (
                        <option key={c.id} value={c.id}>{c.label}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="eyebrow block mb-1.5">Billing</label>
                    <select
                      value={form.cycle}
                      onChange={(e) => setForm({ ...form, cycle: e.target.value })}
                      className="w-full rounded-lg px-3 py-2.5 text-sm"
                    >
                      {CYCLES.map((c) => (
                        <option key={c.id} value={c.id}>{c.label}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="eyebrow block mb-1.5">Amount (USD)</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={form.amount}
                    onChange={(e) => setForm({ ...form, amount: e.target.value })}
                    placeholder="0.00"
                    className="w-full rounded-lg px-3 py-2.5 text-sm font-num"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="eyebrow block mb-1.5">Purchased</label>
                    <input
                      type="date"
                      value={form.purchaseDate}
                      onChange={(e) => setForm({ ...form, purchaseDate: e.target.value })}
                      className="w-full rounded-lg px-3 py-2.5 text-sm font-num"
                    />
                  </div>
                  <div>
                    <label className="eyebrow block mb-1.5">Expires</label>
                    <input
                      type="date"
                      value={form.expiryDate}
                      onChange={(e) => setForm({ ...form, expiryDate: e.target.value })}
                      className="w-full rounded-lg px-3 py-2.5 text-sm font-num"
                    />
                  </div>
                </div>

                <div>
                  <label className="eyebrow block mb-1.5">Notes</label>
                  <textarea
                    value={form.notes}
                    onChange={(e) => setForm({ ...form, notes: e.target.value })}
                    placeholder="Optional — plan tier, account, reminders…"
                    rows={2}
                    className="w-full rounded-lg px-3 py-2.5 text-sm resize-none"
                  />
                </div>

                <button
                  type="submit"
                  className="mt-2 py-3 rounded-full font-medium text-sm flex items-center justify-center gap-2"
                  style={{ background: "var(--gold)", color: "#1b1405" }}
                >
                  <CheckCircle2 size={16} />
                  {editingId ? "Save changes" : "Add to ledger"}
                </button>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
