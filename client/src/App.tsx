import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import Home from "./pages/Home";
import Application from "./pages/Application";
import Dashboard from "@/pages/Dashboard";
import ReviewApplication from "@/pages/ReviewApplication";
import Results from "@/pages/Results";
import RoleLogin from "@/pages/RoleLogin";
import SiteFooter from "@/components/SiteFooter";

function Router() {
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/apply" component={Application} />
      <Route path="/login" component={RoleLogin} />
      <Route path="/founder" component={Dashboard} />
      <Route path="/FPTM" component={Dashboard} />
      <Route path="/FPTM-RamyaSree" component={Dashboard} />
      <Route path="/FPTM-Akash" component={Dashboard} />
      <Route path="/admin" component={Dashboard} />
      <Route path="/review/:id" component={ReviewApplication} />
      <Route path="/results" component={Results} />
      <Route path="/404" component={NotFound} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme="light">
        <TooltipProvider>
          <Toaster />
          <div className="flex min-h-screen flex-col"><div className="min-h-0 flex-1"><Router /></div><SiteFooter /></div>
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
