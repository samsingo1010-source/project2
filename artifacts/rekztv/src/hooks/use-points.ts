import { useState, useEffect } from "react";

export function usePoints(username: string | null | undefined) {
  const [points, setPoints] = useState<number | null>(null);

  useEffect(() => {
    if (!username) {
      setPoints(null);
      return;
    }

    let cancelled = false;

    async function fetchPoints() {
      try {
        const res = await fetch(`/api/points/${encodeURIComponent(username!)}`, {
          credentials: "include",
        });
        if (!res.ok) return;
        const data = (await res.json()) as { points?: number };
        if (!cancelled) setPoints(data.points ?? 0);
      } catch {
        // silently ignore
      }
    }

    fetchPoints();
    const interval = setInterval(fetchPoints, 5 * 60 * 1000);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [username]);

  return points;
}
