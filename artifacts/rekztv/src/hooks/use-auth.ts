import { useState, useEffect, useCallback } from "react";

export interface KickUser {
  id: string | number;
  username: string;
  profilePic: string | null;
  stakeUsername: string | null;
}

export function useAuth() {
  const [user, setUser] = useState<KickUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const fetchMe = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/me", { credentials: "include" });
      if (res.ok) {
        setUser(await res.json());
      } else {
        setUser(null);
      }
    } catch {
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchMe();
  }, [fetchMe]);

  const login = useCallback(() => {
    window.location.href = "/api/auth/kick";
  }, []);

  const logout = useCallback(async () => {
    await fetch("/api/auth/logout", { method: "POST", credentials: "include" });
    setUser(null);
  }, []);

  return { user, isLoading, login, logout };
}
