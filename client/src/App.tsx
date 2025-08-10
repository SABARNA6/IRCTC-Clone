import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import Home from "@/pages/Home";
import SearchResults from "@/pages/SearchResults";
import BookingHistory from "@/pages/BookingHistory";
import PnrStatus from "@/pages/PnrStatus";
import Hotels from "@/pages/Hotels";
import Meals from "@/pages/Meals";
import Packages from "@/pages/Packages";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Chatbot from "@/components/Chatbot";
import AlertBanner from "@/components/AlertBanner";
import AuthModals from "@/components/AuthModals";
import { AuthProvider } from "@/hooks/useAuth";

function Router() {
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/search" component={SearchResults} />
      <Route path="/bookings" component={BookingHistory} />
      <Route path="/pnr" component={PnrStatus} />
      <Route path="/hotels" component={Hotels} />
      <Route path="/meals" component={Meals} />
      <Route path="/packages" component={Packages} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <AuthProvider>
          <div className="min-h-screen flex flex-col bg-gray-50">
            <AlertBanner />
            <Header />
            <main className="flex-1">
              <Router />
            </main>
            <Footer />
            <Chatbot />
            <AuthModals />
            <Toaster />
          </div>
        </AuthProvider>
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
