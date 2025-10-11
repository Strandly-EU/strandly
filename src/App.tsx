import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { ClerkProviderWithNavigate } from "@/providers/ClerkProvider";
import ErrorBoundary from "./components/ErrorBoundary";
import Index from "./pages/Index";
import Search from "./pages/Search";
import NotFound from "./pages/NotFound";
import StylistProfile from "./pages/StylistProfile";
import BookingDemo from "./pages/BookingDemo";
import PortfolioDemo from "./pages/PortfolioDemo";
import BlogPage from "./pages/BlogPage";
import BlogPost from "./pages/BlogPost";
import Settings from "./pages/Settings";
import FavoritesPage from "./components/favorites/FavoritesPage";
import EditClientProfile from "./pages/EditClientProfile";

// New simplified auth pages
import ClientSignIn from "./pages/auth/ClientSignIn";
import StylistSignIn from "./pages/auth/StylistSignIn";
import SignInChooser from "./pages/auth/SignInChooser";
import ClientDashboard from "./pages/client/ClientDashboard";
import StylistDashboard from "./pages/dashboard/StylistDashboard";
import { OnboardingRedirect } from "./components/auth/OnboardingRedirect";

// Signup pages
import SignUpChooserPage from "./pages/SignUpChooserPage";
import SignUpClientPage from "./pages/SignUpClientPage";
import SignupPage from "./pages/onboarding/stylist/SignupPage";

// New simplified auth contexts and routes
import { ClientAuthProvider } from "./contexts/ClientAuthContext";
import { StylistAuthProvider } from "./contexts/StylistAuthContext";
import { ClientRoute } from "./components/auth/ClientRoute";

const queryClient = new QueryClient();

function App() {
  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          <BrowserRouter>
            <ClerkProviderWithNavigate>
              <Routes>
                {/* Public Routes */}
                <Route path="/" element={<Index />} />
                <Route path="/search" element={<Search />} />
                <Route path="/stylists/:id" element={<StylistProfile />} />
                <Route path="/booking-demo" element={<BookingDemo />} />
                <Route path="/portfolio-demo" element={<PortfolioDemo />} />
                <Route path="/blog" element={<BlogPage />} />
                <Route path="/blog/:slug" element={<BlogPost />} />
                <Route path="/settings" element={<Settings />} />
                
                {/* Authentication Routes */}
                <Route path="/sign-in" element={<SignInChooser />} />
                <Route path="/client/sign-in" element={<ClientSignIn />} />
                
                {/* Signup Routes */}
                <Route path="/signup" element={<SignUpChooserPage />} />
                <Route path="/signup/client" element={<SignUpClientPage />} />
                <Route path="/signup/stylist" element={<SignupPage />} />
                <Route 
                  path="/discovery" 
                  element={
                    <ClientAuthProvider>
                      <ClientRoute>
                        <Search />
                      </ClientRoute>
                    </ClientAuthProvider>
                  } 
                />
                <Route 
                  path="/client/dashboard" 
                  element={
                    <ClientAuthProvider>
                      <ClientRoute>
                        <OnboardingRedirect userType="client">
                          <ClientDashboard />
                        </OnboardingRedirect>
                      </ClientRoute>
                    </ClientAuthProvider>
                  } 
                />
                <Route 
                  path="/favorites" 
                  element={
                    <ClientAuthProvider>
                      <ClientRoute>
                        <FavoritesPage />
                      </ClientRoute>
                    </ClientAuthProvider>
                  } 
                />
                <Route 
                  path="/client/edit-profile" 
                  element={
                    <ClientAuthProvider>
                      <ClientRoute>
                        <EditClientProfile />
                      </ClientRoute>
                    </ClientAuthProvider>
                  } 
                />
                
                {/* Stylist Authentication Routes */}
                <Route path="/stylist/sign-in" element={<StylistSignIn />} />
                <Route 
                  path="/stylist/dashboard" 
                  element={
                    <StylistAuthProvider>
                      <OnboardingRedirect userType="stylist">
                        <StylistDashboard />
                      </OnboardingRedirect>
                    </StylistAuthProvider>
                  } 
                />
                
                {/* Redirects for old routes */}
                <Route path="/sign-in" element={<Navigate to="/client/sign-in" replace />} />
                <Route path="/dashboard" element={<Navigate to="/client/dashboard" replace />} />
                <Route path="/dashboard/stylist" element={<Navigate to="/stylist/dashboard" replace />} />
                <Route path="/profile/edit" element={<Navigate to="/client/edit-profile" replace />} />
                <Route path="/appointments" element={<Navigate to="/stylist/dashboard" replace />} />
                
                {/* 404 */}
                <Route path="*" element={<NotFound />} />
              </Routes>
              
              <Toaster />
              <Sonner />
            </ClerkProviderWithNavigate>
          </BrowserRouter>
        </TooltipProvider>
      </QueryClientProvider>
    </ErrorBoundary>
  );
}

export default App;