import { useState, useEffect, useCallback } from "react";
import { Search, ShieldCheck, Plus, Trash2, Check, Clock, DollarSign, Tv2, Coins, X, XCircle, ArrowDownUp, ChevronDown, Copy, Bot, RefreshCw, ExternalLink } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { SiKick, SiX } from "react-icons/si";

const ADMIN_USERNAMES = ["rekztv", "azlo26"];

function CopyText({ text, className = "" }: { text: string; className?: string }) {
  const [copied, setCopied] = useState(false);
  const copy = () => {
    void navigator.clipboard.writeText(text).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    });
  };
  return (
    <button onClick={copy} title="Copy" className={`group inline-flex items-center gap-1 hover:opacity-80 transition-opacity cursor-pointer ${className}`}>
      <span>{text}</span>
      {copied
        ? <Check className="w-3 h-3 text-green-400 shrink-0" />
        : <Copy className="w-3 h-3 opacity-0 group-hover:opacity-50 shrink-0 transition-opacity" />}
    </button>
  );
}

interface SiteUser {
  kickId: string;
  kickUsername: string;
  profilePic: string | null;
  stakeUsername: string | null;
  xUsername: string | null;
  firstSeenAt: string;
  lastSeenAt: string;
  points: number;
}

type ItemType = "money_tip" | "slot_call" | "bj_hand" | "keno_call";

interface ShopItem {
  id: number;
  type: ItemType;
  label: string;
  value: string;
  pointsCost: number;
  active: boolean;
  createdAt: string;
}

interface Redemption {
  id: number;
  kickId: string;
  kickUsername: string;
  stakeUsername: string | null;
  slotName: string | null;
  kenoNumbers: string | null;
  kenoVolatility: string | null;
  status: "pending" | "completed" | "declined";
  payoutAmount: string | null;
  createdAt: string;
  completedAt: string | null;
  itemId: number;
  itemLabel: string;
  itemType: ItemType;
  itemValue: string;
  itemPointsCost: number;
}

// ─── Users Panel ─────────────────────────────────────────────────────────────

type UserSort = "points" | "name" | "x";

