import { Switch, Route, Router as WouterRouter, useLocation } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import Layout from "@/components/layout";
import Home from "@/pages/home";
import Leaderboard from "@/pages/leaderboard";
import Admin from "@/pages/admin";
import Giveaway from "@/pages/giveaway";
import Tournament from "@/pages/tournament";
import BonusHunt from "@/pages/bonus-hunt";
import Bonuses from "@/pages/bonuses";
import PreviousResults from "@/pages/previous-results";
import Shop from "@/pages/shop";
import PageTransition from "@/components/page-transition";
import { PointsProvider } from "@/context/points-context";
import { useEffect } from "react";

const queryClient = new QueryClient();

const SITE = "rekzrewards.com";

const PAGE_TITLES: Record<string, string> = {
  "/": SITE,
  "/leaderboard": `Leaderboard - ${SITE}`,
  "/previous-results": `Previous Results - ${SITE}`,
  "/rewards": `Rewards - ${SITE}`,
  "/shop": `Points Shop - ${SITE}`,
  "/admin": `Admin - ${SITE}`,
  "/tournament": `Slot Tournament - ${SITE}`,
  "/bonus-hunt": `Bonus Hunt - ${SITE}`,
};

// Force dark mode + dynamic page title
function ForceDarkMode() {
  useEffect(() => {
    document.documentElement.classList.add("dark");
  }, []);
  return null;
}

function PageTitle() {
  const [location] = useLocation();
  useEffect(() => {
    document.title = PAGE_TITLES[location] ?? SITE;
  }, [location]);
  return null;
}

function Router() {
  return (
    <Layout>
      <PageTitle />
      <PageTransition>
        <Switch>
          <Route path="/" component={Home} />
          <Route path="/leaderboard" component={Leaderboard} />
          <Route path="/previous-results" component={PreviousResults} />
          <Route path="/rewards" component={Bonuses} />
          <Route path="/shop" component={Shop} />
          <Route path="/admin" component={Admin} />
          <Route path="/giveaway" component={Giveaway} />
          <Route path="/tournament" component={Tournament} />
          <Route path="/bonus-hunt" component={BonusHunt} />
          <Route component={NotFound} />
        </Switch>
      </PageTransition>
    </Layout>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <ForceDarkMode />
        <WouterRouter base={import.meta.env.BASE_URL?.replace(/\/$/, "")}>
          <PointsProvider>
            <Router />
          </PointsProvider>
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;

