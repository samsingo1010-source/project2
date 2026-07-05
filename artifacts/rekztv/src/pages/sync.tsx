import { useState, useEffect } from "react";
import { BookmarkIcon, CheckCircle, AlertCircle, RefreshCw, Copy, ExternalLink } from "lucide-react";

const G = {
  bg:      "#0D1117",
  panel:   "#131722",
  panel2:  "#1A2030",
  border:  "rgba(75,222,150,0.18)",
  borderHi:"rgba(75,222,150,0.45)",
  mint:    "#4BDE96",
  mintDim: "rgba(75,222,150,0.65)",
  text:    "#E8EDF5",
  muted:   "#6B7A99",
};

function copyText(text: string) {
  navigator.clipboard.writeText(text).catch(() => {
    const el = document.createElement("textarea");
    el.value = text;
    document.body.appendChild(el);
    el.select();
    document.execCommand("copy");
    document.body.removeChild(el);
  });
}

export default function SyncPage() {
  const [syncKey, setSyncKey] = useState("vinnyvh2025");
  const [copied, setCopied] = useState(false);
  const [lastSync, setLastSync] = useState<string | null>(null);
  const [entryCount, setEntryCount] = useState<number | null>(null);
  const [status, setStatus] = useState<"idle" | "success" | "error">("idle");
  const [statusMsg, setStatusMsg] = useState("");

  const apiBase = window.location.origin + "/api";

  const bookmarkletUrl = `javascript:(function(){var s=document.createElement('script');s.src='${apiBase}/leaderboard/sync-bookmarklet.js?t='+Date.now();document.head.appendChild(s)})();`;

  const fetchStatus = async () => {
    try {
      const [statsRes, leaderRes] = await Promise.all([
        fetch(`${apiBase}/leaderboard/stats`),
        fetch(`${apiBase}/leaderboard`),
      ]);
      if (statsRes.ok) {
        const stats = await statsRes.json();
        if (stats.endDate) {
          setLastSync(new Date(stats.endDate).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" }));
        }
      }
      if (leaderRes.ok) {
        const entries = await leaderRes.json();
        setEntryCount(Array.isArray(entries) ? entries.length : null);
      }
    } catch {}
  };

  useEffect(() => {
    fetchStatus();
  }, []);

  const handleCopyUrl = () => {
    copyText(bookmarkletUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleTestSync = async () => {
    setStatus("idle");
    try {
      const r = await fetch(`${apiBase}/leaderboard/sync`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key: syncKey, entries: [] }),
      });
      const d = await r.json();
      if (r.status === 401) {
        setStatus("error");
        setStatusMsg("❌ Wrong sync key.");
      } else {
        setStatus("success");
        setStatusMsg("✅ Key is valid! Bookmarklet will work.");
      }
    } catch (e: unknown) {
      setStatus("error");
      setStatusMsg("❌ Could not reach API.");
    }
  };

  return (
    <div style={{ background: G.bg, minHeight: "100vh", color: G.text, fontFamily: "system-ui, sans-serif", padding: "40px 16px" }}>
      <div style={{ maxWidth: 720, margin: "0 auto" }}>

        {/* Header */}
        <div style={{ textAlign: "center", marginBottom: 40 }}>
          <div style={{ fontSize: 36, marginBottom: 8 }}>🔄</div>
          <h1 style={{ fontSize: 28, fontWeight: 700, color: G.mint, margin: 0 }}>Leaderboard Sync</h1>
          <p style={{ color: G.muted, marginTop: 8, fontSize: 14 }}>
            Keep this page private. Use the bookmarklet to push Gamba leaderboard data to this site.
          </p>
        </div>

        {/* Status Card */}
        <div style={{ background: G.panel, border: `1px solid ${G.border}`, borderRadius: 12, padding: "20px 24px", marginBottom: 24, display: "flex", gap: 32, justifyContent: "center", flexWrap: "wrap" }}>
          <div style={{ textAlign: "center" }}>
            <div style={{ color: G.muted, fontSize: 12, textTransform: "uppercase", letterSpacing: 1 }}>Entries in DB</div>
            <div style={{ color: G.mint, fontSize: 28, fontWeight: 700 }}>{entryCount ?? "—"}</div>
          </div>
          <div style={{ textAlign: "center" }}>
            <div style={{ color: G.muted, fontSize: 12, textTransform: "uppercase", letterSpacing: 1 }}>End Date Stored</div>
            <div style={{ color: G.text, fontSize: 16, fontWeight: 600, marginTop: 4 }}>{lastSync ?? "—"}</div>
          </div>
          <div>
            <button
              onClick={fetchStatus}
              style={{ background: "transparent", border: `1px solid ${G.border}`, borderRadius: 8, padding: "8px 14px", color: G.muted, cursor: "pointer", display: "flex", alignItems: "center", gap: 6, fontSize: 13, marginTop: 12 }}
            >
              <RefreshCw size={13} /> Refresh
            </button>
          </div>
        </div>

        {/* Step 1: Sync Key */}
        <div style={{ background: G.panel, border: `1px solid ${G.border}`, borderRadius: 12, padding: "24px", marginBottom: 20 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 16 }}>
            <div style={{ background: G.mint, color: "#000", borderRadius: "50%", width: 24, height: 24, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700, fontSize: 13 }}>1</div>
            <h2 style={{ margin: 0, fontSize: 17, fontWeight: 600 }}>Enter Your Sync Key</h2>
          </div>
          <p style={{ color: G.muted, fontSize: 13, margin: "0 0 14px" }}>
            The default key is <code style={{ color: G.mint, background: "rgba(75,222,150,0.1)", padding: "2px 6px", borderRadius: 4 }}>vinnyvh2025</code>. Change it by setting the <code style={{ color: G.mint }}>SYNC_KEY</code> environment variable on the server.
          </p>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <input
              type="text"
              value={syncKey}
              onChange={(e) => setSyncKey(e.target.value)}
              placeholder="Sync key..."
              style={{ flex: 1, minWidth: 200, background: G.panel2, border: `1px solid ${G.border}`, borderRadius: 8, padding: "10px 14px", color: G.text, fontSize: 14, outline: "none" }}
            />
            <button
              onClick={handleTestSync}
              style={{ background: "transparent", border: `1px solid ${G.borderHi}`, borderRadius: 8, padding: "10px 18px", color: G.mint, cursor: "pointer", fontWeight: 600, fontSize: 14, whiteSpace: "nowrap" }}
            >
              Test Key
            </button>
          </div>
          {status !== "idle" && (
            <div style={{ marginTop: 10, display: "flex", alignItems: "center", gap: 6, color: status === "success" ? G.mint : "#ff6b6b", fontSize: 13 }}>
              {status === "success" ? <CheckCircle size={14} /> : <AlertCircle size={14} />}
              {statusMsg}
            </div>
          )}
        </div>

        {/* Step 2: Bookmarklet */}
        <div style={{ background: G.panel, border: `1px solid ${G.border}`, borderRadius: 12, padding: "24px", marginBottom: 20 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 16 }}>
            <div style={{ background: G.mint, color: "#000", borderRadius: "50%", width: 24, height: 24, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700, fontSize: 13 }}>2</div>
            <h2 style={{ margin: 0, fontSize: 17, fontWeight: 600 }}>Add the Bookmarklet to Your Browser</h2>
          </div>
          <p style={{ color: G.muted, fontSize: 13, margin: "0 0 16px" }}>
            Drag the button below to your browser's bookmarks bar. Or copy the link and add it as a bookmark manually.
          </p>

          {/* Drag target */}
          <div style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap", marginBottom: 16 }}>
            <a
              href={bookmarkletUrl}
              onClick={(e) => e.preventDefault()}
              draggable
              style={{
                display: "inline-flex", alignItems: "center", gap: 8,
                background: `linear-gradient(135deg, ${G.mint}, #2cb870)`,
                color: "#000", fontWeight: 700, fontSize: 15,
                padding: "12px 24px", borderRadius: 10, textDecoration: "none",
                cursor: "grab", userSelect: "none", boxShadow: `0 0 20px rgba(75,222,150,0.3)`,
              }}
              title="Drag me to your bookmarks bar!"
            >
              <BookmarkIcon size={16} /> VinnyVH Sync
            </a>
            <button
              onClick={handleCopyUrl}
              style={{ background: "transparent", border: `1px solid ${G.border}`, borderRadius: 8, padding: "10px 16px", color: G.muted, cursor: "pointer", display: "flex", alignItems: "center", gap: 6, fontSize: 13 }}
            >
              <Copy size={13} /> {copied ? "Copied!" : "Copy link"}
            </button>
          </div>

          <p style={{ color: G.muted, fontSize: 12, margin: 0, lineHeight: 1.6 }}>
            <strong style={{ color: G.text }}>Can't drag?</strong> Right-click your bookmarks bar → Add bookmark → paste the copied link as the URL. Name it "VinnyVH Sync".
          </p>
        </div>

        {/* Step 3: How to use */}
        <div style={{ background: G.panel, border: `1px solid ${G.border}`, borderRadius: 12, padding: "24px", marginBottom: 20 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 16 }}>
            <div style={{ background: G.mint, color: "#000", borderRadius: "50%", width: 24, height: 24, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700, fontSize: 13 }}>3</div>
            <h2 style={{ margin: 0, fontSize: 17, fontWeight: 600 }}>Use It</h2>
          </div>
          <ol style={{ color: G.muted, fontSize: 14, lineHeight: 2, margin: 0, paddingLeft: 20 }}>
            <li>
              Go to the{" "}
              <a
                href="https://gamba.com/promotions/exclusive-leaderboards/14917"
                target="_blank"
                rel="noopener noreferrer"
                style={{ color: G.mint, display: "inline-flex", alignItems: "center", gap: 4 }}
              >
                Gamba VinnyVH leaderboard <ExternalLink size={12} />
              </a>{" "}
              and wait for it to fully load.
            </li>
            <li>Click the <strong style={{ color: G.text }}>VinnyVH Sync</strong> bookmark in your browser.</li>
            <li>Confirm the entries in the popup dialog.</li>
            <li>Done — your leaderboard updates instantly for all visitors! ✅</li>
          </ol>
        </div>

        {/* Note */}
        <div style={{ background: "rgba(75,222,150,0.06)", border: `1px solid rgba(75,222,150,0.15)`, borderRadius: 10, padding: "14px 18px", fontSize: 13, color: G.muted, lineHeight: 1.7 }}>
          <strong style={{ color: G.mint }}>How it works:</strong> The bookmarklet runs in your browser on the Gamba page, reads the leaderboard data from their already-rendered page (since you're logged in), and sends it securely to this site's API. Nothing is stored on Gamba's side. The sync key prevents anyone else from pushing data.
        </div>

      </div>
    </div>
  );
}