function UsersPanel() {
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [sort, setSort] = useState<UserSort>("points");
  const [page, setPage] = useState(1);
  const [users, setUsers] = useState<SiteUser[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const PAGE_SIZE = 10;
  const [editingPoints, setEditingPoints] = useState<{ kickId: string; value: string } | null>(null);
  const [savingPoints, setSavingPoints] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search), 300);
    return () => clearTimeout(t);
  }, [search]);

  const savePoints = async () => {
    if (!editingPoints) return;
    const pts = parseInt(editingPoints.value, 10);
    if (isNaN(pts) || pts < 0) return;
    setSavingPoints(true);
    try {
      const res = await fetch(`/api/admin/users/${editingPoints.kickId}/points`, {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ points: pts }),
      });
      if (res.ok) {
        setUsers((prev) =>
          prev.map((u) => u.kickId === editingPoints.kickId ? { ...u, points: pts } : u)
        );
        setEditingPoints(null);
      }
    } catch { /* ignore */ } finally {
      setSavingPoints(false);
    }
  };

  const fetchUsers = useCallback(async (q: string, s: UserSort, p: number) => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (q) params.set("search", q);
      params.set("sort", s);
      params.set("page", String(p));
      params.set("limit", String(PAGE_SIZE));
      const res = await fetch(`/api/admin/users?${params.toString()}`, { credentials: "include" });
      if (res.ok) {
        const data = (await res.json()) as { users: SiteUser[]; total: number };
        setUsers(data.users);
        setTotal(data.total);
      }
    } catch { /* ignore */ } finally {
      setLoading(false);
    }
  }, [PAGE_SIZE]);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, sort]);

  useEffect(() => { fetchUsers(debouncedSearch, sort, page); }, [debouncedSearch, sort, page, fetchUsers]);

  const fmt = (iso: string) =>
    new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3 flex-wrap">
        <div className="relative flex-1 min-w-48">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search Kick or Stake username…"
            className="w-full pl-9 pr-4 py-2 rounded-lg bg-white/5 border border-white/10 focus:border-primary/50 outline-none text-sm text-foreground placeholder:text-muted-foreground/50 transition-all"
          />
        </div>
        <div className="flex items-center gap-1 p-1 bg-white/5 border border-white/8 rounded-lg">
          <button
            onClick={() => setSort("points")}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-all ${
              sort === "points" ? "bg-primary/15 text-primary border border-primary/25" : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Coins className="w-3.5 h-3.5" /> Points
          </button>
          <button
            onClick={() => setSort("name")}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-all ${
              sort === "name" ? "bg-primary/15 text-primary border border-primary/25" : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <ArrowDownUp className="w-3.5 h-3.5" /> A–Z
          </button>
          <button
            onClick={() => setSort("x")}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-all ${
              sort === "x" ? "bg-primary/15 text-primary border border-primary/25" : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <SiX className="w-3 h-3" /> X linked
          </button>
        </div>
        <span className="text-sm text-muted-foreground tabular-nums shrink-0">
          {total} {total === 1 ? "user" : "users"}
        </span>
      </div>
      <div className="bg-card border border-white/10 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-background/50 border-b border-white/5">
                <th className="py-3 px-4 font-semibold text-muted-foreground">Kick Username</th>
                <th className="py-3 px-4 font-semibold text-muted-foreground">Kick ID</th>
                <th className="py-3 px-4 font-semibold text-muted-foreground">Stake</th>
                <th className="py-3 px-4 font-semibold text-muted-foreground">X / Twitter</th>
                <th className="py-3 px-4 font-semibold text-muted-foreground text-right whitespace-nowrap">Points</th>
                <th className="py-3 px-4 font-semibold text-muted-foreground whitespace-nowrap">Last Seen</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {loading ? (
                <tr><td colSpan={6} className="py-10 text-center text-muted-foreground">Loading…</td></tr>
              ) : users.length === 0 ? (
                <tr><td colSpan={6} className="py-10 text-center text-muted-foreground">
                  {search ? "No users match your search." : "No users have signed in yet."}
                </td></tr>
              ) : users.map((u) => (
                <tr key={u.kickId} className="hover:bg-white/[0.025] transition-colors">
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-2.5">
                      {u.profilePic ? (
                        <img src={u.profilePic} alt={u.kickUsername} className="w-7 h-7 rounded-full object-cover border border-white/10 shrink-0" />
                      ) : (
                        <div className="w-7 h-7 rounded-full bg-[#53FC18]/10 border border-[#53FC18]/20 flex items-center justify-center shrink-0">
                          <SiKick className="w-3.5 h-3.5 text-[#53FC18]" />
                        </div>
                      )}
                      <CopyText text={u.kickUsername} className="font-semibold text-foreground" />
                    </div>
                  </td>
                  <td className="py-3 px-4 font-mono text-muted-foreground text-xs">
                    <CopyText text={u.kickId} className="text-muted-foreground font-mono text-xs" />
                  </td>
                  <td className="py-3 px-4">
                    {u.stakeUsername
                      ? <CopyText text={u.stakeUsername} className="text-amber-400 font-medium" />
                      : <span className="text-muted-foreground/40 text-xs">—</span>}
                  </td>
                  <td className="py-3 px-4">
                    {u.xUsername
                      ? <div className="flex items-center gap-1">
                          <SiX className="w-3 h-3 text-sky-400 shrink-0" />
                          <CopyText text={u.xUsername} className="text-sky-400 font-medium" />
                          <a href={`https://x.com/${u.xUsername}`} target="_blank" rel="noreferrer" className="text-sky-400/40 hover:text-sky-400 transition-colors text-xs ml-0.5">↗</a>
                        </div>
                      : <span className="text-muted-foreground/40 text-xs">—</span>}
                  </td>
                  <td className="py-3 px-4 text-right">
                    {editingPoints?.kickId === u.kickId ? (
                      <div className="inline-flex items-center gap-1.5 justify-end">
                        <input
                          type="number"
                          min={0}
                          value={editingPoints.value}
                          onChange={(e) => setEditingPoints({ kickId: u.kickId, value: e.target.value })}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") savePoints();
                            if (e.key === "Escape") setEditingPoints(null);
                          }}
                          autoFocus
                          className="w-24 px-2 py-1 rounded-md bg-white/10 border border-primary/40 text-right text-sm font-bold text-primary tabular-nums outline-none focus:border-primary/80 transition-colors"
                        />
                        <button
                          onClick={savePoints}
                          disabled={savingPoints}
                          className="px-2 py-1 rounded-md bg-primary/20 border border-primary/30 text-primary text-xs font-semibold hover:bg-primary/30 transition-all disabled:opacity-50"
                        >
                          {savingPoints ? "…" : "Save"}
                        </button>
                        <button
                          onClick={() => setEditingPoints(null)}
                          className="px-2 py-1 rounded-md bg-white/5 border border-white/10 text-muted-foreground text-xs hover:bg-white/10 transition-all"
                        >
                          ✕
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => setEditingPoints({ kickId: u.kickId, value: String(u.points ?? 0) })}
                        title="Click to edit points"
                        className="inline-flex items-center gap-1 font-bold tabular-nums text-primary hover:text-primary/80 hover:underline underline-offset-2 transition-colors cursor-pointer"
                      >
                        <Coins className="w-3.5 h-3.5" />
                        {(u.points ?? 0).toLocaleString()}
                      </button>
                    )}
                  </td>
                  <td className="py-3 px-4 text-muted-foreground whitespace-nowrap">{fmt(u.lastSeenAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      {/* Pagination */}
      {total > PAGE_SIZE && (() => {
        const totalPages = Math.ceil(total / PAGE_SIZE);
        const pages: (number | "…")[] = [];
        for (let i = 1; i <= totalPages; i++) {
          if (i === 1 || i === totalPages || (i >= page - 1 && i <= page + 1)) {
            pages.push(i);
          } else if (pages[pages.length - 1] !== "…") {
            pages.push("…");
          }
        }
        return (
          <div className="flex items-center justify-between gap-3 pt-1">
            <span className="text-xs text-muted-foreground tabular-nums">
              {((page - 1) * PAGE_SIZE) + 1}–{Math.min(page * PAGE_SIZE, total)} of {total} users
            </span>
            <div className="flex items-center gap-1">
              <button
                onClick={() => setPage(p => Math.max(1, p - 1))}
                disabled={page === 1}
                className="px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 text-sm text-muted-foreground hover:bg-white/10 hover:text-foreground disabled:opacity-30 disabled:cursor-not-allowed transition-all"
              >
                ←
              </button>
              {pages.map((p, i) =>
                p === "…"
                  ? <span key={`ellipsis-${i}`} className="px-2 text-muted-foreground/40 text-sm">…</span>
                  : <button
                      key={p}
                      onClick={() => setPage(p)}
                      className={`min-w-[32px] px-2.5 py-1.5 rounded-lg border text-sm font-semibold transition-all ${
                        p === page
                          ? "bg-primary/15 border-primary/30 text-primary"
                          : "bg-white/5 border-white/10 text-muted-foreground hover:bg-white/10 hover:text-foreground"
                      }`}
                    >
                      {p}
                    </button>
              )}
              <button
                onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
                className="px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 text-sm text-muted-foreground hover:bg-white/10 hover:text-foreground disabled:opacity-30 disabled:cursor-not-allowed transition-all"
              >
                →
              </button>
            </div>
          </div>
        );
      })()}
    </div>
  );
}

// ─── Shop Panel ───────────────────────────────────────────────────────────────

function TypeBadge({ type }: { type: ItemType }) {
  if (type === "money_tip") return <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-400 text-xs font-semibold"><DollarSign className="w-3 h-3" />Money Tip</span>;
  if (type === "bj_hand") return <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-red-500/10 border border-red-500/20 text-red-400 text-xs font-semibold">🃏 BJ Hand</span>;
  if (type === "keno_call") return <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 text-xs font-semibold">🎱 Keno Call</span>;
  return <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-purple-500/10 border border-purple-500/20 text-purple-400 text-xs font-semibold"><Tv2 className="w-3 h-3" />Slot Call</span>;
}

function ShopListingsPanel() {
  const [items, setItems] = useState<ShopItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ type: "money_tip" as ItemType, label: "", value: "", pointsCost: "" });
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const fetchItems = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/shop/items", { credentials: "include" });
      if (res.ok) setItems(await res.json());
    } catch { /* ignore */ } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchItems(); }, [fetchItems]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.label || !form.value || !form.pointsCost) return;
    setFormError(null);
    setSaving(true);
    try {
      const res = await fetch("/api/admin/shop/items", {
        method: "POST", credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: form.type, label: form.label, value: Number(form.value), pointsCost: Number(form.pointsCost) }),
      });
      const data = await res.json() as { error?: string };
      if (res.ok) {
        setForm({ type: "money_tip", label: "", value: "", pointsCost: "" });
        setFormError(null);
        setShowForm(false);
        fetchItems();
      } else {
        setFormError(data.error ?? `Error ${res.status}`);
      }
    } catch (err) {
      setFormError("Network error — could not reach server.");
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (item: ShopItem) => {
    await fetch(`/api/admin/shop/items/${item.id}`, {
      method: "PATCH", credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ active: !item.active }),
    });
    fetchItems();
  };

  const deleteItem = async (id: number) => {
    if (!confirm("Delete this listing?")) return;
    await fetch(`/api/admin/shop/items/${id}`, { method: "DELETE", credentials: "include" });
    fetchItems();
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <span className="text-sm text-muted-foreground">{items.length} listing{items.length !== 1 ? "s" : ""}</span>
        <button
          onClick={() => setShowForm((v) => !v)}
          className="flex items-center gap-2 px-3 py-2 rounded-lg bg-primary/10 border border-primary/25 text-primary text-sm font-semibold hover:bg-primary/20 transition-all"
        >
          {showForm ? <><X className="w-4 h-4" />Cancel</> : <><Plus className="w-4 h-4" />Add Listing</>}
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleCreate} className="bg-white/3 border border-white/10 rounded-xl p-5 space-y-4">
          <h3 className="font-semibold text-sm">New Listing</h3>
          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2 space-y-1.5">
              <label className="text-xs text-muted-foreground font-medium">Type</label>
              <div className="grid grid-cols-2 gap-2">
                {([
                  ["money_tip", "Money Tip"],
                  ["slot_call", "Slot Call"],
                  ["bj_hand", "BJ Hand"],
                  ["keno_call", "Keno Call"],
                ] as const).map(([t, label]) => (
                  <button key={t} type="button" onClick={() => setForm((f) => ({ ...f, type: t }))}
                    className={`py-2 rounded-lg text-sm font-semibold border transition-all ${
                      form.type === t ? "bg-primary/15 border-primary/40 text-primary" : "bg-white/5 border-white/10 text-muted-foreground hover:bg-white/8"
                    }`}>
                    {label}
                  </button>
                ))}
              </div>
            </div>
            <div className="col-span-2 space-y-1.5">
              <label className="text-xs text-muted-foreground font-medium">Label</label>
              <input value={form.label} onChange={(e) => setForm((f) => ({ ...f, label: e.target.value }))} placeholder="e.g. $5 Tip" required
                className="w-full px-3 py-2 rounded-lg bg-white/5 border border-white/10 text-sm text-foreground placeholder:text-muted-foreground/40 outline-none focus:border-primary/40 transition-all" />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs text-muted-foreground font-medium">Value ($)</label>
              <input value={form.value} onChange={(e) => setForm((f) => ({ ...f, value: e.target.value }))} type="number" step="0.01" min="0" placeholder="5.00" required
                className="w-full px-3 py-2 rounded-lg bg-white/5 border border-white/10 text-sm text-foreground placeholder:text-muted-foreground/40 outline-none focus:border-primary/40 transition-all" />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs text-muted-foreground font-medium">Points Cost</label>
              <input value={form.pointsCost} onChange={(e) => setForm((f) => ({ ...f, pointsCost: e.target.value }))} type="number" min="1" placeholder="500" required
                className="w-full px-3 py-2 rounded-lg bg-white/5 border border-white/10 text-sm text-foreground placeholder:text-muted-foreground/40 outline-none focus:border-primary/40 transition-all" />
            </div>
          </div>
          {formError && (
            <p className="text-xs text-red-400 bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2">{formError}</p>
          )}
          <div className="flex justify-end">
            <button type="submit" disabled={saving}
              className="px-4 py-2 rounded-lg bg-primary/15 border border-primary/30 text-primary font-semibold text-sm hover:bg-primary/25 transition-all disabled:opacity-50">
              {saving ? "Adding…" : "Add Listing"}
            </button>
          </div>
        </form>
      )}

      <div className="bg-card border border-white/10 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-background/50 border-b border-white/5">
                <th className="py-3 px-4 font-semibold text-muted-foreground">Type</th>
                <th className="py-3 px-4 font-semibold text-muted-foreground">Label</th>
                <th className="py-3 px-4 font-semibold text-muted-foreground">Value</th>
                <th className="py-3 px-4 font-semibold text-muted-foreground">Cost</th>
                <th className="py-3 px-4 font-semibold text-muted-foreground">Status</th>
                <th className="py-3 px-4 font-semibold text-muted-foreground text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {loading ? (
                <tr><td colSpan={6} className="py-10 text-center text-muted-foreground">Loading…</td></tr>
              ) : items.length === 0 ? (
                <tr><td colSpan={6} className="py-10 text-center text-muted-foreground">No listings yet. Add one above.</td></tr>
              ) : items.map((item) => (
                <tr key={item.id} className="hover:bg-white/[0.025] transition-colors">
                  <td className="py-3 px-4"><TypeBadge type={item.type} /></td>
                  <td className="py-3 px-4 font-medium">{item.label}</td>
                  <td className="py-3 px-4 text-foreground">${Number(item.value).toFixed(2)}</td>
                  <td className="py-3 px-4">
                    <span className="flex items-center gap-1 text-primary font-semibold">
                      <Coins className="w-3.5 h-3.5" />{item.pointsCost.toLocaleString()}
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    <button onClick={() => toggleActive(item)}
                      className={`px-2.5 py-1 rounded-full text-xs font-semibold border transition-all ${
                        item.active ? "bg-green-500/10 border-green-500/25 text-green-400 hover:bg-green-500/20" : "bg-white/5 border-white/10 text-muted-foreground hover:bg-white/10"
                      }`}>
                      {item.active ? "Active" : "Inactive"}
                    </button>
                  </td>
                  <td className="py-3 px-4 text-right">
                    <button onClick={() => deleteItem(item.id)}
                      className="p-1.5 rounded-lg hover:bg-red-500/10 text-muted-foreground hover:text-red-400 transition-all">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function ShopRedemptionsPanel() {
  const [redemptions, setRedemptions] = useState<Redemption[]>([]);
  const [loading, setLoading] = useState(true);
  const [acting, setActing] = useState<number | null>(null);
  const [payoutPrompt, setPayoutPrompt] = useState<Redemption | null>(null);
  const [payoutInput, setPayoutInput] = useState("");
  const [collapsedPending, setCollapsedPending] = useState(false);
  const [collapsedCompleted, setCollapsedCompleted] = useState(false);
  const [collapsedDeclined, setCollapsedDeclined] = useState(false);

  const fetchRedemptions = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/shop/redemptions", { credentials: "include" });
      if (res.ok) setRedemptions(await res.json());
    } catch { /* ignore */ } finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchRedemptions(); }, [fetchRedemptions]);

  const markComplete = async (id: number, payoutAmount?: string) => {
    setActing(id);
    try {
      await fetch(`/api/admin/shop/redemptions/${id}/complete`, {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ payoutAmount: payoutAmount ?? null }),
      });
      fetchRedemptions();
    } catch { /* ignore */ } finally { setActing(null); }
  };

  const handleDone = (r: Redemption) => {
    if (r.itemType === "slot_call" || r.itemType === "keno_call" || r.itemType === "bj_hand") {
      setPayoutInput("");
      setPayoutPrompt(r);
    } else {
      void markComplete(r.id);
    }
  };

  const confirmPayout = async (bjResult?: "won" | "lost") => {
    if (!payoutPrompt) return;
    const type = payoutPrompt.itemType;
    let payoutValue: string | undefined;
    if (type === "bj_hand") {
      payoutValue = bjResult === "won" ? "1" : "0";
    } else {
      const amt = payoutInput.trim();
      payoutValue = amt || undefined;
    }
    setPayoutPrompt(null);
    await markComplete(payoutPrompt.id, payoutValue);
  };

  const markDeclined = async (id: number) => {
    if (!confirm("Decline this redemption and refund points to the user?")) return;
    setActing(id);
    try {
      await fetch(`/api/admin/shop/redemptions/${id}/decline`, { method: "PATCH", credentials: "include" });
      fetchRedemptions();
    } catch { /* ignore */ } finally { setActing(null); }
  };

  const pending = redemptions.filter((r) => r.status === "pending");
  const completed = redemptions.filter((r) => r.status === "completed");
  const declined = redemptions.filter((r) => r.status === "declined");

  const fmt = (iso: string) =>
    new Date(iso).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });

  const colSpan = 7;

  const PendingRow = ({ r }: { r: Redemption }) => (
    <tr className="hover:bg-white/[0.025] transition-colors">
      <td className="py-3 px-4">
        <div className="space-y-0.5">
          <CopyText text={r.kickUsername} className="font-semibold text-foreground text-sm" />
          {r.stakeUsername
            ? <CopyText text={r.stakeUsername} className="text-xs text-amber-400" />
            : <p className="text-xs text-muted-foreground/40">No Stake name</p>}
        </div>
      </td>
      <td className="py-3 px-4">
        <div className="space-y-1">
          <TypeBadge type={r.itemType} />
          <p className="text-xs text-muted-foreground">{r.itemLabel}</p>
          {r.slotName && (
            <CopyText text={r.slotName} className="text-xs font-medium text-purple-300" />
          )}
          {r.kenoNumbers && (() => {
            const nums: number[] = JSON.parse(r.kenoNumbers);
            return (
              <div className="flex flex-wrap gap-0.5 mt-1">
                {nums.map((n) => (
                  <span key={n} className="w-5 h-5 rounded flex items-center justify-center bg-cyan-500/15 border border-cyan-500/30 text-cyan-400 text-[10px] font-bold tabular-nums">{n}</span>
                ))}
                {r.kenoVolatility && (
                  <span className={`ml-1 px-1.5 py-0.5 rounded text-[10px] font-bold uppercase ${
                    r.kenoVolatility === "high" ? "bg-red-500/15 text-red-400" :
                    r.kenoVolatility === "medium" ? "bg-amber-500/15 text-amber-400" :
                    "bg-green-500/15 text-green-400"
                  }`}>{r.kenoVolatility}</span>
                )}
              </div>
            );
          })()}
        </div>
      </td>
      <td className="py-3 px-4 font-semibold text-foreground">${Number(r.itemValue).toFixed(2)}</td>
      <td className="py-3 px-4">
        <span className="flex items-center gap-1 text-primary text-sm font-semibold">
          <Coins className="w-3 h-3" />{r.itemPointsCost.toLocaleString()}
        </span>
      </td>
      <td className="py-3 px-4 text-muted-foreground text-xs whitespace-nowrap">{fmt(r.createdAt)}</td>
      <td className="py-3 px-4">
        <div className="flex items-center gap-2">
          <button onClick={() => handleDone(r)} disabled={acting === r.id}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-green-500/10 border border-green-500/25 text-green-400 text-xs font-semibold hover:bg-green-500/20 transition-all disabled:opacity-50">
            {acting === r.id ? "…" : <><Check className="w-3.5 h-3.5" />Done</>}
          </button>
          <button onClick={() => markDeclined(r.id)} disabled={acting === r.id}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-500/10 border border-red-500/25 text-red-400 text-xs font-semibold hover:bg-red-500/20 transition-all disabled:opacity-50">
            {acting === r.id ? "…" : <><XCircle className="w-3.5 h-3.5" />Decline</>}
          </button>
        </div>
      </td>
    </tr>
  );

  const DoneRow = ({ r }: { r: Redemption }) => (
    <tr className="hover:bg-white/[0.025] transition-colors">
      <td className="py-3 px-4">
        <div className="space-y-0.5">
          <CopyText text={r.kickUsername} className="font-semibold text-foreground text-sm" />
          {r.stakeUsername
            ? <CopyText text={r.stakeUsername} className="text-xs text-amber-400" />
            : <p className="text-xs text-muted-foreground/40">No Stake name</p>}
        </div>
      </td>
      <td className="py-3 px-4">
        <div className="space-y-1">
          <TypeBadge type={r.itemType} />
          <p className="text-xs text-muted-foreground">{r.itemLabel}</p>
          {r.slotName && (
            <CopyText text={r.slotName} className="text-xs font-medium text-purple-300" />
          )}
          {r.kenoNumbers && (() => {
            const nums: number[] = JSON.parse(r.kenoNumbers);
            return (
              <div className="flex flex-wrap gap-0.5 mt-1">
                {nums.map((n) => (
                  <span key={n} className="w-5 h-5 rounded flex items-center justify-center bg-cyan-500/15 border border-cyan-500/30 text-cyan-400 text-[10px] font-bold tabular-nums">{n}</span>
                ))}
                {r.kenoVolatility && (
                  <span className={`ml-1 px-1.5 py-0.5 rounded text-[10px] font-bold uppercase ${
                    r.kenoVolatility === "high" ? "bg-red-500/15 text-red-400" :
                    r.kenoVolatility === "medium" ? "bg-amber-500/15 text-amber-400" :
                    "bg-green-500/15 text-green-400"
                  }`}>{r.kenoVolatility}</span>
                )}
              </div>
            );
          })()}
        </div>
      </td>
      <td className="py-3 px-4">
        <div className="space-y-0.5">
          <span className="font-semibold text-foreground">${Number(r.itemValue).toFixed(2)}</span>
          {r.status === "completed" && r.payoutAmount !== null && r.itemType === "bj_hand" && (
            Number(r.payoutAmount) >= 1
              ? <p className="text-xs text-green-400 font-bold">Won ✓</p>
              : <p className="text-xs text-red-400 font-bold">Lost ✗</p>
          )}
          {r.status === "completed" && r.payoutAmount && r.itemType !== "bj_hand" && (
            <p className="text-xs text-green-400 font-semibold">Paid: ${Number(r.payoutAmount).toFixed(2)}</p>
          )}
        </div>
      </td>
      <td className="py-3 px-4">
        <span className="flex items-center gap-1 text-primary text-sm font-semibold">
          <Coins className="w-3 h-3" />{r.itemPointsCost.toLocaleString()}
        </span>
      </td>
      <td className="py-3 px-4 text-muted-foreground text-xs whitespace-nowrap">{fmt(r.createdAt)}</td>
      <td className="py-3 px-4">
        {r.status === "completed" ? (
          <span className="flex items-center gap-1.5 text-xs text-green-400 font-medium">
            <Check className="w-3.5 h-3.5" />Completed
          </span>
        ) : (
          <span className="flex items-center gap-1.5 text-xs text-red-400 font-medium">
            <XCircle className="w-3.5 h-3.5" />Declined
          </span>
        )}
      </td>
    </tr>
  );

  const TableHead = () => (
    <thead>
      <tr className="bg-background/50 border-b border-white/5">
        <th className="py-3 px-4 font-semibold text-muted-foreground">User</th>
        <th className="py-3 px-4 font-semibold text-muted-foreground">Item</th>
        <th className="py-3 px-4 font-semibold text-muted-foreground">Value</th>
        <th className="py-3 px-4 font-semibold text-muted-foreground">Cost</th>
        <th className="py-3 px-4 font-semibold text-muted-foreground">Purchased</th>
        <th className="py-3 px-4 font-semibold text-muted-foreground">Action</th>
      </tr>
    </thead>
  );

  return (
    <>
    {/* Completion prompt modal */}
    {payoutPrompt && (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-md">
        <div className="w-full max-w-sm mx-4 rounded-2xl border border-white/12 bg-[#0d1224] p-6 shadow-2xl space-y-4">

          {/* ── BJ Hand ── */}
          {payoutPrompt.itemType === "bj_hand" && (
            <>
              <div>
                <p className="text-xs text-red-400 font-semibold uppercase tracking-widest mb-1">BJ Hand — {payoutPrompt.kickUsername}</p>
                <h3 className="text-lg font-black">🃏 {payoutPrompt.itemLabel}</h3>
                <p className="text-sm text-muted-foreground mt-1">Did the hand win or lose?</p>
              </div>
              <div className="flex gap-3">
                <button onClick={() => setPayoutPrompt(null)}
                  className="flex-1 py-2.5 rounded-xl bg-white/5 border border-white/10 text-muted-foreground text-sm font-semibold hover:bg-white/8 transition-all">
                  Cancel
                </button>
                <button onClick={() => void confirmPayout("lost")}
                  className="flex-1 py-2.5 rounded-xl bg-red-500/15 border border-red-500/30 text-red-400 text-sm font-bold hover:bg-red-500/25 transition-all">
                  Lost ✗
                </button>
                <button onClick={() => void confirmPayout("won")}
                  className="flex-1 py-2.5 rounded-xl bg-green-500/15 border border-green-500/30 text-green-400 text-sm font-bold hover:bg-green-500/25 transition-all">
                  Won ✓
                </button>
              </div>
            </>
          )}

          {/* ── Keno Call ── */}
          {payoutPrompt.itemType === "keno_call" && (
            <>
              <div>
                <p className="text-xs text-cyan-400 font-semibold uppercase tracking-widest mb-1">Keno Call — {payoutPrompt.kickUsername}</p>
                <h3 className="text-lg font-black">🎱 {payoutPrompt.itemLabel}</h3>
                <p className="text-sm text-muted-foreground mt-1">How much profit was made / tipped?</p>
              </div>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground font-semibold">$</span>
                <input
                  autoFocus type="number" min="0" step="0.01"
                  value={payoutInput} onChange={(e) => setPayoutInput(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter") void confirmPayout(); if (e.key === "Escape") setPayoutPrompt(null); }}
                  placeholder="0.00"
                  className="w-full pl-8 pr-4 py-3 rounded-xl bg-white/5 border border-white/12 focus:border-cyan-500/50 outline-none text-foreground placeholder:text-muted-foreground/40 transition-all"
                />
              </div>
              <div className="flex gap-2">
                <button onClick={() => setPayoutPrompt(null)}
                  className="flex-1 py-2.5 rounded-xl bg-white/5 border border-white/10 text-muted-foreground text-sm font-semibold hover:bg-white/8 transition-all">
                  Cancel
                </button>
                <button onClick={() => void confirmPayout()}
                  className="flex-1 py-2.5 rounded-xl bg-cyan-500/15 border border-cyan-500/30 text-cyan-400 text-sm font-bold hover:bg-cyan-500/25 transition-all">
                  Confirm Done
                </button>
              </div>
            </>
          )}

          {/* ── Slot Call ── */}
          {payoutPrompt.itemType === "slot_call" && (
            <>
              <div>
                <p className="text-xs text-purple-300 font-semibold uppercase tracking-widest mb-1">Slot Call — {payoutPrompt.kickUsername}</p>
                <h3 className="text-lg font-black">🎰 {payoutPrompt.slotName ?? payoutPrompt.itemLabel}</h3>
                <p className="text-sm text-muted-foreground mt-1">How much did this slot pay out?</p>
              </div>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground font-semibold">$</span>
                <input
                  autoFocus type="number" min="0" step="0.01"
                  value={payoutInput} onChange={(e) => setPayoutInput(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter") void confirmPayout(); if (e.key === "Escape") setPayoutPrompt(null); }}
                  placeholder="0.00"
                  className="w-full pl-8 pr-4 py-3 rounded-xl bg-white/5 border border-white/12 focus:border-green-500/50 outline-none text-foreground placeholder:text-muted-foreground/40 transition-all"
                />
              </div>
              <div className="flex gap-2">
                <button onClick={() => setPayoutPrompt(null)}
                  className="flex-1 py-2.5 rounded-xl bg-white/5 border border-white/10 text-muted-foreground text-sm font-semibold hover:bg-white/8 transition-all">
                  Cancel
                </button>
                <button onClick={() => void confirmPayout()}
                  className="flex-1 py-2.5 rounded-xl bg-green-500/15 border border-green-500/30 text-green-400 text-sm font-bold hover:bg-green-500/25 transition-all">
                  Confirm Done
                </button>
              </div>
            </>
          )}

        </div>
      </div>
    )}
    <div className="space-y-4">
      {/* Pending */}
      <div className="bg-card border border-white/10 rounded-xl overflow-hidden">
        <button
          onClick={() => setCollapsedPending((v) => !v)}
          className="w-full flex items-center gap-2 px-4 py-3 hover:bg-white/[0.03] transition-colors text-left"
        >
          <Clock className="w-4 h-4 text-amber-400 shrink-0" />
          <h3 className="font-semibold text-sm flex-1">Pending <span className="text-amber-400">({pending.length})</span></h3>
          <ChevronDown className={`w-4 h-4 text-muted-foreground transition-transform duration-200 ${collapsedPending ? "-rotate-90" : ""}`} />
        </button>
        {!collapsedPending && (
          <div className="border-t border-white/8 overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <TableHead />
              <tbody className="divide-y divide-white/5">
                {loading ? (
                  <tr><td colSpan={colSpan} className="py-8 text-center text-muted-foreground">Loading…</td></tr>
                ) : pending.length === 0 ? (
                  <tr><td colSpan={colSpan} className="py-8 text-center text-muted-foreground">No pending redemptions.</td></tr>
                ) : pending.map((r) => <PendingRow key={r.id} r={r} />)}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Completed */}
      {completed.length > 0 && (
        <div className="bg-card border border-white/10 rounded-xl overflow-hidden opacity-80">
          <button
            onClick={() => setCollapsedCompleted((v) => !v)}
            className="w-full flex items-center gap-2 px-4 py-3 hover:bg-white/[0.03] transition-colors text-left"
          >
            <Check className="w-4 h-4 text-green-500 shrink-0" />
            <h3 className="font-semibold text-sm flex-1">Completed <span className="text-muted-foreground">({completed.length})</span></h3>
            <ChevronDown className={`w-4 h-4 text-muted-foreground transition-transform duration-200 ${collapsedCompleted ? "-rotate-90" : ""}`} />
          </button>
          {!collapsedCompleted && (
            <div className="border-t border-white/8 overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <TableHead />
                <tbody className="divide-y divide-white/5">
                  {completed.map((r) => <DoneRow key={r.id} r={r} />)}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Declined */}
      {declined.length > 0 && (
        <div className="bg-card border border-white/10 rounded-xl overflow-hidden opacity-70">
          <button
            onClick={() => setCollapsedDeclined((v) => !v)}
            className="w-full flex items-center gap-2 px-4 py-3 hover:bg-white/[0.03] transition-colors text-left"
          >
            <XCircle className="w-4 h-4 text-red-400 shrink-0" />
            <h3 className="font-semibold text-sm flex-1">Declined <span className="text-muted-foreground">({declined.length})</span></h3>
            <ChevronDown className={`w-4 h-4 text-muted-foreground transition-transform duration-200 ${collapsedDeclined ? "-rotate-90" : ""}`} />
          </button>
          {!collapsedDeclined && (
            <div className="border-t border-white/8 overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <TableHead />
                <tbody className="divide-y divide-white/5">
                  {declined.map((r) => <DoneRow key={r.id} r={r} />)}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
    </>
  );
}

// ─── Main Admin Page ──────────────────────────────────────────────────────────

// ─── Kick Bot Panel ───────────────────────────────────────────────────────────

function KickBotPanel() {
  const [status, setStatus] = useState<{ authorized: boolean; updatedAt: string | null } | null>(null);
  const [loading, setLoading] = useState(true);
  const [tokenInput, setTokenInput] = useState("");
  const [savingToken, setSavingToken] = useState(false);
  const [tokenMsg, setTokenMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [testing, setTesting] = useState(false);
  const [testMsg, setTestMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const fetchStatus = useCallback(async () => {
    setLoading(true);
    try {
      const r = await fetch("/api/auth/kick/bot/status");
      const data = await r.json() as { authorized: boolean; updatedAt: string | null };
      setStatus(data);
    } catch {
      setStatus({ authorized: false, updatedAt: null });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void fetchStatus(); }, [fetchStatus]);

  const fmt = (iso: string) =>
    new Date(iso).toLocaleString("en-US", { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" });

  const saveToken = async () => {
    if (!tokenInput.trim()) return;
    setSavingToken(true);
    setTokenMsg(null);
    try {
      const r = await fetch("/api/admin/bot/token", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: tokenInput.trim() }),
      });
      const d = await r.json() as { success?: boolean; error?: string };
      if (d.success) {
        setTokenMsg({ ok: true, text: "Token saved! Bot will use it on next reply." });
        setTokenInput("");
        void fetchStatus();
      } else {
        setTokenMsg({ ok: false, text: d.error ?? "Failed to save token" });
      }
    } catch {
      setTokenMsg({ ok: false, text: "Network error" });
    } finally {
      setSavingToken(false);
    }
  };

  const runTest = async () => {
    setTesting(true);
    setTestMsg(null);
    try {
      const r = await fetch("/api/admin/bot/test", { method: "POST" });
      const d = await r.json() as { ok?: boolean; message?: string; error?: string };
      setTestMsg({ ok: !!d.ok, text: d.message ?? d.error ?? "Unknown result" });
    } catch {
      setTestMsg({ ok: false, text: "Network error" });
    } finally {
      setTesting(false);
    }
  };

  return (
    <div className="max-w-lg space-y-6">
      <div className="rounded-xl border border-white/8 bg-white/3 p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Bot className="w-5 h-5 text-primary" />
            <h2 className="font-semibold text-foreground">Kick Chat Bot</h2>
          </div>
          <button onClick={() => void fetchStatus()} className="p-1.5 rounded-lg hover:bg-white/8 text-muted-foreground hover:text-foreground transition-colors">
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
          </button>
        </div>

        {loading ? (
          <p className="text-sm text-muted-foreground">Checking bot status…</p>
        ) : status?.authorized ? (
          <div className="space-y-3">
            <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-green-500/10 border border-green-500/20">
              <Check className="w-4 h-4 text-green-400 shrink-0" />
              <p className="text-sm text-green-400 font-medium">Bot is authorized and active</p>
            </div>
            {status.updatedAt && (
              <p className="text-xs text-muted-foreground">Token last updated: {fmt(status.updatedAt)}</p>
            )}
            <p className="text-xs text-muted-foreground">
              The bot listens to Kick chat and replies to <code className="bg-white/8 px-1 rounded">!pts</code> commands with the user's current point balance.
            </p>
            <div className="flex gap-2 flex-wrap">
              <a href="/api/auth/kick/bot" target="_blank" rel="noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-white/8 border border-white/10 text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-white/12 transition-colors">
                <RefreshCw className="w-3.5 h-3.5" /> Re-authorize bot
              </a>
              <button onClick={() => void runTest()} disabled={testing}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary/15 border border-primary/25 text-sm font-semibold text-primary hover:bg-primary/25 transition-colors disabled:opacity-50">
                {testing ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Bot className="w-3.5 h-3.5" />}
                Send test message
              </button>
            </div>
            {testMsg && (
              <p className={`text-xs px-3 py-2 rounded-lg ${testMsg.ok ? "bg-green-500/10 text-green-400" : "bg-red-500/10 text-red-400"}`}>
                {testMsg.text}
              </p>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-red-500/10 border border-red-500/20">
              <XCircle className="w-4 h-4 text-red-400 shrink-0" />
              <p className="text-sm text-red-400 font-medium">Bot not authorized — !pts won't reply in chat</p>
            </div>
            <p className="text-xs text-muted-foreground">
              Click below to connect your Kick account as the bot. You'll be redirected to Kick to grant chat permissions, then brought back here automatically.
            </p>
            <a href="/api/auth/kick/bot" target="_blank" rel="noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary/15 border border-primary/25 text-sm font-semibold text-primary hover:bg-primary/25 transition-colors">
              <ExternalLink className="w-3.5 h-3.5" /> Authorize Kick Bot
            </a>
          </div>
        )}
      </div>

      {/* Direct token paste — for testing without full OAuth */}
      <div className="rounded-xl border border-white/8 bg-white/3 p-5 space-y-3">
        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Paste Token Manually</p>
        <p className="text-xs text-muted-foreground">
          Paste a Kick OAuth access token directly — useful for testing without going through the full OAuth redirect. Get one from your Kick developer app.
        </p>
        <div className="flex gap-2">
          <input
            type="password"
            value={tokenInput}
            onChange={e => setTokenInput(e.target.value)}
            placeholder="Paste access token…"
            className="flex-1 px-3 py-2 rounded-lg bg-white/5 border border-white/10 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary/50"
          />
          <button onClick={() => void saveToken()} disabled={savingToken || !tokenInput.trim()}
            className="px-4 py-2 rounded-lg bg-primary/15 border border-primary/25 text-sm font-semibold text-primary hover:bg-primary/25 transition-colors disabled:opacity-50">
            {savingToken ? "Saving…" : "Save"}
          </button>
        </div>
        {tokenMsg && (
          <p className={`text-xs px-3 py-2 rounded-lg ${tokenMsg.ok ? "bg-green-500/10 text-green-400" : "bg-red-500/10 text-red-400"}`}>
            {tokenMsg.text}
          </p>
        )}
      </div>

      <div className="rounded-xl border border-white/8 bg-white/3 p-5 space-y-2">
        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">How it works</p>
        <ul className="text-sm text-muted-foreground space-y-1.5 list-disc list-inside">
          <li>Bot connects to the Kick chat WebSocket and listens for messages</li>
          <li>When a viewer types <code className="bg-white/8 px-1 rounded">!pts</code>, the bot replies with their current balance</li>
          <li>Points are awarded automatically every 5 min while rekztv is live</li>
          <li>The bot token is stored in the database and survives server restarts</li>
        </ul>
      </div>
    </div>
  );
}

type AdminTab = "users" | "shop-listings" | "shop-redemptions" | "bot";

export default function Admin() {
  const { user, isLoading } = useAuth();
  const [activeTab, setActiveTab] = useState<AdminTab>("shop-redemptions");

  if (isLoading) {
    return <div className="container mx-auto px-4 py-20 text-center text-muted-foreground">Loading…</div>;
  }

  const isAdmin = user && ADMIN_USERNAMES.includes(user.username.toLowerCase());

  if (!isAdmin) {
    return (
      <div className="container mx-auto px-4 py-20 max-w-md text-center">
        <div className="w-16 h-16 rounded-full bg-red-500/10 border border-red-500/20 flex items-center justify-center mx-auto mb-4">
          <ShieldCheck className="w-7 h-7 text-red-400" />
        </div>
        <h1 className="text-2xl font-bold mb-2">Access Denied</h1>
        <p className="text-muted-foreground">This page is restricted to admins only.</p>
      </div>
    );
  }

  const tabs: { id: AdminTab; label: string }[] = [
    { id: "shop-redemptions", label: "Redemptions" },
    { id: "shop-listings", label: "Shop Listings" },
    { id: "users", label: "Users" },
    { id: "bot", label: "Bot" },
  ];

  return (
    <div className="container mx-auto px-4 py-10 max-w-5xl">
      <div className="flex items-center gap-3 mb-8">
        <ShieldCheck className="w-6 h-6 text-primary" />
        <h1 className="text-2xl font-bold">Admin Panel</h1>
      </div>

      <div className="flex gap-1 p-1 bg-white/5 border border-white/8 rounded-xl w-fit mb-8">
        {tabs.map(({ id, label }) => (
          <button key={id} onClick={() => setActiveTab(id)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
              activeTab === id
                ? "bg-primary/15 text-primary border border-primary/25"
                : "text-muted-foreground hover:text-foreground hover:bg-white/5"
            }`}>
            {label}
          </button>
        ))}
      </div>

      {activeTab === "users" && <UsersPanel />}
      {activeTab === "shop-listings" && <ShopListingsPanel />}
      {activeTab === "shop-redemptions" && <ShopRedemptionsPanel />}
      {activeTab === "bot" && <KickBotPanel />}
    </div>
  );
}
