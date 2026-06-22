import { useState } from "react";
import { Link, useLocation } from "wouter";
import { motion } from "framer-motion";
import { SiDiscord, SiX, SiKick } from "react-icons/si";
import { LogOut, User, ChevronDown } from "lucide-react";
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
import logoSrc from "@assets/Rekz_1781970501715.png";

export default function Layout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();
  const { user, isLoading, login, logout } = useAuth();
  const [profileOpen, setProfileOpen] = useState(false);
  const { points } = usePointsContext();

  return (
    <div className="min-h-[100dvh] flex flex-col font-sans bg-background text-foreground selection:bg-primary selection:text-primary-foreground relative">
      <GalaxyBackground />
      <CursorGlow />
      
      <header className="sticky top-0 z-50 w-full border-b border-white/5 bg-background/80 backdrop-blur-md">
        <div className="container mx-auto px-4 md:px-6 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2 group shrink-0">
            <img src={logoSrc} alt="rekztv" className="h-7 w-7 rounded-full object-cover" data-testid="img-logo-header" />
            <span className="hidden sm:inline font-bold text-xl tracking-tight uppercase group-hover:text-primary transition-colors">
              REKZ<span className="text-primary">TV</span>
            </span>
          </Link>

          <nav className="flex items-center gap-6">
            {[
              { href: "/rewards", label: "Rewards", active: location === "/rewards" },
              { href: "/leaderboard", label: "Leaderboard", active: location === "/leaderboard" || location === "/previous-results" },
              { href: "/shop", label: "Shop", active: location === "/shop" },
            ].map(({ href, label, active }) => (
              <Link
                key={href}
                href={href}
                className={`relative pb-0.5 text-sm font-medium transition-colors hover:text-primary ${active ? "text-primary" : "text-muted-foreground"}`}
              >
                {label}
                {active && (
                  <motion.span
                    layoutId="nav-underline"
                    className="absolute inset-x-0 -bottom-[3px] h-[2px] rounded-full bg-primary"
                    transition={{ type: "spring", stiffness: 380, damping: 30 }}
                  />
                )}
              </Link>
            ))}
          </nav>

          <div className="shrink-0 flex items-center">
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
                      <img src={user.profilePic} alt={user.username} className="w-7 h-7 rounded-full object-cover border border-[#53FC18]/40" />
                    ) : (
                      <div className="w-7 h-7 rounded-full bg-[#53FC18]/20 border border-[#53FC18]/40 flex items-center justify-center">
                        <SiKick className="w-3.5 h-3.5 text-[#53FC18]" />
                      </div>
                    )}
                    <div className="hidden sm:flex flex-col items-start leading-none gap-0.5">
                      <span className="text-sm font-medium text-foreground">{user.username}</span>
                      {points !== null && (
                        <span className="text-[11px] font-semibold text-[#53FC18]/80 tabular-nums">
                          {points.toLocaleString()} pts
                        </span>
                      )}
                    </div>
                    {points !== null && (
                      <span className="sm:hidden text-[11px] font-semibold text-[#53FC18]/80 tabular-nums">
                        {points.toLocaleString()}
                      </span>
                    )}
                    <ChevronDown className="w-3.5 h-3.5 text-muted-foreground" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-44">
                  <DropdownMenuItem onClick={() => setProfileOpen(true)} className="gap-2 cursor-pointer">
                    <User className="w-4 h-4" />
                    Profile
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={logout} className="gap-2 cursor-pointer text-red-400 focus:text-red-400">
                    <LogOut className="w-4 h-4" />
                    Log Out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            )}
          </div>
        </div>
      </header>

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
                <img src={logoSrc} alt="rekztv" className="h-7 w-7 rounded-full object-cover" data-testid="img-logo-footer" />
                <span className="font-bold text-xl tracking-tight uppercase">REKZ<span className="text-primary">TV</span></span>
              </div>
              <span className="text-xs text-muted-foreground">© {new Date().getFullYear()} rekztv. All rights reserved.</span>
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
                <a href="https://discord.gg/GGE2bxRkCB" target="_blank" rel="noreferrer" className="text-muted-foreground hover:text-primary transition-colors">
                  <SiDiscord className="w-5 h-5" />
                </a>
                <a href="https://x.com/rekztvkick" target="_blank" rel="noreferrer" className="text-muted-foreground hover:text-primary transition-colors">
                  <SiX className="w-4 h-4" />
                </a>
                <a href="https://kick.com/rekztv" target="_blank" rel="noreferrer" className="text-muted-foreground hover:text-primary transition-colors">
                  <SiKick className="w-5 h-5" />
                </a>
              </div>
              <a
                href="https://stake.com/?offer=rekz&c=3eo7TyQF"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-primary transition-colors"
              >
                <span className="text-muted-foreground/50 font-normal">Partner</span>
                <span className="text-primary font-bold">Stake.com</span>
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
