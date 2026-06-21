import { useState, useEffect, useCallback } from "react";
import {
  useListLeaderboard,
  useCreateLeaderboardEntry,
  useUpdateLeaderboardEntry,
  useDeleteLeaderboardEntry,
  getListLeaderboardQueryKey,
  getGetLeaderboardStatsQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Trash2, Edit2, Plus, Users, Search, ShieldCheck } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";
import { SiKick } from "react-icons/si";

const ADMIN_USERNAMES = ["rekztv", "azlo26"];

interface SiteUser {
  kickId: string;
  kickUsername: string;
  profilePic: string | null;
  stakeUsername: string | null;
  firstSeenAt: string;
  lastSeenAt: string;
}

function UsersPanel() {
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [users, setUsers] = useState<SiteUser[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search), 300);
    return () => clearTimeout(t);
  }, [search]);

  const fetchUsers = useCallback(async (q: string) => {
    setLoading(true);
    try {
      const params = q ? `?search=${encodeURIComponent(q)}` : "";
      const res = await fetch(`/api/admin/users${params}`, { credentials: "include" });
      if (res.ok) {
        const data = (await res.json()) as { users: SiteUser[]; total: number };
        setUsers(data.users);
        setTotal(data.total);
      }
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchUsers(debouncedSearch);
  }, [debouncedSearch, fetchUsers]);

  const fmt = (iso: string) =>
    new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search Kick or Stake username…"
            className="w-full pl-9 pr-4 py-2 rounded-lg bg-white/5 border border-white/10 focus:border-primary/50 outline-none text-sm text-foreground placeholder:text-muted-foreground/50 transition-all"
          />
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
                <th className="py-3 px-4 font-semibold text-muted-foreground">Stake Username</th>
                <th className="py-3 px-4 font-semibold text-muted-foreground whitespace-nowrap">First Seen</th>
                <th className="py-3 px-4 font-semibold text-muted-foreground whitespace-nowrap">Last Seen</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {loading ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-muted-foreground">
                    Loading…
                  </td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-muted-foreground">
                    {search ? "No users match your search." : "No users have signed in yet."}
                  </td>
                </tr>
              ) : (
                users.map((u) => (
                  <tr key={u.kickId} className="hover:bg-white/[0.025] transition-colors">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2.5">
                        {u.profilePic ? (
                          <img
                            src={u.profilePic}
                            alt={u.kickUsername}
                            className="w-7 h-7 rounded-full object-cover border border-white/10 shrink-0"
                          />
                        ) : (
                          <div className="w-7 h-7 rounded-full bg-[#53FC18]/10 border border-[#53FC18]/20 flex items-center justify-center shrink-0">
                            <SiKick className="w-3.5 h-3.5 text-[#53FC18]" />
                          </div>
                        )}
                        <span className="font-semibold text-foreground">{u.kickUsername}</span>
                      </div>
                    </td>
                    <td className="py-3 px-4 font-mono text-muted-foreground text-xs">
                      {u.kickId}
                    </td>
                    <td className="py-3 px-4">
                      {u.stakeUsername ? (
                        <span className="text-amber-400 font-medium">{u.stakeUsername}</span>
                      ) : (
                        <span className="text-muted-foreground/40 text-xs">—</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-muted-foreground whitespace-nowrap">
                      {fmt(u.firstSeenAt)}
                    </td>
                    <td className="py-3 px-4 text-muted-foreground whitespace-nowrap">
                      {fmt(u.lastSeenAt)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function LeaderboardPanel() {
  const { data: entries, isLoading } = useListLeaderboard();
  const createEntry = useCreateLeaderboardEntry();
  const updateEntry = useUpdateLeaderboardEntry();
  const deleteEntry = useDeleteLeaderboardEntry();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [formData, setFormData] = useState({
    username: "",
    wagered: "",
    prize: "",
    month: "Current Month",
  });
  const [editingId, setEditingId] = useState<number | null>(null);

  const invalidateQueries = () => {
    queryClient.invalidateQueries({ queryKey: getListLeaderboardQueryKey() });
    queryClient.invalidateQueries({ queryKey: getGetLeaderboardStatsQueryKey() });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.username) return;
    if (editingId) {
      updateEntry.mutate(
        {
          id: editingId,
          data: {
            username: formData.username,
            wagered: Number(formData.wagered) || 0,
            prize: Number(formData.prize) || 0,
          },
        },
        {
          onSuccess: () => {
            invalidateQueries();
            setEditingId(null);
            setFormData({ username: "", wagered: "", prize: "", month: "Current Month" });
            toast({ title: "Entry updated" });
          },
        },
      );
    } else {
      createEntry.mutate(
        {
          data: {
            username: formData.username,
            wagered: Number(formData.wagered) || 0,
            prize: Number(formData.prize) || 0,
            month: formData.month,
          },
        },
        {
          onSuccess: () => {
            invalidateQueries();
            setFormData({ username: "", wagered: "", prize: "", month: "Current Month" });
            toast({ title: "Entry created" });
          },
        },
      );
    }
  };

  const handleEdit = (entry: any) => {
    setEditingId(entry.id);
    setFormData({
      username: entry.username,
      wagered: entry.wagered.toString(),
      prize: entry.prize.toString(),
      month: entry.month,
    });
  };

  const handleDelete = (id: number) => {
    if (confirm("Are you sure?")) {
      deleteEntry.mutate(
        { id },
        {
          onSuccess: () => {
            invalidateQueries();
            toast({ title: "Entry deleted" });
          },
        },
      );
    }
  };

  return (
    <div className="space-y-6">
      <Card className="border-white/10 bg-card/50 backdrop-blur">
        <CardHeader>
          <CardTitle>{editingId ? "Edit Entry" : "Add New Entry"}</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="username">Username</Label>
                <Input
                  id="username"
                  value={formData.username}
                  onChange={(e) => setFormData((p) => ({ ...p, username: e.target.value }))}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="month">Month</Label>
                <Input
                  id="month"
                  value={formData.month}
                  onChange={(e) => setFormData((p) => ({ ...p, month: e.target.value }))}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="wagered">Wagered ($)</Label>
                <Input
                  id="wagered"
                  type="number"
                  value={formData.wagered}
                  onChange={(e) => setFormData((p) => ({ ...p, wagered: e.target.value }))}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="prize">Prize ($)</Label>
                <Input
                  id="prize"
                  type="number"
                  value={formData.prize}
                  onChange={(e) => setFormData((p) => ({ ...p, prize: e.target.value }))}
                />
              </div>
            </div>
            <div className="flex gap-2 justify-end mt-2">
              {editingId && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setEditingId(null);
                    setFormData({ username: "", wagered: "", prize: "", month: "Current Month" });
                  }}
                >
                  Cancel
                </Button>
              )}
              <Button type="submit" disabled={createEntry.isPending || updateEntry.isPending}>
                {editingId ? <Edit2 className="w-4 h-4 mr-2" /> : <Plus className="w-4 h-4 mr-2" />}
                {editingId ? "Update Entry" : "Add Entry"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <div className="bg-card border border-white/10 rounded-xl overflow-hidden">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-background/50 border-b border-white/5">
              <th className="py-3 px-4 font-semibold text-muted-foreground text-sm">Rank</th>
              <th className="py-3 px-4 font-semibold text-muted-foreground text-sm">User</th>
              <th className="py-3 px-4 font-semibold text-muted-foreground text-sm">Wagered</th>
              <th className="py-3 px-4 font-semibold text-muted-foreground text-sm">Prize</th>
              <th className="py-3 px-4 font-semibold text-muted-foreground text-sm text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {isLoading ? (
              <tr>
                <td colSpan={5} className="py-8 text-center">Loading...</td>
              </tr>
            ) : (
              entries
                ?.sort((a, b) => a.rank - b.rank)
                .map((entry) => (
                  <tr key={entry.id} className="hover:bg-white/[0.02]">
                    <td className="py-3 px-4">{entry.rank}</td>
                    <td className="py-3 px-4 font-bold">{entry.username}</td>
                    <td className="py-3 px-4">${entry.wagered}</td>
                    <td className="py-3 px-4">${entry.prize}</td>
                    <td className="py-3 px-4 text-right">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 mr-2"
                        onClick={() => handleEdit(entry)}
                      >
                        <Edit2 className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="destructive"
                        size="icon"
                        className="h-8 w-8"
                        onClick={() => handleDelete(entry.id)}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </td>
                  </tr>
                ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

type AdminTab = "users" | "leaderboard";

export default function Admin() {
  const { user, isLoading } = useAuth();
  const [activeTab, setActiveTab] = useState<AdminTab>("users");

  if (isLoading) {
    return (
      <div className="container mx-auto px-4 py-20 text-center text-muted-foreground">
        Loading…
      </div>
    );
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

  return (
    <div className="container mx-auto px-4 py-10 max-w-5xl">
      <div className="flex items-center gap-3 mb-8">
        <ShieldCheck className="w-6 h-6 text-primary" />
        <h1 className="text-2xl font-bold">Admin Panel</h1>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 p-1 bg-white/5 border border-white/8 rounded-xl w-fit mb-8">
        {(
          [
            { id: "users", label: "Users", icon: Users },
            { id: "leaderboard", label: "Leaderboard", icon: Edit2 },
          ] as const
        ).map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setActiveTab(id)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
              activeTab === id
                ? "bg-primary/15 text-primary border border-primary/25"
                : "text-muted-foreground hover:text-foreground hover:bg-white/5"
            }`}
          >
            <Icon className="w-4 h-4" />
            {label}
          </button>
        ))}
      </div>

      {activeTab === "users" ? <UsersPanel /> : <LeaderboardPanel />}
    </div>
  );
}
