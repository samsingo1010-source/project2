import { Link, useLocation } from "wouter";
import { SiDiscord, SiX, SiKick } from "react-icons/si";

export default function Layout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();

  return (
    <div className="min-h-[100dvh] flex flex-col font-sans bg-background text-foreground selection:bg-primary selection:text-primary-foreground relative overflow-hidden">
      {/* Background glow effects */}
      <div className="fixed top-0 left-1/2 -translate-x-1/2 w-[800px] h-[300px] bg-primary/10 blur-[120px] rounded-full pointer-events-none" />
      <div className="fixed bottom-0 right-0 w-[500px] h-[500px] bg-primary/5 blur-[150px] rounded-full pointer-events-none" />
      
      <header className="sticky top-0 z-50 w-full border-b border-white/5 bg-background/80 backdrop-blur-md">
        <div className="container mx-auto px-4 md:px-6 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2 group">
            <span className="font-bold text-xl tracking-tight uppercase group-hover:text-primary transition-colors">
              REKZ<span className="text-primary">TV</span>
            </span>
          </Link>

          <nav className="flex items-center gap-6">
            <Link 
              href="/leaderboard" 
              className={`text-sm font-medium transition-colors hover:text-primary ${location === '/leaderboard' ? 'text-primary' : 'text-muted-foreground'}`}
            >
              Leaderboard
            </Link>
          </nav>
        </div>
      </header>

      <main className="flex-1 w-full relative z-10">
        {children}
      </main>

      <footer className="w-full border-t border-white/5 bg-background/50 py-8 relative z-10 mt-auto">
        <div className="container mx-auto px-4 md:px-6 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex flex-col items-center md:items-start gap-1">
            <span className="font-bold text-lg tracking-tight uppercase">
              REKZ<span className="text-primary">TV</span>
            </span>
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
