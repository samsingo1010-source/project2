import { useState } from "react";
import { Link, useLocation } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { SiDiscord, SiX, SiKick } from "react-icons/si";
import { proxyImage } from "@/lib/proxy-image";
import { LogOut, User, ChevronDown, Menu, X, Home, Trophy, ShoppingBag, Gift, ShieldCheck, Swords, Target } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import GalaxyBackground from "./galaxy-background";
import CursorGlow from "./cursor-glow";
import KickOverlay from "./kick-overlay";
import ProfileModal from "./profile-modal";
import { useAuth } from "@/hooks/use-auth";
import { usePointsContext } from "@/context/points-context";
import logoSrc from "@assets/fd70e1c3-2994-4a3e-880a-80b4d4fc3c7c-fullsize_1783247806320.webp";

const ADMIN_USERNAMES = ["vinnyvh"];

const navLinks = [
  { href: "/", label: "Home", icon: Home },
  { href: "/rewards", label: "Rewards", icon: Gift },
  { href: "/leaderboard", label: "Leaderboard", icon: Trophy },
  { href: "/shop", label: "Shop", icon: ShoppingBag },
];

export default function Layout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();
  const { user, isLoading, login, logout } = useAuth();
  const [profileOpen, setProfileOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const { points } = usePointsContext();

  const isAdmin = user ? ADMIN_USERNAMES.includes(user.username.toLowerCase()) : false;

  const isActive = (href: string) =>
    href === "/"
      ? location === "/"
      : location === href || (href === "/leaderboard" && location === "/previous-results");

  return (
    <div className="min-h-[100dvh] flex flex-col font-sans bg-background text-foreground selection:bg-primary selection:text-primary-foreground relative">
      <GalaxyBackground />
      <CursorGlow />

      <header className="sticky top-0 z-50 w-full border-b border-white/5 bg-background/80 backdrop-blur-md">
        <div className="container mx-auto px-4 md:px-6 h-16 flex items-center justify-between">

          {/* Logo */}
          <Link href="/" className="flex items-center gap-2 group shrink-0">
            <img src={logoSrc} alt="VinnyVH" className="h-7 w-7 rounded-full object-cover" data-testid="img-logo-header" />
            <span className="font-bold text-xl tracking-tight uppercase group-hover:text-primary transition-colors">
              Vinny<span className="text-primary">VH</span>
            </span>
          </Link>

          {/* Desktop nav */}
          <nav className="hidden md:flex items-center gap-6">
            {navLinks.filter(l => l.href !== "/").map(({ href, label }) => (
              <Link
                key={href}
                href={href}
                className={`relative pb-0.5 text-sm font-medium transition-colors hover:text-primary ${isActive(href) ? "text-primary" : "text-muted-foreground"}`}
              >
                {label}
                {isActive(href) && (
                  <motion.span
                    layoutId="nav-underline"
                    className="absolute inset-x-0 -bottom-[3px] h-[2px] rounded-full bg-primary"
                    transition={{ type: "spring", stiffness: 380, damping: 30 }}
                  />
                )}
              </Link>
            ))}
          </nav>

          {/* Right side */}
          <div className="shrink-0 flex items-center gap-2">
            {/* Desktop auth */}
            <div className="hidden md:flex items-center">
              {!isLoading && !user && (
                <button
                  onClick={login}
                  className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#53FC18]/10 border border-[#53FC18]/30 hover:bg-[#53FC18]/20 hover:border-[#53FC18]/60 transition-all text-sm font-semibold text-[#53FC18]"
                >
                  <SiKick className="w-4 h-4" />
                  Login with Kick
                </button>
              )}
              {!isLoading && user && (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <button className="flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-white/5 transition-all outline-none">
                      {user.profilePic ? (
                        <img src={proxyImage(user.profilePic) ?? ""} alt={user.username} className="w-7 h-7 rounded-full object-cover border border-[#53FC18]/40" />
                      ) : (
                        <div className="w-7 h-7 rounded-full bg-[#53FC18]/20 border border-[#53FC18]/40 flex items-center justify-center">
                          <SiKick className="w-3.5 h-3.5 text-[#53FC18]" />
                        </div>
                      )}
                      <div className="flex flex-col items-start leading-none gap-0.5">
                        <span className="text-sm font-medium text-foreground">{user.username}</span>
                        {points !== null && (
                          <span className="text-[11px] font-semibold text-[#53FC18]/80 tabular-nums">
                            {points.toLocaleString()} pts
                          </span>
                        )}
                      </div>
                      <ChevronDown className="w-3.5 h-3.5 text-muted-foreground" />
                    </button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-44">
                    <DropdownMenuItem onClick={() => setProfileOpen(true)} className="gap-2 cursor-pointer">
                      <User className="w-4 h-4" />
                      Profile
                    </DropdownMenuItem>
                    {isAdmin && (
                      <>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem asChild className="gap-2 cursor-pointer text-amber-400 focus:text-amber-400">
                          <Link href="/admin">
                            <ShieldCheck className="w-4 h-4" />
                            Admin Panel
                          </Link>
                        </DropdownMenuItem>
                        <DropdownMenuItem asChild className="gap-2 cursor-pointer text-purple-400 focus:text-purple-400">
                          <Link href="/giveaway">
                            <Gift className="w-4 h-4" />
                            Giveaway
                          </Link>
                        </DropdownMenuItem>
                        <DropdownMenuItem asChild className="gap-2 cursor-pointer text-cyan-400 focus:text-cyan-400">
                          <Link href="/tournament">
                            <Swords className="w-4 h-4" />
                            Tournament
                          </Link>
                        </DropdownMenuItem>
                        <DropdownMenuItem asChild className="gap-2 cursor-pointer text-orange-400 focus:text-orange-400">
                          <Link href="/bonus-hunt">
                            <Target className="w-4 h-4" />
                            Bonus Hunt
                          </Link>
                        </DropdownMenuItem>
                      </>
                    )}
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onClick={logout} className="gap-2 cursor-pointer text-red-400 focus:text-red-400">
                      <LogOut className="w-4 h-4" />
                      Log Out
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              )}
            </div>

            {/* Mobile hamburger */}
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
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="fixed inset-0 z-[60] bg-black/60 backdrop-blur-sm md:hidden"
              onClick={() => setMobileOpen(false)}
            />

            {/* Drawer */}
            <motion.div
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", stiffness: 300, damping: 30 }}
              className="fixed top-0 right-0 bottom-0 z-[70] w-72 bg-[#0a0d1a] border-l border-white/8 flex flex-col md:hidden shadow-2xl"
            >
              {/* Drawer header */}
              <div className="flex items-center justify-between px-5 h-16 border-b border-white/5 shrink-0">
                <div className="flex items-center gap-2">
                  <img src={logoSrc} alt="VinnyVH" className="h-6 w-6 rounded-full object-cover" />
                  <span className="font-bold text-lg tracking-tight uppercase">Vinny<span className="text-primary">VH</span></span>
                </div>
                <button
                  onClick={() => setMobileOpen(false)}
                  className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-white/5 text-muted-foreground"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Nav links */}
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

              {/* Auth section */}
              <div className="shrink-0 px-3 py-4 border-t border-white/5 space-y-2">
                {!isLoading && !user && (
                  <button
                    onClick={() => { setMobileOpen(false); login(); }}
                    className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#53FC18]/10 border border-[#53FC18]/30 hover:bg-[#53FC18]/20 transition-all text-sm font-semibold text-[#53FC18]"
                  >
                    <SiKick className="w-4 h-4" />
                    Login with Kick
                  </button>
                )}
                {!isLoading && user && (
                  <div className="space-y-1">
                    <div className="flex items-center gap-3 px-3 py-2.5 rounded-xl bg-white/3 border border-white/8">
                      {user.profilePic ? (
                        <img src={proxyImage(user.profilePic) ?? ""} alt={user.username} className="w-8 h-8 rounded-full object-cover border border-[#53FC18]/40 shrink-0" />
                      ) : (
                        <div className="w-8 h-8 rounded-full bg-[#53FC18]/20 border border-[#53FC18]/40 flex items-center justify-center shrink-0">
                          <SiKick className="w-4 h-4 text-[#53FC18]" />
                        </div>
                      )}
                      <div className="flex flex-col leading-none gap-1 min-w-0">
                        <span className="text-sm font-semibold text-foreground truncate">{user.username}</span>
                        {points !== null && (
                          <span className="text-xs font-semibold text-[#53FC18]/80 tabular-nums">{points.toLocaleString()} pts</span>
                        )}
                      </div>
                    </div>
                    <button
                      onClick={() => { setMobileOpen(false); setProfileOpen(true); }}
                      className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-muted-foreground hover:bg-white/5 hover:text-foreground transition-all"
                    >
                      <User className="w-4 h-4" /> Profile
                    </button>
                    {isAdmin && (
                      <>
                        <Link
                          href="/admin"
                          onClick={() => setMobileOpen(false)}
                          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-amber-400 hover:bg-amber-500/5 transition-all"
                        >
                          <ShieldCheck className="w-4 h-4" /> Admin Panel
                        </Link>
                        <Link
                          href="/giveaway"
                          onClick={() => setMobileOpen(false)}
                          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-purple-400 hover:bg-purple-500/5 transition-all"
                        >
                          <Gift className="w-4 h-4" /> Giveaway
                        </Link>
                        <Link
                          href="/tournament"
                          onClick={() => setMobileOpen(false)}
                          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-cyan-400 hover:bg-cyan-500/5 transition-all"
                        >
                          <Swords className="w-4 h-4" /> Tournament
                        </Link>
                        <Link
                          href="/bonus-hunt"
                          onClick={() => setMobileOpen(false)}
                          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-orange-400 hover:bg-orange-500/5 transition-all"
                        >
                          <Target className="w-4 h-4" /> Bonus Hunt
                        </Link>
                      </>
                    )}
                    <button
                      onClick={() => { setMobileOpen(false); logout(); }}
                      className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-red-400 hover:bg-red-500/5 transition-all"
                    >
                      <LogOut className="w-4 h-4" /> Log Out
                    </button>
                  </div>
                )}

                {/* Socials */}
                <div className="flex items-center justify-center gap-5 pt-2">
                  <a href="https://discord.gg/VinnyVH" target="_blank" rel="noreferrer" className="text-muted-foreground hover:text-primary transition-colors">
                    <SiDiscord className="w-5 h-5" />
                  </a>
                  <a href="https://x.com/VinnyVH" target="_blank" rel="noreferrer" className="text-muted-foreground hover:text-primary transition-colors">
                    <SiX className="w-4 h-4" />
                  </a>
                  <a href="https://kick.com/VinnyVH" target="_blank" rel="noreferrer" className="text-muted-foreground hover:text-primary transition-colors">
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

      <KickOverlay />

      <footer className="w-full border-t border-white/5 bg-background/50 pt-10 pb-6 relative z-10 mt-auto">
        <div className="container mx-auto px-4 md:px-6 space-y-8">

          {/* Top row */}
          <div className="flex flex-col md:flex-row items-center md:items-start justify-between gap-8">

            {/* Brand */}
            <div className="flex flex-col items-center md:items-start gap-2">
              <div className="flex items-center gap-2">
                <img src={logoSrc} alt="VinnyVH" className="h-7 w-7 rounded-full object-cover" data-testid="img-logo-footer" />
                <span className="font-bold text-xl tracking-tight uppercase">Vinny<span className="text-primary">VH</span></span>
              </div>
              <span className="text-xs text-muted-foreground">© {new Date().getFullYear()} VinnyVH. All rights reserved.</span>
            </div>

            {/* Nav links */}
            <nav className="flex items-center gap-6 flex-wrap justify-center">
              {[
                { label: "Home", href: "/" },
                { label: "Leaderboard", href: "/leaderboard" },
                { label: "Shop", href: "/shop" },
                { label: "Rewards", href: "/rewards" },
              ].map(({ label, href }) => (
                <Link key={href} href={href} className="text-sm text-muted-foreground hover:text-foreground transition-colors">
                  {label}
                </Link>
              ))}
            </nav>

            {/* Socials + Partner */}
            <div className="flex flex-col items-center md:items-end gap-3">
              <div className="flex items-center gap-4">
                <a href="https://discord.gg/VinnyVH" target="_blank" rel="noreferrer" className="text-muted-foreground hover:text-primary transition-colors">
                  <SiDiscord className="w-5 h-5" />
                </a>
                <a href="https://x.com/VinnyVH" target="_blank" rel="noreferrer" className="text-muted-foreground hover:text-primary transition-colors">
                  <SiX className="w-4 h-4" />
                </a>
                <a href="https://kick.com/VinnyVH" target="_blank" rel="noreferrer" className="text-muted-foreground hover:text-primary transition-colors">
                  <SiKick className="w-5 h-5" />
                </a>
              </div>
              <a
                href="https://gamba.com/?c=VinnyVH"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-primary transition-colors"
              >
                <span className="text-muted-foreground/50 font-normal">Partner</span>
                <span className="text-primary font-bold">Gamba.com</span>
              </a>
            </div>
          </div>

          {/* Disclaimer */}
          <p className="text-center text-xs text-muted-foreground/50 leading-relaxed border-t border-white/5 pt-6">
            We do not take responsibility for any losses from gambling. Gamble responsibly. 18+
          </p>

        </div>
      </footer>

      {user && (
        <ProfileModal open={profileOpen} onClose={() => setProfileOpen(false)} user={user} />
      )}
    </div>
  );
}
