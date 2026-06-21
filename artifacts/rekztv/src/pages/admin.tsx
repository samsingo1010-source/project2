import { useState, useEffect, useCallback } from "react";
import { Search, ShieldCheck } from "lucide-react";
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

export default function Admin() {
  const { user, isLoading } = useAuth();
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
    if (user && ADMIN_USERNAMES.includes(user.username.toLowerCase())) {
      fetchUsers(debouncedSearch);
    }
  }, [debouncedSearch, fetchUsers, user]);

  const fmt = (iso: string) =>
    new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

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
        <h1 className="text-2xl font-bold">Admin — Users</h1>
      </div>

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
                    <td colSpan={5} className="py-10 text-center text-muted-foreground">Loading…</td>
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
                      <td className="py-3 px-4 font-mono text-muted-foreground text-xs">{u.kickId}</td>
                      <td className="py-3 px-4">
                        {u.stakeUsername ? (
                          <span className="text-amber-400 font-medium">{u.stakeUsername}</span>
                        ) : (
                          <span className="text-muted-foreground/40 text-xs">—</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-muted-foreground whitespace-nowrap">{fmt(u.firstSeenAt)}</td>
                      <td className="py-3 px-4 text-muted-foreground whitespace-nowrap">{fmt(u.lastSeenAt)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
