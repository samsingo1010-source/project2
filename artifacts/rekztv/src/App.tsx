import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import Layout from "@/components/layout";
import Home from "@/pages/home";
import Leaderboard from "@/pages/leaderboard";
import Admin from "@/pages/admin";
import Bonuses from "@/pages/bonuses";
import PreviousResults from "@/pages/previous-results";
import Shop from "@/pages/shop";
import PageTransition from "@/components/page-transition";
import { PointsProvider } from "@/context/points-context";
import { useEffect } from "react";

const queryClient = new QueryClient();

// Force dark mode
function ForceDarkMode() {
  useEffect(() => {
    document.documentElement.classList.add("dark");
  }, []);
  return null;
}

function Router() {
  return (
    <Layout>
      <PageTransition>
        <Switch>
          <Route path="/" component={Home} />
          <Route path="/leaderboard" component={Leaderboard} />
          <Route path="/previous-results" component={PreviousResults} />
          <Route path="/rewards" component={Bonuses} />
          <Route path="/shop" component={Shop} />
          <Route path="/admin" component={Admin} />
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

