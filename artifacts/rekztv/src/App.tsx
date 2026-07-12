import { Switch, Route, Router as WouterRouter, useLocation, Redirect } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import Layout from "@/components/layout";
import Home from "@/pages/home";
import Leaderboard from "@/pages/leaderboard";
import PreviousResults from "@/pages/previous-results";
import ContentPage from "@/pages/content";
import PageTransition from "@/components/page-transition";
import { useEffect } from "react";

const queryClient = new QueryClient();

const SITE = "INVICTUS";

const PAGE_TITLES: Record<string, string> = {
  "/": SITE,
  "/leaderboard": `Leaderboard - ${SITE}`,
  "/previous-results": `Previous Results - ${SITE}`,
};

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
    <Switch>
      <Route>
        <Layout>
          <PageTitle />
          <PageTransition>
            <Switch>
              <Route path="/" component={Home} />
              <Route path="/leaderboard" component={Leaderboard} />
              <Route path="/previous-results" component={PreviousResults} />
              <Route path="/content" component={ContentPage} />
              <Route path="/rewards"><Redirect to="/" /></Route>
              <Route path="/shop"><Redirect to="/" /></Route>
              <Route path="/admin"><Redirect to="/" /></Route>
              <Route path="/giveaway"><Redirect to="/" /></Route>
              <Route path="/tournament"><Redirect to="/" /></Route>
              <Route path="/bonus-hunt"><Redirect to="/" /></Route>
              <Route component={NotFound} />
            </Switch>
          </PageTransition>
        </Layout>
      </Route>
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <ForceDarkMode />
        <WouterRouter base={import.meta.env.BASE_URL?.replace(/\/$/, "")}>
          <Router />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
