import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
// @ts-ignore - JSX files don't have type declarations
import Home from "@/pages/Home";
// @ts-ignore
import SearchResults from "@/pages/SearchResults";
// @ts-ignore
import BookingHistory from "@/pages/BookingHistory";
// @ts-ignore
import PnrStatus from "@/pages/PnrStatus";
// @ts-ignore
import Hotels from "@/pages/Hotels";
// @ts-ignore
import Meals from "@/pages/Meals";
// @ts-ignore
import Packages from "@/pages/Packages";
// @ts-ignore
import AdminLogin from "@/pages/AdminLogin";
// @ts-ignore
import AdminDashboard from "@/pages/AdminDashboard";
// @ts-ignore
import AdminBookings from "@/pages/AdminBookings";
// @ts-ignore
import AdminFares from "@/pages/AdminFares";
// @ts-ignore
import AdminStations from "@/pages/AdminStations";
// @ts-ignore
import AdminRoutes from "@/pages/AdminRoutes";
// @ts-ignore
import AdminUsers from "@/pages/AdminUsers";
// @ts-ignore
import AdminTrains from "@/pages/AdminTrains";
// @ts-ignore
import Header from "@/components/Header";
// @ts-ignore
import Footer from "@/components/Footer";
// @ts-ignore
// import Chatbot from "@/components/Chatbot";
// // @ts-ignore
// import AlertBanner from "@/components/AlertBanner";
// @ts-ignore
import AuthModals from "@/components/AuthModals";
// @ts-ignore
import { AuthProvider } from "@/hooks/useAuth";

function Router() {
  return (
    <Switch>
      <Route path="/admin/login" component={AdminLogin} />
      <Route path="/admin/dashboard" component={AdminDashboard} />
      <Route path="/admin/bookings" component={AdminBookings} />
      <Route path="/admin/routes" component={AdminRoutes} />
      <Route path="/admin/stations" component={AdminStations} />
      <Route path="/admin/fares" component={AdminFares} />
      <Route path="/admin/users" component={AdminUsers} />
      <Route path="/admin/trains" component={AdminTrains} />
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
          <Switch>
            {/* Admin routes without header/footer */}
            <Route path="/admin/*">
              <div className="min-h-screen bg-gray-50">
                <Router />
                <Toaster />
              </div>
            </Route>
            
            {/* Regular routes with header/footer */}
            <Route>
              <div className="min-h-screen flex flex-col bg-gray-50">
                {/* <AlertBanner /> */}
                <Header />
                <main className="flex-1">
                  <Router />
                </main>
                <Footer />
                <AuthModals />
                <Toaster />
              </div>
            </Route>
          </Switch>
        </AuthProvider>
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
