import { Link, useLocation } from "wouter";
import { SiDiscord, SiX, SiKick } from "react-icons/si";
import GalaxyBackground from "./galaxy-background";
import CursorGlow from "./cursor-glow";
import KickOverlay from "./kick-overlay";
import logoSrc from "@assets/Rekz_1781970501715.png";

export default function Layout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();

  return (
    <div className="min-h-[100dvh] flex flex-col font-sans bg-background text-foreground selection:bg-primary selection:text-primary-foreground relative">
      <GalaxyBackground />
      <CursorGlow />
      
      <header className="sticky top-0 z-50 w-full border-b border-white/5 bg-background/80 backdrop-blur-md">
        <div className="container mx-auto px-4 md:px-6 h-16 flex items-center relative">
          <Link href="/" className="flex items-center gap-2 group shrink-0">
            <img src={logoSrc} alt="rekztv" className="h-7 w-7 rounded-full object-cover" data-testid="img-logo-header" />
            <span className="hidden sm:inline font-bold text-xl tracking-tight uppercase group-hover:text-primary transition-colors">
              REKZ<span className="text-primary">TV</span>
            </span>
          </Link>

          <nav className="absolute left-1/2 -translate-x-1/2 flex items-center gap-6">
            <Link
              href="/rewards"
              className={`text-sm font-medium transition-colors hover:text-primary ${location === '/rewards' ? 'text-primary' : 'text-muted-foreground'}`}
            >
              Rewards
            </Link>
            <Link 
              href="/leaderboard" 
              className={`text-sm font-medium transition-colors hover:text-primary ${location === '/leaderboard' ? 'text-primary' : 'text-muted-foreground'}`}
            >
              Leaderboard
            </Link>
          </nav>

          <div className="shrink-0 w-[120px]" />
        </div>
      </header>

      <main className="flex-1 w-full relative z-10">
        {children}
      </main>

      <KickOverlay />

      <footer className="w-full border-t border-white/5 bg-background/50 py-8 relative z-10 mt-auto">
        <div className="container mx-auto px-4 md:px-6 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex flex-col items-center md:items-start gap-1">
            <div className="flex items-center gap-2 mb-1">
              <img src={logoSrc} alt="rekztv" className="h-7 w-7 rounded-full object-cover" data-testid="img-logo-footer" />
              <span className="font-bold text-xl tracking-tight uppercase">REKZ<span className="text-primary">TV</span></span>
            </div>
            <span className="text-xs text-muted-foreground">© {new Date().getFullYear()} rekztv. All rights reserved.</span>
          </div>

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
        </div>
      </footer>
    </div>
  );
}
