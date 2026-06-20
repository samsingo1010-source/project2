import { useState } from "react";
import { 
  useListLeaderboard, 
  useCreateLeaderboardEntry, 
  useUpdateLeaderboardEntry, 
  useDeleteLeaderboardEntry,
  getListLeaderboardQueryKey,
  getGetLeaderboardStatsQueryKey
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Trash2, Edit2, Plus } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function Admin() {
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
    month: "Current Month"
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
      updateEntry.mutate({
        id: editingId,
        data: {
          username: formData.username,
          wagered: Number(formData.wagered) || 0,
          prize: Number(formData.prize) || 0,
        }
      }, {
        onSuccess: () => {
          invalidateQueries();
          setEditingId(null);
          setFormData({ username: "", wagered: "", prize: "", month: "Current Month" });
          toast({ title: "Entry updated" });
        }
      });
    } else {
      createEntry.mutate({
        data: {
          username: formData.username,
          wagered: Number(formData.wagered) || 0,
          prize: Number(formData.prize) || 0,
          month: formData.month
        }
      }, {
        onSuccess: () => {
          invalidateQueries();
          setFormData({ username: "", wagered: "", prize: "", month: "Current Month" });
          toast({ title: "Entry created" });
        }
      });
    }
  };

  const handleEdit = (entry: any) => {
    setEditingId(entry.id);
    setFormData({
      username: entry.username,
      wagered: entry.wagered.toString(),
      prize: entry.prize.toString(),
      month: entry.month
    });
  };

  const handleDelete = (id: number) => {
    if (confirm("Are you sure?")) {
      deleteEntry.mutate({ id }, {
        onSuccess: () => {
          invalidateQueries();
          toast({ title: "Entry deleted" });
        }
      });
    }
  };

  return (
    <div className="container mx-auto px-4 py-12 max-w-4xl">
      <h1 className="text-3xl font-bold mb-8">Admin Panel</h1>

      <Card className="mb-8 border-white/10 bg-card/50 backdrop-blur">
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
                  onChange={(e) => setFormData(p => ({ ...p, username: e.target.value }))}
                  required 
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="month">Month</Label>
                <Input 
                  id="month" 
                  value={formData.month} 
                  onChange={(e) => setFormData(p => ({ ...p, month: e.target.value }))}
                  required 
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="wagered">Wagered ($)</Label>
                <Input 
                  id="wagered" 
                  type="number" 
                  value={formData.wagered} 
                  onChange={(e) => setFormData(p => ({ ...p, wagered: e.target.value }))}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="prize">Prize ($)</Label>
                <Input 
                  id="prize" 
                  type="number" 
                  value={formData.prize} 
                  onChange={(e) => setFormData(p => ({ ...p, prize: e.target.value }))}
                />
              </div>
            </div>
            <div className="flex gap-2 justify-end mt-2">
              {editingId && (
                <Button type="button" variant="outline" onClick={() => {
                  setEditingId(null);
                  setFormData({ username: "", wagered: "", prize: "", month: "Current Month" });
                }}>Cancel</Button>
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
              <tr><td colSpan={5} className="py-8 text-center">Loading...</td></tr>
            ) : entries?.sort((a, b) => a.rank - b.rank).map(entry => (
              <tr key={entry.id} className="hover:bg-white/[0.02]">
                <td className="py-3 px-4">{entry.rank}</td>
                <td className="py-3 px-4 font-bold">{entry.username}</td>
                <td className="py-3 px-4">${entry.wagered}</td>
                <td className="py-3 px-4">${entry.prize}</td>
                <td className="py-3 px-4 text-right">
                  <Button variant="ghost" size="icon" className="h-8 w-8 mr-2" onClick={() => handleEdit(entry)}>
                    <Edit2 className="w-4 h-4" />
                  </Button>
                  <Button variant="destructive" size="icon" className="h-8 w-8" onClick={() => handleDelete(entry.id)}>
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
