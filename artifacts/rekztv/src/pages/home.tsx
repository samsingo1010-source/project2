import { Link } from "wouter";
import { Copy, ChevronRight, Trophy, Users, Flame } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { SiDiscord, SiX, SiKick } from "react-icons/si";
import { useGetLeaderboardStats } from "@workspace/api-client-react";

export default function Home() {
  const { toast } = useToast();
  const { data: stats } = useGetLeaderboardStats();

  const handleCopyCode = () => {
    navigator.clipboard.writeText("rekztv");
    toast({
      title: "Code copied to clipboard!",
      description: "Use code 'rekztv' on Stake.com",
    });
  };

  return (
    <div className="w-full">
      {/* Hero Section */}
      <section className="relative pt-24 pb-32 md:pt-32 md:pb-40 overflow-hidden">
        <div className="container mx-auto px-4 md:px-6 relative z-10 flex flex-col items-center text-center">
          
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 border border-primary/20 text-primary text-sm font-medium mb-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-primary"></span>
            </span>
            {stats?.month || 'Current Month'} Wager Competition Live
          </div>

          <h1 className="text-5xl md:text-7xl lg:text-8xl font-black uppercase tracking-tighter mb-6 animate-in fade-in slide-in-from-bottom-6 duration-700 delay-100 fill-mode-both">
            Climb the <br className="md:hidden" />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-sky-300">
              Ranks
            </span>
          </h1>

          <p className="max-w-[600px] text-lg md:text-xl text-muted-foreground mb-10 animate-in fade-in slide-in-from-bottom-8 duration-700 delay-200 fill-mode-both">
            Join rekztv's exclusive Stake.com monthly wager leaderboard. Compete against the community, rank up, and claim massive prizes every month.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 w-full max-w-md mx-auto mb-16 animate-in fade-in slide-in-from-bottom-10 duration-700 delay-300 fill-mode-both">
            <Link href="/leaderboard" className="w-full sm:w-auto">
              <Button size="lg" className="w-full text-primary-foreground font-bold h-14 px-8 text-lg rounded-none hover:scale-105 transition-transform">
                View Leaderboard <ChevronRight className="ml-2 w-5 h-5" />
              </Button>
            </Link>
          </div>

          {/* Social Row */}
          <div className="flex items-center gap-6 animate-in fade-in duration-1000 delay-500 fill-mode-both">
            <a href="https://discord.gg/GGE2bxRkCB" target="_blank" rel="noreferrer" className="w-12 h-12 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-muted-foreground hover:text-primary hover:border-primary/50 hover:bg-primary/10 transition-all">
              <SiDiscord className="w-5 h-5" />
            </a>
            <a href="https://x.com/rekztvkick" target="_blank" rel="noreferrer" className="w-12 h-12 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-muted-foreground hover:text-primary hover:border-primary/50 hover:bg-primary/10 transition-all">
              <SiX className="w-5 h-5" />
            </a>
            <a href="https://kick.com/rekztv" target="_blank" rel="noreferrer" className="w-12 h-12 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-muted-foreground hover:text-primary hover:border-primary/50 hover:bg-primary/10 transition-all">
              <SiKick className="w-6 h-6" />
            </a>
          </div>
        </div>
      </section>

      {/* Code Section */}
      <section className="py-24 bg-card border-y border-white/5 relative">
        <div className="container mx-auto px-4 md:px-6">
          <div className="max-w-4xl mx-auto bg-background/50 border border-primary/20 p-8 md:p-12 rounded-2xl flex flex-col md:flex-row items-center gap-8 justify-between backdrop-blur-sm relative overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-r from-primary/5 to-transparent pointer-events-none" />
            
            <div className="flex-1 relative z-10 text-center md:text-left">
              <h2 className="text-3xl font-bold mb-2">Use Code <span className="text-primary">rekztv</span></h2>
              <p className="text-muted-foreground text-lg">
                Create a new account on Stake.com using code <strong className="text-foreground">rekztv</strong> to enter the monthly wager competitions automatically.
              </p>
            </div>

            <div className="flex flex-col gap-3 relative z-10 w-full md:w-auto">
              <div className="flex items-center">
                <div className="h-14 px-6 bg-black/50 border border-r-0 border-white/10 flex items-center justify-center text-xl font-mono tracking-widest text-primary rounded-l-lg w-full md:w-auto">
                  rekztv
                </div>
                <Button 
                  onClick={handleCopyCode} 
                  className="h-14 rounded-l-none rounded-r-lg"
                >
                  <Copy className="w-5 h-5 mr-2" /> Copy
                </Button>
              </div>
              <a 
                href="https://stake.com/?c=rekztv" 
                target="_blank" 
                rel="noreferrer"
                className="text-center text-sm text-muted-foreground hover:text-primary transition-colors underline underline-offset-4"
              >
                Go to Stake.com
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="py-24 relative">
        <div className="container mx-auto px-4 md:px-6">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold uppercase tracking-tight mb-4">How It Works</h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">Three simple steps to compete in the monthly giveaway.</p>
          </div>

          <div className="grid md:grid-cols-3 gap-8 max-w-5xl mx-auto">
            <div className="bg-card border border-white/5 p-8 rounded-xl flex flex-col items-center text-center hover:border-primary/30 transition-colors">
              <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center text-primary mb-6">
                <Users className="w-8 h-8" />
              </div>
              <h3 className="text-xl font-bold mb-3">1. Sign Up</h3>
              <p className="text-muted-foreground">
                Create a Stake.com account using referral code <strong className="text-foreground">rekztv</strong>.
              </p>
            </div>

            <div className="bg-card border border-white/5 p-8 rounded-xl flex flex-col items-center text-center hover:border-primary/30 transition-colors">
              <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center text-primary mb-6">
                <Flame className="w-8 h-8" />
              </div>
              <h3 className="text-xl font-bold mb-3">2. Wager</h3>
              <p className="text-muted-foreground">
                Play your favorite games. Every dollar wagered counts towards your monthly total.
              </p>
            </div>

            <div className="bg-card border border-white/5 p-8 rounded-xl flex flex-col items-center text-center hover:border-primary/30 transition-colors">
              <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center text-primary mb-6">
                <Trophy className="w-8 h-8" />
              </div>
              <h3 className="text-xl font-bold mb-3">3. Win</h3>
              <p className="text-muted-foreground">
                Finish in the top spots on the leaderboard by the end of the month to claim your prize.
              </p>
            </div>
          </div>
        </div>
      </section>

    </div>
  );
}
