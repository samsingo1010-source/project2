import { useState, useRef, useLayoutEffect, useCallback } from "react";
import { Link, useLocation } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { SiDiscord, SiX, SiKick, SiInstagram } from "react-icons/si";
import { Menu, X, Home, Trophy, PlaySquare } from "lucide-react";
import GalaxyBackground from "./galaxy-background";
import CursorGlow from "./cursor-glow";

const navLinks = [
  { href: "/", label: "Home", icon: Home },
  { href: "/leaderboard", label: "Leaderboard", icon: Trophy },
  { href: "/social", label: "Social", icon: PlaySquare },
];

export default function Layout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isActive = (href: string) =>
    href === "/"
      ? location === "/"
      : location === href || (href === "/leaderboard" && location === "/previous-results") || location.startsWith(href + "/");

  const activeHref = navLinks.find((l) => isActive(l.href))?.href ?? navLinks[0].href;

  // Pill position/size is measured relative to the nav container (offsetLeft/offsetWidth),
  // which is scroll-independent — avoids the sticky-header + shared-layout-animation glitch
  // where a viewport-rect-based FLIP animation could fly in from off-screen after scrolling.
  const navRef = useRef<HTMLElement>(null);
  const linkRefs = useRef<Record<string, HTMLAnchorElement | null>>({});
  const [pillRect, setPillRect] = useState<{ left: number; width: number } | null>(null);

  const measurePill = useCallback(() => {
    const el = linkRefs.current[activeHref];
    if (el) {
      setPillRect({ left: el.offsetLeft, width: el.offsetWidth });
    }
  }, [activeHref]);

  useLayoutEffect(() => {
    measurePill();
    window.addEventListener("resize", measurePill);
    return () => window.removeEventListener("resize", measurePill);
  }, [measurePill]);

  return (
    <div className="min-h-[100dvh] flex flex-col font-sans bg-background text-foreground selection:bg-primary selection:text-primary-foreground relative">
      <GalaxyBackground color={location === "/leaderboard" || location === "/previous-results" ? "20,117,225" : "245,168,0"} />
      <CursorGlow />

      <header className="sticky top-0 z-50 w-full border-b border-white/5 bg-background/80 backdrop-blur-md">
        <div className="container relative mx-auto px-4 md:px-6 h-16 flex items-center justify-between">

          {/* Logo */}
          <Link href="/" className="flex items-center gap-2 group shrink-0">
            <img src="/logo-96.png" alt="INVICTUS" className="w-8 h-8 rounded-md object-cover" />
            <span className="font-bold text-xl tracking-tight uppercase text-white group-hover:text-primary transition-colors">
              INVICTUS
            </span>
          </Link>

          {/* Desktop nav — centered to the page */}
          <nav ref={navRef} className="hidden md:flex items-center gap-1 absolute left-1/2 -translate-x-1/2">
            {pillRect && (
              <motion.span
                className="absolute top-0 h-full rounded-full bg-primary"
                initial={false}
                animate={{ left: pillRect.left, width: pillRect.width }}
                transition={{ type: "spring", stiffness: 500, damping: 35 }}
              />
            )}
            {navLinks.map(({ href, label }) => (
              <Link
                key={href}
                href={href}
                ref={(el) => { linkRefs.current[href] = el; }}
                className={`relative px-3.5 py-1.5 text-sm font-medium transition-colors rounded-full ${isActive(href) ? "text-background" : "text-muted-foreground hover:text-primary"}`}
              >
                <span className="relative z-10">{label}</span>
              </Link>
            ))}
          </nav>

          {/* Right side — socials + mobile hamburger */}
          <div className="flex items-center gap-1 shrink-0">
            <div className="hidden md:flex items-center gap-1 mr-1">
              <a href="https://discord.gg/kxGtTU7PvP" target="_blank" rel="noreferrer"
                className="w-9 h-9 flex items-center justify-center rounded-lg text-muted-foreground hover:text-primary hover:bg-white/5 transition-all">
                <SiDiscord className="w-4 h-4" />
              </a>
              <a href="https://x.com/ljubicicleon" target="_blank" rel="noreferrer"
                className="w-9 h-9 flex items-center justify-center rounded-lg text-muted-foreground hover:text-primary hover:bg-white/5 transition-all">
                <SiX className="w-3.5 h-3.5" />
              </a>
              <a href="https://www.instagram.com/ljubicicleonn/" target="_blank" rel="noreferrer"
                className="w-9 h-9 flex items-center justify-center rounded-lg text-muted-foreground hover:text-primary hover:bg-white/5 transition-all">
                <SiInstagram className="w-4 h-4" />
              </a>
              <a href="https://kick.com/invictusleon" target="_blank" rel="noreferrer"
                className="w-9 h-9 flex items-center justify-center rounded-lg text-muted-foreground hover:text-primary hover:bg-white/5 transition-all">
                <SiKick className="w-4 h-4" />
              </a>
            </div>

            <button
              onClick={() => setMobileOpen((v) => !v)}
              className="md:hidden flex items-center justify-center w-9 h-9 rounded-lg hover:bg-white/5 transition-colors text-muted-foreground hover:text-foreground"
              aria-label="Toggle menu"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="fixed inset-0 z-[60] bg-black/60 backdrop-blur-sm md:hidden"
              onClick={() => setMobileOpen(false)}
            />
            <motion.div
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", stiffness: 300, damping: 30 }}
              className="fixed top-0 right-0 bottom-0 z-[70] w-72 bg-black border-l border-white/8 flex flex-col md:hidden shadow-2xl"
            >
              <div className="flex items-center justify-between px-5 h-16 border-b border-white/5 shrink-0">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-lg tracking-tight uppercase text-white">INVICTUS</span>
                </div>
                <button
                  onClick={() => setMobileOpen(false)}
                  className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-white/5 text-muted-foreground"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
                {navLinks.map(({ href, label, icon: Icon }) => {
                  const active = isActive(href);
                  return (
                    <Link
                      key={href}
                      href={href}
                      onClick={() => setMobileOpen(false)}
                      className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                        active
                          ? "bg-primary/10 text-primary border border-primary/20"
                          : "text-muted-foreground hover:bg-white/5 hover:text-foreground"
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      {label}
                      {active && <span className="ml-auto w-1.5 h-1.5 rounded-full bg-primary" />}
                    </Link>
                  );
                })}
              </nav>

              <div className="shrink-0 px-3 py-4 border-t border-white/5">
                <div className="flex items-center justify-center gap-5">
                  <a href="https://discord.gg/kxGtTU7PvP" target="_blank" rel="noreferrer" className="text-muted-foreground hover:text-primary transition-colors">
                    <SiDiscord className="w-5 h-5" />
                  </a>
                  <a href="https://x.com/ljubicicleon" target="_blank" rel="noreferrer" className="text-muted-foreground hover:text-primary transition-colors">
                    <SiX className="w-4 h-4" />
                  </a>
                  <a href="https://www.instagram.com/ljubicicleonn/" target="_blank" rel="noreferrer" className="text-muted-foreground hover:text-primary transition-colors">
                    <SiInstagram className="w-4 h-4" />
                  </a>
                  <a href="https://kick.com/invictusleon" target="_blank" rel="noreferrer" className="text-muted-foreground hover:text-primary transition-colors">
                    <SiKick className="w-5 h-5" />
                  </a>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      <main className="flex-1 w-full relative z-10">
        {children}
      </main>

      <footer className="w-full border-t border-white/5 bg-background/50 pt-10 pb-6 relative z-10 mt-auto">
        <div className="container mx-auto px-4 md:px-6 space-y-8">
          <div className="flex flex-col md:flex-row items-center md:items-start justify-between gap-8">

            <div className="flex flex-col items-center md:items-start gap-2 md:flex-1">
              <div className="flex items-center gap-2">
                <span className="font-bold text-xl tracking-tight uppercase text-white">INVICTUS</span>
              </div>
              <span className="text-xs text-muted-foreground">© {new Date().getFullYear()} INVICTUS. All rights reserved.</span>
            </div>

            <nav className="flex items-center gap-6 flex-wrap justify-center md:flex-1">
              {[
                { label: "Home", href: "/" },
                { label: "Leaderboard", href: "/leaderboard" },
                { label: "Social", href: "/social" },
              ].map(({ label, href }) => (
                <Link key={href} href={href} className="text-sm text-muted-foreground hover:text-foreground transition-colors">
                  {label}
                </Link>
              ))}
            </nav>

            <div className="flex flex-col items-center md:items-end gap-3 md:flex-1">
              <div className="flex items-center gap-4">
                <a href="https://discord.gg/kxGtTU7PvP" target="_blank" rel="noreferrer" className="text-muted-foreground hover:text-primary transition-colors">
                  <SiDiscord className="w-5 h-5" />
                </a>
                <a href="https://x.com/ljubicicleon" target="_blank" rel="noreferrer" className="text-muted-foreground hover:text-primary transition-colors">
                  <SiX className="w-4 h-4" />
                </a>
                <a href="https://www.instagram.com/ljubicicleonn/" target="_blank" rel="noreferrer" className="text-muted-foreground hover:text-primary transition-colors">
                  <SiInstagram className="w-4 h-4" />
                </a>
                <a href="https://kick.com/invictusleon" target="_blank" rel="noreferrer" className="text-muted-foreground hover:text-primary transition-colors">
                  <SiKick className="w-5 h-5" />
                </a>
              </div>
              <a
                href="https://stake.com/?offer=leon&c=8heqsfTQ"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-primary transition-colors"
              >
                <span className="text-muted-foreground/50 font-normal">Partner</span>
                <span className="text-primary font-bold">Stake.com</span>
              </a>
            </div>
          </div>

          <p className="text-center text-xs text-muted-foreground/50 leading-relaxed border-t border-white/5 pt-6">
            We do not take responsibility for any losses from gambling. Gamble responsibly. 18+
          </p>
        </div>
      </footer>
    </div>
  );
}
