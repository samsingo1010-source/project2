import { createContext, useContext, useState, useEffect, useCallback } from "react";
import { useAuth } from "@/hooks/use-auth";

interface PointsContextValue {
  points: number | null;
  refresh: () => void;
}

const PointsContext = createContext<PointsContextValue>({ points: null, refresh: () => {} });

export function PointsProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [points, setPoints] = useState<number | null>(null);

  const refresh = useCallback(async () => {
    if (!user?.username) return;
    try {
      const res = await fetch(`/api/points/${encodeURIComponent(user.username)}`, {
        credentials: "include",
      });
      if (res.ok) {
        const data = (await res.json()) as { points?: number };
        setPoints(data.points ?? 0);
      }
    } catch {
      // silently ignore
    }
  }, [user?.username]);

  useEffect(() => {
    if (!user?.username) {
      setPoints(null);
      return;
    }
    void refresh();
    const interval = setInterval(() => void refresh(), 5 * 60 * 1000);
    return () => clearInterval(interval);
  }, [user?.username, refresh]);

  return (
    <PointsContext.Provider value={{ points, refresh }}>
      {children}
    </PointsContext.Provider>
  );
}

export function usePointsContext() {
  return useContext(PointsContext);
}
